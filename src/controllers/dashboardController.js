const dashboardModel = require('../models/dashboard');
const { asyncHandler } = require('../utils/helpers');

const index = asyncHandler(async (_req, res) => {
  const ringkasan = await dashboardModel.ringkasan();
  res.render('dashboard/index', { title: 'Dashboard', ringkasan });
});

module.exports = { index };
