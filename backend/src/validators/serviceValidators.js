const { body, param } = require('express-validator');

const createServiceRules = [
  body('name').trim().notEmpty().withMessage('Service name is required').isLength({ max: 100 }),
  body('description').optional().isString().isLength({ max: 500 }),
  body('status').optional().isIn(['operational', 'degraded', 'outage']),
];

const updateServiceRules = [
  param('id').isMongoId().withMessage('Invalid service id'),
  body('name').optional().trim().notEmpty().isLength({ max: 100 }),
  body('description').optional().isString().isLength({ max: 500 }),
  body('status').optional().isIn(['operational', 'degraded', 'outage']),
];

module.exports = { createServiceRules, updateServiceRules };
