const User = require('../models/User');
const ApiError = require('../utils/ApiError');

async function listUsers() {
  const users = await User.find().sort({ createdAt: -1 });
  return users.map((u) => u.toSafeObject());
}

async function getUserById(id) {
  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  return user.toSafeObject();
}

async function createUserByAdmin({ name, email, password, role = 'engineer' }) {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({ name, email, password, role });
  return user.toSafeObject();
}

async function updateUser(id, updates, requester) {
  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // Engineers may only update their own profile (name).
  if (requester.role !== 'admin' && requester._id.toString() !== id) {
    throw new ApiError(403, 'You can only update your own profile');
  }

  if (updates.name) user.name = updates.name;
  if (updates.email && requester.role === 'admin') {
    user.email = updates.email;
  }

  await user.save();
  return user.toSafeObject();
}

async function updateUserRole(id, role, requesterId) {
  if (id === requesterId.toString()) {
    throw new ApiError(400, 'You cannot change your own role');
  }

  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  user.role = role;
  await user.save();
  return user.toSafeObject();
}

module.exports = {
  listUsers,
  getUserById,
  createUserByAdmin,
  updateUser,
  updateUserRole,
};
