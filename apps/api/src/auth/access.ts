import { ForbiddenException, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { Account, Permission, Role } from '../generated/prisma/client';
import { audit, AuthStore, lockAccount, readCommitted, type Transaction } from './auth-store';
import { AuthLimits, checkOrigin, day, digest, field, isDemo, lookupIdentifier, minute, noSession, sessionDigest, token, verifyPassword } from './security';

export const photoRoles = new Set<Role>(['KEPALA_CABANG', 'LEADER', 'AGEN']);

export interface Principal {
  sessionId: string;
  accountId: string;
  role: Role;
  permissions: Permission[];
  profileComplete: boolean;
}

export type AuthRequest = Request & { principal: Principal };

export function staffOnly(permissions: Permission[]) {
  return !permissions.includes('BUSINESS_ADMIN') &&
    permissions.some((permission) => ['FINANCE', 'WAREHOUSE', 'ORDER_CATALOG', 'ORDER_CONFIRM'].includes(permission));
}

export async function profile(db: Transaction, account: Account, now = new Date()) {
  const [role, permissions, photo] = await Promise.all([
    db.roleAssignment.findFirst({
      where: { accountId: account.id, effectiveAt: { lte: now } }, orderBy: { effectiveAt: 'desc' },
    }),
    db.permissionAssignment.findMany({
      where: { accountId: account.id, effectiveAt: { lte: now } }, orderBy: { effectiveAt: 'desc' },
    }),
    db.profilePhoto.findUnique({ where: { accountId: account.id }, select: { savedAt: true } }),
  ]);
  if (!role) throw noSession();
  const effective = new Map<Permission, boolean>();
  for (const grant of permissions) {
    if (!effective.has(grant.permission)) effective.set(grant.permission, grant.granted);
  }
  return {
    id: account.id, name: account.name, username: account.username, phone: account.phone,
    email: account.email, role: role.role, photo: Boolean(photo), initialPassword: account.initialPassword, demo: isDemo(),
    profileComplete: Boolean(photo) || !photoRoles.has(role.role),
    permissions: [...effective].filter(([permission, allowed]) => allowed && permission !== 'BRANCH_SALES')
      .map(([permission]) => permission),
  };
}

@Injectable()
export class AccessService {
  constructor(private readonly store: AuthStore, private readonly limits: AuthLimits) {}

  async login(body: unknown, ip: string, device?: string) {
    const identifier = field(body, 'identifier', 120);
    const password = field(body, 'password', 128, false);
    const where = lookupIdentifier(identifier);
    this.limits.attempt(`login:${ip}`, 25, minute);
    this.limits.attempt(`login-id:${digest(Object.values(where)[0])}`, 10, minute);
    const db = this.store.db;
    const account = await db.account.findUnique({ where });
    const valid = await verifyPassword(password, account?.passwordHash);
    if (!valid || !account || account.status !== 'ACTIVE' || account.resetRequired) {
      await audit(db, 'LOGIN', account?.id, undefined, 'DENIED');
      throw noSession();
    }
    const value = token();
    const user = await db.$transaction(async (tx) => {
      const current = await lockAccount(tx, account.id);
      if (current?.status !== 'ACTIVE' || current.resetRequired || current.passwordHash !== account.passwordHash ||
        (where.phone !== undefined ? current.phone !== where.phone : current.username !== where.username)) {
        throw noSession();
      }
      const data = await profile(tx, current);
      await tx.session.create({
        data: { accountId: current.id, digest: digest(value), device: device?.slice(0, 200), expiresAt: new Date(Date.now() + 7 * day) },
      });
      await audit(tx, 'LOGIN', current.id, current.id);
      return data;
    }, readCommitted);
    return { value, user };
  }

  async authenticate(request: Request) {
    const value = sessionDigest(request);
    if (!value) throw noSession();
    const db = this.store.db;
    const session = await db.session.findUnique({ where: { digest: value }, include: { account: true } });
    const now = new Date();
    if (!session || session.revokedAt || session.expiresAt <= now ||
      session.account.status !== 'ACTIVE' || session.account.resetRequired) throw noSession();
    const user = await profile(db, session.account, now);
    return {
      user,
      principal: {
        sessionId: session.id, accountId: session.accountId, role: user.role,
        permissions: user.permissions, profileComplete: user.profileComplete,
      },
    };
  }

  async logout(principal: Principal) {
    await this.store.db.$transaction(async (tx) => {
      const result = await tx.session.updateMany({
        where: { id: principal.sessionId, revokedAt: null }, data: { revokedAt: new Date() },
      });
      if (result.count) await audit(tx, 'LOGOUT', principal.accountId, principal.accountId);
    });
  }
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly access: AccessService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    request.principal = (await this.access.authenticate(request)).principal;
    return true;
  }
}

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const principal = context.switchToHttp().getRequest<AuthRequest>().principal;
    if (principal.role !== 'ADMIN_PUSAT' || staffOnly(principal.permissions)) {
      throw new ForbiddenException('Tindakan ini hanya tersedia untuk Admin Pusat.');
    }
    return true;
  }
}

@Injectable()
export class AuthOriginGuard implements CanActivate {
  constructor(private readonly limits: AuthLimits) {}

  canActivate(context: ExecutionContext) {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    http.getResponse<import('express').Response>().setHeader('Cache-Control', 'no-store');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      checkOrigin(request);
      this.limits.attempt(`mutation:${request.ip}`, 180, minute);
    }
    return true;
  }
}

export function requireBusinessAccess(principal: Principal, permission: Permission, ownerId: string) {
  if (ownerId !== principal.accountId || !principal.permissions.includes(permission)) {
    throw new ForbiddenException('Anda tidak memiliki izin untuk tindakan ini.');
  }
  if (!principal.profileComplete) throw new ForbiddenException('Unggah foto profil sebelum melakukan tindakan bisnis.');
}

export async function lockActiveSession(tx: Transaction, principal: Principal) {
  const account = await lockAccount(tx, principal.accountId);
  if (!account || account.status !== 'ACTIVE' || account.resetRequired) throw noSession();
  const session = await tx.session.findUnique({ where: { id: principal.sessionId } });
  if (!session || session.accountId !== account.id || session.revokedAt || session.expiresAt <= new Date()) throw noSession();
  return account;
}
