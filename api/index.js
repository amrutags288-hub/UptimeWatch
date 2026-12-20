// Vercel serverless entry point: wraps the same Express app used in local development.
// The node-cron scheduler is NOT started here (serverless functions do not stay alive);
// instead an external scheduler calls /api/cron/run every minute.
const app = require('../server/src/app');
const connectDB = require('../server/src/config/db');

module.exports = async (req, res) => {
  if (!req.url.startsWith('/api/health')) {
    try {
      await connectDB();
    } catch (err) {
      return res.status(500).json({
        message: 'Database connection failed. Check MONGO_URI and Atlas Network Access (0.0.0.0/0).',
        details: err.message,
      });
    }
  }
  return app(req, res);
};
