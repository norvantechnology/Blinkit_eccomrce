const storesService = require('./stores.service');
const { success } = require('../../utils/response');

const listStores = async (_req, res, next) => {
  try {
    return success(res, { stores: await storesService.listStores() });
  } catch (err) {
    next(err);
  }
};

const findNearestStore = async (req, res, next) => {
  try {
    const result = await storesService.findNearestStore(req.query.lat, req.query.lng);
    return success(res, result);
  } catch (err) {
    next(err);
  }
};

const adminListStores = async (_req, res, next) => {
  try {
    return success(res, { stores: await storesService.listStores({ includeInactive: true }) });
  } catch (err) {
    next(err);
  }
};

const adminCreateStore = async (req, res, next) => {
  try {
    const store = await storesService.createStore(req.body);
    return success(res, { store }, 'Dark store created', 201);
  } catch (err) {
    next(err);
  }
};

const adminUpdateStore = async (req, res, next) => {
  try {
    const store = await storesService.updateStore(req.params.id, req.body);
    return success(res, { store }, 'Dark store updated');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listStores,
  findNearestStore,
  adminListStores,
  adminCreateStore,
  adminUpdateStore,
};

