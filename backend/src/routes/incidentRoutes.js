const express = require('express');
const incidentController = require('../controllers/incidentController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createIncidentRules,
  updateIncidentRules,
  listIncidentRules,
  commentRules,
} = require('../validators/incidentValidators');

const router = express.Router();

router.use(authenticate);

router.get('/', listIncidentRules, validate, incidentController.list);
router.post('/', createIncidentRules, validate, incidentController.create);
router.get('/:id', incidentController.getById);
router.patch('/:id', updateIncidentRules, validate, incidentController.update);
router.delete('/:id', authorize('admin'), incidentController.remove);
router.get('/:id/comments', incidentController.listComments);
router.post('/:id/comments', commentRules, validate, incidentController.addComment);
router.get('/:id/activity', incidentController.listActivity);

module.exports = router;
