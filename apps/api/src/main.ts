import { createApp } from './app'

async function main() {
  const port = Number(process.env.PORT ?? process.env.API_PORT ?? 3000)
  const app = await createApp({ builtWeb: process.argv.includes('--built-web') })
  app.enableShutdownHooks()
  await app.listen(port, '127.0.0.1')
}
void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'API gagal dimulai.')
  process.exitCode = 1
})
