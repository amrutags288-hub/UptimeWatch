jest.mock('axios');
const axios = require('axios');
const request = require('supertest');
const app = require('../src/app');
const db = require('./db');
const Incident = require('../src/models/Incident');
const CheckResult = require('../src/models/CheckResult');
const Monitor = require('../src/models/Monitor');
const { checkMonitor, runDueChecks } = require('../src/services/checker');
const { registerUser, authed, validMonitor } = require('./helpers');

beforeAll(db.connect);
afterEach(async () => { await db.clear(); jest.resetAllMocks(); });
afterAll(db.disconnect);

async function setup() {
  const { token } = await registerUser();
  const res = await request(app).post('/api/monitors').set(authed(token)).send(validMonitor());
  return { token, monitor: await Monitor.findById(res.body._id) };
}

describe('Checker and incident logic', () => {
  test('a successful check is stored and marks the monitor up', async () => {
    const { monitor } = await setup();
    axios.get.mockResolvedValue({ status: 200 });
    const result = await checkMonitor(monitor);
    expect(result.isUp).toBe(true);
    expect(await CheckResult.countDocuments()).toBe(1);
    expect((await Monitor.findById(monitor._id)).lastStatus).toBe('up');
    expect(await Incident.countDocuments()).toBe(0);
  });

  test('an unexpected status code opens exactly ONE incident, even across repeated failures', async () => {
    const { monitor } = await setup();
    axios.get.mockResolvedValue({ status: 500 });
    await checkMonitor(monitor);
    await checkMonitor(monitor);
    await checkMonitor(monitor);
    const incidents = await Incident.find();
    expect(incidents).toHaveLength(1);
    expect(incidents[0].status).toBe('open');
    expect(incidents[0].reason).toMatch(/Expected 200 but received 500/);
  });

  test('concurrent failures still produce one incident (unique index)', async () => {
    const { monitor } = await setup();
    axios.get.mockResolvedValue({ status: 503 });
    await Promise.all([checkMonitor(monitor), checkMonitor(monitor), checkMonitor(monitor)]);
    expect(await Incident.countDocuments()).toBe(1);
  });

  test('recovery resolves the incident and records the downtime', async () => {
    const { monitor } = await setup();
    axios.get.mockResolvedValue({ status: 500 });
    await checkMonitor(monitor);
    await Incident.updateOne({}, { startedAt: new Date(Date.now() - 90 * 1000) }); // pretend it began 90s ago
    axios.get.mockResolvedValue({ status: 200 });
    await checkMonitor(monitor);
    const incident = await Incident.findOne();
    expect(incident.status).toBe('resolved');
    expect(incident.durationSeconds).toBeGreaterThanOrEqual(89);
    expect(incident.resolvedAt).toBeDefined();
  });

  test('a timeout counts as down and is described', async () => {
    const { monitor } = await setup();
    axios.get.mockRejectedValue(Object.assign(new Error('timeout of 10000ms exceeded'), { code: 'ECONNABORTED' }));
    const result = await checkMonitor(monitor);
    expect(result).toMatchObject({ isUp: false, statusCode: null, error: 'Request timed out' });
    expect((await Incident.findOne()).reason).toBe('Request timed out');
  });

  test('runDueChecks skips paused monitors and monitors checked recently', async () => {
    const { token } = await registerUser({ email: 'sched@example.com' });
    const make = (name) => request(app).post('/api/monitors').set(authed(token)).send(validMonitor({ name }));
    const due = (await make('due')).body;
    const recent = (await make('recent')).body;
    const paused = (await make('paused')).body;
    await Monitor.updateOne({ _id: recent._id }, { lastCheckedAt: new Date() });
    await Monitor.updateOne({ _id: paused._id }, { isActive: false });
    axios.get.mockResolvedValue({ status: 200 });

    expect(await runDueChecks()).toBe(1);
    expect(axios.get).toHaveBeenCalledTimes(1);
    expect((await Monitor.findById(due._id)).lastStatus).toBe('up');
  });

  test('pausing a monitor closes its open incident', async () => {
    const { token, monitor } = await setup();
    axios.get.mockResolvedValue({ status: 500 });
    await checkMonitor(monitor);
    await request(app).put(`/api/monitors/${monitor._id}`).set(authed(token)).send({ isActive: false });
    expect((await Incident.findOne()).status).toBe('resolved');
  });

  test('dashboard and incident endpoints reflect the data and support filters', async () => {
    const { token, monitor } = await setup();
    axios.get.mockResolvedValueOnce({ status: 200 }).mockResolvedValueOnce({ status: 500 });
    await checkMonitor(monitor);
    await checkMonitor(monitor);

    const dash = await request(app).get('/api/dashboard').set(authed(token));
    expect(dash.status).toBe(200);
    expect(dash.body.summary).toMatchObject({ total: 1, down: 1, operational: 0, openIncidents: 1, uptime24h: 50 });
    expect(dash.body.monitors[0].recent).toHaveLength(2);

    const open = await request(app).get('/api/incidents?status=open').set(authed(token));
    expect(open.body.total).toBe(1);
    expect((await request(app).get('/api/incidents?status=resolved').set(authed(token))).body.total).toBe(0);
    expect((await request(app).get('/api/incidents?status=bogus').set(authed(token))).status).toBe(400);

    const downChecks = await request(app).get(`/api/monitors/${monitor._id}/checks?status=down`).set(authed(token));
    expect(downChecks.body.total).toBe(1);
    expect(downChecks.body.data[0].isUp).toBe(false);
  });
});
