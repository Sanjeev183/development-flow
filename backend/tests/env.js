/**
 * Runs via Jest setupFiles before any app modules load.
 * Ensures required env vars exist for the test suite.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-Development Flow';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_URL = 'http://localhost:5173';
