import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { Role } from '../generated/prisma/client';
import { lockActiveSession, profile, staffOnly, type Principal } from './access';
import { audit, AuthStore, lockAccount, lockPolicy, readCommitted, type Transaction, uniqueConflict } from './auth-store';
import { linkChallenge, revokeChallenges } from './challenges';
import { day, field, isDemo, minute, phoneNumber, selection, usernameBase } from './security';

const roles: Role[] = ['ADMIN_PUSAT', 'KEPALA_CABANG', 'LEADER', 'AGEN', 'SUPPLIER'];
const reasons = ['PENUGASAN', 'OPERASIONAL', 'KOREKSI_DATA'] as const;
const reviewScenarios = ['ARSIP_FIKTIF_COCOK', 'BUKTI_TIDAK_CUKUP'] as const;

async function lockAdmin(tx: Transaction, actor: Principal) {
  await lockPolicy(tx);
  const account = await lockActiveSession(tx, actor);
  const current = await profile(tx, account);
  if (current.role !== 'ADMIN_PUSAT' || staffOnly(current.permissions)) throw new ForbiddenException('Peran pengelola akun diperlukan.');
}

async function lockTarget(tx: Transaction, id: string) {
  const target = await lockAccount(tx, id);
  if (!target) throw new NotFoundException('Akun tidak ditemukan.');
  return target;
}

async function retainAdmin(tx: Transaction) {
  const now = Date.now();
  const accounts = await tx.account.findMany({
    where: { status: 'ACTIVE', roles: { some: { role: 'ADMIN_PUSAT' } } },
    select: { roles: { select: { role: true, effectiveAt: true }, orderBy: { effectiveAt: 'desc' } } },
  });
  const points = new Set([now]);
  for (const { roles: assignments } of accounts) {
    for (const assignment of assignments) {
      if (+assignment.effectiveAt > now) points.add(+assignment.effectiveAt);
    }
  }
  for (const time of points) {
    const adminAvailable = accounts.some((account) =>
      account.roles.find((assignment) => +assignment.effectiveAt <= time)?.role === 'ADMIN_PUSAT');
    if (!adminAvailable) throw new ConflictException('Pertahankan setidaknya satu Admin Pusat aktif.');
  }
}

function assignmentDate(body: unknown, now: Date) {
  if (!body || typeof body !== 'object' || !Object.hasOwn(body, 'effectiveAt')) return now;
  const requested = field(body, 'effectiveAt', 30);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(requested)) {
    throw new BadRequestException('Waktu efektif harus berformat UTC.');
  }
  const date = new Date(requested);
  if (!Number.isFinite(+date) || date < now) throw new BadRequestException('Waktu efektif sudah berlalu.');
  return date;
}

@Injectable()
export class Administration {
  constructor(private readonly store: AuthStore) {}

  async accounts(query?: string, page?: string) {
    const same = query?.trim().slice(0, 120);
    const number = Math.max(0, Math.min(Number.parseInt(page ?? '0', 10) || 0, 100_000));
    const now = new Date();
    const results = await this.store.db.account.findMany({
      where: same ? { OR: [{ name: { contains: same } }, { username: { contains: same } }, { phone: { contains: same } }] } : undefined,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 41, skip: number * 40,
      select: {
        id: true, name: true, username: true, phone: true, status: true, resetRequired: true, initialPassword: true,
        passwordHash: true,
        roles: { where: { effectiveAt: { lte: now } }, orderBy: { effectiveAt: 'desc' }, take: 1 },
        permissions: { where: { permission: 'DEMO_OPERATION', effectiveAt: { lte: now } }, orderBy: { effectiveAt: 'desc' }, take: 1 },
      },
    });
    return {
      accounts: results.slice(0, 40).map((account) => ({
        id: account.id, name: account.name, username: account.username, phone: account.phone,
        status: account.status, resetRequired: account.resetRequired, initialPassword: account.initialPassword,
        needsInitialPassword: !account.passwordHash && !account.resetRequired,
        role: account.roles[0]?.role, demoPermission: account.permissions[0]?.granted ?? false,
      })),
      hasNext: results.length > 40,
    };
  }

  async create(body: unknown, actor: Principal) {
    const name = field(body, 'name', 120);
    const phone = phoneNumber(field(body, 'phone', 30));
    const role = selection(field(body, 'role', 20), roles);
    const base = usernameBase(name);
    const db = this.store.db;
    for (let attempt = 1; attempt <= 12; attempt++) {
      const suffix = attempt < 5 ? String(attempt) : randomBytes(4).toString('hex');
      const username = attempt === 1 ? base : `${base}.${suffix}`;
      try {
        return await db.$transaction(async (tx) => {
          await lockAdmin(tx, actor);
          const now = new Date();
          const account = await tx.account.create({
            data: {
              username, name, phone, roles: { create: { role, effectiveAt: now } },
              permissions: isDemo() ? { create: { permission: 'DEMO_OPERATION', granted: true, effectiveAt: now } } : undefined,
            },
            select: { id: true, username: true, status: true, name: true, phone: true },
          });
          await audit(tx, 'ACCOUNT_CREATED', account.id, actor.accountId);
          return { ...account, role };
        }, readCommitted);
      } catch (error) {
        if (!uniqueConflict(error)) throw error;
        if (await db.account.findUnique({ where: { phone }, select: { id: true } })) {
          throw new ConflictException('Nomor HP sudah dipakai.');
        }
      }
    }
    throw new ConflictException('Nama menghasilkan terlalu banyak username yang sama.');
  }

  status(id: string, body: unknown, actor: Principal) {
    const status = selection(field(body, 'status', 10), ['ACTIVE', 'INACTIVE']);
    const reason = selection(field(body, 'reason', 20), reasons);
    return this.store.db.$transaction(async (tx) => {
      await lockAdmin(tx, actor);
      const target = await lockTarget(tx, id);
      if (target.status === status) return { status };
      await tx.account.update({ where: { id }, data: { status } });
      if (status === 'INACTIVE') {
        const now = new Date();
        await retainAdmin(tx);
        await tx.session.updateMany({ where: { accountId: id, revokedAt: null }, data: { revokedAt: now } });
        await revokeChallenges(tx, id);
        await tx.recoveryAttempt.updateMany({ where: { accountId: id, consumedAt: null }, data: { consumedAt: now } });
        await tx.recoveryRequest.updateMany({ where: { accountId: id, status: 'PENDING' }, data: { status: 'CANCELLED' } });
      }
      await audit(tx, `ACCOUNT_${status}`, id, actor.accountId, 'SUCCESS', reason);
      return { status };
    }, readCommitted);
  }

  initialLink(id: string, actor: Principal) {
    return this.store.db.$transaction(async (tx) => {
      await lockAdmin(tx, actor);
      const account = await lockTarget(tx, id);
      if (account.status !== 'ACTIVE' || account.passwordHash || account.resetRequired) {
        throw new ConflictException('Tautan hanya tersedia untuk akun aktif yang belum mengambil password awal.');
      }
      await revokeChallenges(tx, id, ['INITIAL_PASSWORD']);
      const { url, expiresAt } = await linkChallenge(tx, id, 'INITIAL_PASSWORD', day, actor.accountId);
      return { message: `Akses SaharaSystem\nUsername: ${account.username}\nPortal: ${new URL(url).origin}\nAmbil password awal: ${url}`, expiresAt };
    }, readCommitted);
  }

  async assignRole(id: string, body: unknown, actor: Principal) {
    const role = selection(field(body, 'role', 20), roles);
    const reason = selection(field(body, 'reason', 20), reasons);
    try {
      return await this.store.db.$transaction(async (tx) => {
        await lockAdmin(tx, actor);
        await lockTarget(tx, id);
        const effectiveAt = assignmentDate(body, new Date());
        await tx.roleAssignment.create({ data: { accountId: id, role, effectiveAt } });
        await retainAdmin(tx);
        await audit(tx, 'ROLE_ASSIGNED', id, actor.accountId, 'SUCCESS', reason);
        return { role, effectiveAt };
      }, readCommitted);
    } catch (error) {
      if (uniqueConflict(error)) throw new ConflictException('Sudah ada penugasan pada waktu tersebut.');
      throw error;
    }
  }

  async grantPermission(id: string, body: unknown, actor: Principal) {
    const permission = selection(field(body, 'permission', 20), ['DEMO_OPERATION', 'BRANCH_SALES', 'ORDER_CATALOG', 'ORDER_CONFIRM', 'FINANCE', 'WAREHOUSE']);
    const change = selection(field(body, 'change', 10), ['GRANT', 'REVOKE']);
    const reason = selection(field(body, 'reason', 20), reasons);
    const operational = permission !== 'DEMO_OPERATION' && permission !== 'BRANCH_SALES' && process.env.NODE_ENV === 'test';
    if (!operational && !(permission === 'DEMO_OPERATION' && isDemo())) throw new ForbiddenException('Izin belum dibuka untuk modul ini.');
    if (operational && id === actor.accountId && change === 'GRANT' && !actor.permissions.includes('BUSINESS_ADMIN')) {
      throw new ForbiddenException('Berikan izin operasional ke akun petugas terpisah.');
    }
    try {
      return await this.store.db.$transaction(async (tx) => {
        await lockAdmin(tx, actor);
        await lockTarget(tx, id);
        if (operational) {
          const target = await tx.roleAssignment.findFirst({
            where: { accountId: id, effectiveAt: { lte: new Date() } }, orderBy: { effectiveAt: 'desc' },
          });
          if (target?.role !== 'ADMIN_PUSAT') throw new ForbiddenException('Izin ini hanya berlaku untuk petugas pusat.');
        }
        const effectiveAt = assignmentDate(body, new Date());
        const granted = change === 'GRANT';
        await tx.permissionAssignment.create({ data: { accountId: id, permission, granted, effectiveAt } });
        await audit(tx, `PERMISSION_${change}`, id, actor.accountId, 'SUCCESS', reason);
        return { permission, effectiveAt, granted };
      }, readCommitted);
    } catch (error) {
      if (uniqueConflict(error)) throw new ConflictException('Sudah ada perubahan izin pada waktu tersebut.');
      throw error;
    }
  }

  async history(id: string) {
    const db = this.store.db;
    const [roles, permissions, events] = await Promise.all([
      db.roleAssignment.findMany({ where: { accountId: id }, orderBy: { effectiveAt: 'desc' } }),
      db.permissionAssignment.findMany({ where: { accountId: id }, orderBy: { effectiveAt: 'desc' } }),
      db.auditEvent.findMany({
        where: { targetId: id }, orderBy: { createdAt: 'desc' }, take: 100,
        select: { action: true, outcome: true, reason: true, actorId: true, createdAt: true },
      }),
    ]);
    return { roles, permissions, events };
  }

  queue() {
    return this.store.db.recoveryRequest.findMany({
      where: { status: { in: ['PENDING', 'APPROVED'] } }, orderBy: { createdAt: 'desc' }, take: 100,
      select: {
        id: true, status: true, createdAt: true, scenario: true, destinationChecked: true,
        account: { select: { name: true, username: true, phone: true, status: true } },
      },
    });
  }

  review(id: string, body: unknown, actor: Principal) {
    if (!isDemo()) throw new ForbiddenException('Prosedur verifikasi identitas operasional belum ditetapkan.');
    const kind = selection(field(body, 'scenario', 24), reviewScenarios);
    const confirmed = selection(field(body, 'destination', 12), ['CONFIRMED', 'PENDING']) === 'CONFIRMED';
    return this.store.db.$transaction(async (tx) => {
      await lockAdmin(tx, actor);
      const request = await tx.recoveryRequest.findUnique({ where: { id } });
      if (!request) throw new NotFoundException('Permintaan tidak ditemukan.');
      const account = await lockTarget(tx, request.accountId);
      if (account.status !== 'ACTIVE' || !['PENDING', 'APPROVED'].includes(request.status)) {
        throw new ConflictException('Permintaan sudah tidak dapat diproses.');
      }
      if (kind !== 'ARSIP_FIKTIF_COCOK' || !confirmed) {
        if (request.status === 'APPROVED') throw new ConflictException('Konfirmasi ulang identitas dan tujuan untuk menerbitkan tautan baru.');
        await tx.recoveryRequest.update({ where: { id }, data: { scenario: kind, destinationChecked: confirmed } });
        await audit(tx, 'RECOVERY_REVIEWED', account.id, actor.accountId, 'PENDING', kind);
        return { status: 'PENDING' as const };
      }
      const now = new Date();
      await tx.recoveryRequest.update({
        where: { id }, data: { status: 'APPROVED', scenario: kind, destinationChecked: true, decidedAt: now },
      });
      await tx.account.update({ where: { id: account.id }, data: { resetRequired: true } });
      await tx.session.updateMany({ where: { accountId: account.id, revokedAt: null }, data: { revokedAt: now } });
      await revokeChallenges(tx, account.id);
      const { url, expiresAt } = await linkChallenge(tx, account.id, 'MANUAL_RESET', 30 * minute, actor.accountId, id);
      await audit(tx, 'RECOVERY_APPROVED', account.id, actor.accountId, 'SUCCESS', kind);
      return { status: 'APPROVED' as const, message: `Atur password SaharaSystem: ${url}`, expiresAt };
    }, readCommitted);
  }
}
