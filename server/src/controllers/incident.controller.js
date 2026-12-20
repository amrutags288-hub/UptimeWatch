const Incident = require('../models/Incident');

exports.list = async (req, res) => {
  const { status, monitor, from, to } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const filter = { user: req.user._id };
  if (status) filter.status = status;
  if (monitor) filter.monitor = monitor;
  if (from || to) {
    filter.startedAt = {};
    if (from) filter.startedAt.$gte = new Date(from);
    if (to) filter.startedAt.$lte = new Date(new Date(to).getTime() + 24 * 3600 * 1000 - 1);
  }
  const [data, total] = await Promise.all([
    Incident.find(filter).sort('-startedAt').skip((page - 1) * limit).limit(limit).populate('monitor', 'name url').lean(),
    Incident.countDocuments(filter),
  ]);
  res.json({ data, page, limit, total, pages: Math.ceil(total / limit) });
};
