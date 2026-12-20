const axios = require('axios');
const Monitor = require('../models/Monitor');
const CheckResult = require('../models/CheckResult');
const Incident = require('../models/Incident');
const { assertPublicUrl } = require('../utils/urlGuard');

const TIMEOUT_MS = 10000;

// Sends one HTTP request and describes the outcome. Never throws.
async function performRequest(monitor) {
  const started = Date.now();
  try {
    await assertPublicUrl(monitor.url); // re-checked on every request (DNS can change)
    const res = await axios.get(monitor.url, {
      timeout: TIMEOUT_MS,
      maxRedirects: 3,
      maxContentLength: 1024 * 1024,
      validateStatus: () => true, // we decide what counts as "up"
      headers: { 'User-Agent': 'UptimeWatch/1.0' },
    });
    const isUp = res.status === monitor.expectedStatus;
    return {
      statusCode: res.status,
      responseTimeMs: Date.now() - started,
      isUp,
      error: isUp ? null : `Expected ${monitor.expectedStatus} but received ${res.status}`,
    };
  } catch (err) {
    const timedOut = err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT';
    return {
      statusCode: null,
      responseTimeMs: null,
      isUp: false,
      error: timedOut ? 'Request timed out' : err.message,
    };
  }
}

async function openIncident(monitor, reason, now) {
  try {
    await Incident.create({ monitor: monitor._id, user: monitor.user, startedAt: now, reason });
  } catch (err) {
    if (err.code !== 11000) throw err; // 11000 = an incident is already open, which is fine
  }
}

async function resolveOpenIncident(monitorId, now = new Date()) {
  const incident = await Incident.findOne({ monitor: monitorId, status: 'open' });
  if (!incident) return null;
  incident.status = 'resolved';
  incident.resolvedAt = now;
  incident.durationSeconds = Math.max(0, Math.round((now - incident.startedAt) / 1000));
  await incident.save();
  return incident;
}

async function recordResult(monitor, result) {
  const now = new Date();
  await CheckResult.create({ monitor: monitor._id, user: monitor.user, ...result, checkedAt: now });
  await Monitor.updateOne(
    { _id: monitor._id },
    { lastCheckedAt: now, lastStatus: result.isUp ? 'up' : 'down', lastResponseTimeMs: result.responseTimeMs }
  );
  if (result.isUp) await resolveOpenIncident(monitor._id, now);
  else await openIncident(monitor, result.error, now);
}

async function checkMonitor(monitor) {
  const result = await performRequest(monitor);
  await recordResult(monitor, result);
  return result;
}

// Called every minute by the scheduler: checks only monitors whose interval has elapsed.
async function runDueChecks(now = new Date()) {
  const monitors = await Monitor.find({ isActive: true });
  const due = monitors.filter(
    (m) => !m.lastCheckedAt || now - m.lastCheckedAt >= m.intervalMinutes * 60000 - 5000 // 5s cron jitter
  );
  await Promise.allSettled(due.map((m) => checkMonitor(m)));
  return due.length;
}

module.exports = { checkMonitor, runDueChecks, resolveOpenIncident, performRequest };
