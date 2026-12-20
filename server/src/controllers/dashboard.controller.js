const Monitor = require('../models/Monitor');
const CheckResult = require('../models/CheckResult');
const Incident = require('../models/Incident');
const { perMonitorStats, overallStats, hoursAgo } = require('../services/stats');

const STRIP_LENGTH = 30;

exports.summary = async (req, res) => {
  const userId = req.user._id;
  const monitors = await Monitor.find({ user: userId }).sort('name').lean();
  const [perMonitor, overall, openIncidents, recentIncidents, strips] = await Promise.all([
    perMonitorStats(userId, hoursAgo(24)),
    overallStats(userId, hoursAgo(24)),
    Incident.countDocuments({ user: userId, status: 'open' }),
    Incident.find({ user: userId }).sort('-startedAt').limit(5).populate('monitor', 'name url').lean(),
    // Last N results per monitor for the heartbeat strip
    Promise.all(
      monitors.map((m) =>
        CheckResult.find({ monitor: m._id }).sort('-checkedAt').limit(STRIP_LENGTH).select('isUp responseTimeMs checkedAt').lean()
      )
    ),
  ]);

  res.json({
    summary: {
      total: monitors.length,
      operational: monitors.filter((m) => m.isActive && m.lastStatus === 'up').length,
      down: monitors.filter((m) => m.isActive && m.lastStatus === 'down').length,
      paused: monitors.filter((m) => !m.isActive).length,
      openIncidents,
      uptime24h: overall.uptime,
      avgResponseMs24h: overall.avgResponseMs,
    },
    monitors: monitors.map((m, i) => ({
      ...m,
      uptime24h: perMonitor.get(String(m._id))?.uptime ?? null,
      recent: strips[i].reverse().map((c) => ({ isUp: c.isUp, ms: c.responseTimeMs, at: c.checkedAt })),
    })),
    recentIncidents,
  });
};
