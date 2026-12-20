// Fills the database with a demo account and 24h of history so the dashboard looks alive.
// Usage: npm run seed   (login: demo@uptimewatch.dev / Demo@1234)
require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Monitor = require('./models/Monitor');
const CheckResult = require('./models/CheckResult');
const Incident = require('./models/Incident');

const SITES = [
  { name: 'Company Website', url: 'https://example.com', expectedStatus: 200, flaky: 0.01 },
  { name: 'Public API', url: 'https://httpbin.org/status/200', expectedStatus: 200, flaky: 0.04 },
  { name: 'Docs Portal', url: 'https://www.iana.org', expectedStatus: 200, flaky: 0 },
  { name: 'Legacy Checkout (demo outage)', url: 'https://httpbin.org/status/500', expectedStatus: 200, flaky: 1 },
];

(async () => {
  await connectDB();
  await User.deleteOne({ email: 'demo@uptimewatch.dev' });
  const user = await User.create({ name: 'Demo User', email: 'demo@uptimewatch.dev', passwordHash: await bcrypt.hash('Demo@1234', 10) });
  const now = Date.now();

  for (const site of SITES) {
    const monitor = await Monitor.create({ user: user._id, name: site.name, url: site.url, intervalMinutes: 5, expectedStatus: site.expectedStatus });
    const checks = [];
    for (let i = 288; i >= 0; i--) {
      const isUp = Math.random() >= site.flaky;
      checks.push({
        monitor: monitor._id, user: user._id, isUp,
        statusCode: isUp ? 200 : 500,
        responseTimeMs: isUp ? 90 + Math.round(Math.random() * 140) : null,
        error: isUp ? null : `Expected ${site.expectedStatus} but received 500`,
        checkedAt: new Date(now - i * 5 * 60000),
      });
    }
    await CheckResult.insertMany(checks);
    const last = checks[checks.length - 1];
    await Monitor.updateOne({ _id: monitor._id }, { lastCheckedAt: last.checkedAt, lastStatus: last.isUp ? 'up' : 'down', lastResponseTimeMs: last.responseTimeMs });

    if (site.flaky === 1) {
      await Incident.create({ monitor: monitor._id, user: user._id, startedAt: new Date(now - 24 * 3600 * 1000), reason: 'Expected 200 but received 500' });
    } else if (site.flaky > 0) {
      await Incident.create({ monitor: monitor._id, user: user._id, status: 'resolved', startedAt: new Date(now - 6 * 3600 * 1000), resolvedAt: new Date(now - 6 * 3600 * 1000 + 12 * 60000), durationSeconds: 720, reason: 'Request timed out' });
    }
  }
  console.log('Seeded. Login with demo@uptimewatch.dev / Demo@1234');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
