const mongoose = require('mongoose');

const ACTIONS = [
  'created',
  'updated',
  'assigned',
  'status_changed',
  'severity_changed',
  'resolved',
  'closed',
  'reopened',
  'comment_added',
  'sla_breached',
  'deleted',
];

const activityLogSchema = new mongoose.Schema(
  {
    incident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: true,
      index: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    action: {
      type: String,
      enum: ACTIONS,
      required: true,
    },
    details: {
      type: String,
      trim: true,
      default: '',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

activityLogSchema.index({ incident: 1, createdAt: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
module.exports.ACTIONS = ACTIONS;
