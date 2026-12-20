const CheckResult = require('../models/CheckResult');

const pct = (up, total) => (total ? Math.round((up / total) * 10000) / 100 : null);
const round = (n) => (n == null ? null : Math.round(n));

// Per-monitor uptime % and average response time since a given date
async function perMonitorStats(userId, since) {
  const rows = await CheckResult.aggregate([
    { $match: { user: userId, checkedAt: { $gte: since } } },
    {
      $group: {
        _id: '$monitor',
        total: { $sum: 1 },
        up: { $sum: { $cond: ['$isUp', 1, 0] } },
        avgResponse: { $avg: '$responseTimeMs' },
      },
    },
  ]);
  return new Map(rows.map((r) => [String(r._id), { uptime: pct(r.up, r.total), avgResponseMs: round(r.avgResponse), checks: r.total }]));
}

async function overallStats(userId, since) {
  const [row] = await CheckResult.aggregate([
    { $match: { user: userId, checkedAt: { $gte: since } } },
    { $group: { _id: null, total: { $sum: 1 }, up: { $sum: { $cond: ['$isUp', 1, 0] } }, avgResponse: { $avg: '$responseTimeMs' } } },
  ]);
  return row ? { uptime: pct(row.up, row.total), avgResponseMs: round(row.avgResponse) } : { uptime: null, avgResponseMs: null };
}

const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000);

module.exports = { perMonitorStats, overallStats, hoursAgo, pct };
