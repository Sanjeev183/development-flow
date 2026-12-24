const { sortBySeverityDesc, SEVERITY_RANK } = require('../src/utils/severity');
const { request, app, createUser, loginAs, createService } = require('./helpers');

describe('Severity ordering', () => {
  test('SEVERITY_RANK orders Critical > High > Medium > Low', () => {
    expect(SEVERITY_RANK.critical).toBeGreaterThan(SEVERITY_RANK.high);
    expect(SEVERITY_RANK.high).toBeGreaterThan(SEVERITY_RANK.medium);
    expect(SEVERITY_RANK.medium).toBeGreaterThan(SEVERITY_RANK.low);
  });

  test('sortBySeverityDesc sorts critical first', () => {
    const sorted = sortBySeverityDesc([
      { severity: 'low', createdAt: new Date('2024-01-01') },
      { severity: 'critical', createdAt: new Date('2024-01-02') },
      { severity: 'medium', createdAt: new Date('2024-01-03') },
      { severity: 'high', createdAt: new Date('2024-01-04') },
    ]);
    expect(sorted.map((i) => i.severity)).toEqual(['critical', 'high', 'medium', 'low']);
  });

  test('GET /api/incidents?sort=severity returns Critical before Low', async () => {
    await createUser({ email: 'sev@example.com', role: 'engineer' });
    const token = await loginAs('sev@example.com');
    const service = await createService('Severity Service');

    await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Low issue',
        description: 'Minor',
        severity: 'low',
        service: service._id.toString(),
        slaDeadline: new Date(Date.now() + 3600_000).toISOString(),
      });

    await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Critical issue',
        description: 'Major',
        severity: 'critical',
        service: service._id.toString(),
        slaDeadline: new Date(Date.now() + 3600_000).toISOString(),
      });

    const res = await request(app)
      .get('/api/incidents')
      .query({ sort: 'severity' })
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.incidents[0].severity).toBe('critical');
    expect(res.body.data.incidents[1].severity).toBe('low');
  });
});
