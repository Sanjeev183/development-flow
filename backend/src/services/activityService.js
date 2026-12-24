const ActivityLog = require('../models/ActivityLog');

async function logActivity({ incidentId, actorId, action, details = '', metadata = {} }) {
  return ActivityLog.create({
    incident: incidentId,
    actor: actorId || null,
    action,
    details,
    metadata,
  });
}

async function getIncidentActivity(incidentId) {
  return ActivityLog.find({ incident: incidentId })
    .populate('actor', 'name email role')
    .sort({ createdAt: -1 });
}

module.exports = { logActivity, getIncidentActivity };
