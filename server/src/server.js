require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { startScheduler } = require('./jobs/scheduler');

const PORT = process.env.PORT || 5000;

(async () => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set');
  await connectDB();
  startScheduler();
  app.listen(PORT, () => console.log(`API listening on port ${PORT}`));
})().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
