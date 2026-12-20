const request = require('supertest');
const app = require('../src/app');

exports.registerUser = async (overrides = {}) => {
  const body = { name: 'Test User', email: 'test@example.com', password: 'Password123', ...overrides };
  const res = await request(app).post('/api/auth/register').send(body);
  return { token: res.body.token, user: res.body.user, res };
};
exports.authed = (token) => ({ Authorization: `Bearer ${token}` });
exports.validMonitor = (overrides = {}) => ({ name: 'My Site', url: 'https://example.com', intervalMinutes: 1, expectedStatus: 200, ...overrides });
