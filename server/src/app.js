const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Behind Vercel/Render the real client IP is in X-Forwarded-For; needed for correct rate limiting
app.set('trust proxy', 1);

app.use(helmet());
// Allow the configured client URL, plus any localhost port while developing (Vite may pick 5174, 5175...)
app.use(
  cors({
    origin: (origin, cb) => {
      const isDevLocalhost = process.env.NODE_ENV !== 'production' && /^http:\/\/localhost:\d+$/.test(origin || '');
      cb(null, !origin || origin === process.env.CLIENT_URL || isDevLocalhost);
    },
  })
);
app.use(express.json({ limit: '10kb' }));

if (process.env.NODE_ENV !== 'test') {
  app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false }));
}

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/monitors', require('./routes/monitor.routes'));
app.use('/api/incidents', require('./routes/incident.routes'));
app.use('/api/dashboard', require('./routes/dashboard.routes'));
app.use('/api/cron', require('./routes/cron.routes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
