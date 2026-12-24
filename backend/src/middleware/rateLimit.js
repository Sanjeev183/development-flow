const rateLimit = require('express-rate-limit');

/**
 * Limits repeated login/register attempts from the same IP.
 * Disabled / loosened automatically is not done in test — tests rarely hit the threshold.
 */
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
    errors: null,
  },
});

module.exports = { authRateLimiter };
