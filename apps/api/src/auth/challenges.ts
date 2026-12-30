import { ServiceUnavailableException } from '@nestjs/common';
import { randomInt, randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { Challenge, ChallengePurpose } from '../generated/prisma/client';
import { audit, type Transaction } from './auth-store';
import { codeDigest, digest, invalidChallenge, isDemo, publicOrigin, token } from './security';

export function validChallenge(challenge: Challenge | null, now = new Date()) {
  return Boolean(challenge && !challenge.consumedAt && !challenge.revokedAt && challenge.expiresAt > now);
}

export async function revokeChallenges(tx: Transaction, accountId: string, purposes?: ChallengePurpose[]) {
  await tx.challenge.updateMany({
    where: { accountId, purpose: purposes ? { in: purposes } : undefined, consumedAt: null, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function consumeChallenge(tx: Transaction, id: string) {
  const now = new Date();
  const changed = await tx.challenge.updateMany({
    where: { id, consumedAt: null, revokedAt: null, expiresAt: { gt: now } }, data: { consumedAt: now },
  });
  if (changed.count !== 1) throw invalidChallenge();
}

export async function linkChallenge(
  tx: Transaction, accountId: string, purpose: ChallengePurpose, lifetime: number,
  actorId?: string, recoveryRequestId?: string,
) {
  const value = token();
  const challenge = await tx.challenge.create({
    data: { accountId, digest: digest(value), purpose, expiresAt: new Date(Date.now() + lifetime), recoveryRequestId },
  });
  await audit(tx, `${purpose}_ISSUED`, accountId, actorId);
  const route = purpose === 'INITIAL_PASSWORD' ? 'ambil-password' : 'atur-password';
  const url = new URL(`/${route}`, publicOrigin());
  url.hash = value;
  return { url: url.toString(), expiresAt: challenge.expiresAt, id: challenge.id };
}

export async function emailChallenge(
  tx: Transaction, accountId: string, purpose: ChallengePurpose, lifetime: number, pending?: string,
) {
  const id = randomUUID();
  const code = String(randomInt(0, 100_000_000)).padStart(8, '0');
  const challenge = await tx.challenge.create({
    data: { id, accountId, digest: codeDigest(id, code), purpose, value: pending, expiresAt: new Date(Date.now() + lifetime) },
  });
  await audit(tx, `${purpose}_ISSUED`, accountId, accountId);
  return { id, code, expiresAt: challenge.expiresAt };
}

export function ensureDemoEmail(email: string) {
  if (!isDemo()) throw new ServiceUnavailableException('Pengiriman email belum dikonfigurasi.');
  if (!/\.(test|invalid)$/.test(email)) {
    throw new ServiceUnavailableException('Gunakan alamat email sintetis dengan domain .test atau .invalid pada demo.');
  }
}

export async function captureMail(message: {
  to: string; subject: string; code?: string; url?: string; expiresAt: Date;
}) {
  ensureDemoEmail(message.to);
  const directory = resolve(process.env.AUTH_MAIL_DIR || resolve(__dirname, '../../../../.ara-local/sahara-mail'));
  await mkdir(directory, { recursive: true, mode: 0o700 });
  for (const file of await readdir(directory)) {
    if (!/^[\w-]{36}\.json$/.test(file)) continue;
    const path = join(directory, file);
    try {
      const previous = JSON.parse(await readFile(path, 'utf8')) as { expiresAt: string };
      if (Date.parse(previous.expiresAt) <= Date.now()) await unlink(path);
    } catch (error) {
      if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) throw error;
    }
  }
  await writeFile(join(directory, `${randomUUID()}.json`), JSON.stringify(message), { flag: 'wx', mode: 0o600 });
}
