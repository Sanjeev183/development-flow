const serviceService = require('../services/serviceService');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/response');

const list = asyncHandler(async (req, res) => {
  const services = await serviceService.listServices();
  return success(res, { services }, 'Services retrieved');
});

const getById = asyncHandler(async (req, res) => {
  const data = await serviceService.getServiceById(req.params.id);
  return success(res, data, 'Service retrieved');
});

const create = asyncHandler(async (req, res) => {
  const service = await serviceService.createService(req.body);
  return success(res, { service }, 'Service created', 201);
});

const update = asyncHandler(async (req, res) => {
  const service = await serviceService.updateService(req.params.id, req.body);
  return success(res, { service }, 'Service updated');
});

const remove = asyncHandler(async (req, res) => {
  await serviceService.deleteService(req.params.id);
  return success(res, null, 'Service deleted');
});

module.exports = { list, getById, create, update, remove };
