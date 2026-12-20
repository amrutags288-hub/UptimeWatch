const cron = require('node-cron');
const { runDueChecks } = require('../services/checker');

let running = false; // stops two runs overlapping if one takes longer than a minute

function startScheduler() {
  const task = cron.schedule('* * * * *', async () => {
    if (running) return;
    running = true;
    try {
      const count = await runDueChecks();
      if (count) console.log(`[scheduler] checked ${count} monitor(s)`);
    } catch (err) {
      console.error('[scheduler] run failed:', err.message);
    } finally {
      running = false;
    }
  });
  console.log('Scheduler started (runs every minute)');
  return task;
}

module.exports = { startScheduler };
