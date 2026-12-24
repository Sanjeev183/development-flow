const app = require('./app');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const { startSlaMonitor } = require('./jobs/slaMonitor');

async function start() {
  try {
    await connectDB();
    app.listen(env.port, () => {
      console.log(`Development Flow API listening on port ${env.port} (${env.nodeEnv})`);
      startSlaMonitor(env.slaScanIntervalMs);
      console.log(`SLA monitor started (every ${env.slaScanIntervalMs}ms)`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
