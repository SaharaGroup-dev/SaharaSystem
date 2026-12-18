import { expect, test } from '@playwright/test';

test('halaman status memeriksa endpoint API pada lebar 360 px', async ({ page, request }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const health = await request.get('/api/health');
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: 'ok' });
  await page.goto('/status');
  await expect(page.getByRole('heading', { name: 'Status koneksi API' })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('API terhubung.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test('tampilkan kegagalan API dan izinkan pemeriksaan ulang dengan keyboard', async ({ page }) => {
  await page.route('**/api/health', (route) => route.fulfill({ status: 503 }));
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('API tidak dapat dihubungi');
  await page.unroute('**/api/health');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Periksa lagi' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toHaveText('API terhubung.');
});

test('rute API yang tidak tersedia dan berkas prototipe mengembalikan 404', async ({ request }, info) => {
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
