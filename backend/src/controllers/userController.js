const userService = require('../services/userService');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/response');

const list = asyncHandler(async (req, res) => {
  const users = await userService.listUsers();
  return success(res, { users }, 'Users retrieved');
});

const getById = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  return success(res, { user }, 'User retrieved');
});

const create = asyncHandler(async (req, res) => {
  const user = await userService.createUserByAdmin(req.body);
  return success(res, { user }, 'User created', 201);
});

const update = asyncHandler(async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body, req.user);
  return success(res, { user }, 'User updated');
});

const updateRole = asyncHandler(async (req, res) => {
  const user = await userService.updateUserRole(req.params.id, req.body.role, req.user._id);
  return success(res, { user }, 'User role updated');
});

module.exports = { list, getById, create, update, updateRole };
