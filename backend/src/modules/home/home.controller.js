const homeService = require('./home.service');
const { success } = require('../../utils/response');
const feed = async (_req, res, next) => {
  try { return success(res, await homeService.feed()); }
  catch (err) { next(err); }
};
module.exports = { feed };
