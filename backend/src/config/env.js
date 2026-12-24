const dotenv = require('dotenv');
const path = require('path');

// Load .env for non-test environments. Tests inject their own config via Jest setupFiles.
if (process.env.NODE_ENV !== 'test') {
  dotenv.config({ path: path.join(__dirname, '../../.env') });
}

if (!process.env.JWT_SECRET || !String(process.env.JWT_SECRET).trim()) {
  throw new Error(
    'Configuration error: JWT_SECRET is required. Copy backend/.env.example to backend/.env and set a long random JWT_SECRET before starting the API or running seed.'
  );
}

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  seedReset: process.env.SEED_RESET === 'true',
  // How often the background SLA scanner runs (ms). Override with SLA_SCAN_INTERVAL_MS.
  slaScanIntervalMs: Number(process.env.SLA_SCAN_INTERVAL_MS) || 60_000,
};

module.exports = env;
