const { body, param } = require('express-validator');

const updateUserRules = [
  param('id').isMongoId().withMessage('Invalid user id'),
  body('name').optional().trim().notEmpty().isLength({ min: 2, max: 80 }),
  body('email').optional().trim().isEmail().normalizeEmail(),
];

const updateRoleRules = [
  param('id').isMongoId().withMessage('Invalid user id'),
  body('role').isIn(['admin', 'engineer']).withMessage('Role must be admin or engineer'),
];

const createUserRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2, max: 80 }),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('role').optional().isIn(['admin', 'engineer']),
];

module.exports = { updateUserRules, updateRoleRules, createUserRules };
