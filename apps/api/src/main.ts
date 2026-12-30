import { createApp } from './app';
import { loadWorkspaceEnvironment } from './environment';

async function main() {
  loadWorkspaceEnvironment();
  const builtWeb = process.argv.includes('--built-web');
  const port = Number(process.env.API_PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('API_PORT tidak valid.');
  const app = await createApp({ builtWeb, swagger: !builtWeb });
  app.enableShutdownHooks();
  try {
    await app.listen(port, '127.0.0.1');
  } catch (error) {
    await app.close();
    throw error;
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'API gagal dimulai.');
  process.exitCode = 1;
});
