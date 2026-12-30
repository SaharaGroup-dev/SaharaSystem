const { randomBytes, randomInt } = require('node:crypto');
const { mkdtemp, readdir, readFile, unlink, rmdir } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const request = require('supertest');
const sharp = require('sharp');
const { createApp } = require('../dist/app');
const { profile } = require('../dist/auth/access');
const { AuthStore } = require('../dist/auth/auth-store');
const { digest, hashPassword } = require('../dist/auth/security');

const origin = 'http://127.0.0.1:5173';
const credentials = 'Hujan-kemarau-39-bukti';
const database = process.env.AUTH_TEST_DATABASE_URL;
const integration = database ? describe : describe.skip;
const suffix = () => randomBytes(5).toString('hex');
const phone = () => `+622${randomInt(10_000_000, 99_999_999)}`;
const tokenFrom = (message) => new URL(message.trim().split(/\s+/).at(-1)).hash.slice(1);

integration('Authentication dengan MariaDB terisolasi', () => {
  let app;
  let store;
  let client;
  let admin;
  let mail;
  const savedEnv = {};

  function configure(key, value) {
    savedEnv[key] = process.env[key];
    process.env[key] = value;
  }

  function post(path, data, agent = client) {
    return agent.post(`/api${path}`).set('Origin', origin).set('X-Sahara-Request', '1').send(data);
  }

  async function fixture(role = 'AGEN', email) {
    const account = await store.db.account.create({
      data: {
        name: `Fiktif ${suffix()}`, username: `uji.${suffix()}`, phone: phone(), status: 'ACTIVE',
        email, emailVerifiedAt: email ? new Date() : undefined,
        passwordHash: await hashPassword(credentials),
        roles: { create: { role, effectiveAt: new Date() } },
        permissions: { create: { permission: 'DEMO_OPERATION', granted: true, effectiveAt: new Date() } },
      },
    });
    return account;
  }

  async function login(identifier, password = credentials) {
    const agent = request.agent(app.getHttpServer());
    await post('/auth/login', { identifier, password }, agent).expect(200);
    return agent;
  }

  async function message(to, subject) {
    const candidates = await Promise.all((await readdir(mail)).map(async (file) => JSON.parse(await readFile(join(mail, file), 'utf8'))));
    return candidates.filter((item) => item.to === to && item.subject === subject)
      .sort((a, b) => Date.parse(b.expiresAt) - Date.parse(a.expiresAt))[0];
  }

  async function sendAndConfirm(agent, email, action, fields = {}, confirmation = {}) {
    const issued = await post('/account/email/code', { action, ...fields }, agent).expect(202);
    const { code } = await message(email, action);
    return post('/account/email/confirm', { action, challengeId: issued.body.challengeId, code, ...confirmation }, agent);
  }

  beforeAll(async () => {
    const url = new URL(database);
    if (url.hostname !== '127.0.0.1' || !/^\/ara_v11_auth_\d+$/.test(url.pathname) || url.port !== '13306' || url.username === 'root') {
      throw new Error('Gunakan database uji lokal terpisah ara_v11_auth_<id>.');
    }
    mail = await mkdtemp(join(tmpdir(), 'sahara-api-test-'));
    configure('DATABASE_URL', database);
    configure('AUTH_DEMO', '1');
    configure('AUTH_CODE_SECRET', randomBytes(32).toString('hex'));
    configure('AUTH_PUBLIC_ORIGIN', origin);
    configure('AUTH_MAIL_DIR', mail);
    store = new AuthStore();
    app = await createApp({ quiet: true });
    await app.init();
    client = request(app.getHttpServer());
    admin = await login((await fixture('ADMIN_PUSAT')).username);
  }, 20_000);

  afterAll(async () => {
    await app?.close();
    await store?.onModuleDestroy();
    if (mail) {
      for (const file of await readdir(mail)) await unlink(join(mail, file));
      await rmdir(mail);
    }
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  test('AC-01/02. Admin, pengenal unik, pratinjau aman, dan klaim atomik', async () => {
    await post('/admin/accounts', {}).expect(401);
    await client.post('/api/auth/login').send({ identifier: 'invalid', password: 'invalid' }).expect(403);
    await post('/admin/accounts', { name: 'Fiktif', role: 'AGEN' }, admin).expect(400);
    const name = `Nama Sama ${suffix()}`;
    const number = phone();
    const [first, second] = await Promise.all([
      post('/admin/accounts', { name, phone: number, role: 'AGEN' }, admin).expect(201),
      post('/admin/accounts', { name, phone: phone(), role: 'AGEN' }, admin).expect(201),
    ]);
    expect(first.body.username).not.toBe(second.body.username);
    await post('/admin/accounts', { name, phone: `0${number.slice(3)}`, role: 'AGEN' }, admin).expect(409);
    const account = first.body.id;
    await post(`/admin/accounts/${account}/initial-link`, {}, admin).expect(409);
    await post(`/admin/accounts/${account}/status`, { status: 'ACTIVE', reason: 'OPERASIONAL' }, admin).expect(200);
    const original = tokenFrom((await post(`/admin/accounts/${account}/initial-link`, {}, admin).expect(200)).body.message);
    const active = tokenFrom((await post(`/admin/accounts/${account}/initial-link`, {}, admin).expect(200)).body.message);
    await post('/auth/initial-password/claim', { token: original }).expect(400);
    await client.get('/api/auth/initial-password/claim').expect(404);
    const claims = await Promise.all([
      post('/auth/initial-password/claim', { token: active }),
      post('/auth/initial-password/claim', { token: active }),
    ]);
    expect(claims.map(({ status }) => status).sort()).toEqual([200, 400]);
    const issued = claims.find(({ status }) => status === 200).body;
    await store.db.challenge.update({ where: { digest: digest(active) }, data: { expiresAt: new Date(0) } });
    const member = await login(number, issued.password);
    const view = await member.get('/api/auth/session').expect(200);
    expect(view.body).toMatchObject({ id: account, initialPassword: true });
    await post('/admin/accounts', {}, member).expect(403);
    await post(`/admin/accounts/${account}/initial-link`, {}, admin).expect(409);
    await post(`/admin/accounts/${second.body.id}/status`, { status: 'ACTIVE', reason: 'OPERASIONAL' }, admin).expect(200);
    const expiring = tokenFrom((await post(`/admin/accounts/${second.body.id}/initial-link`, {}, admin).expect(200)).body.message);
    await store.db.challenge.update({ where: { digest: digest(expiring) }, data: { expiresAt: new Date(0) } });
    await post('/auth/initial-password/claim', { token: expiring }).expect(400);
  }, 20_000);

  test('AC-03/05/11. Multi-sesi, syarat foto lima role, dan pencabutan akses', async () => {
    const accounts = await Promise.all(['KEPALA_CABANG', 'LEADER', 'AGEN', 'SUPPLIER', 'ADMIN_PUSAT'].map((role) => fixture(role)));
    for (const [index, account] of accounts.entries()) {
      const member = await login(account.username);
      await post(`/account/demo-operation/${account.id}`, {}, member).expect(index < 3 ? 403 : 200);
      await post(`/account/demo-operation/${accounts[(index + 1) % accounts.length].id}`, {}, member).expect(403);
    }
    const account = accounts[2];
    const first = await login(account.username);
    const second = await login(account.phone);
    const image = await sharp({ create: { width: 32, height: 24, channels: 3, background: '#225e46' } }).png().toBuffer();
    await first.post('/api/account/photo').set('Origin', origin).set('X-Sahara-Request', '1')
      .attach('photo', Buffer.from('file rusak'), { filename: 'tes.png', contentType: 'image/png' }).expect(400);
    await first.post('/api/account/photo').set('Origin', origin).set('X-Sahara-Request', '1')
      .attach('photo', image, { filename: 'tes.png', contentType: 'image/png' }).expect(200);
    await first.get('/api/account/photo').expect('Content-Type', /image\/jpeg/).expect(200);
    await post(`/account/demo-operation/${account.id}`, {}, second).expect(200);
    await post('/auth/logout', {}, first).expect(204);
    await first.get('/api/auth/session').expect(401);
    await second.get('/api/auth/session').expect(200);
    await post(`/admin/accounts/${account.id}/status`, { status: 'INACTIVE', reason: 'OPERASIONAL' }, admin).expect(200);
    await second.get('/api/auth/session').expect(401);
    await post('/auth/login', { identifier: account.username, password: credentials }).expect(401);
    await post(`/admin/accounts/${account.id}/status`, { status: 'ACTIVE', reason: 'OPERASIONAL' }, admin).expect(200);
    await second.get('/api/auth/session').expect(401);
    await login(account.username);
  }, 30_000);

  test('AC-06/07. Email unik, kode sekali pakai, perubahan pengenal dan password', async () => {
    const account = await fixture();
    await store.db.account.update({ where: { id: account.id }, data: { initialPassword: true } });
    const user = await login(account.username);
    const email = `${suffix()}@sahara.test`;
    await post('/account/email/code', { action: 'CHANGE_PASSWORD' }, user).expect(409);
    const challenge = await post('/account/email/code', { action: 'VERIFY_EMAIL', value: email }, user).expect(202);
    const { code } = await message(email, 'VERIFY_EMAIL');
    const details = { action: 'VERIFY_EMAIL', challengeId: challenge.body.challengeId, code };
    await post('/account/email/confirm', { ...details, code: `${(Number(code[0]) + 1) % 10}${code.slice(1)}` }, user).expect(400);
    await post('/account/email/confirm', details, user).expect(200);
    await post('/account/email/confirm', details, user).expect(400);
    const rival = await login((await fixture()).username);
    await sendAndConfirm(rival, email, 'VERIFY_EMAIL', { value: email }).then((result) => expect(result.status).toBe(409));
    const name = `login.${suffix()}`;
    const number = phone();
    await sendAndConfirm(user, email, 'CHANGE_USERNAME', { value: name }).then((result) => expect(result.body.user.id).toBe(account.id));
    await sendAndConfirm(user, email, 'CHANGE_PHONE', { value: number }).then((result) => expect(result.body.user.id).toBe(account.id));
    const password = 'Awan-baru-942-sintetis';
    await sendAndConfirm(user, email, 'CHANGE_PASSWORD', {}, { password }).then((result) => expect(result.body.sessionEnded).toBe(true));
    await user.get('/api/auth/session').expect(401);
    await post('/auth/login', { identifier: account.username, password }).expect(401);
    await post('/auth/login', { identifier: account.phone, password }).expect(401);
    await post('/auth/login', { identifier: name, password: credentials }).expect(401);
    const after = await login(name, password);
    expect((await after.get('/api/auth/session').expect(200)).body.initialPassword).toBe(false);
    await login(number, password);
    const expired = await post('/account/email/code', { action: 'CHANGE_PHONE', value: phone() }, after).expect(202);
    await store.db.challenge.update({ where: { id: expired.body.challengeId }, data: { expiresAt: new Date(0) } });
    await post('/account/email/confirm', { action: 'CHANGE_PHONE', challengeId: expired.body.challengeId,
      code: (await message(email, 'CHANGE_PHONE')).code }, after).expect(400);
  }, 30_000);

  test('AC-08/09/12. Reset email, pemulihan manual fiktif, dan audit tanpa rahasia', async () => {
    const email = `${suffix()}@sahara.test`;
    const account = await fixture('AGEN', email);
    const other = await fixture();
    const previous = await login(other.username);
    const found = await post('/auth/recovery', { identifier: account.username }).expect(202);
    const absent = await post('/auth/recovery', { identifier: `absent.${suffix()}` }).expect(202);
    expect(found.body.message).toBe(absent.body.message);
    const reset = new URL((await message(email, 'EMAIL_RESET')).url).hash.slice(1);
    const newPassword = 'Pemulihan-fiktif-58-lokal';
    await post('/auth/recovery/reset', { token: reset, password: newPassword }).expect(200);
    await post('/auth/recovery/reset', { token: reset, password: newPassword }).expect(400);
    await login(account.username, newPassword);
    const tryHelp = await post('/auth/recovery', { identifier: other.username }).expect(202);
    const visible = await post('/auth/recovery/help', { token: tryHelp.body.token }).expect(202);
    const hidden = await post('/auth/recovery/help', { token: absent.body.token }).expect(202);
    expect(visible.body).toEqual(hidden.body);
    const queue = await admin.get('/api/admin/recovery').expect(200);
    const pending = queue.body.find((item) => item.account.username === other.username);
    const path = `/admin/recovery/${pending.id}/review`;
    await post(path, { scenario: 'ARSIP_FIKTIF_COCOK', destination: 'CONFIRMED' }, previous).expect(403);
    expect((await post(path, { scenario: 'BUKTI_TIDAK_CUKUP', destination: 'PENDING' }, admin).expect(200)).body.status).toBe('PENDING');
    await previous.get('/api/auth/session').expect(200);
    const approved = await post(path, { scenario: 'ARSIP_FIKTIF_COCOK', destination: 'CONFIRMED' }, admin).expect(200);
    await previous.get('/api/auth/session').expect(401);
    await post('/auth/login', { identifier: other.username, password: credentials }).expect(401);
    const old = tokenFrom(approved.body.message);
    const fresh = tokenFrom((await post(path, { scenario: 'ARSIP_FIKTIF_COCOK', destination: 'CONFIRMED' }, admin).expect(200)).body.message);
    await post('/auth/recovery/reset', { token: old, password: newPassword }).expect(400);
    await post('/auth/recovery/reset', { token: fresh, password: newPassword }).expect(200);
    await login(other.username, newPassword);
    const history = await admin.get(`/api/admin/accounts/${other.id}/history`).expect(200);
    expect(history.body.events.map((item) => item.action)).toEqual(expect.arrayContaining(['RECOVERY_REVIEWED', 'RECOVERY_APPROVED', 'MANUAL_RESET_COMPLETED']));
    expect(JSON.stringify(history.body)).not.toContain(fresh);
    expect(JSON.stringify(history.body)).not.toContain(newPassword);
  }, 30_000);

  test('FD-05. Pembuatan serentak menyimpan satu akun untuk nomor yang sama', async () => {
    const number = phone();
    const name = `Fiktif ${suffix()}`;
    const results = await Promise.all([
      post('/admin/accounts', { name, phone: number, role: 'AGEN' }, admin),
      post('/admin/accounts', { name, phone: `0${number.slice(3)}`, role: 'AGEN' }, admin),
    ]);
    expect(results.map(({ status }) => status).sort()).toEqual([201, 409]);
    const created = results.find(({ status }) => status === 201);
    const stored = await store.db.account.findMany({ where: { phone: number }, select: { id: true, phone: true } });
    expect(stored).toEqual([{ id: created.body.id, phone: number }]);
  }, 20_000);

  test('FD-05. Penugasan serentak menyimpan satu role pada waktu efektif yang sama', async () => {
    const account = await fixture('SUPPLIER');
    const time = new Date(Date.now() + 60_000);
    const results = await Promise.all(['KEPALA_CABANG', 'LEADER'].map((role) =>
      post(`/admin/accounts/${account.id}/role`, { role, effectiveAt: time.toISOString(), reason: 'PENUGASAN' }, admin),
    ));
    expect(results.map(({ status }) => status).sort()).toEqual([200, 409]);
    const assigned = results.find(({ status }) => status === 200);
    const history = await admin.get(`/api/admin/accounts/${account.id}/history`).expect(200);
    expect(history.body.roles.map(({ role }) => role)).toEqual([assigned.body.role, 'SUPPLIER']);
    expect(history.body.events.filter(({ action }) => action === 'ROLE_ASSIGNED')).toHaveLength(1);
    expect(await profile(store.db, account, new Date(+time - 1))).toMatchObject({ id: account.id, role: 'SUPPLIER' });
    expect(await profile(store.db, account, time)).toMatchObject({ id: account.id, role: assigned.body.role });
  }, 20_000);

  test('AC-10. Role efektif berikutnya, izin terpisah, dan audit perubahan', async () => {
    const account = await fixture('SUPPLIER');
    const user = await login(account.username);
    const time = new Date(Date.now() + 1250);
    await post(`/admin/accounts/${account.id}/role`, { role: 'KEPALA_CABANG', effectiveAt: time.toISOString(), reason: 'PENUGASAN' }, admin).expect(200);
    expect((await user.get('/api/auth/session').expect(200)).body.role).toBe('SUPPLIER');
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, +time - Date.now() + 25)));
    const updated = (await user.get('/api/auth/session').expect(200)).body;
    expect(updated).toMatchObject({ id: account.id, role: 'KEPALA_CABANG', profileComplete: false });
    await post(`/admin/accounts/${account.id}/permission`, {
      permission: 'BRANCH_SALES', change: 'GRANT', reason: 'OPERASIONAL',
    }, admin).expect(403);
    await post(`/admin/accounts/${account.id}/permission`, {
      permission: 'DEMO_OPERATION', change: 'REVOKE', reason: 'OPERASIONAL',
    }, admin).expect(200);
    expect((await user.get('/api/auth/session').expect(200)).body.permissions).toEqual([]);
    const history = (await admin.get(`/api/admin/accounts/${account.id}/history`).expect(200)).body;
    expect(history.roles.map((item) => item.role)).toEqual(['KEPALA_CABANG', 'SUPPLIER']);
    expect(history.events.map((item) => item.action)).toEqual(expect.arrayContaining(['PERMISSION_REVOKE', 'ROLE_ASSIGNED']));
  }, 20_000);
});
