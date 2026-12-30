import { BadRequestException, ForbiddenException, HttpException, UnauthorizedException } from '@nestjs/common';
import { argon2, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';

export const minute = 60_000;
export const day = 24 * 60 * minute;
export const cookieName = 'sahara_session';
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const passwordParameters = { parallelism: 1, memory: 19456, passes: 2, tagLength: 32 };
const dummySalt = Buffer.alloc(16);

export function token() {
  return randomBytes(32).toString('base64url');
}

export function digest(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

export function secretToken(body: unknown) {
  const value = field(body, 'token', 43);
  if (!tokenPattern.test(value)) throw invalidChallenge();
  return value;
}

export function codeDigest(id: string, code: string) {
  const key = process.env.AUTH_CODE_SECRET;
  if (!key || key.length < 43) throw new HttpException('Pengaturan kode email belum tersedia.', 503);
  return createHmac('sha256', key).update(id).update(':').update(code).digest('hex');
}

function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    argon2('argon2id', { ...passwordParameters, message: password, nonce: salt }, (error, result) => {
      if (error) reject(error);
      else resolve(result);
    });
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `argon2id-v1:${salt.toString('base64url')}:${(await derive(password, salt)).toString('base64url')}`;
}

export async function verifyPassword(password: string, stored: string | null | undefined) {
  const [version, salt, expected] = stored?.split(':') ?? [];
  const supported = version === 'argon2id-v1' && salt !== undefined && expected !== undefined &&
    /^[\w-]{22}$/.test(salt) && /^[\w-]{43}$/.test(expected);
  const actual = await derive(password, supported ? Buffer.from(salt, 'base64url') : dummySalt);
  return supported && timingSafeEqual(actual, Buffer.from(expected, 'base64url'));
}

export function field(body: unknown, key: string, max: number, trim = true) {
  const raw = body && typeof body === 'object' && Object.hasOwn(body, key)
    ? (body as Record<string, unknown>)[key] : undefined;
  const value = typeof raw === 'string' && trim ? raw.trim() : raw;
  if (typeof value !== 'string' || !value || value.length > max) {
    throw new BadRequestException(`Isi ${key} dengan nilai yang valid.`);
  }
  return value;
}

export function selection<T extends string>(value: string, choices: readonly T[]): T {
  const match = choices.find((choice) => choice === value);
  if (!match) throw new BadRequestException('Pilihan tidak valid.');
  return match;
}

export function phoneNumber(input: string) {
  const value = input.replace(/[\s().-]/g, '');
  const normalized = value.startsWith('0') ? `+62${value.slice(1)}` : value.startsWith('+') ? value : `+${value}`;
  if (!/^\+[1-9][0-9]{7,14}$/.test(normalized)) throw new BadRequestException('Nomor HP tidak valid.');
  return normalized;
}

export function lookupIdentifier(input: string) {
  if (/^[+\d][\d\s().-]*$/.test(input)) {
    try { return { phone: phoneNumber(input) }; } catch { return { phone: 'invalid' }; }
  }
  return { username: input.toLowerCase() };
}

export function newUsername(value: string) {
  const normalized = value.toLowerCase();
  if (!/^[a-z][a-z0-9._-]{2,39}$/.test(normalized)) {
    throw new BadRequestException('Username harus diawali huruf dan terdiri dari 3–40 karakter.');
  }
  return normalized;
}

export function usernameBase(name: string) {
  const base = name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '').slice(0, 31);
  return /^[a-z].{2,}$/.test(base) ? base : `mitra.${base || 'sahara'}`;
}

export function emailAddress(value: string) {
  const normalized = value.toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized)) throw new BadRequestException('Email tidak valid.');
  return normalized;
}

export function newPassword(body: unknown) {
  const password = field(body, 'password', 128, false);
  if ([...password].length < 15 || !password.trim()) throw new BadRequestException('Gunakan minimal 15 karakter.');
  return password;
}

export function invalidChallenge() {
  return new BadRequestException('Kode atau tautan tidak berlaku. Minta yang baru jika diperlukan.');
}

export function noSession() {
  return new UnauthorizedException('Silakan masuk kembali.');
}

export function isDemo() {
  return process.env.AUTH_DEMO === '1' && process.env.NODE_ENV !== 'production';
}

export function publicOrigin() {
  return process.env.AUTH_PUBLIC_ORIGIN || `http://127.0.0.1:${process.env.WEB_PORT || 5173}`;
}

export function checkOrigin(request: Request) {
  const local = process.env.NODE_ENV !== 'production';
  const allowed = new Set([publicOrigin()]);
  if (local) {
    allowed.add(`http://127.0.0.1:${process.env.API_PORT || 3000}`);
    allowed.add(`http://127.0.0.1:${process.env.WEB_PORT || 5173}`);
  }
  if (!allowed.has(request.get('Origin') ?? '') || request.get('X-Sahara-Request') !== '1') {
    throw new ForbiddenException('Asal permintaan tidak diizinkan.');
  }
}

function cookieOptions() {
  return { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/api' };
}

export function writeSession(response: Response, value: string) {
  response.cookie(cookieName, value, { ...cookieOptions(), maxAge: 7 * day });
}

export function clearSession(response: Response) {
  response.clearCookie(cookieName, cookieOptions());
}

export function sessionDigest(request: Request) {
  const value = request.headers.cookie?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  return value && tokenPattern.test(value) ? digest(value) : undefined;
}

export class AuthLimits {
  private readonly windows = new Map<string, { count: number; expires: number }>();
  private nextCleanup = 0;

  attempt(key: string, max: number, interval: number) {
    const now = Date.now();
    if (now >= this.nextCleanup) {
      for (const [id, window] of this.windows) if (window.expires <= now) this.windows.delete(id);
      this.nextCleanup = now + minute;
    }
    const window = this.windows.get(key);
    if (!window || window.expires <= now) {
      if (this.windows.size >= 20_000) throw new HttpException('Terlalu banyak percobaan. Coba lagi nanti.', 429);
      this.windows.set(key, { count: 1, expires: now + interval });
    } else if (++window.count > max) {
      throw new HttpException('Terlalu banyak percobaan. Coba lagi nanti.', 429);
    }
  }
}
