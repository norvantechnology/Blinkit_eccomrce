const prisma = require('../../config/database');
const { AppError } = require('../../utils/errors');
const { toNumber } = require('../../utils/productCard');
const ordersService = require('../orders/orders.service');
const ordersRepository = require('../orders/orders.repository');

const initiate = async (userId, { orderId, method }) => {
  const order = await ordersRepository.findByIdForUser(orderId, userId);
  if (!order) throw new AppError('Order not found', 404);
  if (!order.payment) throw new AppError('Payment record missing', 500);

  if (method === 'cod') {
    const payment = await prisma.payment.update({
      where: { id: order.payment.id },
      data: {
        method: 'cod',
        status: 'success',
        gatewayReference: `COD-${Date.now()}`,
        paidAt: new Date(),
      },
    });
    return {
      payment: {
        id: payment.id,
        method: payment.method,
        status: payment.status,
        amount: toNumber(payment.amount),
        gatewayReference: payment.gatewayReference,
      },
      nextAction: 'none',
    };
  }

  // Local free-mode: generate a mock payment session; client calls verify to complete.
  const ref = `MOCK-${method.toUpperCase()}-${Date.now()}`;
  const payment = await prisma.payment.update({
    where: { id: order.payment.id },
    data: {
      method,
      status: 'pending',
      gatewayReference: ref,
    },
  });

  return {
    payment: {
      id: payment.id,
      method: payment.method,
      status: payment.status,
      amount: toNumber(payment.amount),
      gatewayReference: payment.gatewayReference,
    },
    nextAction: 'verify',
    mockCheckoutUrl: null,
  };
};

const verify = async (userId, { orderId, gatewayReference }) => {
  const order = await ordersRepository.findByIdForUser(orderId, userId);
  if (!order) throw new AppError('Order not found', 404);
  if (!order.payment) throw new AppError('Payment record missing', 500);

  if (order.payment.status === 'success') {
    return { order: ordersService.formatOrder(order) };
  }

  const payment = await prisma.payment.update({
    where: { id: order.payment.id },
    data: {
      status: 'success',
      gatewayReference: gatewayReference || order.payment.gatewayReference || `PAY-${Date.now()}`,
      paidAt: new Date(),
    },
  });

  // Auto-advance order to accepted after paid (non-COD already placed)
  const updated = await prisma.order.update({
    where: { id: orderId },
    data: { status: order.status === 'placed' ? 'accepted' : order.status },
    include: ordersRepository.orderInclude,
  });
  if (order.status === 'placed') {
    await ordersRepository.addHistory(orderId, 'accepted', 'Payment confirmed');
  }

  ordersService.emitOrderUpdate(updated);
  return {
    payment: {
      id: payment.id,
      method: payment.method,
      status: payment.status,
      amount: toNumber(payment.amount),
      gatewayReference: payment.gatewayReference,
    },
    order: ordersService.formatOrder(updated),
  };
};

module.exports = { initiate, verify };
