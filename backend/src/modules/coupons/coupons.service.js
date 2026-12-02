const env = require('../../config/env');
const prisma = require('../../config/database');
const { AppError } = require('../../utils/errors');
const { toNumber } = require('../../utils/productCard');

const requireStoreId = () => {
  if (!env.defaultStoreId) throw new AppError('DEFAULT_STORE_ID is not configured', 500);
  return env.defaultStoreId;
};

const listAvailable = async () => {
  const storeId = requireStoreId();
  const now = new Date();
  const rows = await prisma.coupon.findMany({
    where: {
      storeId,
      isActive: true,
      validFrom: { lte: now },
      validTo: { gte: now },
    },
    orderBy: { createdAt: 'desc' },
  });
  return rows.map((c) => ({
    id: c.id,
    code: c.code,
    description: c.description,
    discountType: c.discountType,
    discountValue: toNumber(c.discountValue),
    maxDiscount: c.maxDiscount != null ? toNumber(c.maxDiscount) : null,
    minOrderValue: toNumber(c.minOrderValue),
    validTo: c.validTo,
  }));
};

module.exports = { listAvailable };
