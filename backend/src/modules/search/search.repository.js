const prisma = require('../../config/database');
const { productListInclude } = require('../../utils/productCard');

const searchProducts = async (storeId, q, skip, take, sort = 'relevance') => {
  const where = {
    storeId,
    deletedAt: null,
    isActive: true,
    OR: [
      { name: { contains: q, mode: 'insensitive' } },
      { brand: { name: { contains: q, mode: 'insensitive' } } },
      { category: { name: { contains: q, mode: 'insensitive' } } },
    ],
  };
  let orderBy = { name: 'asc' };
  if (sort === 'newest') orderBy = { createdAt: 'desc' };
  const [rows, total] = await Promise.all([
    prisma.product.findMany({ where, include: productListInclude, orderBy, skip, take }),
    prisma.product.count({ where }),
  ]);
  if (sort === 'price_asc' || sort === 'price_desc' || sort === 'discount') {
    rows.sort((a, b) => {
      const va = a.variants[0];
      const vb = b.variants[0];
      if (!va || !vb) return 0;
      if (sort === 'price_asc') return Number(va.sellingPrice) - Number(vb.sellingPrice);
      if (sort === 'price_desc') return Number(vb.sellingPrice) - Number(va.sellingPrice);
      return Number(vb.discountPercent) - Number(va.discountPercent);
    });
  }
  return { rows, total };
};

const suggest = (storeId, q, take = 8) =>
  prisma.product.findMany({
    where: {
      storeId,
      deletedAt: null,
      isActive: true,
      name: { contains: q, mode: 'insensitive' },
    },
    select: { id: true, name: true, slug: true },
    take,
    orderBy: { name: 'asc' },
  });

const recordHistory = (userId, query) =>
  prisma.searchHistory.create({ data: { userId: userId || null, query } });

const recentForUser = (userId, take = 10) =>
  prisma.searchHistory.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take,
    distinct: ['query'],
  });

const popular = async (storeId, take = 10) => {
  const rows = await prisma.searchHistory.groupBy({
    by: ['query'],
    _count: { query: true },
    orderBy: { _count: { query: 'desc' } },
    take,
  });
  if (rows.length) return rows.map((r) => ({ query: r.query, count: r._count.query }));
  // fallback: top product names
  const products = await prisma.product.findMany({
    where: { storeId, deletedAt: null, isActive: true },
    select: { name: true },
    take,
    orderBy: { createdAt: 'desc' },
  });
  return products.map((p) => ({ query: p.name, count: 0 }));
};

const clearRecentForUser = (userId) =>
  prisma.searchHistory.deleteMany({ where: { userId } });

module.exports = { searchProducts, suggest, recordHistory, recentForUser, clearRecentForUser, popular };
