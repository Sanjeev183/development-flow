const {
  request,
  app,
  createUser,
  loginAs,
  createService,
} = require('./helpers');

describe('Incident API', () => {
  let engineerToken;
  let adminToken;
  let service;
  let engineer;

  beforeEach(async () => {
    engineer = await createUser({
      name: 'Eng',
      email: 'eng@example.com',
      role: 'engineer',
    });
    await createUser({
      name: 'Admin',
      email: 'admin@example.com',
      role: 'admin',
    });
    engineerToken = await loginAs('eng@example.com');
    adminToken = await loginAs('admin@example.com');
    service = await createService('Billing');
  });

  function basePayload(overrides = {}) {
    return {
      title: 'API outage',
      description: 'Customers cannot reach checkout',
      severity: 'high',
      service: service._id.toString(),
      slaDeadline: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
      ...overrides,
    };
  }

  test('creates and retrieves an incident', async () => {
    const createRes = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${engineerToken}`)
      .send(basePayload());

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.incident.title).toBe('API outage');

    const id = createRes.body.data.incident._id;
    const getRes = await request(app)
      .get(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${engineerToken}`);

    expect(getRes.status).toBe(200);
    expect(getRes.body.data.incident.status).toBe('open');
  });

  test('updates incident fields', async () => {
    const created = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${engineerToken}`)
      .send(basePayload());

    const id = created.body.data.incident._id;
    const res = await request(app)
      .patch(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${engineerToken}`)
      .send({ status: 'investigating', severity: 'critical' });

    expect(res.status).toBe(200);
    expect(res.body.data.incident.status).toBe('investigating');
    expect(res.body.data.incident.severity).toBe('critical');
  });

  test('rejects invalid status transition', async () => {
    const created = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${engineerToken}`)
      .send(basePayload({ status: 'open' }));

    const id = created.body.data.incident._id;

    // Force to closed via admin reopen path: open -> closed first
    await request(app)
      .patch(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${engineerToken}`)
      .send({ status: 'closed' });

    // Engineer cannot reopen closed -> investigating
    const res = await request(app)
      .patch(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${engineerToken}`)
      .send({ status: 'investigating' });

    expect(res.status).toBe(403);
  });

  test('requires resolution summary before resolving', async () => {
    const created = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${engineerToken}`)
      .send(basePayload());

    const id = created.body.data.incident._id;
    const res = await request(app)
      .patch(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${engineerToken}`)
      .send({ status: 'resolved' });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/resolution summary/i);
  });

  test('resolves when summary provided', async () => {
    const created = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${engineerToken}`)
      .send(basePayload());

    const id = created.body.data.incident._id;
    const res = await request(app)
      .patch(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${engineerToken}`)
      .send({
        status: 'resolved',
        resolutionSummary: 'Rolled back bad deploy',
        rootCause: 'Faulty release',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.incident.status).toBe('resolved');
    expect(res.body.data.incident.resolvedAt).toBeTruthy();
  });

  test('assigns only eligible engineers', async () => {
    const created = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${engineerToken}`)
      .send(basePayload());

    const id = created.body.data.incident._id;
    const res = await request(app)
      .patch(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${engineerToken}`)
      .send({ assignee: '64b000000000000000000000' });

    expect(res.status).toBe(400);
  });

  test('engineer cannot delete incident; admin can', async () => {
    const created = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${engineerToken}`)
      .send(basePayload());
    const id = created.body.data.incident._id;

    const denied = await request(app)
      .delete(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${engineerToken}`);
    expect(denied.status).toBe(403);

    const allowed = await request(app)
      .delete(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(allowed.status).toBe(200);
  });

  test('adds comments and lists chronologically', async () => {
    const created = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${engineerToken}`)
      .send(basePayload());
    const id = created.body.data.incident._id;

    await request(app)
      .post(`/api/incidents/${id}/comments`)
      .set('Authorization', `Bearer ${engineerToken}`)
      .send({ body: 'First note' });
    await request(app)
      .post(`/api/incidents/${id}/comments`)
      .set('Authorization', `Bearer ${engineerToken}`)
      .send({ body: 'Second note' });

    const res = await request(app)
      .get(`/api/incidents/${id}/comments`)
      .set('Authorization', `Bearer ${engineerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.comments).toHaveLength(2);
    expect(res.body.data.comments[0].body).toBe('First note');
    expect(res.body.data.comments[1].body).toBe('Second note');
  });

  test('rejects creating incident without auth', async () => {
    const res = await request(app).post('/api/incidents').send(basePayload());
    expect(res.status).toBe(401);
  });

  test('assigns existing engineer successfully', async () => {
    const created = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${engineerToken}`)
      .send(basePayload({ assignee: engineer._id.toString() }));

    expect(created.status).toBe(201);
    expect(created.body.data.incident.assignee.email).toBe('eng@example.com');
  });
});
