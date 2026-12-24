const mongoose = require('mongoose');

const SEVERITIES = ['low', 'medium', 'high', 'critical'];
const STATUSES = ['open', 'investigating', 'resolved', 'closed'];

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [160, 'Title must be at most 160 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [5000, 'Description must be at most 5000 characters'],
    },
    severity: {
      type: String,
      enum: SEVERITIES,
      default: 'medium',
    },
    status: {
      type: String,
      enum: STATUSES,
      default: 'open',
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Affected service is required'],
    },
    slaDeadline: {
      type: Date,
      required: [true, 'SLA deadline is required'],
    },
    slaBreached: {
      type: Boolean,
      default: false,
    },
    resolutionSummary: {
      type: String,
      trim: true,
      default: '',
    },
    rootCause: {
      type: String,
      trim: true,
      default: '',
    },
    correctiveActions: {
      type: String,
      trim: true,
      default: '',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    isSeedData: {
      type: Boolean,
      default: false,
      select: false,
    },
  },
  { timestamps: true }
);

incidentSchema.index({ status: 1 });
incidentSchema.index({ severity: 1 });
incidentSchema.index({ slaDeadline: 1 });
incidentSchema.index({ assignee: 1 });
incidentSchema.index({ service: 1 });
incidentSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Incident', incidentSchema);
module.exports.SEVERITIES = SEVERITIES;
module.exports.STATUSES = STATUSES;
