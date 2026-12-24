const { request, app, createUser, loginAs, createService } = require('./helpers');
const Incident = require('../src/models/Incident');

describe('Service statistics', () => {
  test('GET /api/services includes live incident stats', async () => {
    const user = await createUser({ email: 'svcstats@example.com', role: 'admin' });
    const token = await loginAs('svcstats@example.com');
    const service = await createService('Stats Service');

    await Incident.create({
      title: 'Active critical',
      description: 'Count me',
      severity: 'critical',
      status: 'open',
      reporter: user._id,
      service: service._id,
      slaDeadline: new Date(Date.now() + 3600_000),
    });

    await Incident.create({
      title: 'Resolved',
      description: 'Also count total',
      severity: 'low',
      status: 'resolved',
      reporter: user._id,
      service: service._id,
      slaDeadline: new Date(Date.now() + 3600_000),
      resolutionSummary: 'Fixed',
      resolvedAt: new Date(),
    });

    const res = await request(app)
      .get('/api/services')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    const row = res.body.data.services.find((s) => s.name === 'Stats Service');
    expect(row.stats.totalIncidents).toBe(2);
    expect(row.stats.activeIncidents).toBe(1);
    expect(row.stats.criticalIncidents).toBe(1);
  });
});
