const env = require('../../config/env');
const { AppError } = require('../../utils/errors');
const inventoryRepository = require('./inventory.repository');

const requireStoreId = () => {
  if (!env.defaultStoreId) throw new AppError('DEFAULT_STORE_ID is not configured', 500);
  return env.defaultStoreId;
};

const format = (row) => ({
  id: row.id,
  variantId: row.variantId,
  quantityAvailable: row.quantityAvailable,
  quantityReserved: row.quantityReserved,
  lowStockThreshold: row.lowStockThreshold,
  product: row.variant?.product || null,
  sku: row.variant?.sku || null,
  updatedAt: row.updatedAt,
});

const list = async () => {
  const rows = await inventoryRepository.list(requireStoreId());
  return rows.map(format);
};

const adjust = async (variantId, body) => {
  const storeId = requireStoreId();
  const row = await inventoryRepository.findByVariant(variantId, storeId);
  if (!row) throw new AppError('Inventory not found', 404);
  let quantityAvailable = row.quantityAvailable;
  if (body.quantityAvailable !== undefined) quantityAvailable = body.quantityAvailable;
  if (body.delta !== undefined) quantityAvailable = Math.max(0, quantityAvailable + body.delta);
  const updated = await inventoryRepository.update(row.id, {
    quantityAvailable,
    ...(body.lowStockThreshold !== undefined && { lowStockThreshold: body.lowStockThreshold }),
  });
  return format({ ...updated, variant: row.variant });
};

module.exports = { list, adjust };
