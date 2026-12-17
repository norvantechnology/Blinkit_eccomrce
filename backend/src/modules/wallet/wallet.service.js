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

const { AppError } = require('../../utils/errors');

const GIFT_CODES = {
  WELCOME50: 50,
  BLINKIT100: 100,
  TAPI100: 100,
  GIFT250: 250,
  GIFT500: 500,
};

const redeemGiftCard = async (userId, rawCode) => {
  const code = String(rawCode || '').trim().toUpperCase();
  const amount = GIFT_CODES[code];
  if (!amount) throw new AppError('Invalid or expired gift card code', 400);

  const reason = `Gift card redeemed: ${code}`;
  return prisma.$transaction(async (tx) => {
    const wallet = await tx.wallet.upsert({
      where: { userId },
      update: {},
      create: { userId, balance: 0 },
    });
    const already = await tx.walletTransaction.findFirst({
      where: { walletId: wallet.id, reason },
    });
    if (already) throw new AppError(`Gift card ${code} has already been redeemed`, 409);

    await tx.wallet.update({
      where: { id: wallet.id },
      data: { balance: { increment: amount } },
    });
    await tx.walletTransaction.create({
      data: { walletId: wallet.id, type: 'credit', amount, reason },
    });
    return { code, credited: amount };
  });
};

const topupWallet = async (userId, rawAmount, note) => {
  const amount = Number(rawAmount);
  if (!(amount >= 10 && amount <= 10000)) {
    throw new AppError('Top-up amount must be between ₹10 and ₹10,000', 400);
  }
  return prisma.$transaction(async (tx) => {
    const wallet = await tx.wallet.upsert({
      where: { userId },
      update: { balance: { increment: amount } },
      create: { userId, balance: amount },
    });
    await tx.walletTransaction.create({
      data: {
        walletId: wallet.id,
        type: 'credit',
        amount,
        reason: note || 'Blinkit Money / E-Card top-up',
      },
    });
    return { credited: amount };
  });
};

module.exports = { getWallet, getOrCreate, redeemGiftCard, topupWallet };
