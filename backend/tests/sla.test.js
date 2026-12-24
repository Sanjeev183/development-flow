const Incident = require('../src/models/Incident');
const ActivityLog = require('../src/models/ActivityLog');
const { request, app, createUser, loginAs, createService } = require('./helpers');
const { checkAndRecordSlaBreach, isOverdue } = require('../src/services/slaService');

describe('SLA monitoring', () => {
  test('detects overdue active incidents', () => {
    const incident = {
      status: 'open',
      slaDeadline: new Date(Date.now() - 60_000),
    };
    expect(isOverdue(incident)).toBe(true);
  });

  test('resolved incidents are not overdue', () => {
    const incident = {
      status: 'resolved',
      slaDeadline: new Date(Date.now() - 60_000),
    };
    expect(isOverdue(incident)).toBe(false);
  });

  test('records SLA breach only once', async () => {
    const user = await createUser({ email: 'sla@example.com' });
    const service = await createService('SLA Service');

    const incident = await Incident.create({
      title: 'Overdue issue',
      description: 'Past deadline',
      severity: 'high',
      status: 'open',
      reporter: user._id,
      service: service._id,
      slaDeadline: new Date(Date.now() - 2 * 60 * 60 * 1000),
      slaBreached: false,
    });

    const first = await checkAndRecordSlaBreach(incident);
    const second = await checkAndRecordSlaBreach(first);

    expect(first.slaBreached).toBe(true);
    expect(second.slaBreached).toBe(true);

    const breaches = await ActivityLog.find({
      incident: incident._id,
      action: 'sla_breached',
    });
    expect(breaches).toHaveLength(1);
  });

  test('dashboard reports overdue count from database', async () => {
    const user = await createUser({ email: 'dash@example.com', role: 'admin' });
    const token = await loginAs('dash@example.com');
    const service = await createService('Dash Service');

    await Incident.create({
      title: 'Late',
      description: 'Overdue',
      severity: 'critical',
      status: 'open',
      reporter: user._id,
      service: service._id,
      slaDeadline: new Date(Date.now() - 1000),
    });

    await Incident.create({
      title: 'On time',
      description: 'Fine',
      severity: 'low',
      status: 'open',
      reporter: user._id,
      service: service._id,
      slaDeadline: new Date(Date.now() + 3600_000),
    });

    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.totals.total).toBe(2);
    expect(res.body.data.totals.overdue).toBe(1);
    expect(res.body.data.totals.critical).toBe(1);
  });

  test('health endpoint works without auth', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
