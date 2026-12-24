const ActivityLog = require('../src/models/ActivityLog');
const { request, app, createUser, loginAs, createService } = require('./helpers');

describe('Activity timeline logging', () => {
  test('status change does not also write a generic updated event', async () => {
    await createUser({ email: 'act@example.com', role: 'engineer' });
    const token = await loginAs('act@example.com');
    const service = await createService('Activity Service');

    const created = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Noise check',
        description: 'Track activity rows',
        severity: 'medium',
        service: service._id.toString(),
        slaDeadline: new Date(Date.now() + 3600_000).toISOString(),
      });

    const id = created.body.data.incident._id;

    await request(app)
      .patch(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'investigating' });

    const logs = await ActivityLog.find({ incident: id }).sort({ createdAt: 1 });
    const actions = logs.map((l) => l.action);
    expect(actions).toContain('created');
    expect(actions).toContain('status_changed');
    expect(actions).not.toContain('updated');
  });

  test('reopening a closed incident logs reopened once without status_changed duplicate', async () => {
    await createUser({ email: 'reopen-admin@example.com', role: 'admin' });
    const token = await loginAs('reopen-admin@example.com');
    const service = await createService('Reopen Service');

    const created = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Closed then reopened',
        description: 'Reopen path',
        severity: 'high',
        service: service._id.toString(),
        slaDeadline: new Date(Date.now() + 3600_000).toISOString(),
      });

    const id = created.body.data.incident._id;

    await request(app)
      .patch(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'closed' });

    await request(app)
      .patch(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'investigating' });

    const logs = await ActivityLog.find({ incident: id });
    const reopenLogs = logs.filter((l) => l.action === 'reopened');
    const statusChangedAfterClose = logs.filter(
      (l) => l.action === 'status_changed' && l.metadata?.to === 'investigating'
    );

    expect(reopenLogs).toHaveLength(1);
    expect(statusChangedAfterClose).toHaveLength(0);
  });
});
