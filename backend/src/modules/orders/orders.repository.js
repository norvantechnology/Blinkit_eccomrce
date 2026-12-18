const prisma = require('../../config/database');

const orderInclude = {
  items: { orderBy: { productNameSnapshot: 'asc' } },
  history: { orderBy: { createdAt: 'asc' } },
  payment: true,
  address: true,
  assignment: { include: { rider: true } },
  coupon: true,
};

const findManyByUser = (userId, { skip = 0, take = 20 } = {}) =>
  prisma.order.findMany({
    where: { userId },
    include: {
      items: true,
      payment: true,
      address: true,
    },
    orderBy: { createdAt: 'desc' },
    skip,
    take,
  });

const countByUser = (userId) => prisma.order.count({ where: { userId } });

const findByIdForUser = (id, userId) =>
  prisma.order.findFirst({
    where: { id, userId },
    include: orderInclude,
  });

const createOrder = (data) =>
  prisma.order.create({
    data,
    include: orderInclude,
  });

const addHistory = (orderId, status, note) =>
  prisma.orderStatusHistory.create({
    data: { orderId, status, note: note || null },
  });

const updateOrder = (id, data) =>
  prisma.order.update({
    where: { id },
    data,
    include: orderInclude,
  });

const createIssue = (data) =>
  prisma.orderIssue.create({
    data: {
      ...data,
      messages: {
        create: {
          senderType: 'customer',
          senderId: data.userId,
          message: data.description,
        },
      },
    },
    include: {
      messages: { orderBy: { createdAt: 'asc' } },
    },
  });

const findIssuesByOrderForUser = (orderId, userId) =>
  prisma.orderIssue.findMany({
    where: { orderId, userId },
    include: { messages: { orderBy: { createdAt: 'asc' } } },
    orderBy: { createdAt: 'desc' },
  });

const findIssueByIdForUser = (id, orderId, userId) =>
  prisma.orderIssue.findFirst({ where: { id, orderId, userId } });

const createSupportMessage = (data) => prisma.supportMessage.create({ data });

module.exports = {
  orderInclude,
  findManyByUser,
  countByUser,
  findByIdForUser,
  createOrder,
  addHistory,
  updateOrder,
  createIssue,
  findIssuesByOrderForUser,
  findIssueByIdForUser,
  createSupportMessage,
};
