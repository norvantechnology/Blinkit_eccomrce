const env = require('../../config/env');
const redis = require('../../config/redis');
const prisma = require('../../config/database');
const { AppError } = require('../../utils/errors');
const { toNumber, stockFromInventory } = require('../../utils/productCard');
const cartRepository = require('./cart.repository');

const requireStoreId = () => {
  if (!env.defaultStoreId) throw new AppError('DEFAULT_STORE_ID is not configured', 500);
  return env.defaultStoreId;
};

const cacheKey = (userId) => `cart:${userId}`;

const invalidate = async (userId) => {
  try { await redis.del(cacheKey(userId)); } catch (_) { /* ignore */ }
};

const getOrCreate = async (userId) => {
  const storeId = requireStoreId();
  let cart = await cartRepository.findByUserStore(userId, storeId);
  if (!cart) cart = await cartRepository.createCart(userId, storeId);
  return cart;
};

const feesFromSettings = async (storeId) => {
  const keys = [
    'delivery_fee',
    'platform_fee',
    'handling_fee',
    'tax_percent',
    'free_delivery_above',
  ];
  const rows = await prisma.storeSetting.findMany({
    where: { storeId, key: { in: keys } },
  });
  const map = Object.fromEntries(rows.map((r) => [r.key, Number(r.value) || 0]));
  return {
    deliveryFee: map.delivery_fee || 0,
    platformFee: map.platform_fee || 0,
    handlingFee: map.handling_fee || 0,
    taxPercent: map.tax_percent || 0,
    freeDeliveryAbove: map.free_delivery_above || 199,
  };
};

const formatCart = async (cart) => {
  const fees = await feesFromSettings(cart.storeId);
  const activeItems = [];
  const savedForLater = [];
  let subtotal = 0;

  for (const item of cart.items) {
    const v = item.variant;
    const p = v.product;
    const line = {
      id: item.id,
      quantity: item.quantity,
      savedForLater: item.savedForLater,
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
      lineTotal: toNumber(v.sellingPrice) * item.quantity,
    };
    if (item.savedForLater) savedForLater.push(line);
    else {
      activeItems.push(line);
      subtotal += line.lineTotal;
    }
  }

  // Empty cart: no fees (Blinkit-like). With items: waive delivery above threshold.
  const hasItems = activeItems.length > 0;
  const deliveryFee = !hasItems
    ? 0
    : subtotal >= fees.freeDeliveryAbove
      ? 0
      : fees.deliveryFee;
  const platformFee = hasItems ? fees.platformFee : 0;
  const handlingFee = hasItems ? fees.handlingFee : 0;
  const taxAmount = hasItems
    ? Math.round(subtotal * (fees.taxPercent / 100) * 100) / 100
    : 0;
  const discountAmount = 0;
  const total = hasItems
    ? Math.round(
        (subtotal + deliveryFee + platformFee + handlingFee + taxAmount - discountAmount) * 100,
      ) / 100
    : 0;

  return {
    id: cart.id,
    couponCode: cart.couponCode,
    items: activeItems,
    savedForLater,
    summary: {
      itemCount: activeItems.reduce((n, i) => n + i.quantity, 0),
      subtotal: Math.round(subtotal * 100) / 100,
      deliveryFee,
      platformFee,
      handlingFee,
      taxAmount,
      discountAmount,
      freeDeliveryAbove: fees.freeDeliveryAbove,
      total,
    },
  };
};

const getCart = async (userId) => {
  try {
    const cached = await redis.get(cacheKey(userId));
    if (cached) return JSON.parse(cached);
  } catch (_) { /* ignore */ }

  const cart = await getOrCreate(userId);
  const formatted = await formatCart(cart);
  try { await redis.set(cacheKey(userId), JSON.stringify(formatted), 'EX', 60); } catch (_) { /* ignore */ }
  return formatted;
};

const addItem = async (userId, { variantId, quantity }) => {
  const storeId = requireStoreId();
  const variant = await cartRepository.findVariantWithStock(variantId, storeId);
  if (!variant) throw new AppError('Product variant not found', 404);
  const stock = stockFromInventory(variant.inventory);
  if (stock < quantity) {
    throw new AppError('OUT_OF_STOCK', 409);
  }
  const cart = await getOrCreate(userId);
  const existing = await cartRepository.findItemByVariant(cart.id, variantId);
  if (existing) {
    const nextQty = existing.savedForLater ? quantity : existing.quantity + quantity;
    if (stock < nextQty) throw new AppError('OUT_OF_STOCK', 409);
    await cartRepository.updateItem(existing.id, { quantity: nextQty, savedForLater: false });
  } else {
    await cartRepository.createItem({ cartId: cart.id, variantId, quantity, savedForLater: false });
  }
  await invalidate(userId);
  return getCart(userId);
};

const updateItem = async (userId, itemId, { quantity }) => {
  if (quantity === 0) return removeItem(userId, itemId);
  const cart = await getOrCreate(userId);
  const item = await cartRepository.findItem(itemId, cart.id);
  if (!item) throw new AppError('Cart item not found', 404);
  const stock = stockFromInventory(item.variant.inventory);
  if (stock < quantity) throw new AppError('OUT_OF_STOCK', 409);
  await cartRepository.updateItem(itemId, { quantity });
  await invalidate(userId);
  return getCart(userId);
};

const removeItem = async (userId, itemId) => {
  const cart = await getOrCreate(userId);
  const item = await cartRepository.findItem(itemId, cart.id);
  if (!item) throw new AppError('Cart item not found', 404);
  await cartRepository.deleteItem(itemId);
  await invalidate(userId);
  return getCart(userId);
};

const clearCart = async (userId) => {
  const cart = await getOrCreate(userId);
  await cartRepository.clearItems(cart.id);
  await cartRepository.setCoupon(cart.id, null);
  await invalidate(userId);
  return getCart(userId);
};

const saveForLater = async (userId, itemId) => {
  const cart = await getOrCreate(userId);
  const item = await cartRepository.findItem(itemId, cart.id);
  if (!item) throw new AppError('Cart item not found', 404);
  await cartRepository.updateItem(itemId, { savedForLater: !item.savedForLater });
  await invalidate(userId);
  return getCart(userId);
};

const applyCoupon = async (userId, code) => {
  const storeId = requireStoreId();
  const now = new Date();
  const coupon = await prisma.coupon.findFirst({
    where: {
      storeId,
      code: String(code || '').trim().toUpperCase(),
      isActive: true,
      validFrom: { lte: now },
      validTo: { gte: now },
    },
  });
  if (!coupon) throw new AppError('Invalid or expired coupon', 400);
  const cart = await getOrCreate(userId);
  await cartRepository.setCoupon(cart.id, coupon.code);
  await invalidate(userId);
  return getCart(userId);
};

const removeCoupon = async (userId) => {
  const cart = await getOrCreate(userId);
  await cartRepository.setCoupon(cart.id, null);
  await invalidate(userId);
  return getCart(userId);
};

module.exports = {
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
  saveForLater,
  applyCoupon,
  removeCoupon,
  invalidate,
};
