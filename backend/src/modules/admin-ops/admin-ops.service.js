const bcrypt = require('bcryptjs');
const prisma = require('../../config/database');
const env = require('../../config/env');
const storeContext = require('../../config/store-context');
const { AppError } = require('../../utils/errors');
const { emitOrderUpdate, emitSupportMessage } = require('../orders/orders.service');
const { getOrderReviewForAdmin } = require('../reviews/reviews.service');

const requireStoreId = () => {
  const id = storeContext.getStoreId() || env.defaultStoreId;
  if (!id) throw new AppError('DEFAULT_STORE_ID is not configured', 500);
  return id;
};

const DEFAULT_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', isDefault: true, isActive: true },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', isDefault: false, isActive: true },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', isDefault: false, isActive: true },
];

const toNum = (v) => (v == null ? 0 : Number(v));

const getDashboard = async () => {
  const storeId = requireStoreId();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [
    totalCustomers,
    totalProducts,
    activeProducts,
    ordersTotal,
    ordersToday,
    deliveredAgg,
    todayAgg,
    pendingOrders,
    cancelledOrders,
    lowStockList,
    recentOrders,
  ] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.product.count({ where: { storeId, deletedAt: null } }),
    prisma.product.count({ where: { storeId, deletedAt: null, isActive: true } }),
    prisma.order.count({ where: { storeId } }),
    prisma.order.count({ where: { storeId, createdAt: { gte: startOfDay } } }),
    prisma.order.aggregate({
      where: { storeId, status: { notIn: ['cancelled', 'returned'] } },
      _sum: { totalAmount: true },
    }),
    prisma.order.aggregate({
      where: { storeId, createdAt: { gte: startOfDay }, status: { notIn: ['cancelled', 'returned'] } },
      _sum: { totalAmount: true },
    }),
    prisma.order.count({
      where: { storeId, status: { in: ['placed', 'accepted', 'picking', 'packing', 'rider_assigned', 'out_for_delivery'] } },
    }),
    prisma.order.count({ where: { storeId, status: 'cancelled' } }),
    prisma.inventory.findMany({
      where: { storeId, quantityAvailable: { lte: 10 } },
      include: { variant: { include: { product: { select: { id: true, name: true, slug: true } } } } },
      orderBy: { quantityAvailable: 'asc' },
      take: 10,
    }),
    prisma.order.findMany({
      where: { storeId },
      include: {
        user: { select: { id: true, name: true, phone: true, email: true } },
        payment: { select: { method: true, status: true, amount: true } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
  ]);

  const revenueTotal = toNum(deliveredAgg._sum.totalAmount);
  const revenueToday = toNum(todayAgg._sum.totalAmount);
  const avgOrderValue = ordersTotal > 0 ? Math.round((revenueTotal / ordersTotal) * 100) / 100 : 0;

  return {
    metrics: {
      totalCustomers,
      totalProducts,
      activeProducts,
      ordersTotal,
      ordersToday,
      pendingOrders,
      cancelledOrders,
      revenueTotal,
      revenueToday,
      avgOrderValue,
    },
    lowStock: lowStockList.map((inv) => ({
      id: inv.id,
      variantId: inv.variantId,
      sku: inv.variant?.sku || '',
      weightOrSize: inv.variant?.weightOrSize || '',
      quantityAvailable: inv.quantityAvailable,
      lowStockThreshold: inv.lowStockThreshold,
      product: inv.variant?.product || null,
    })),
    recentOrders: recentOrders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      totalAmount: toNum(o.totalAmount),
      itemCount: o._count.items,
      customerName: o.user?.name || o.user?.phone || o.user?.email || 'Guest',
      paymentMethod: o.payment?.method || 'cod',
      paymentStatus: o.payment?.status || 'pending',
      createdAt: o.createdAt,
    })),
  };
};

const listOrders = async ({ status, q, page = 1, limit = 25 }) => {
  const storeId = requireStoreId();
  const take = Math.min(200, Math.max(1, Number(limit) || 25));
  const skip = (Math.max(1, Number(page) || 1) - 1) * take;

  const where = {
    storeId,
    ...(status ? { status } : {}),
    ...(q
      ? {
          OR: [
            { orderNumber: { contains: q, mode: 'insensitive' } },
            { user: { name: { contains: q, mode: 'insensitive' } } },
            { user: { phone: { contains: q, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, phone: true, email: true } },
        address: { select: { label: true, fullAddress: true, landmark: true } },
        payment: true,
        assignment: { include: { rider: { select: { id: true, name: true, phone: true } } } },
        _count: { select: { items: true, issues: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    orders: rows.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      subtotal: toNum(o.subtotal),
      deliveryFee: toNum(o.deliveryFee),
      discountAmount: toNum(o.discountAmount),
      totalAmount: toNum(o.totalAmount),
      cancelReason: o.cancelReason,
      createdAt: o.createdAt,
      deliveredAt: o.deliveredAt,
      cancelledAt: o.cancelledAt,
      customer: o.user,
      address: o.address,
      payment: o.payment
        ? {
            id: o.payment.id,
            method: o.payment.method,
            status: o.payment.status,
            amount: toNum(o.payment.amount),
            gatewayReference: o.payment.gatewayReference,
          }
        : null,
      rider: o.assignment?.rider || null,
      itemCount: o._count.items,
      issueCount: o._count.issues,
    })),
    pagination: {
      page: Number(page) || 1,
      limit: take,
      total,
      totalPages: Math.max(1, Math.ceil(total / take)),
    },
  };
};

const getOrderById = async (id) => {
  const storeId = requireStoreId();
  const o = await prisma.order.findFirst({
    where: { id, storeId },
    include: {
      user: { select: { id: true, name: true, phone: true, email: true } },
      address: true,
      coupon: { select: { code: true, discountType: true, discountValue: true } },
      items: { include: { variant: { select: { sku: true, weightOrSize: true } } } },
      history: { orderBy: { createdAt: 'desc' } },
      payment: true,
      assignment: { include: { rider: true } },
      issues: { orderBy: { createdAt: 'desc' } },
    },
  });
  if (!o) throw new AppError('Order not found', 404);
  return {
    ...o,
    subtotal: toNum(o.subtotal),
    deliveryFee: toNum(o.deliveryFee),
    platformFee: toNum(o.platformFee),
    handlingFee: toNum(o.handlingFee),
    smallOrderFee: toNum(o.smallOrderFee),
    surgeCharge: toNum(o.surgeCharge),
    taxAmount: toNum(o.taxAmount),
    discountAmount: toNum(o.discountAmount),
    walletAmountUsed: toNum(o.walletAmountUsed),
    totalAmount: toNum(o.totalAmount),
    customer: o.user,
    rider: o.assignment?.rider || null,
    items: o.items.map((it) => ({
      ...it,
      unitPrice: toNum(it.unitPrice),
      discountAmount: toNum(it.discountAmount),
      totalPrice: toNum(it.totalPrice),
    })),
    payment: o.payment ? { ...o.payment, amount: toNum(o.payment.amount) } : null,
    review: await getOrderReviewForAdmin(o.id),
  };
};

const updateOrderStatus = async (id, { status, note, cancelReason }) => {
  const storeId = requireStoreId();
  const existing = await prisma.order.findFirst({ where: { id, storeId } });
  if (!existing) throw new AppError('Order not found', 404);

  const data = {
    status,
    ...(status === 'delivered' ? { deliveredAt: new Date() } : {}),
    ...(status === 'cancelled'
      ? { cancelledAt: new Date(), cancelReason: cancelReason || note || 'Cancelled by admin' }
      : {}),
  };

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.order.update({ where: { id }, data });
    await tx.orderStatusHistory.create({
      data: { orderId: id, status, note: note || `Updated to ${status} by admin` },
    });
    if (status === 'out_for_delivery' || status === 'delivered') {
      const existingAssign = await tx.riderAssignment.findUnique({ where: { orderId: id } });
      if (existingAssign) {
        await tx.riderAssignment.update({
          where: { orderId: id },
          data:
            status === 'out_for_delivery'
              ? { status: 'picked_up', pickedUpAt: existingAssign.pickedUpAt || new Date() }
              : { status: 'delivered', deliveredAt: existingAssign.deliveredAt || new Date() },
        });
      }
    }
    return row;
  });
  emitOrderUpdate(updated);
  return updated;
};

const assignRider = async (orderId, riderId) => {
  const storeId = requireStoreId();
  if (!riderId) throw new AppError('riderId is required', 400);
  const [order, rider] = await Promise.all([
    prisma.order.findFirst({ where: { id: orderId, storeId } }),
    prisma.rider.findFirst({ where: { id: riderId, storeId, isActive: true } }),
  ]);
  if (!order) throw new AppError('Order not found', 404);
  if (!rider) throw new AppError('Active delivery partner not found', 404);

  const updated = await prisma.$transaction(async (tx) => {
    await tx.riderAssignment.upsert({
      where: { orderId },
      update: { riderId, status: 'assigned', assignedAt: new Date() },
      create: { orderId, riderId, status: 'assigned' },
    });
    await tx.rider.update({ where: { id: riderId }, data: { status: 'busy' } });
    const row = await tx.order.update({
      where: { id: orderId },
      data: { status: 'rider_assigned' },
    });
    await tx.orderStatusHistory.create({
      data: {
        orderId,
        status: 'rider_assigned',
        note: `Assigned delivery partner ${rider.name} (${rider.phone})`,
      },
    });
    return row;
  });

  emitOrderUpdate(updated);
  return { orderId, rider: { id: rider.id, name: rider.name, phone: rider.phone }, status: updated.status };
};

const refundOrder = async (id, { amount, reason }) => {
  const storeId = requireStoreId();
  const order = await prisma.order.findFirst({
    where: { id, storeId },
    include: { payment: true },
  });
  if (!order) throw new AppError('Order not found', 404);

  const refundAmt = amount != null ? Number(amount) : toNum(order.totalAmount);
  if (!(refundAmt > 0)) throw new AppError('Refund amount must be positive', 400);

  return prisma.$transaction(async (tx) => {
    if (order.payment) {
      await tx.payment.update({
        where: { id: order.payment.id },
        data: { status: 'refunded' },
      });
    }
    const wallet = await tx.wallet.upsert({
      where: { userId: order.userId },
      update: { balance: { increment: refundAmt } },
      create: { userId: order.userId, balance: refundAmt },
    });
    await tx.walletTransaction.create({
      data: {
        walletId: wallet.id,
        type: 'credit',
        amount: refundAmt,
        reason: reason || `Refund for order ${order.orderNumber}`,
        referenceOrderId: order.id,
      },
    });
    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        status: order.status,
        note: `Refunded ₹${refundAmt} to wallet (${reason || 'admin refund'})`,
      },
    });
    return { orderId: order.id, refundedAmount: refundAmt, walletBalance: toNum(wallet.balance) };
  });
};

const listOrderIssues = async ({ status, type }) => {
  const storeId = requireStoreId();
  const rows = await prisma.orderIssue.findMany({
    where: {
      order: { storeId },
      ...(status ? { status } : {}),
      ...(type ? { type } : {}),
    },
    include: {
      order: { select: { id: true, orderNumber: true, totalAmount: true, status: true } },
      user: { select: { id: true, name: true, phone: true, email: true } },
      messages: { orderBy: { createdAt: 'asc' } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  return rows.map((r) => ({
    ...r,
    order: r.order ? { ...r.order, totalAmount: toNum(r.order.totalAmount) } : null,
  }));
};

const updateOrderIssue = async (id, { status }) => {
  const existing = await prisma.orderIssue.findUnique({ where: { id } });
  if (!existing) throw new AppError('Order issue not found', 404);
  return prisma.orderIssue.update({
    where: { id },
    data: {
      status,
      resolvedAt: status === 'resolved' || status === 'rejected' ? new Date() : null,
    },
  });
};

const addOrderIssueMessage = async (id, adminUserId, message) => {
  const text = String(message || '').trim();
  if (!text) throw new AppError('Message is required', 400);
  const existing = await prisma.orderIssue.findUnique({ where: { id } });
  if (!existing) throw new AppError('Order issue not found', 404);
  if (existing.status === 'resolved' || existing.status === 'rejected') {
    throw new AppError('This support ticket is closed', 400);
  }
  const created = await prisma.supportMessage.create({
    data: {
      issueId: id,
      senderType: 'admin',
      senderId: adminUserId || null,
      message: text.slice(0, 1000),
    },
  });
  emitSupportMessage(existing.orderId, created);
  return created;
};

const listCoupons = async () => {
  const storeId = requireStoreId();
  const rows = await prisma.coupon.findMany({
    where: { storeId },
    orderBy: { createdAt: 'desc' },
  });
  return rows.map((c) => ({
    ...c,
    discountValue: toNum(c.discountValue),
    maxDiscount: c.maxDiscount != null ? toNum(c.maxDiscount) : null,
    minOrderValue: toNum(c.minOrderValue),
  }));
};

const createCoupon = async (body) => {
  const storeId = requireStoreId();
  const code = String(body.code || '').trim().toUpperCase();
  if (!code) throw new AppError('Coupon code is required', 400);
  const created = await prisma.coupon.create({
    data: {
      storeId,
      code,
      description: body.description || null,
      discountType: body.discountType || 'flat',
      discountValue: Number(body.discountValue),
      maxDiscount: body.maxDiscount != null && body.maxDiscount !== '' ? Number(body.maxDiscount) : null,
      minOrderValue: Number(body.minOrderValue || 0),
      usageLimitPerUser: Number(body.usageLimitPerUser || 1),
      totalUsageLimit: body.totalUsageLimit != null && body.totalUsageLimit !== '' ? Number(body.totalUsageLimit) : null,
      validFrom: body.validFrom ? new Date(body.validFrom) : new Date(),
      validTo: body.validTo ? new Date(body.validTo) : new Date(Date.now() + 30 * 86400_000),
      isActive: body.isActive ?? true,
    },
  });
  return { ...created, discountValue: toNum(created.discountValue), minOrderValue: toNum(created.minOrderValue) };
};

const updateCoupon = async (id, body) => {
  const storeId = requireStoreId();
  const existing = await prisma.coupon.findFirst({ where: { id, storeId } });
  if (!existing) throw new AppError('Coupon not found', 404);
  return prisma.coupon.update({
    where: { id },
    data: {
      ...(body.code !== undefined && { code: String(body.code).trim().toUpperCase() }),
      ...(body.description !== undefined && { description: body.description }),
      ...(body.discountType !== undefined && { discountType: body.discountType }),
      ...(body.discountValue !== undefined && { discountValue: Number(body.discountValue) }),
      ...(body.maxDiscount !== undefined && { maxDiscount: body.maxDiscount ? Number(body.maxDiscount) : null }),
      ...(body.minOrderValue !== undefined && { minOrderValue: Number(body.minOrderValue) }),
      ...(body.validFrom !== undefined && { validFrom: new Date(body.validFrom) }),
      ...(body.validTo !== undefined && { validTo: new Date(body.validTo) }),
      ...(body.isActive !== undefined && { isActive: Boolean(body.isActive) }),
    },
  });
};

const deleteCoupon = async (id) => {
  const storeId = requireStoreId();
  const existing = await prisma.coupon.findFirst({ where: { id, storeId } });
  if (!existing) throw new AppError('Coupon not found', 404);
  await prisma.coupon.delete({ where: { id } });
  return { message: 'Coupon deleted' };
};

const listDeals = async () => {
  const storeId = requireStoreId();
  const variants = await prisma.productVariant.findMany({
    where: { product: { storeId, deletedAt: null }, discountPercent: { gt: 0 } },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          category: { select: { name: true } },
          images: { orderBy: { sortOrder: 'asc' }, take: 1 },
        },
      },
      inventory: { select: { quantityAvailable: true } },
    },
    orderBy: { discountPercent: 'desc' },
    take: 100,
  });
  return variants.map((v) => ({
    variantId: v.id,
    sku: v.sku,
    weightOrSize: v.weightOrSize,
    mrp: toNum(v.mrp),
    sellingPrice: toNum(v.sellingPrice),
    discountPercent: toNum(v.discountPercent),
    stock: v.inventory?.quantityAvailable ?? 0,
    isActive: v.isActive,
    product: v.product
      ? {
          id: v.product.id,
          name: v.product.name,
          slug: v.product.slug,
          categoryName: v.product.category?.name || null,
          imageUrl: v.product.images?.[0]?.cdnUrl || null,
        }
      : null,
  }));
};

const updateDeal = async (variantId, { sellingPrice }) => {
  const variant = await prisma.productVariant.findUnique({ where: { id: variantId } });
  if (!variant) throw new AppError('Variant not found', 404);
  const mrp = toNum(variant.mrp);
  const sp = Number(sellingPrice);
  const disc = mrp > sp ? Math.round(((mrp - sp) / mrp) * 10000) / 100 : 0;
  return prisma.productVariant.update({
    where: { id: variantId },
    data: { sellingPrice: sp, discountPercent: disc },
  });
};

const listPayments = async ({ status, method }) => {
  const storeId = requireStoreId();
  const rows = await prisma.payment.findMany({
    where: {
      order: { storeId },
      ...(status ? { status } : {}),
      ...(method ? { method } : {}),
    },
    include: {
      order: {
        select: {
          id: true,
          orderNumber: true,
          status: true,
          user: { select: { name: true, phone: true, email: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  return rows.map((p) => ({
    id: p.id,
    orderId: p.orderId,
    orderNumber: p.order?.orderNumber || '',
    orderStatus: p.order?.status || '',
    customer: p.order?.user || null,
    method: p.method,
    gatewayReference: p.gatewayReference,
    amount: toNum(p.amount),
    status: p.status,
    paidAt: p.paidAt,
    createdAt: p.createdAt,
  }));
};

const listWallets = async () => {
  const [wallets, recentTxs] = await Promise.all([
    prisma.wallet.findMany({
      include: {
        user: { select: { id: true, name: true, phone: true, email: true } },
        _count: { select: { transactions: true } },
      },
      orderBy: { balance: 'desc' },
      take: 100,
    }),
    prisma.walletTransaction.findMany({
      include: { wallet: { include: { user: { select: { id: true, name: true, phone: true } } } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
  ]);
  return {
    wallets: wallets.map((w) => ({
      id: w.id,
      userId: w.userId,
      balance: toNum(w.balance),
      transactionCount: w._count.transactions,
      user: w.user,
      updatedAt: w.updatedAt,
    })),
    transactions: recentTxs.map((t) => ({
      id: t.id,
      type: t.type,
      amount: toNum(t.amount),
      reason: t.reason,
      createdAt: t.createdAt,
      customer: t.wallet?.user || null,
    })),
  };
};

const adjustWallet = async (userId, { type, amount, reason }) => {
  const amt = Number(amount);
  if (!(amt > 0)) throw new AppError('Amount must be positive', 400);
  if (type !== 'credit' && type !== 'debit') throw new AppError('Invalid transaction type', 400);

  return prisma.$transaction(async (tx) => {
    const current = await tx.wallet.upsert({
      where: { userId },
      update: {},
      create: { userId, balance: 0 },
    });
    if (type === 'debit' && toNum(current.balance) < amt) {
      throw new AppError('Insufficient wallet balance for debit', 400);
    }
    const updated = await tx.wallet.update({
      where: { id: current.id },
      data: { balance: type === 'credit' ? { increment: amt } : { decrement: amt } },
    });
    await tx.walletTransaction.create({
      data: {
        walletId: current.id,
        type,
        amount: amt,
        reason: reason || `Admin ${type}`,
      },
    });
    return { userId, balance: toNum(updated.balance) };
  });
};

const RANGE_DAYS = {
  '1d': 1,
  '7d': 7,
  '15d': 15,
  '30d': 30,
  '90d': 90,
  '180d': 180,
  '365d': 365,
};

const getReports = async (query = {}) => {
  const storeId = requireStoreId();
  const range = String(query.range || 'all');
  const createdAtFilter = {};
  if (query.startDate || query.endDate) {
    if (query.startDate) {
      const s = new Date(String(query.startDate));
      if (!Number.isNaN(s.getTime())) createdAtFilter.gte = s;
    }
    if (query.endDate) {
      const e = new Date(String(query.endDate));
      if (!Number.isNaN(e.getTime())) {
        e.setHours(23, 59, 59, 999);
        createdAtFilter.lte = e;
      }
    }
  } else if (RANGE_DAYS[range]) {
    createdAtFilter.gte = new Date(Date.now() - RANGE_DAYS[range] * 86400_000);
  }
  const orderWhere = {
    storeId,
    ...(Object.keys(createdAtFilter).length ? { createdAt: createdAtFilter } : {}),
  };

  const [
    orders,
    payments,
    customersCount,
    inventoryRows,
    categoryCounts,
    topOrderItems,
  ] = await Promise.all([
    prisma.order.findMany({
      where: orderWhere,
      select: { id: true, userId: true, status: true, subtotal: true, discountAmount: true, taxAmount: true, deliveryFee: true, totalAmount: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 500,
    }),
    prisma.payment.groupBy({
      by: ['method', 'status'],
      where: { order: { storeId } },
      _sum: { amount: true },
      _count: { id: true },
    }),
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.inventory.findMany({
      where: { storeId },
      include: { variant: { include: { product: { include: { category: { select: { name: true } } } } } } },
    }),
    prisma.category.findMany({
      where: { storeId, isActive: true },
      include: { _count: { select: { products: true } } },
      orderBy: { sortOrder: 'asc' },
    }),
    prisma.orderItem.groupBy({
      by: ['productNameSnapshot'],
      where: { order: { storeId } },
      _sum: { quantity: true, totalPrice: true },
      orderBy: { _sum: { totalPrice: 'desc' } },
      take: 15,
    }),
  ]);

  let grossRevenue = 0;
  let discountTotal = 0;
  let taxTotal = 0;
  let deliveryFeeTotal = 0;
  const statusCounts = {};
  const customerOrderMap = new Map();
  const dailyMap = new Map();

  for (const o of orders) {
    statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    customerOrderMap.set(o.userId, (customerOrderMap.get(o.userId) || 0) + 1);
    if (o.status !== 'cancelled' && o.status !== 'returned') {
      grossRevenue += toNum(o.totalAmount);
      discountTotal += toNum(o.discountAmount);
      taxTotal += toNum(o.taxAmount);
      deliveryFeeTotal += toNum(o.deliveryFee);
      const day = o.createdAt.toISOString().slice(0, 10);
      const cur = dailyMap.get(day) || { date: day, orders: 0, revenue: 0 };
      cur.orders += 1;
      cur.revenue += toNum(o.totalAmount);
      dailyMap.set(day, cur);
    }
  }

  let repeatCustomers = 0;
  for (const count of customerOrderMap.values()) {
    if (count > 1) repeatCustomers += 1;
  }

  let inStock = 0;
  let lowStock = 0;
  let outOfStock = 0;
  for (const inv of inventoryRows) {
    if (inv.quantityAvailable <= 0) outOfStock += 1;
    else if (inv.quantityAvailable <= inv.lowStockThreshold) lowStock += 1;
    else inStock += 1;
  }

  return {
    sales: {
      totalOrders: orders.length,
      grossRevenue,
      discountTotal,
      taxTotal,
      deliveryFeeTotal,
      netRevenue: Math.max(0, grossRevenue - taxTotal),
      avgOrderValue: orders.length ? Math.round((grossRevenue / orders.length) * 100) / 100 : 0,
    },
    statusBreakdown: statusCounts,
    paymentBreakdown: payments.map((p) => ({
      method: p.method,
      status: p.status,
      count: p._count.id,
      amount: toNum(p._sum.amount),
    })),
    dailySeries: Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
    retention: {
      totalCustomers: customersCount,
      orderingCustomers: customerOrderMap.size,
      repeatCustomers,
      repeatRatePercent: customerOrderMap.size
        ? Math.round((repeatCustomers / customerOrderMap.size) * 1000) / 10
        : 0,
    },
    topProducts: topOrderItems.map((it) => ({
      name: it.productNameSnapshot,
      unitsSold: it._sum.quantity || 0,
      revenue: toNum(it._sum.totalPrice),
    })),
    inventoryHealth: {
      totalSkus: inventoryRows.length,
      inStock,
      lowStock,
      outOfStock,
    },
    categoryDistribution: categoryCounts.map((c) => ({
      id: c.id,
      name: c.name,
      productCount: c._count.products,
    })),
  };
};

const getLanguages = async () => {
  const storeId = requireStoreId();
  const row = await prisma.storeSetting.findUnique({
    where: { storeId_key: { storeId, key: 'supported_languages' } },
  });
  if (!row) return DEFAULT_LANGUAGES;
  try {
    const parsed = JSON.parse(row.value);
    return Array.isArray(parsed) ? parsed : DEFAULT_LANGUAGES;
  } catch {
    return DEFAULT_LANGUAGES;
  }
};

const saveLanguages = async (languages) => {
  const storeId = requireStoreId();
  if (!Array.isArray(languages) || !languages.length) {
    throw new AppError('Languages array is required', 400);
  }
  await prisma.storeSetting.upsert({
    where: { storeId_key: { storeId, key: 'supported_languages' } },
    update: { value: JSON.stringify(languages) },
    create: { storeId, key: 'supported_languages', value: JSON.stringify(languages) },
  });
  return languages;
};

const listAuditLogs = async ({ entity, page = 1, limit = 50 }) => {
  const take = Math.min(200, Math.max(1, Number(limit) || 50));
  const skip = (Math.max(1, Number(page) || 1) - 1) * take;
  const where = entity ? { entity: { contains: entity, mode: 'insensitive' } } : {};

  const [rows, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: { adminUser: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return {
    logs: rows,
    pagination: {
      page: Number(page) || 1,
      limit: take,
      total,
      totalPages: Math.max(1, Math.ceil(total / take)),
    },
  };
};

const listCustomers = async (query = {}) => {
  const { search = '', page = 1, limit = 50 } = query;
  const take = Math.min(Number(limit) || 50, 100);
  const skip = (Math.max(Number(page) || 1, 1) - 1) * take;

  const where = {
    deletedAt: null,
    ...(search
      ? {
          OR: [
            { name: { contains: String(search), mode: 'insensitive' } },
            { phone: { contains: String(search), mode: 'insensitive' } },
            { email: { contains: String(search), mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        authProvider: true,
        languagePref: true,
        isActive: true,
        createdAt: true,
        wallet: { select: { balance: true } },
        _count: { select: { orders: true, addresses: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    customers: rows.map((u) => ({
      ...u,
      walletBalance: toNum(u.wallet?.balance ?? 0),
    })),
    pagination: {
      page: Number(page) || 1,
      limit: take,
      total,
      totalPages: Math.max(1, Math.ceil(total / take)),
    },
  };
};

const toggleCustomerStatus = async (id, isActive) => {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw new AppError('Customer not found', 404);
  return prisma.user.update({
    where: { id },
    data: { isActive: Boolean(isActive) },
    select: { id: true, name: true, phone: true, email: true, isActive: true },
  });
};

const listRiders = async () => {
  const storeId = requireStoreId();
  const riders = await prisma.rider.findMany({
    where: { storeId },
    include: {
      store: { select: { id: true, name: true } },
      _count: { select: { assignments: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  return riders;
};

const createRider = async (body) => {
  const storeId = requireStoreId();
  if (!body.name || !body.phone) throw new AppError('name and phone are required', 400);
  return prisma.rider.create({
    data: {
      storeId,
      name: String(body.name).trim(),
      phone: String(body.phone).trim(),
      vehicleType: body.vehicleType ? String(body.vehicleType).trim() : '2-Wheeler EV',
      status: body.status || 'available',
      isActive: body.isActive ?? true,
    },
    include: {
      store: { select: { id: true, name: true } },
      _count: { select: { assignments: true } },
    },
  });
};

const updateRider = async (id, body) => {
  const storeId = requireStoreId();
  const existing = await prisma.rider.findFirst({ where: { id, storeId } });
  if (!existing) throw new AppError('Delivery partner not found', 404);
  return prisma.rider.update({
    where: { id },
    data: {
      ...(body.status !== undefined && { status: body.status }),
      ...(body.isActive !== undefined && { isActive: Boolean(body.isActive) }),
      ...(body.vehicleType !== undefined && { vehicleType: body.vehicleType }),
    },
    include: {
      store: { select: { id: true, name: true } },
      _count: { select: { assignments: true } },
    },
  });
};

const listStaff = async (query = {}) => {
  const where = {
    deletedAt: null,
    ...(query.role ? { role: { name: String(query.role) } } : {}),
  };
  return prisma.adminUser.findMany({
    where,
    select: {
      id: true,
      name: true,
      email: true,
      storeId: true,
      isActive: true,
      createdAt: true,
      role: { select: { id: true, name: true, description: true } },
      store: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
};

const toggleStaffStatus = async (id, isActive) => {
  const existing = await prisma.adminUser.findUnique({ where: { id }, include: { role: true } });
  if (!existing) throw new AppError('Staff user not found', 404);
  if (existing.role?.name === 'super_admin' && !isActive) {
    throw new AppError('Cannot deactivate super_admin', 400);
  }
  return prisma.adminUser.update({
    where: { id },
    data: { isActive: Boolean(isActive) },
    select: { id: true, name: true, email: true, isActive: true },
  });
};

const listRolesAndPermissions = async () => {
  const [roles, permissions] = await Promise.all([
    prisma.role.findMany({
      include: {
        rolePermissions: { include: { permission: true } },
        _count: { select: { adminUsers: true } },
      },
      orderBy: { name: 'asc' },
    }),
    prisma.permission.findMany({ orderBy: { key: 'asc' } }),
  ]);

  return {
    roles: roles.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      adminCount: r._count.adminUsers,
      permissionKeys: r.rolePermissions.map((rp) => rp.permission.key),
    })),
    permissions,
  };
};

const updateRolePermissions = async (roleId, permissionKeys = []) => {
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) throw new AppError('Role not found', 404);
  if (role.name === 'super_admin') throw new AppError('super_admin always has full permissions', 400);

  const perms = await prisma.permission.findMany({
    where: { key: { in: Array.isArray(permissionKeys) ? permissionKeys : [] } },
  });

  await prisma.$transaction([
    prisma.rolePermission.deleteMany({ where: { roleId } }),
    ...(perms.length
      ? [
          prisma.rolePermission.createMany({
            data: perms.map((p) => ({ roleId, permissionId: p.id })),
            skipDuplicates: true,
          }),
        ]
      : []),
  ]);

  return listRolesAndPermissions();
};

const createStaff = async (body) => {
  const storeId = requireStoreId();
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const roleId = String(body.roleId || '');
  if (!name || !email || password.length < 6 || !roleId) {
    throw new AppError('name, email, roleId, and password (min 6 chars) are required', 400);
  }
  const existing = await prisma.adminUser.findUnique({ where: { email } });
  if (existing) throw new AppError('An admin account with this email already exists', 409);

  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) throw new AppError('Selected role not found', 404);

  const passwordHash = await bcrypt.hash(password, 10);
  return prisma.adminUser.create({
    data: { storeId, name, email, passwordHash, roleId, isActive: true },
    select: {
      id: true,
      name: true,
      email: true,
      storeId: true,
      isActive: true,
      createdAt: true,
      role: { select: { id: true, name: true, description: true } },
      store: { select: { id: true, name: true } },
    },
  });
};

module.exports = {
  getDashboard,
  listOrders,
  getOrderById,
  updateOrderStatus,
  assignRider,
  refundOrder,
  listOrderIssues,
  updateOrderIssue,
  addOrderIssueMessage,
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  listDeals,
  updateDeal,
  listPayments,
  listWallets,
  adjustWallet,
  getReports,
  getLanguages,
  saveLanguages,
  listAuditLogs,
  listCustomers,
  toggleCustomerStatus,
  listRiders,
  createRider,
  updateRider,
  listStaff,
  createStaff,
  toggleStaffStatus,
  listRolesAndPermissions,
  updateRolePermissions,
};
