const Incident = require('../src/models/Incident');
const ActivityLog = require('../src/models/ActivityLog');
const { createUser, createService } = require('./helpers');
const { scanAndRecordBreaches } = require('../src/services/slaService');
const { startSlaMonitor, stopSlaMonitor, tick, isSlaMonitorRunning } = require('../src/jobs/slaMonitor');

describe('SLA scheduler and scan', () => {
  afterEach(() => {
    stopSlaMonitor();
  });

  test('scanAndRecordBreaches records overdue active incidents once', async () => {
    const user = await createUser({ email: 'scan@example.com' });
    const service = await createService('Scan Service');

    const overdue = await Incident.create({
      title: 'Late active',
      description: 'Should breach',
      severity: 'high',
      status: 'open',
      reporter: user._id,
      service: service._id,
      slaDeadline: new Date(Date.now() - 60_000),
      slaBreached: false,
    });

    await Incident.create({
      title: 'Late but resolved',
      description: 'Should not breach',
      severity: 'low',
      status: 'resolved',
      reporter: user._id,
      service: service._id,
      slaDeadline: new Date(Date.now() - 60_000),
      resolutionSummary: 'Done',
      resolvedAt: new Date(),
      slaBreached: false,
    });

    const first = await scanAndRecordBreaches();
    expect(first.scanned).toBe(1);
    expect(first.recorded).toBe(1);

    const second = await scanAndRecordBreaches();
    expect(second.recorded).toBe(0);

    const refreshed = await Incident.findById(overdue._id);
    expect(refreshed.slaBreached).toBe(true);

    const breaches = await ActivityLog.find({ incident: overdue._id, action: 'sla_breached' });
    expect(breaches).toHaveLength(1);
  });

  test('scheduler tick uses the same breach scan', async () => {
    const user = await createUser({ email: 'tick@example.com' });
    const service = await createService('Tick Service');

    await Incident.create({
      title: 'Scheduler overdue',
      description: 'Pick up without dashboard',
      severity: 'critical',
      status: 'investigating',
      reporter: user._id,
      service: service._id,
      slaDeadline: new Date(Date.now() - 5_000),
      slaBreached: false,
    });

    await tick();

    const breaches = await ActivityLog.find({ action: 'sla_breached' });
    expect(breaches).toHaveLength(1);
  });

  test('startSlaMonitor is idempotent and stopSlaMonitor clears it', () => {
    startSlaMonitor(60_000);
    expect(isSlaMonitorRunning()).toBe(true);
    startSlaMonitor(60_000);
    expect(isSlaMonitorRunning()).toBe(true);
    stopSlaMonitor();
    expect(isSlaMonitorRunning()).toBe(false);
  });
});
