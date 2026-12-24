const Service = require('../models/Service');
const Incident = require('../models/Incident');
const ApiError = require('../utils/ApiError');

async function getIncidentStatsForService(serviceId) {
  const [total, open, critical] = await Promise.all([
    Incident.countDocuments({ service: serviceId }),
    Incident.countDocuments({ service: serviceId, status: { $in: ['open', 'investigating'] } }),
    Incident.countDocuments({ service: serviceId, severity: 'critical' }),
  ]);

  return {
    totalIncidents: total,
    activeIncidents: open,
    criticalIncidents: critical,
  };
}

async function listServices() {
  const services = await Service.find().sort({ name: 1 });
  const withStats = await Promise.all(
    services.map(async (service) => {
      const stats = await getIncidentStatsForService(service._id);
      return {
        ...service.toObject(),
        stats,
      };
    })
  );
  return withStats;
}

async function getServiceById(id) {
  const service = await Service.findById(id);
  if (!service) {
    throw new ApiError(404, 'Service not found');
  }

  const stats = await getIncidentStatsForService(id);
  return { service, stats };
}

async function createService(payload) {
  return Service.create(payload);
}

async function updateService(id, payload) {
  const service = await Service.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
  if (!service) {
    throw new ApiError(404, 'Service not found');
  }
  return service;
}

async function deleteService(id) {
  const linked = await Incident.countDocuments({ service: id });
  if (linked > 0) {
    throw new ApiError(400, 'Cannot delete a service that still has linked incidents');
  }

  const service = await Service.findByIdAndDelete(id);
  if (!service) {
    throw new ApiError(404, 'Service not found');
  }
  return service;
}

module.exports = {
  listServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
  getIncidentStatsForService,
};
