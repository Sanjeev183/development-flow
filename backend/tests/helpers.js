const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Service = require('../src/models/Service');

async function createUser({
  name = 'Test User',
  email = 'test@example.com',
  password = 'Password123!',
  role = 'engineer',
} = {}) {
  const user = await User.create({ name, email, password, role });
  return user;
}

async function loginAs(email, password = 'Password123!') {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body.data.token;
}

async function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

async function createService(name = 'Test Service') {
  return Service.create({
    name,
    description: `${name} description`,
    status: 'operational',
  });
}

module.exports = {
  app,
  request,
  createUser,
  loginAs,
  authHeader,
  createService,
};
