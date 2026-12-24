const { request, app, createUser } = require('./helpers');

describe('Auth API', () => {
  test('registers a new engineer user', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'New Engineer',
      email: 'new@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('new@example.com');
    expect(res.body.data.user.role).toBe('engineer');
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.token).toBeTruthy();
  });

  test('rejects duplicate registration', async () => {
    await createUser({ email: 'dup@example.com' });
    const res = await request(app).post('/api/auth/register').send({
      name: 'Dup',
      email: 'dup@example.com',
      password: 'Password123!',
    });
    expect(res.status).toBe(409);
  });

  test('logs in with valid credentials', async () => {
    await createUser({ email: 'login@example.com', password: 'Password123!' });
    const res = await request(app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'Password123!',
    });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeTruthy();
  });

  test('rejects invalid login', async () => {
    await createUser({ email: 'badlogin@example.com', password: 'Password123!' });
    const res = await request(app).post('/api/auth/login').send({
      email: 'badlogin@example.com',
      password: 'WrongPassword!',
    });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('rejects missing token on protected route', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('rejects invalid token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-real-token');
    expect(res.status).toBe(401);
  });

  test('returns current user with valid token', async () => {
    await createUser({ email: 'me@example.com' });
    const login = await request(app).post('/api/auth/login').send({
      email: 'me@example.com',
      password: 'Password123!',
    });
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.data.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('me@example.com');
  });

  test('validates register payload', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'short',
    });
    expect(res.status).toBe(400);
    expect(res.body.errors).toBeTruthy();
  });
});
