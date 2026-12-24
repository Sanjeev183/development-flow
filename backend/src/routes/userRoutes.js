const express = require('express');
const userController = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { updateUserRules, updateRoleRules, createUserRules } = require('../validators/userValidators');

const router = express.Router();

router.use(authenticate);

// All authenticated users can list colleagues for incident assignment.
router.get('/', userController.list);
router.post('/', authorize('admin'), createUserRules, validate, userController.create);
router.get('/:id', userController.getById);
router.patch('/:id', updateUserRules, validate, userController.update);
router.patch('/:id/role', authorize('admin'), updateRoleRules, validate, userController.updateRole);

module.exports = router;
