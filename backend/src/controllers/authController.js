const authService = require('../services/authService');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/response');

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  return success(res, result, 'Registration successful', 201);
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  return success(res, result, 'Login successful');
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user._id);
  return success(res, { user }, 'Current user');
});

module.exports = { register, login, me };
