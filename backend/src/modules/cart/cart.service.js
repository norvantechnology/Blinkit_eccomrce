const env = require('../../config/env');
const storeContext = require('../../config/store-context');
const redis = require('../../config/redis');
const prisma = require('../../config/database');
const { AppError } = require('../../utils/errors');
const { toNumber, stockFromInventory } = require('../../utils/productCard');
const cartRepository = require('./cart.repository');

const requireStoreId = () => {
  const id = storeContext.getStoreId() || env.defaultStoreId;
  if (!id) throw new AppError('DEFAULT_STORE_ID is not configured', 500);
  return id;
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

const isPeakDemandWindow = () => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const hour = Number(parts.find((p) => p.type === 'hour')?.value || 0);
  const minute = Number(parts.find((p) => p.type === 'minute')?.value || 0);
  const mins = hour * 60 + minute;
  // Lunch (12:00-14:30) and evening (19:00-22:00) quick-commerce peak windows
  return (mins >= 12 * 60 && mins < 14 * 60 + 30) || (mins >= 19 * 60 && mins < 22 * 60);
};

const feesFromSettings = async (storeId) => {
  const keys = [
    'delivery_fee',
    'platform_fee',
    'handling_fee',
    'small_cart_fee',
    'small_cart_above',
    'high_demand_surge_mode',
    'high_demand_surge_fee',
    'high_demand_surge_above',
    'high_demand_order_threshold',
    'tax_percent',
    'free_delivery_above',
    'min_order_value',
  ];
  const rows = await prisma.storeSetting.findMany({
    where: { storeId, key: { in: keys } },
  });
  const rawMap = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const num = (key, fallback) => {
    if (rawMap[key] === undefined) return fallback;
    const n = Number(rawMap[key]);
    return Number.isFinite(n) ? n : fallback;
  };

  const surgeMode = String(rawMap.high_demand_surge_mode || 'auto').toLowerCase();
  const orderThreshold = num('high_demand_order_threshold', 5);
  let surgeActive = false;
  if (surgeMode === 'on' || surgeMode === 'true' || surgeMode === '1') {
    surgeActive = true;
  } else if (surgeMode === 'auto') {
    if (isPeakDemandWindow()) {
      surgeActive = true;
    } else {
      const activeOrders = await prisma.order.count({
        where: {
          storeId,
          status: { in: ['placed', 'accepted', 'picking', 'packing', 'rider_assigned', 'out_for_delivery'] },
        },
      });
      surgeActive = activeOrders >= orderThreshold;
    }
  }

  return {
    deliveryFee: num('delivery_fee', 35),
    platformFee: num('platform_fee', 0),
    handlingFee: num('handling_fee', 14),
    smallCartFee: num('small_cart_fee', 25),
    smallCartAbove: num('small_cart_above', 99),
    surgeActive,
    surgeFee: num('high_demand_surge_fee', 30),
    surgeAbove: num('high_demand_surge_above', 499),
    taxPercent: num('tax_percent', 0),
    freeDeliveryAbove: num('free_delivery_above', 149),
    minOrderValue: num('min_order_value', 0),
  };
};

const computeBillBreakdown = (fees, { subtotal, discountAmount = 0, hasItems = true }) => {
  if (!hasItems) {
    return {
      deliveryFee: 0,
      platformFee: 0,
      handlingFee: 0,
      smallOrderFee: 0,
      surgeCharge: 0,
      taxAmount: 0,
      total: 0,
    };
  }
  const netSubtotal = Math.max(0, subtotal - discountAmount);
  const deliveryFee = netSubtotal >= fees.freeDeliveryAbove ? 0 : fees.deliveryFee;
  const platformFee = fees.platformFee;
  const handlingFee = fees.handlingFee;
  const applySurge = fees.surgeActive && fees.surgeFee > 0 && subtotal < fees.surgeAbove;
  const surgeCharge = applySurge ? fees.surgeFee : 0;
  // Blinkit applies small cart charge when normal demand; surge replaces small cart fee when active
  const smallOrderFee =
    !applySurge && fees.smallCartAbove > 0 && subtotal < fees.smallCartAbove
      ? fees.smallCartFee
      : 0;
  const taxAmount = Math.round(netSubtotal * (fees.taxPercent / 100) * 100) / 100;
  const total =
    Math.round(
      (netSubtotal + deliveryFee + platformFee + handlingFee + smallOrderFee + surgeCharge + taxAmount) *
        100,
    ) / 100;

  return {
    deliveryFee,
    platformFee,
    handlingFee,
    smallOrderFee,
    surgeCharge,
    taxAmount,
    total,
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

  const hasItems = activeItems.length > 0;
  let discountAmount = 0;
  let couponInvalidReason = null;
  if (hasItems && cart.couponCode) {
    try {
      const coupon = await findActiveCoupon(cart.storeId, cart.couponCode);
      if (!coupon) {
        couponInvalidReason = 'Coupon is no longer valid';
      } else if (subtotal < toNumber(coupon.minOrderValue)) {
        couponInvalidReason = `Add items worth ₹${toNumber(coupon.minOrderValue)} to use ${coupon.code}`;
        discountAmount = 0;
      } else {
        discountAmount = computeCouponDiscount(coupon, subtotal);
      }
    } catch (_) {
      couponInvalidReason = 'Coupon could not be applied';
    }
  }

  const computed = computeBillBreakdown(fees, { subtotal, discountAmount, hasItems });

  return {
    id: cart.id,
    couponCode: cart.couponCode,
    couponInvalidReason,
    items: activeItems,
    savedForLater,
    summary: {
      itemCount: activeItems.reduce((n, i) => n + i.quantity, 0),
      subtotal: Math.round(subtotal * 100) / 100,
      deliveryFee: computed.deliveryFee,
      deliveryFeeBase: fees.deliveryFee,
      platformFee: computed.platformFee,
      handlingFee: computed.handlingFee,
      smallOrderFee: computed.smallOrderFee,
      smallCartAbove: fees.smallCartAbove,
      surgeCharge: computed.surgeCharge,
      surgeFreeAbove: fees.surgeAbove,
      isHighDemandSurge: fees.surgeActive,
      taxAmount: computed.taxAmount,
      discountAmount,
      freeDeliveryAbove: fees.freeDeliveryAbove,
      total: computed.total,
    },
  };
};

const findActiveCoupon = async (storeId, code) => {
  if (!code) return null;
  const now = new Date();
  return prisma.coupon.findFirst({
    where: {
      storeId,
      code: String(code).trim().toUpperCase(),
      isActive: true,
      validFrom: { lte: now },
      validTo: { gte: now },
    },
  });
};

const computeCouponDiscount = (coupon, subtotal) => {
  if (!coupon) return 0;
  let discount = 0;
  if (coupon.discountType === 'percent') {
    discount = (subtotal * toNumber(coupon.discountValue)) / 100;
    if (coupon.maxDiscount != null) {
      discount = Math.min(discount, toNumber(coupon.maxDiscount));
    }
  } else {
    discount = toNumber(coupon.discountValue);
  }
  return Math.round(Math.min(discount, subtotal) * 100) / 100;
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
  const coupon = await findActiveCoupon(storeId, code);
  if (!coupon) throw new AppError('Invalid or expired coupon', 400);

  // Compute live cart subtotal before attaching (Blinkit rejects below min)
  const current = await getCart(userId);
  const subtotal = current.summary?.subtotal || 0;
  const minOrder = toNumber(coupon.minOrderValue);
  if (minOrder > 0 && subtotal < minOrder) {
    throw new AppError(`Add items worth ₹${minOrder} to use ${coupon.code}`, 400);
  }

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
  feesFromSettings,
  computeBillBreakdown,
};
