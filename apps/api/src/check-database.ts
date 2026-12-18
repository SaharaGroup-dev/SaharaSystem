import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { loadWorkspaceEnvironment } from './environment';
import { PrismaClient } from './generated/prisma/client';

async function checkDatabase() {
  loadWorkspaceEnvironment();
  const value = process.env.DATABASE_URL;
  if (!value) throw new Error('DATABASE_URL belum diisi.');
  const url = new URL(value);
  if (url.protocol !== 'mysql:' || !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
    || url.pathname !== '/ara_dev' || !url.username || url.username === 'root') {
    throw new Error('Pemeriksaan memerlukan akun non-root pada database ara_dev di loopback.');
  }

  const prisma = new PrismaClient({ adapter: new PrismaMariaDb(value) });
  try {
    const rows = await prisma.$queryRaw<{ name: string; engine: string; version: string }[]>`
      SELECT DATABASE() AS name, @@default_storage_engine AS engine, VERSION() AS version
    `;
    const database = rows[0];
    if (database?.name !== 'ara_dev' || database.engine.toLowerCase() !== 'innodb') {
      throw new Error('Database atau mesin penyimpanan tidak sesuai.');
    }
    console.log(`Prisma terhubung ke ara_dev · ${database.version} · ${database.engine}`);
  } finally {
    await prisma.$disconnect();
  }
}

void checkDatabase().catch((error: unknown) => {
  const code = error instanceof Error && 'code' in error ? String(error.code) : undefined;
  console.error(code ? `Koneksi Prisma gagal (${code}).` : 'Pemeriksaan gagal. Periksa DATABASE_URL dan server ara_dev/InnoDB.');
  process.exitCode = 1;
});
