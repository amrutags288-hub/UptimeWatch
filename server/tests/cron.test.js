const request = require('supertest');
const app = require('../src/app');
const db = require('./db');

beforeAll(db.connect);
afterAll(db.disconnect);

describe('Cron endpoint', () => {
  afterEach(() => { delete process.env.CRON_SECRET; });

  test('is disabled (503) when CRON_SECRET is not set', async () => {
    expect((await request(app).get('/api/cron/run')).status).toBe(503);
  });

  test('rejects a missing or wrong secret with 401', async () => {
    process.env.CRON_SECRET = 'right-secret';
    expect((await request(app).get('/api/cron/run')).status).toBe(401);
    expect((await request(app).get('/api/cron/run?key=wrong')).status).toBe(401);
    expect((await request(app).post('/api/cron/run').set('Authorization', 'Bearer wrong')).status).toBe(401);
  });

  test('runs due checks with the secret in the query string or a Bearer header', async () => {
    process.env.CRON_SECRET = 'right-secret';
    const viaQuery = await request(app).get('/api/cron/run?key=right-secret');
    expect(viaQuery.status).toBe(200);
    expect(viaQuery.body).toEqual({ checked: 0 });
    const viaHeader = await request(app).post('/api/cron/run').set('Authorization', 'Bearer right-secret');
    expect(viaHeader.status).toBe(200);
  });
});
