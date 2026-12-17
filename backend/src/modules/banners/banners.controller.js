const bannersService = require('./banners.service');
const { success } = require('../../utils/response');

const list = async (req, res, next) => {
  try { return success(res, { banners: await bannersService.list(req.query.placement) }); }
  catch (err) { next(err); }
};
const adminList = async (_req, res, next) => {
  try { return success(res, { banners: await bannersService.adminList() }); }
  catch (err) { next(err); }
};
const adminCreate = async (req, res, next) => {
  try { return success(res, { banner: await bannersService.adminCreate(req.body) }, 'Banner created', 201); }
  catch (err) { next(err); }
};
const adminUpdate = async (req, res, next) => {
  try { return success(res, { banner: await bannersService.adminUpdate(req.params.id, req.body) }, 'Banner updated'); }
  catch (err) { next(err); }
};
const adminRemove = async (req, res, next) => {
  try {
    const result = await bannersService.adminRemove(req.params.id);
    return success(res, result, result.message);
  } catch (err) { next(err); }
};

module.exports = { list, adminList, adminCreate, adminUpdate, adminRemove };
