const brandsService = require('./brands.service');
const { success } = require('../../utils/response');

const list = async (_req, res, next) => {
  try { return success(res, { brands: await brandsService.list() }); }
  catch (err) { next(err); }
};
const adminList = async (_req, res, next) => {
  try { return success(res, { brands: await brandsService.adminList() }); }
  catch (err) { next(err); }
};
const adminCreate = async (req, res, next) => {
  try { return success(res, { brand: await brandsService.adminCreate(req.body) }, 'Brand created', 201); }
  catch (err) { next(err); }
};
const adminUpdate = async (req, res, next) => {
  try { return success(res, { brand: await brandsService.adminUpdate(req.params.id, req.body) }, 'Brand updated'); }
  catch (err) { next(err); }
};
const adminRemove = async (req, res, next) => {
  try {
    const result = await brandsService.adminRemove(req.params.id);
    return success(res, result, result.message);
  } catch (err) { next(err); }
};

module.exports = { list, adminList, adminCreate, adminUpdate, adminRemove };
