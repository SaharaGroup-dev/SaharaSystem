import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    port: Number(process.env.WEB_PORT ?? 5173),
    strictPort: true,
    fs: {
      allow: [
        fileURLToPath(new URL('.', import.meta.url)),
        fileURLToPath(new URL('../../node_modules', import.meta.url)),
      ],
      deny: [
        '**/.env*',
        '**/*.key',
        '**/*.pem',
        '**/.git/**',
        '**/.agents/**',
        '**/.ara-local/**',
        '**/FULL-RENOVASI/**',
        '**/Sahara-V11/**',
      ],
    },
  },
  preview: { host: '127.0.0.1', strictPort: true },
})
