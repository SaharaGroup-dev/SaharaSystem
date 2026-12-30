import { Injectable, type OnModuleDestroy, ServiceUnavailableException } from '@nestjs/common';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient, type Prisma } from '../generated/prisma/client';

export type Transaction = Prisma.TransactionClient;

@Injectable()
export class AuthStore implements OnModuleDestroy {
  private client?: PrismaClient;

  get db() {
    const url = process.env.AUTH_TEST_DATABASE_URL;
    const target = URL.parse(url ?? '');
    if (process.env.NODE_ENV !== 'test' || !url || target?.hostname !== '127.0.0.1'
      || target.port !== '13306' || !/^\/ara_v11_auth_\d+$/.test(target.pathname)
      || target.search || target.hash || target.protocol !== 'mysql:') throw new ServiceUnavailableException('Database Authentication belum tersedia.');
    return this.client ??= new PrismaClient({ adapter: new PrismaMariaDb(url) });
  }

  async onModuleDestroy() {
    await this.client?.$disconnect();
  }
}

export async function lockAccount(tx: Transaction, id: string) {
  await tx.$queryRaw`SELECT id FROM transition_account WHERE id = ${id} FOR UPDATE`;
  return tx.account.findUnique({ where: { id } });
}

export async function lockPolicy(tx: Transaction) {
  await tx.$executeRaw`INSERT INTO transition_authpolicy (id) VALUES (1) ON DUPLICATE KEY UPDATE id = 1`;
}

export function audit(
  tx: Transaction, action: string, targetId?: string, actorId?: string,
  outcome = 'SUCCESS', reason?: string,
) {
  return tx.auditEvent.create({ data: { action, targetId, actorId, outcome, reason } });
}

export function uniqueConflict(error: unknown) {
  return error instanceof Error && 'code' in error && error.code === 'P2002';
}

export const readCommitted = { isolationLevel: 'ReadCommitted' } as const;
