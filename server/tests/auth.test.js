const request = require('supertest');
const app = require('../src/app');
const db = require('./db');
const { registerUser, authed } = require('./helpers');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.disconnect);

describe('Auth API', () => {
  test('registers a user and returns a token (password is never returned)', async () => {
    const { res } = await registerUser();
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('test@example.com');
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|Password123/);
  });

  test('rejects invalid input with field-level errors', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: '', email: 'nope', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.details.map((d) => d.field).sort()).toEqual(['email', 'name', 'password']);
  });

  test('rejects a duplicate email with 409', async () => {
    await registerUser();
    const { res } = await registerUser();
    expect(res.status).toBe(409);
  });

  test('logs in with correct credentials', async () => {
    await registerUser();
    const res = await request(app).post('/api/auth/login').send({ email: 'test@example.com', password: 'Password123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('uses the same 401 message for wrong password and unknown email', async () => {
    await registerUser();
    const wrongPw = await request(app).post('/api/auth/login').send({ email: 'test@example.com', password: 'WrongPass1' });
    const unknown = await request(app).post('/api/auth/login').send({ email: 'who@example.com', password: 'Password123' });
    expect(wrongPw.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrongPw.body.message).toBe(unknown.body.message);
  });

  test('protects /me: 401 without a token, 200 with one', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set('Authorization', 'Bearer garbage')).status).toBe(401);
    const { token } = await registerUser();
    const res = await request(app).get('/api/auth/me').set(authed(token));
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Test User');
  });
});
