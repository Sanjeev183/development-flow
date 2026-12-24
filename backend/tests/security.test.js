const { request, app } = require('./helpers');

describe('Auth security controls', () => {
  test('login and register routes remain available (rate limiter does not block normal use)', async () => {
    const register = await request(app).post('/api/auth/register').send({
      name: 'Rate Limit User',
      email: 'ratelimit@example.com',
      password: 'Password123!',
    });
    expect(register.status).toBe(201);

    const login = await request(app).post('/api/auth/login').send({
      email: 'ratelimit@example.com',
      password: 'Password123!',
    });
    expect(login.status).toBe(200);
    expect(login.body.data.token).toBeTruthy();
  });

  test('JWT_SECRET is required by env config module', () => {
    // tests/env.js sets JWT_SECRET before modules load; assert it is present.
    expect(process.env.JWT_SECRET).toBeTruthy();
    const env = require('../src/config/env');
    expect(env.jwtSecret).toBe(process.env.JWT_SECRET);
    expect(env.jwtSecret).not.toBe('Development Flow-dev-secret-change-me');
  });
});
