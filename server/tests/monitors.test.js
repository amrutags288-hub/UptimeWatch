const request = require('supertest');
const app = require('../src/app');
const db = require('./db');
const { registerUser, authed, validMonitor } = require('./helpers');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.disconnect);

describe('Monitor API', () => {
  test('creates, lists, updates and deletes a monitor', async () => {
    const { token } = await registerUser();
    const created = await request(app).post('/api/monitors').set(authed(token)).send(validMonitor());
    expect(created.status).toBe(201);
    expect(created.body.lastStatus).toBe('pending');

    const list = await request(app).get('/api/monitors').set(authed(token));
    expect(list.body.data).toHaveLength(1);

    const updated = await request(app).put(`/api/monitors/${created.body._id}`).set(authed(token)).send({ name: 'Renamed', isActive: false });
    expect(updated.status).toBe(200);
    expect(updated.body.name).toBe('Renamed');
    expect(updated.body.isActive).toBe(false);

    const del = await request(app).delete(`/api/monitors/${created.body._id}`).set(authed(token));
    expect(del.status).toBe(204);
    expect((await request(app).get(`/api/monitors/${created.body._id}`).set(authed(token))).status).toBe(404);
  });

  test('validates input', async () => {
    const { token } = await registerUser();
    const bad = [
      { ...validMonitor(), url: 'not-a-url' },
      { ...validMonitor(), url: 'ftp://example.com' },
      { ...validMonitor(), intervalMinutes: 2 },
      { ...validMonitor(), expectedStatus: 999 },
      { ...validMonitor(), name: '' },
    ];
    for (const body of bad) {
      const res = await request(app).post('/api/monitors').set(authed(token)).send(body);
      expect(res.status).toBe(400);
    }
  });

  test('returns 400 for a malformed id', async () => {
    const { token } = await registerUser();
    expect((await request(app).get('/api/monitors/123').set(authed(token))).status).toBe(400);
  });

  test("users cannot see or change each other's monitors", async () => {
    const a = await registerUser({ email: 'a@example.com' });
    const b = await registerUser({ email: 'b@example.com' });
    const m = await request(app).post('/api/monitors').set(authed(a.token)).send(validMonitor());

    expect((await request(app).get(`/api/monitors/${m.body._id}`).set(authed(b.token))).status).toBe(404);
    expect((await request(app).delete(`/api/monitors/${m.body._id}`).set(authed(b.token))).status).toBe(404);
    expect((await request(app).get('/api/monitors').set(authed(b.token))).body.data).toHaveLength(0);
  });

  test('enforces the 10 monitor limit', async () => {
    const { token } = await registerUser();
    for (let i = 0; i < 10; i++) {
      await request(app).post('/api/monitors').set(authed(token)).send(validMonitor({ name: `Site ${i}` }));
    }
    const res = await request(app).post('/api/monitors').set(authed(token)).send(validMonitor());
    expect(res.status).toBe(400);
  });

  test('blocks private URLs when the SSRF guard is on', async () => {
    const { token } = await registerUser();
    process.env.ALLOW_PRIVATE_URLS = 'false';
    try {
      const res = await request(app).post('/api/monitors').set(authed(token)).send(validMonitor({ url: 'http://127.0.0.1:8080' }));
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/private or internal/);
    } finally {
      process.env.ALLOW_PRIVATE_URLS = 'true';
    }
  });
});
