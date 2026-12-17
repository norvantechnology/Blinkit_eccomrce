const env = require('../../config/env');
const prisma = require('../../config/database');
const { AppError } = require('../../utils/errors');
const { toNumber, stockFromInventory } = require('../../utils/productCard');
const wishlistRepository = require('./wishlist.repository');
const cartService = require('../cart/cart.service');

const requireStoreId = () => {
  if (!env.defaultStoreId) throw new AppError('DEFAULT_STORE_ID is not configured', 500);
  return env.defaultStoreId;
};

const format = (row) => {
  const v = row.variant;
  const p = v.product;
  return {
    id: row.id,
    createdAt: row.createdAt,
    variant: {
      id: v.id,
      sku: v.sku,
      weightOrSize: v.weightOrSize,
      mrp: toNumber(v.mrp),
      sellingPrice: toNumber(v.sellingPrice),
      discountPercent: toNumber(v.discountPercent),
      stock: stockFromInventory(v.inventory),
    },
    product: {
      id: p.id,
      name: p.name,
      slug: p.slug,
      imageUrl: p.images?.[0]?.cdnUrl || null,
      brand: p.brand ? { id: p.brand.id, name: p.brand.name } : null,
    },
  };
};

const list = async (userId) => {
  const rows = await wishlistRepository.findByUser(userId);
  return rows.map(format);
};

const add = async (userId, variantId) => {
  const storeId = requireStoreId();
  const variant = await prisma.productVariant.findFirst({
    where: { id: variantId, isActive: true, product: { storeId, deletedAt: null, isActive: true } },
  });
  if (!variant) throw new AppError('Variant not found', 404);
  const existing = await wishlistRepository.findByVariant(userId, variantId);
  if (existing) return format(await wishlistRepository.findById(existing.id, userId));
  const row = await wishlistRepository.create({ userId, variantId });
  return format(row);
};

const remove = async (userId, id) => {
  const row = await wishlistRepository.findById(id, userId);
  if (!row) throw new AppError('Wishlist item not found', 404);
  await wishlistRepository.remove(id);
  return { message: 'Removed from wishlist' };
};

const moveToCart = async (userId, id) => {
  const row = await wishlistRepository.findById(id, userId);
  if (!row) throw new AppError('Wishlist item not found', 404);
  const cart = await cartService.addItem(userId, { variantId: row.variantId, quantity: 1 });
  await wishlistRepository.remove(id);
  return cart;
};

module.exports = { list, add, remove, moveToCart };
