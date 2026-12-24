const { request, app, createUser, loginAs, createService } = require('./helpers');

describe('Role-based authorization', () => {
  test('engineer can list users for assignment but cannot change roles', async () => {
    const target = await createUser({ email: 'target-role@example.com', role: 'engineer' });
    await createUser({ email: 'eng-rbac@example.com', role: 'engineer' });
    const token = await loginAs('eng-rbac@example.com');

    const list = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);

    const roleRes = await request(app)
      .patch(`/api/users/${target._id}/role`)
      .set('Authorization', `Bearer ${token}`)
      .send({ role: 'admin' });
    expect(roleRes.status).toBe(403);
  });

  test('admin can list users and change roles', async () => {
    const eng = await createUser({ email: 'target@example.com', role: 'engineer' });
    await createUser({ email: 'admin-rbac@example.com', role: 'admin' });
    const token = await loginAs('admin-rbac@example.com');

    const list = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body.data.users.length).toBeGreaterThanOrEqual(2);

    const roleRes = await request(app)
      .patch(`/api/users/${eng._id}/role`)
      .set('Authorization', `Bearer ${token}`)
      .send({ role: 'admin' });
    expect(roleRes.status).toBe(200);
    expect(roleRes.body.data.user.role).toBe('admin');
  });

  test('engineer cannot create services', async () => {
    await createUser({ email: 'eng-svc@example.com', role: 'engineer' });
    const token = await loginAs('eng-svc@example.com');

    const res = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Secret Service' });

    expect(res.status).toBe(403);
  });

  test('admin can create services', async () => {
    await createUser({ email: 'admin-svc@example.com', role: 'admin' });
    const token = await loginAs('admin-svc@example.com');

    const res = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Observability', description: 'Metrics stack' });

    expect(res.status).toBe(201);
  });
});
