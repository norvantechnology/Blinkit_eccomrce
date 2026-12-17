const couponsService = require('./coupons.service');
const { success } = require('../../utils/response');

const available = async (_req, res, next) => {
  try {
    return success(res, { coupons: await couponsService.listAvailable() });
  } catch (err) {
    next(err);
  }
};

module.exports = { available };
