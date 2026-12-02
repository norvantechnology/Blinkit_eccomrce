const prisma = require('../../config/database');
const { toNumber } = require('../../utils/productCard');

const getOrCreate = async (userId) => {
  const wallet = await prisma.wallet.upsert({
    where: { userId },
    update: {},
    create: { userId, balance: 0 },
  });
  return wallet;
};

const getWallet = async (userId) => {
  const wallet = await getOrCreate(userId);
  const transactions = await prisma.walletTransaction.findMany({
    where: { walletId: wallet.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  return {
    id: wallet.id,
    balance: toNumber(wallet.balance),
    transactions: transactions.map((t) => ({
      id: t.id,
      type: t.type,
      amount: toNumber(t.amount),
      reason: t.reason,
      referenceOrderId: t.referenceOrderId,
      createdAt: t.createdAt,
    })),
  };
};

module.exports = { getWallet, getOrCreate };
