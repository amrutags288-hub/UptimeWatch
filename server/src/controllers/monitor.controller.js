const Monitor = require('../models/Monitor');
const CheckResult = require('../models/CheckResult');
const Incident = require('../models/Incident');
const ApiError = require('../utils/ApiError');
const { assertPublicUrl } = require('../utils/urlGuard');
const { checkMonitor, resolveOpenIncident } = require('../services/checker');
const { perMonitorStats, hoursAgo } = require('../services/stats');

const MAX_MONITORS_PER_USER = 10;
const FIELDS = ['name', 'url', 'intervalMinutes', 'expectedStatus', 'isActive'];
const pick = (obj) => Object.fromEntries(FIELDS.filter((f) => obj[f] !== undefined).map((f) => [f, obj[f]]));

async function findOwned(req) {
  const monitor = await Monitor.findOne({ _id: req.params.id, user: req.user._id });
  if (!monitor) throw new ApiError(404, 'Monitor not found');
  return monitor;
}

exports.list = async (req, res) => {
  const monitors = await Monitor.find({ user: req.user._id }).sort('-createdAt').lean();
  const stats = await perMonitorStats(req.user._id, hoursAgo(24));
  res.json({
    data: monitors.map((m) => ({ ...m, uptime24h: stats.get(String(m._id))?.uptime ?? null })),
    limit: MAX_MONITORS_PER_USER,
  });
};

exports.create = async (req, res) => {
  if ((await Monitor.countDocuments({ user: req.user._id })) >= MAX_MONITORS_PER_USER) {
    throw new ApiError(400, `You can monitor up to ${MAX_MONITORS_PER_USER} websites`);
  }
  const data = pick(req.body);
  await assertPublicUrl(data.url);
  const monitor = await Monitor.create({ ...data, user: req.user._id });
  res.status(201).json(monitor);
};

exports.getOne = async (req, res) => {
  const monitor = await findOwned(req);
  const [s24, s7d] = await Promise.all([
    perMonitorStats(req.user._id, hoursAgo(24)),
    perMonitorStats(req.user._id, hoursAgo(24 * 7)),
  ]);
  const id = String(monitor._id);
  res.json({
    ...monitor.toObject(),
    uptime24h: s24.get(id)?.uptime ?? null,
    uptime7d: s7d.get(id)?.uptime ?? null,
    avgResponseMs24h: s24.get(id)?.avgResponseMs ?? null,
  });
};

exports.update = async (req, res) => {
  const monitor = await findOwned(req);
  const data = pick(req.body);
  if (data.url && data.url !== monitor.url) await assertPublicUrl(data.url);
  monitor.set(data);
  await monitor.save();
  // Pausing ends any ongoing outage, otherwise it would stay "open" forever
  if (data.isActive === false) await resolveOpenIncident(monitor._id);
  res.json(monitor);
};

exports.remove = async (req, res) => {
  const monitor = await findOwned(req);
  await Promise.all([
    CheckResult.deleteMany({ monitor: monitor._id }),
    Incident.deleteMany({ monitor: monitor._id }),
    monitor.deleteOne(),
  ]);
  res.status(204).end();
};

exports.checkNow = async (req, res) => {
  const monitor = await findOwned(req);
  const result = await checkMonitor(monitor);
  res.json(result);
};

exports.checks = async (req, res) => {
  const monitor = await findOwned(req);
  const { status, from, to } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const filter = { monitor: monitor._id };
  if (status) filter.isUp = status === 'up';
  if (from || to) {
    filter.checkedAt = {};
    if (from) filter.checkedAt.$gte = new Date(from);
    if (to) filter.checkedAt.$lte = new Date(new Date(to).getTime() + 24 * 3600 * 1000 - 1); // end of that day
  }
  const [data, total] = await Promise.all([
    CheckResult.find(filter).sort('-checkedAt').skip((page - 1) * limit).limit(limit).lean(),
    CheckResult.countDocuments(filter),
  ]);
  res.json({ data, page, limit, total, pages: Math.ceil(total / limit) });
};
