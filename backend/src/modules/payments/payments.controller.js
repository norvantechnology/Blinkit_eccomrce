const paymentsService = require('./payments.service');
const { success } = require('../../utils/response');

const initiate = async (req, res, next) => {
  try {
    return success(res, await paymentsService.initiate(req.user.id, req.body), 'Payment initiated');
  } catch (err) {
    next(err);
  }
};

const verify = async (req, res, next) => {
  try {
    return success(res, await paymentsService.verify(req.user.id, req.body), 'Payment verified');
  } catch (err) {
    next(err);
  }
};

module.exports = { initiate, verify };
