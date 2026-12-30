import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import sharp from 'sharp';
import { lockActiveSession, profile, type Principal } from './access';
import { audit, AuthStore, lockAccount, readCommitted, type Transaction, uniqueConflict } from './auth-store';
import { captureMail, consumeChallenge, emailChallenge, ensureDemoEmail, linkChallenge, revokeChallenges, validChallenge } from './challenges';
import {
  AuthLimits, codeDigest, digest, emailAddress, field, hashPassword, invalidChallenge, isDemo, lookupIdentifier, minute,
  newPassword, newUsername, phoneNumber, secretToken, selection, token, verifyPassword,
} from './security';

const emailActions = ['VERIFY_EMAIL', 'CHANGE_PASSWORD', 'CHANGE_USERNAME', 'CHANGE_PHONE'] as const;
type EmailAction = typeof emailActions[number];
const photoFormats = {
  'image/jpeg': { format: 'jpeg', signature: Buffer.from('ffd8ff', 'hex') },
  'image/png': { format: 'png', signature: Buffer.from('89504e470d0a1a0a', 'hex') },
} as const;

function emailAction(body: unknown) {
  return selection(field(body, 'action', 20), emailActions);
}

async function revokeSessions(tx: Transaction, accountId: string) {
  await tx.session.updateMany({
    where: { accountId, revokedAt: null }, data: { revokedAt: new Date() },
  });
}

function emailValue(body: unknown, action: EmailAction) {
  switch (action) {
    case 'VERIFY_EMAIL': return emailAddress(field(body, 'value', 254));
    case 'CHANGE_USERNAME': return newUsername(field(body, 'value', 40));
    case 'CHANGE_PHONE': return phoneNumber(field(body, 'value', 30));
    case 'CHANGE_PASSWORD': return undefined;
  }
}

@Injectable()
export class IdentityService {
  constructor(private readonly store: AuthStore, private readonly limits: AuthLimits) {}

  async claim(body: unknown, ip: string) {
    this.limits.attempt(`claim:${ip}`, 20, minute);
    const key = digest(secretToken(body));
    const db = this.store.db;
    const challenge = await db.challenge.findUnique({ where: { digest: key } });
    if (!challenge || challenge.purpose !== 'INITIAL_PASSWORD' || !validChallenge(challenge)) throw invalidChallenge();
    const password = randomBytes(18).toString('base64url');
    const passwordHash = await hashPassword(password);
    return db.$transaction(async (tx) => {
      const account = await lockAccount(tx, challenge.accountId);
      if (account?.status !== 'ACTIVE' || account.passwordHash || account.resetRequired) throw invalidChallenge();
      await consumeChallenge(tx, challenge.id);
      await tx.account.update({ where: { id: account.id }, data: { passwordHash, initialPassword: true } });
      await audit(tx, 'INITIAL_PASSWORD_CLAIMED', account.id, account.id);
      return { password, username: account.username };
    }, readCommitted);
  }

  async photo(file: { buffer: Buffer; mimetype: string } | undefined, principal: Principal) {
    const format = file && (file.mimetype === 'image/jpeg' || file.mimetype === 'image/png')
      ? photoFormats[file.mimetype] : undefined;
    if (!file || !format || !file.buffer.subarray(0, format.signature.length).equals(format.signature)) {
      throw new BadRequestException('Gunakan foto JPEG atau PNG hingga 2 MiB.');
    }
    this.limits.attempt(`photo:${principal.accountId}`, 10, minute);
    let bytes: Uint8Array<ArrayBuffer>;
    try {
      const image = sharp(file.buffer, { limitInputPixels: 16_000_000, failOn: 'error' });
      const metadata = await image.metadata();
      if (metadata.format !== format.format || (metadata.pages ?? 1) !== 1) throw new Error('Format foto tidak sesuai.');
      bytes = new Uint8Array(await image.rotate().resize(512, 512, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 85 }).toBuffer());
    } catch {
      throw new BadRequestException('Foto rusak atau ukurannya melampaui batas.');
    }
    return this.store.db.$transaction(async (tx) => {
      const account = await lockActiveSession(tx, principal);
      await tx.profilePhoto.upsert({ where: { accountId: account.id }, create: { accountId: account.id, bytes }, update: { bytes } });
      await audit(tx, 'PROFILE_PHOTO_SAVED', account.id, account.id);
      return profile(tx, account);
    }, readCommitted);
  }

  async startEmail(body: unknown, principal: Principal) {
    this.limits.attempt(`email-send:${principal.accountId}`, 8, 10 * minute);
    const purpose = emailAction(body);
    const value = emailValue(body, purpose);
    const db = this.store.db;
    const result = await db.$transaction(async (tx) => {
      const account = await lockActiveSession(tx, principal);
      if (purpose === 'VERIFY_EMAIL' && account.email) throw new ConflictException('Email sudah terverifikasi pada akun ini.');
      const to = purpose === 'VERIFY_EMAIL' ? value : account.email;
      if (!to) throw new ConflictException('Tautkan dan verifikasi email terlebih dahulu.');
      ensureDemoEmail(to);
      await revokeChallenges(tx, account.id, [purpose]);
      const challenge = await emailChallenge(tx, account.id, purpose, 10 * minute, value);
      return { ...challenge, to };
    }, readCommitted);
    try {
      await captureMail({ ...result, subject: purpose });
    } catch {
      await audit(db, 'EMAIL_DELIVERY_FAILED', principal.accountId, principal.accountId, 'FAILED');
      throw new ConflictException('Kode belum terkirim. Coba minta kode baru.');
    }
    return { challengeId: result.id, expiresAt: result.expiresAt };
  }

  async confirmEmail(body: unknown, principal: Principal) {
    const purpose = emailAction(body);
    const id = field(body, 'challengeId', 36);
    const code = field(body, 'code', 8);
    if (!/^\d{8}$/.test(code)) throw invalidChallenge();
    this.limits.attempt(`email-check:${principal.accountId}`, 12, 10 * minute);
    this.limits.attempt(`email-challenge:${principal.accountId}:${id}`, 5, 10 * minute);
    const db = this.store.db;
    try {
      return await db.$transaction(async (tx) => {
        const account = await lockActiveSession(tx, principal);
        const challenge = await tx.challenge.findUnique({ where: { id, accountId: account.id, digest: codeDigest(id, code) } });
        if (!challenge || challenge.purpose !== purpose || !validChallenge(challenge)) throw invalidChallenge();
        await consumeChallenge(tx, challenge.id);
        const value = challenge.value;
        if (purpose === 'CHANGE_PASSWORD') {
          const password = newPassword(body);
          if (await verifyPassword(password, account.passwordHash)) throw new BadRequestException('Pilih password yang berbeda.');
          const passwordHash = await hashPassword(password);
          await tx.account.update({ where: { id: account.id }, data: { passwordHash, initialPassword: false } });
          await revokeSessions(tx, account.id);
          await revokeChallenges(tx, account.id);
          await audit(tx, 'PASSWORD_CHANGED', account.id, account.id);
          return { sessionEnded: true as const };
        }
        if (!value) throw invalidChallenge();
        const data = purpose === 'VERIFY_EMAIL' ? { email: value, emailVerifiedAt: new Date() }
          : purpose === 'CHANGE_PHONE' ? { phone: value } : { username: value };
        const updated = await tx.account.update({ where: { id: account.id }, data });
        await audit(tx, purpose, account.id, account.id);
        return { user: await profile(tx, updated), sessionEnded: false as const };
      }, { ...readCommitted, timeout: 10_000 });
    } catch (error) {
      if (uniqueConflict(error)) throw new ConflictException('Pengenal tersebut sudah dipakai akun lain.');
      throw error;
    }
  }

  async startRecovery(body: unknown, ip: string) {
    const identifier = lookupIdentifier(field(body, 'identifier', 120));
    this.limits.attempt(`recovery:${ip}`, 20, 10 * minute);
    this.limits.attempt(`recovery-id:${digest(Object.values(identifier)[0])}`, 5, 10 * minute);
    const minimumTime = delay(210);
    const db = this.store.db;
    const value = token();
    const candidate = await db.account.findUnique({ where: identifier, select: { id: true } });
    const mail = await db.$transaction(async (tx) => {
      const account = candidate && await lockAccount(tx, candidate.id);
      const active = account?.status === 'ACTIVE' &&
        (identifier.phone !== undefined ? account.phone === identifier.phone : account.username === identifier.username)
        ? account : undefined;
      await tx.recoveryAttempt.create({
        data: { digest: digest(value), accountId: active?.id, expiresAt: new Date(Date.now() + 30 * minute) },
      });
      await audit(tx, 'RECOVERY_STARTED', active?.id);
      if (!active?.email || !active.emailVerifiedAt || active.resetRequired || !isDemo() || !/\.(test|invalid)$/.test(active.email)) {
        return undefined;
      }
      await revokeChallenges(tx, active.id, ['EMAIL_RESET']);
      const link = await linkChallenge(tx, active.id, 'EMAIL_RESET', 30 * minute);
      return { ...link, to: active.email, accountId: active.id };
    }, readCommitted);
    if (mail) {
      try {
        await captureMail({ to: mail.to, url: mail.url, expiresAt: mail.expiresAt, subject: 'EMAIL_RESET' });
      } catch {
        await audit(db, 'EMAIL_DELIVERY_FAILED', mail.accountId, undefined, 'FAILED');
      }
    }
    await minimumTime;
    return { token: value, message: 'Jika tersedia, petunjuk pemulihan dikirim ke email yang terhubung.' };
  }

  async requestHelp(body: unknown, ip: string) {
    this.limits.attempt(`recovery-help:${ip}`, 15, 10 * minute);
    const minimumTime = delay(210);
    const key = digest(secretToken(body));
    const db = this.store.db;
    const candidate = await db.recoveryAttempt.findUnique({ where: { digest: key } });
    await db.$transaction(async (tx) => {
      const account = candidate?.accountId && await lockAccount(tx, candidate.accountId);
      const now = new Date();
      const changed = await tx.recoveryAttempt.updateMany({
        where: { digest: key, consumedAt: null, expiresAt: { gt: now } }, data: { consumedAt: now },
      });
      if (changed.count !== 1 || !account || account.status !== 'ACTIVE') return;
      const pending = await tx.recoveryRequest.findFirst({
        where: { accountId: account.id, status: { in: ['PENDING', 'APPROVED'] } },
      });
      if (pending) return;
      await tx.recoveryRequest.create({ data: { accountId: account.id } });
      await audit(tx, 'RECOVERY_HELP_REQUESTED', account.id);
    }, readCommitted);
    await minimumTime;
    return { message: 'Jika akun ditemukan, permintaan diteruskan ke Admin Pusat.' };
  }

  async reset(body: unknown, ip: string) {
    this.limits.attempt(`reset:${ip}`, 20, minute);
    const password = newPassword(body);
    const key = digest(secretToken(body));
    const db = this.store.db;
    const challenge = await db.challenge.findUnique({ where: { digest: key } });
    if (!challenge || !['EMAIL_RESET', 'MANUAL_RESET'].includes(challenge.purpose) || !validChallenge(challenge)) {
      throw invalidChallenge();
    }
    const passwordHash = await hashPassword(password);
    return db.$transaction(async (tx) => {
      const account = await lockAccount(tx, challenge.accountId);
      const manual = challenge.purpose === 'MANUAL_RESET';
      if (account?.status !== 'ACTIVE' || account.resetRequired !== manual) throw invalidChallenge();
      if (manual) {
        const request = await tx.recoveryRequest.findFirst({
          where: { id: challenge.recoveryRequestId ?? '', accountId: account.id, status: 'APPROVED', destinationChecked: true },
        });
        if (!request) throw invalidChallenge();
      }
      if (await verifyPassword(password, account.passwordHash)) throw new BadRequestException('Pilih password yang berbeda.');
      await consumeChallenge(tx, challenge.id);
      await tx.account.update({ where: { id: account.id }, data: { passwordHash, initialPassword: false, resetRequired: false } });
      await revokeChallenges(tx, account.id);
      await revokeSessions(tx, account.id);
      await tx.recoveryAttempt.updateMany({ where: { accountId: account.id, consumedAt: null }, data: { consumedAt: new Date() } });
      await tx.recoveryRequest.updateMany({ where: { accountId: account.id, status: { in: ['PENDING', 'APPROVED'] } },
        data: { status: 'COMPLETED' } });
      await audit(tx, `${challenge.purpose}_COMPLETED`, account.id, account.id);
      return { message: 'Password baru tersimpan. Silakan masuk.' };
    }, { ...readCommitted, timeout: 10_000 });
  }

  async getPhoto(principal: Principal) {
    const image = await this.store.db.profilePhoto.findUnique({ where: { accountId: principal.accountId } });
    if (!image) throw new NotFoundException('Foto belum tersedia.');
    return Buffer.from(image.bytes);
  }
}
