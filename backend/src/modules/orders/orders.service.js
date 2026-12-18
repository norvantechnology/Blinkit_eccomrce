const env = require('../../config/env');
const storeContext = require('../../config/store-context');
const prisma = require('../../config/database');
const { AppError } = require('../../utils/errors');
const { toNumber, stockFromInventory } = require('../../utils/productCard');
const cartService = require('../cart/cart.service');
const cartRepository = require('../cart/cart.repository');
const ordersRepository = require('./orders.repository');

const requireStoreId = () => {
  const id = storeContext.getStoreId() || env.defaultStoreId;
  if (!id) throw new AppError('DEFAULT_STORE_ID is not configured', 500);
  return id;
};

const nextOrderNumber = () => {
  const n = Date.now().toString(36).toUpperCase();
  const r = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `TG${n}${r}`;
};

const formatMoney = (v) => Math.round(Number(v || 0) * 100) / 100;

const formatOrder = (order) => {
  if (!order) return null;
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    subtotal: toNumber(order.subtotal),
    deliveryFee: toNumber(order.deliveryFee),
    platformFee: toNumber(order.platformFee),
    handlingFee: toNumber(order.handlingFee),
    smallOrderFee: toNumber(order.smallOrderFee),
    surgeCharge: toNumber(order.surgeCharge),
    taxAmount: toNumber(order.taxAmount),
    discountAmount: toNumber(order.discountAmount),
    walletAmountUsed: toNumber(order.walletAmountUsed),
    totalAmount: toNumber(order.totalAmount),
    deliveryInstructions: order.deliveryInstructions,
    estimatedDeliveryAt: order.estimatedDeliveryAt,
    deliveredAt: order.deliveredAt,
    cancelledAt: order.cancelledAt,
    cancelReason: order.cancelReason,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    address: order.address
      ? {
          id: order.address.id,
          label: order.address.label,
          fullAddress: order.address.fullAddress,
          landmark: order.address.landmark,
        }
      : null,
    payment: order.payment
      ? {
          id: order.payment.id,
          method: order.payment.method,
          status: order.payment.status,
          amount: toNumber(order.payment.amount),
          gatewayReference: order.payment.gatewayReference,
          paidAt: order.payment.paidAt,
        }
      : null,
    coupon: order.coupon
      ? { id: order.coupon.id, code: order.coupon.code, description: order.coupon.description }
      : null,
    items: (order.items || []).map((i) => ({
      id: i.id,
      variantId: i.variantId,
      name: i.productNameSnapshot,
      quantity: i.quantity,
      unitPrice: toNumber(i.unitPrice),
      totalPrice: toNumber(i.totalPrice),
      imageUrl: i.imageUrlSnapshot,
    })),
    history: (order.history || []).map((h) => ({
      id: h.id,
      status: h.status,
      note: h.note,
      createdAt: h.createdAt,
    })),
    rider: order.assignment?.rider
      ? {
          id: order.assignment.rider.id,
          name: order.assignment.rider.name,
          phone: order.assignment.rider.phone,
          vehicleType: order.assignment.rider.vehicleType,
          status: order.assignment.status,
        }
      : null,
  };
};

const findCoupon = async (storeId, code) => {
  if (!code) return null;
  const now = new Date();
  return prisma.coupon.findFirst({
    where: {
      storeId,
      code: code.trim().toUpperCase(),
      isActive: true,
      validFrom: { lte: now },
      validTo: { gte: now },
    },
  });
};

const computeDiscount = (coupon, subtotal) => {
  if (!coupon) return 0;
  if (subtotal < toNumber(coupon.minOrderValue)) {
    throw new AppError(`Minimum order ₹${toNumber(coupon.minOrderValue)} required for coupon`, 400);
  }
  let discount = 0;
  if (coupon.discountType === 'percent') {
    discount = (subtotal * toNumber(coupon.discountValue)) / 100;
    if (coupon.maxDiscount != null) discount = Math.min(discount, toNumber(coupon.maxDiscount));
  } else {
    discount = toNumber(coupon.discountValue);
  }
  return formatMoney(Math.min(discount, subtotal));
};

const buildBillFromCart = async (userId, { couponCode, walletAmount = 0 } = {}) => {
  const storeId = requireStoreId();
  const cart = await cartService.getCart(userId);
  const items = cart.items || [];
  if (!items.length) throw new AppError('Cart is empty', 400);

  const subtotal = formatMoney(items.reduce((s, i) => s + i.lineTotal, 0));
  const fees = await cartService.feesFromSettings(storeId);
  if (fees.minOrderValue && subtotal < fees.minOrderValue) {
    throw new AppError(`Minimum order value is ₹${fees.minOrderValue}`, 400);
  }

  const coupon = await findCoupon(storeId, couponCode);
  const discountAmount = computeDiscount(coupon, subtotal);
  const computed = cartService.computeBillBreakdown(fees, {
    subtotal,
    discountAmount,
    hasItems: true,
  });
  let total = computed.total;

  let walletApplied = formatMoney(walletAmount || 0);
  if (walletApplied > 0) {
    const wallet = await prisma.wallet.findUnique({ where: { userId } });
    const bal = toNumber(wallet?.balance);
    if (walletApplied > bal) throw new AppError('Insufficient wallet balance', 400);
    walletApplied = Math.min(walletApplied, total);
    total = formatMoney(total - walletApplied);
  }

  return {
    items,
    coupon,
    bill: {
      itemCount: cart.summary?.itemCount || items.reduce((n, i) => n + i.quantity, 0),
      subtotal,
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
      walletAmountUsed: walletApplied,
      freeDeliveryAbove: fees.freeDeliveryAbove,
      total,
      currency: 'INR',
    },
  };
};

const checkoutSummary = async (userId, body = {}) => {
  const { bill, items, coupon } = await buildBillFromCart(userId, body);
  return {
    items: items.map((i) => ({
      id: i.id,
      quantity: i.quantity,
      lineTotal: i.lineTotal,
      product: i.product,
      variant: i.variant,
    })),
    bill,
    coupon: coupon ? { code: coupon.code, description: coupon.description } : null,
  };
};

const emitOrderUpdate = (order) => {
  try {
    const { getIo } = require('../../sockets');
    const io = getIo();
    if (io) io.to(`order:${order.id}`).emit('order:status', formatOrder(order));
  } catch (_) {
    /* socket optional at boot */
  }
};

const placeOrder = async (userId, body) => {
  const storeId = requireStoreId();
  const address = await prisma.address.findFirst({ where: { id: body.addressId, userId } });
  if (!address) throw new AppError('Address not found', 404);

  const { bill, items, coupon } = await buildBillFromCart(userId, body);
  const method = body.paymentMethod;

  // stock check
  for (const line of items) {
    const variant = await cartRepository.findVariantWithStock(line.variant.id, storeId);
    const stock = stockFromInventory(variant?.inventory);
    if (!variant || stock < line.quantity) {
      throw new AppError(`OUT_OF_STOCK: ${line.product?.name || line.variant.id}`, 409);
    }
  }

  if (method === 'wallet' && bill.total > 0) {
    throw new AppError('Wallet amount does not cover full order total', 400);
  }

  const eta = new Date(Date.now() + 12 * 60 * 1000);

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        storeId,
        userId,
        addressId: address.id,
        orderNumber: nextOrderNumber(),
        status: 'placed',
        subtotal: bill.subtotal,
        deliveryFee: bill.deliveryFee,
        platformFee: bill.platformFee,
        handlingFee: bill.handlingFee,
        smallOrderFee: bill.smallOrderFee,
        surgeCharge: bill.surgeCharge,
        taxAmount: bill.taxAmount,
        discountAmount: bill.discountAmount,
        walletAmountUsed: bill.walletAmountUsed,
        totalAmount: bill.total,
        couponId: coupon?.id || null,
        deliveryInstructions: body.deliveryInstructions || null,
        estimatedDeliveryAt: eta,
        items: {
          create: items.map((i) => ({
            variantId: i.variant.id,
            productNameSnapshot: i.product?.name || 'Item',
            quantity: i.quantity,
            unitPrice: i.variant.sellingPrice ?? i.variant.mrp ?? 0,
            discountAmount: 0,
            totalPrice: i.lineTotal,
            imageUrlSnapshot: i.product?.imageUrl || null,
          })),
        },
        history: {
          create: { status: 'placed', note: 'Order placed' },
        },
        payment: {
          create: {
            method,
            amount: bill.total,
            status: method === 'cod' || method === 'wallet' ? 'success' : 'pending',
            gatewayReference: method === 'cod' ? `COD-${Date.now()}` : null,
            paidAt: method === 'cod' || method === 'wallet' ? new Date() : null,
          },
        },
      },
      include: ordersRepository.orderInclude,
    });

    // decrement inventory
    for (const line of items) {
      await tx.inventory.updateMany({
        where: { variantId: line.variant.id, storeId },
        data: { quantityAvailable: { decrement: line.quantity } },
      });
    }

    if (coupon) {
      await tx.coupon.update({
        where: { id: coupon.id },
        data: { usedCount: { increment: 1 } },
      });
    }

    if (bill.walletAmountUsed > 0) {
      const wallet = await tx.wallet.upsert({
        where: { userId },
        update: {},
        create: { userId, balance: 0 },
      });
      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: { decrement: bill.walletAmountUsed } },
      });
      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          type: 'debit',
          amount: bill.walletAmountUsed,
          reason: 'Order payment',
          referenceOrderId: created.id,
        },
      });
    }

    // clear cart items
    const cart = await tx.cart.findUnique({ where: { userId_storeId: { userId, storeId } } });
    if (cart) {
      await tx.cartItem.deleteMany({ where: { cartId: cart.id, savedForLater: false } });
      await tx.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
    }

    return created;
  });

  await cartService.invalidate(userId);
  emitOrderUpdate(order);
  return formatOrder(order);
};

const listOrders = async (userId, { page = 1, limit = 20 } = {}) => {
  const take = Math.min(50, Number(limit) || 20);
  const skip = (Math.max(1, Number(page) || 1) - 1) * take;
  const [rows, total] = await Promise.all([
    ordersRepository.findManyByUser(userId, { skip, take }),
    ordersRepository.countByUser(userId),
  ]);
  return {
    orders: rows.map(formatOrder),
    pagination: { total, page: Math.floor(skip / take) + 1, limit: take, totalPages: Math.ceil(total / take) || 1 },
  };
};

const getOrder = async (userId, id) => {
  const order = await ordersRepository.findByIdForUser(id, userId);
  if (!order) throw new AppError('Order not found', 404);
  return formatOrder(order);
};

const trackOrder = async (userId, id) => {
  const order = await getOrder(userId, id);
  return {
    order,
    tracking: {
      status: order.status,
      estimatedDeliveryAt: order.estimatedDeliveryAt,
      rider: order.rider,
      // Socket channel for live updates
      socketRoom: `order:${order.id}`,
    },
  };
};

const cancelOrder = async (userId, id, reason) => {
  const order = await ordersRepository.findByIdForUser(id, userId);
  if (!order) throw new AppError('Order not found', 404);
  if (['delivered', 'cancelled', 'returned'].includes(order.status)) {
    throw new AppError('Order cannot be cancelled', 400);
  }
  if (['out_for_delivery', 'rider_assigned'].includes(order.status)) {
    throw new AppError('Order is already out for delivery', 400);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.order.update({
      where: { id },
      data: {
        status: 'cancelled',
        cancelledAt: new Date(),
        cancelReason: reason || 'Cancelled by user',
      },
      include: ordersRepository.orderInclude,
    });
    await tx.orderStatusHistory.create({
      data: { orderId: id, status: 'cancelled', note: reason || 'Cancelled by user' },
    });
    // restock
    for (const item of order.items) {
      await tx.inventory.updateMany({
        where: { variantId: item.variantId, storeId: order.storeId },
        data: { quantityAvailable: { increment: item.quantity } },
      });
    }
    return next;
  });

  emitOrderUpdate(updated);
  return formatOrder(updated);
};

const reorder = async (userId, id) => {
  const order = await ordersRepository.findByIdForUser(id, userId);
  if (!order) throw new AppError('Order not found', 404);
  for (const item of order.items) {
    try {
      await cartService.addItem(userId, { variantId: item.variantId, quantity: item.quantity });
    } catch (_) {
      /* skip OOS lines */
    }
  }
  return cartService.getCart(userId);
};

const emitSupportMessage = (orderId, msg) => {
  try {
    const { getIo } = require('../../sockets');
    getIo().to(`order:${orderId}`).emit('support:message', msg);
  } catch (_) {
    /* ignore if sockets not initialized */
  }
};

const reportIssue = async (userId, id, body) => {
  const order = await ordersRepository.findByIdForUser(id, userId);
  if (!order) throw new AppError('Order not found', 404);
  const issue = await ordersRepository.createIssue({
    orderId: id,
    orderItemId: body.itemId || null,
    userId,
    type: body.type,
    description: body.description,
    images: body.images || null,
  });
  if (issue.messages?.[0]) {
    emitSupportMessage(id, issue.messages[0]);
  }
  return issue;
};

const listOrderIssues = async (userId, id) => {
  const order = await ordersRepository.findByIdForUser(id, userId);
  if (!order) throw new AppError('Order not found', 404);
  return ordersRepository.findIssuesByOrderForUser(id, userId);
};

const addCustomerMessage = async (userId, orderId, issueId, message) => {
  const text = String(message || '').trim();
  if (!text) throw new AppError('Message is required', 400);
  const issue = await ordersRepository.findIssueByIdForUser(issueId, orderId, userId);
  if (!issue) throw new AppError('Support ticket not found', 404);
  if (issue.status === 'resolved' || issue.status === 'rejected') {
    throw new AppError('This support ticket is closed', 400);
  }
  const created = await ordersRepository.createSupportMessage({
    issueId,
    senderType: 'customer',
    senderId: userId,
    message: text.slice(0, 1000),
  });
  emitSupportMessage(orderId, created);
  return created;
};

module.exports = {
  checkoutSummary,
  placeOrder,
  listOrders,
  getOrder,
  trackOrder,
  cancelOrder,
  reorder,
  reportIssue,
  listOrderIssues,
  addCustomerMessage,
  emitSupportMessage,
  formatOrder,
  emitOrderUpdate,
};
