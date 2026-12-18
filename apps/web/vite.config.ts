import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

const workspace = fileURLToPath(new URL('../../', import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, workspace, '');
  const apiPort = Number(process.env.API_PORT ?? env.API_PORT ?? 3000);
  const webPort = Number(process.env.WEB_PORT ?? env.WEB_PORT ?? 5173);
  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: '127.0.0.1',
      port: webPort,
      strictPort: true,
      fs: {
        deny: ['.env', '.env.*', '*.{crt,pem,key}', '**/.git/**', '**/.agents/**', '**/.ara-local/**', '**/docs/referensi/**'],
      },
      proxy: { '^/api(?:/|$)': `http://127.0.0.1:${apiPort}` },
    },
  };
});
