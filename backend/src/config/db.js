const mongoose = require('mongoose');
const env = require('./env');

/**
 * Connect to MongoDB using MONGODB_URI (Atlas in development/production).
 * Tests override MONGODB_URI with mongodb-memory-server before calling this.
 */
async function connectDB() {
  if (!env.mongoUri) {
    throw new Error(
      'MONGODB_URI is not set. Copy backend/.env.example to backend/.env and add your Atlas connection string.'
    );
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongoUri);
  console.log(`MongoDB connected (${env.nodeEnv})`);
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
