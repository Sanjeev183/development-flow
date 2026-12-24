const fs = require('fs');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

let mongoServer;

beforeAll(async () => {
  // Prefer a locally extracted binary when downloads are blocked by a proxy.
  const localMongod = path.join(
    __dirname,
    '../.mongo-binaries/mongodb-macos-aarch64-8.0.4/bin/mongod'
  );
  const downloadDir = path.join(__dirname, '../.mongo-binaries');
  process.env.MONGOMS_DOWNLOAD_DIR = downloadDir;

  const binary = fs.existsSync(localMongod)
    ? { version: '8.0.4', systemBinary: localMongod }
    : { version: '8.0.4', downloadDir };

  // Avoid /tmp unix sockets which are blocked in some sandboxed environments.
  mongoServer = await MongoMemoryServer.create({
    binary,
    instance: {
      args: ['--nounixsocket'],
    },
  });
  const uri = mongoServer.getUri();
  process.env.NODE_ENV = 'test';
  process.env.MONGODB_URI = uri;
  process.env.JWT_SECRET = 'test-jwt-secret-Development Flow';
  process.env.JWT_EXPIRES_IN = '1h';
  process.env.CLIENT_URL = 'http://localhost:5173';

  await mongoose.connect(uri);
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});
