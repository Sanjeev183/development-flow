const env = require('../config/env');
const { scanAndRecordBreaches } = require('../services/slaService');

let timer = null;
let running = false;

async function tick() {
  if (running) return;
  running = true;
  try {
    const result = await scanAndRecordBreaches();
    if (result.recorded > 0 && env.nodeEnv !== 'test') {
      console.log(
        `SLA monitor: scanned ${result.scanned}, recorded ${result.recorded} breach(es)`
      );
    }
  } catch (err) {
    console.error('SLA monitor failed:', err.message);
  } finally {
    running = false;
  }
}

/**
 * Lightweight interval scheduler — no external cron dependency.
 * Safe to call once from server startup. No-ops if already started.
 */
function startSlaMonitor(intervalMs = env.slaScanIntervalMs) {
  if (timer) return timer;
  // Run once shortly after boot, then on the interval.
  tick();
  timer = setInterval(tick, intervalMs);
  if (typeof timer.unref === 'function') {
    // Allow clean Jest/process exit when tests import this module accidentally.
    timer.unref();
  }
  return timer;
}

function stopSlaMonitor() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  running = false;
}

function isSlaMonitorRunning() {
  return Boolean(timer);
}

module.exports = {
  startSlaMonitor,
  stopSlaMonitor,
  isSlaMonitorRunning,
  tick,
};
