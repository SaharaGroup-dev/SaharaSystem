const request = require('supertest');
const { createApp } = require('../dist/app');

let app;

beforeAll(async () => {
  app = await createApp({ swagger: true, quiet: true });
  await app.init();
});

afterAll(async () => {
  await app?.close();
});

test('health merespons tanpa data sensitif', async () => {
  await request(app.getHttpServer())
    .get('/api/health')
    .expect('Cache-Control', 'no-store')
    .expect(200, { status: 'ok' });
});

test('health hanya tersedia di prefiks API', async () => {
  await request(app.getHttpServer()).get('/health').expect(404);
});

test('OpenAPI lokal mendokumentasikan health', async () => {
  const response = await request(app.getHttpServer()).get('/api/docs-json').expect(200);
  expect(response.body.paths['/api/health'].get).toBeDefined();
});
