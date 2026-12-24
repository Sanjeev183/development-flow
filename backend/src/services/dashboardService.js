const Incident = require('../models/Incident');
const { checkManyForSlaBreach, ACTIVE_STATUSES } = require('./slaService');

async function getDashboardStats() {
  const now = new Date();

  // Ensure overdue active incidents get breach events recorded.
  const overdueCandidates = await Incident.find({
    status: { $in: ACTIVE_STATUSES },
    slaDeadline: { $lt: now },
    slaBreached: false,
  });
  await checkManyForSlaBreach(overdueCandidates);

  const [
    total,
    open,
    investigating,
    resolved,
    closed,
    critical,
    overdue,
    bySeverity,
    recent,
  ] = await Promise.all([
    Incident.countDocuments(),
    Incident.countDocuments({ status: 'open' }),
    Incident.countDocuments({ status: 'investigating' }),
    Incident.countDocuments({ status: 'resolved' }),
    Incident.countDocuments({ status: 'closed' }),
    Incident.countDocuments({ severity: 'critical' }),
    Incident.countDocuments({
      status: { $in: ACTIVE_STATUSES },
      slaDeadline: { $lt: now },
    }),
    Incident.aggregate([
      { $group: { _id: '$severity', count: { $sum: 1 } } },
    ]),
    Incident.find()
      .sort({ updatedAt: -1 })
      .limit(8)
      .populate('assignee', 'name email')
      .populate('service', 'name')
      .select('title status severity slaDeadline slaBreached updatedAt createdAt'),
  ]);

  const severityDistribution = {
    low: 0,
    medium: 0,
    high: 0,
    critical: 0,
  };
  bySeverity.forEach((row) => {
    if (row._id in severityDistribution) {
      severityDistribution[row._id] = row.count;
    }
  });

  return {
    totals: {
      total,
      open,
      investigating,
      resolved,
      closed,
      critical,
      overdue,
      active: open + investigating,
    },
    severityDistribution,
    recentActivity: recent,
  };
}

module.exports = { getDashboardStats };
