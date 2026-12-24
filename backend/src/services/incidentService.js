const Incident = require('../models/Incident');
const User = require('../models/User');
const Service = require('../models/Service');
const Comment = require('../models/Comment');
const ActivityLog = require('../models/ActivityLog');
const ApiError = require('../utils/ApiError');
const { logActivity } = require('./activityService');
const { checkAndRecordSlaBreach, checkManyForSlaBreach, isOverdue, ACTIVE_STATUSES } = require('./slaService');
const { sortBySeverityDesc } = require('../utils/severity');

const POPULATE = [
  { path: 'reporter', select: 'name email role' },
  { path: 'assignee', select: 'name email role' },
  { path: 'service', select: 'name status' },
];

const ALLOWED_TRANSITIONS = {
  open: ['investigating', 'resolved', 'closed'],
  investigating: ['open', 'resolved', 'closed'],
  resolved: ['closed', 'investigating'],
  closed: ['investigating'], // admin-only reopen handled below
};

async function assertEligibleAssignee(assigneeId) {
  if (!assigneeId) return null;
  const user = await User.findById(assigneeId);
  if (!user) {
    throw new ApiError(400, 'Assignee does not exist');
  }
  if (!['engineer', 'admin'].includes(user.role)) {
    throw new ApiError(400, 'Assignee must be an engineer or admin');
  }
  return user;
}

function assertStatusTransition(current, next, requesterRole) {
  if (current === next) return;

  const allowed = ALLOWED_TRANSITIONS[current] || [];
  if (!allowed.includes(next)) {
    throw new ApiError(400, `Invalid status transition from "${current}" to "${next}"`);
  }

  if (current === 'closed' && next === 'investigating' && requesterRole !== 'admin') {
    throw new ApiError(403, 'Only an admin can reopen a closed incident');
  }
}

async function createIncident(payload, reporter) {
  const service = await Service.findById(payload.service);
  if (!service) {
    throw new ApiError(400, 'Affected service does not exist');
  }

  const assignee = await assertEligibleAssignee(payload.assignee || null);

  if (payload.status === 'resolved' && !payload.resolutionSummary?.trim()) {
    throw new ApiError(400, 'Resolution summary is required before resolving an incident');
  }

  const incident = await Incident.create({
    title: payload.title,
    description: payload.description,
    severity: payload.severity || 'medium',
    status: payload.status || 'open',
    reporter: reporter._id,
    assignee: assignee?._id || null,
    service: service._id,
    slaDeadline: new Date(payload.slaDeadline),
    resolutionSummary: payload.resolutionSummary || '',
    rootCause: payload.rootCause || '',
    correctiveActions: payload.correctiveActions || '',
    resolvedAt: payload.status === 'resolved' ? new Date() : null,
  });

  await logActivity({
    incidentId: incident._id,
    actorId: reporter._id,
    action: 'created',
    details: `Incident "${incident.title}" created`,
  });

  if (assignee) {
    await logActivity({
      incidentId: incident._id,
      actorId: reporter._id,
      action: 'assigned',
      details: `Assigned to ${assignee.name}`,
      metadata: { assigneeId: assignee._id.toString() },
    });
  }

  const populated = await Incident.findById(incident._id).populate(POPULATE);
  return checkAndRecordSlaBreach(populated);
}

async function listIncidents(query = {}) {
  const filter = {};

  if (query.status) filter.status = query.status;
  if (query.severity) filter.severity = query.severity;
  if (query.assignee) filter.assignee = query.assignee;
  if (query.service) filter.service = query.service;

  if (query.search) {
    filter.$or = [
      { title: { $regex: query.search, $options: 'i' } },
      { description: { $regex: query.search, $options: 'i' } },
    ];
  }

  if (query.overdue === 'true') {
    filter.status = { $in: ACTIVE_STATUSES };
    filter.slaDeadline = { $lt: new Date() };
  }

  const sortKey = query.sort || 'newest';
  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    // Alphabetical severity sort is wrong; we re-order in memory after fetch.
    severity: { createdAt: -1 },
    sla: { slaDeadline: 1 },
    updated: { updatedAt: -1 },
  };
  const sort = sortMap[sortKey] || sortMap.newest;

  let incidents = await Incident.find(filter).populate(POPULATE).sort(sort);
  incidents = await checkManyForSlaBreach(incidents);

  // Re-fetch after potential SLA updates so response is consistent
  const ids = incidents.map((i) => i._id);
  let results = await Incident.find({ _id: { $in: ids } }).populate(POPULATE).sort(sort);

  if (sortKey === 'severity') {
    results = sortBySeverityDesc(results);
  }

  return results;
}

async function getIncidentById(id) {
  let incident = await Incident.findById(id).populate(POPULATE);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }
  incident = await checkAndRecordSlaBreach(incident);
  return Incident.findById(incident._id).populate(POPULATE);
}

async function updateIncident(id, payload, requester) {
  const incident = await Incident.findById(id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  let loggedSpecific = false;
  let otherFieldsChanged = false;

  if (payload.service) {
    const service = await Service.findById(payload.service);
    if (!service) {
      throw new ApiError(400, 'Affected service does not exist');
    }
    if (incident.service?.toString() !== service._id.toString()) {
      incident.service = service._id;
      otherFieldsChanged = true;
    }
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'assignee')) {
    const previousAssignee = incident.assignee?.toString() || null;
    const assignee = await assertEligibleAssignee(payload.assignee || null);
    incident.assignee = assignee?._id || null;
    const nextAssignee = assignee?._id?.toString() || null;
    if (previousAssignee !== nextAssignee) {
      await logActivity({
        incidentId: incident._id,
        actorId: requester._id,
        action: 'assigned',
        details: assignee ? `Assigned to ${assignee.name}` : 'Assignee cleared',
        metadata: { assigneeId: nextAssignee },
      });
      loggedSpecific = true;
    }
  }

  if (payload.severity && payload.severity !== incident.severity) {
    await logActivity({
      incidentId: incident._id,
      actorId: requester._id,
      action: 'severity_changed',
      details: `Severity changed from ${incident.severity} to ${payload.severity}`,
      metadata: { from: incident.severity, to: payload.severity },
    });
    incident.severity = payload.severity;
    loggedSpecific = true;
  }

  if (payload.status && payload.status !== incident.status) {
    const previousStatus = incident.status;
    assertStatusTransition(previousStatus, payload.status, requester.role);

    if (payload.status === 'resolved') {
      const summary = (payload.resolutionSummary ?? incident.resolutionSummary ?? '').trim();
      if (!summary) {
        throw new ApiError(400, 'Resolution summary is required before resolving an incident');
      }
      incident.resolutionSummary = summary;
      incident.resolvedAt = new Date();
      await logActivity({
        incidentId: incident._id,
        actorId: requester._id,
        action: 'resolved',
        details: 'Incident marked as resolved',
      });
      loggedSpecific = true;
    } else if (payload.status === 'closed') {
      await logActivity({
        incidentId: incident._id,
        actorId: requester._id,
        action: 'closed',
        details: 'Incident closed',
      });
      loggedSpecific = true;
    } else if (previousStatus === 'closed' && payload.status === 'investigating') {
      await logActivity({
        incidentId: incident._id,
        actorId: requester._id,
        action: 'reopened',
        details: 'Closed incident reopened for investigation',
      });
      incident.resolvedAt = null;
      loggedSpecific = true;
    } else {
      await logActivity({
        incidentId: incident._id,
        actorId: requester._id,
        action: 'status_changed',
        details: `Status changed from ${previousStatus} to ${payload.status}`,
        metadata: { from: previousStatus, to: payload.status },
      });
      loggedSpecific = true;
    }

    incident.status = payload.status;
  }

  if (payload.title && payload.title !== incident.title) {
    incident.title = payload.title;
    otherFieldsChanged = true;
  }
  if (payload.description && payload.description !== incident.description) {
    incident.description = payload.description;
    otherFieldsChanged = true;
  }
  if (payload.slaDeadline) {
    const nextDeadline = new Date(payload.slaDeadline).getTime();
    if (nextDeadline !== new Date(incident.slaDeadline).getTime()) {
      incident.slaDeadline = new Date(payload.slaDeadline);
      otherFieldsChanged = true;
    }
  }
  if (
    Object.prototype.hasOwnProperty.call(payload, 'resolutionSummary') &&
    payload.resolutionSummary !== incident.resolutionSummary
  ) {
    incident.resolutionSummary = payload.resolutionSummary;
    otherFieldsChanged = true;
  }
  if (
    Object.prototype.hasOwnProperty.call(payload, 'rootCause') &&
    payload.rootCause !== incident.rootCause
  ) {
    incident.rootCause = payload.rootCause;
    otherFieldsChanged = true;
  }
  if (
    Object.prototype.hasOwnProperty.call(payload, 'correctiveActions') &&
    payload.correctiveActions !== incident.correctiveActions
  ) {
    incident.correctiveActions = payload.correctiveActions;
    otherFieldsChanged = true;
  }

  await incident.save();

  // Avoid redundant "updated" rows when a meaningful event was already logged.
  if (!loggedSpecific && otherFieldsChanged) {
    await logActivity({
      incidentId: incident._id,
      actorId: requester._id,
      action: 'updated',
      details: 'Incident details updated',
    });
  }

  const populated = await Incident.findById(incident._id).populate(POPULATE);
  return checkAndRecordSlaBreach(populated);
}

async function deleteIncident(id, requester) {
  if (requester.role !== 'admin') {
    throw new ApiError(403, 'Only admins can delete incidents');
  }

  const incident = await Incident.findById(id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  await Comment.deleteMany({ incident: id });
  await ActivityLog.deleteMany({ incident: id });
  await incident.deleteOne();

  return { id };
}

async function addComment(incidentId, body, author) {
  const incident = await Incident.findById(incidentId);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  const comment = await Comment.create({
    incident: incidentId,
    author: author._id,
    body,
  });

  await logActivity({
    incidentId,
    actorId: author._id,
    action: 'comment_added',
    details: 'Investigation note added',
  });

  return Comment.findById(comment._id).populate('author', 'name email role');
}

async function listComments(incidentId) {
  const incident = await Incident.findById(incidentId);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  return Comment.find({ incident: incidentId })
    .populate('author', 'name email role')
    .sort({ createdAt: 1 });
}

module.exports = {
  createIncident,
  listIncidents,
  getIncidentById,
  updateIncident,
  deleteIncident,
  addComment,
  listComments,
  isOverdue,
  ALLOWED_TRANSITIONS,
};
