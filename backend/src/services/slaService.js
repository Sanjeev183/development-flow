const Incident = require('../models/Incident');
const { logActivity } = require('./activityService');

const ACTIVE_STATUSES = ['open', 'investigating'];

function isOverdue(incident, now = new Date()) {
  if (!incident?.slaDeadline) return false;
  if (!ACTIVE_STATUSES.includes(incident.status)) return false;
  return new Date(incident.slaDeadline).getTime() < now.getTime();
}

/**
 * Records an SLA breach at most once per incident.
 * Returns the (possibly updated) incident document.
 */
async function checkAndRecordSlaBreach(incident, actorId = null) {
  if (!incident || incident.slaBreached) {
    return incident;
  }

  if (!isOverdue(incident)) {
    return incident;
  }

  // Atomic update prevents duplicate breach events under concurrent reads/scans.
  const updated = await Incident.findOneAndUpdate(
    { _id: incident._id, slaBreached: false },
    { $set: { slaBreached: true } },
    { new: true }
  );

  if (updated) {
    await logActivity({
      incidentId: updated._id,
      actorId,
      action: 'sla_breached',
      details: `SLA deadline exceeded at ${new Date(updated.slaDeadline).toISOString()}`,
      metadata: { slaDeadline: updated.slaDeadline },
    });
    return updated;
  }

  // Another request already recorded the breach.
  return Incident.findById(incident._id);
}

async function checkManyForSlaBreach(incidents) {
  const results = [];
  for (const incident of incidents) {
    results.push(await checkAndRecordSlaBreach(incident));
  }
  return results;
}

/**
 * Scans MongoDB for overdue active incidents that have not yet been marked breached.
 * Used by the background scheduler and can be called directly in tests.
 */
async function scanAndRecordBreaches() {
  const now = new Date();
  const candidates = await Incident.find({
    status: { $in: ACTIVE_STATUSES },
    slaDeadline: { $lt: now },
    slaBreached: false,
  });

  let recorded = 0;
  for (const incident of candidates) {
    const before = incident.slaBreached;
    const result = await checkAndRecordSlaBreach(incident);
    if (!before && result?.slaBreached) {
      recorded += 1;
    }
  }

  return { scanned: candidates.length, recorded };
}

module.exports = {
  isOverdue,
  checkAndRecordSlaBreach,
  checkManyForSlaBreach,
  scanAndRecordBreaches,
  ACTIVE_STATUSES,
};
