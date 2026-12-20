const router = require('express').Router();
const crypto = require('crypto');
const { runDueChecks } = require('../services/checker');
const ApiError = require('../utils/ApiError');

const safeEqual = (a, b) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// Called by an external scheduler (cron-job.org, UptimeRobot, Vercel Cron) when the API runs
// serverless and node-cron cannot keep a timer alive. Protected by a shared secret.
async function run(req, res) {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new ApiError(503, 'CRON_SECRET is not configured');
  const bearer = (req.headers.authorization || '').replace(/^Bearer /, '');
  const provided = String(bearer || req.query.key || '');
  if (!safeEqual(provided, secret)) throw new ApiError(401, 'Invalid cron secret');
  const checked = await runDueChecks();
  res.json({ checked });
}

router.get('/run', run);
router.post('/run', run);

module.exports = router;
