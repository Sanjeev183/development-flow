const express = require('express');
const serviceController = require('../controllers/serviceController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createServiceRules, updateServiceRules } = require('../validators/serviceValidators');

const router = express.Router();

router.use(authenticate);

router.get('/', serviceController.list);
router.get('/:id', serviceController.getById);
router.post('/', authorize('admin'), createServiceRules, validate, serviceController.create);
router.patch('/:id', authorize('admin'), updateServiceRules, validate, serviceController.update);
router.delete('/:id', authorize('admin'), serviceController.remove);

module.exports = router;
