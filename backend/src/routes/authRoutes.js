const express = require('express');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { authRateLimiter } = require('../middleware/rateLimit');
const { registerRules, loginRules } = require('../validators/authValidators');

const router = express.Router();

router.post('/register', authRateLimiter, registerRules, validate, authController.register);
router.post('/login', authRateLimiter, loginRules, validate, authController.login);
router.get('/me', authenticate, authController.me);

module.exports = router;
