import { expect, test } from '@playwright/test';

test('browser memuat kerangka React tanpa konten halaman', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  const [result, script] = await Promise.all([
    page.goto('/'),
    page.waitForResponse((response) => /\/(?:src\/main\.tsx|assets\/index-[\w-]+\.js)$/.test(new URL(response.url()).pathname)),
  ]);
  expect(result?.status()).toBe(200);
  expect(script.ok()).toBe(true);
  await expect(page).toHaveTitle('ARA Innovation');
  await expect(page.locator('#root')).toBeAttached();
  await expect(page.locator('#root')).toBeEmpty();
  expect(errors).toEqual([]);
});

test('health tersedia dari origin web', async ({ request }) => {
  const response = await request.get('/api/health');
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: 'ok' });
});

test('rute API yang tidak tersedia mengembalikan 404', async ({ request }, info) => {
  const missing = await request.get('/api/tidak-ada', { headers: { Accept: 'text/html' } });
  expect(missing.status()).toBe(404);
  expect(missing.headers()['content-type']).toContain('application/json');

  if (info.project.name === 'build') {
    const prototype = await request.get('/docs/referensi/Prototipe-V1.html');
    expect(prototype.status()).toBe(404);
  }
  const swagger = await request.get('/api/docs-json');
  expect(swagger.status()).toBe(info.project.name === 'dev' ? 200 : 404);
});
