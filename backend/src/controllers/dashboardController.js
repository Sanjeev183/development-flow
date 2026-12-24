const dashboardService = require('../services/dashboardService');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/response');

const stats = asyncHandler(async (req, res) => {
  const data = await dashboardService.getDashboardStats();
  return success(res, data, 'Dashboard stats retrieved');
});

module.exports = { stats };
