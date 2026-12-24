const { body, param, query } = require('express-validator');
const { SEVERITIES, STATUSES } = require('../models/Incident');

const createIncidentRules = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 160 }),
  body('description').trim().notEmpty().withMessage('Description is required').isLength({ max: 5000 }),
  body('severity').optional().isIn(SEVERITIES).withMessage('Invalid severity'),
  body('status').optional().isIn(STATUSES).withMessage('Invalid status'),
  body('service').notEmpty().withMessage('Service is required').isMongoId().withMessage('Invalid service id'),
  body('assignee').optional({ nullable: true }).isMongoId().withMessage('Invalid assignee id'),
  body('slaDeadline').notEmpty().withMessage('SLA deadline is required').isISO8601().withMessage('Invalid SLA deadline'),
  body('resolutionSummary').optional().isString().isLength({ max: 5000 }),
  body('rootCause').optional().isString().isLength({ max: 5000 }),
  body('correctiveActions').optional().isString().isLength({ max: 5000 }),
];

const updateIncidentRules = [
  param('id').isMongoId().withMessage('Invalid incident id'),
  body('title').optional().trim().notEmpty().isLength({ max: 160 }),
  body('description').optional().trim().notEmpty().isLength({ max: 5000 }),
  body('severity').optional().isIn(SEVERITIES).withMessage('Invalid severity'),
  body('status').optional().isIn(STATUSES).withMessage('Invalid status'),
  body('service').optional().isMongoId().withMessage('Invalid service id'),
  body('assignee').optional({ nullable: true }).isMongoId().withMessage('Invalid assignee id'),
  body('slaDeadline').optional().isISO8601().withMessage('Invalid SLA deadline'),
  body('resolutionSummary').optional().isString().isLength({ max: 5000 }),
  body('rootCause').optional().isString().isLength({ max: 5000 }),
  body('correctiveActions').optional().isString().isLength({ max: 5000 }),
];

const listIncidentRules = [
  query('status').optional().isIn(STATUSES),
  query('severity').optional().isIn(SEVERITIES),
  query('assignee').optional().isMongoId(),
  query('service').optional().isMongoId(),
  query('overdue').optional().isIn(['true', 'false']),
  query('sort').optional().isString(),
  query('search').optional().isString().isLength({ max: 100 }),
];

const commentRules = [
  param('id').isMongoId().withMessage('Invalid incident id'),
  body('body').trim().notEmpty().withMessage('Comment body is required').isLength({ max: 2000 }),
];

module.exports = {
  createIncidentRules,
  updateIncidentRules,
  listIncidentRules,
  commentRules,
};
