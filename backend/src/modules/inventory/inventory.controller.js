const inventoryService = require('./inventory.service');
const { success } = require('../../utils/response');
const list = async (_req, res, next) => {
  try { return success(res, { inventory: await inventoryService.list() }); }
  catch (err) { next(err); }
};
const adjust = async (req, res, next) => {
  try { return success(res, { inventory: await inventoryService.adjust(req.params.variantId, req.body) }, 'Inventory updated'); }
  catch (err) { next(err); }
};
module.exports = { list, adjust };
