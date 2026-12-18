const prisma = require('../../config/database');
const { productListInclude } = require('../../utils/productCard');

const damerauLevenshtein = (a, b) => {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
};

const findCorrectedQuery = async (storeId, q) => {
  const clean = q.trim().toLowerCase();
  if (clean.length < 2) return null;
  const catalog = await prisma.product.findMany({
    where: { storeId, deletedAt: null, isActive: true },
    select: {
      name: true,
      brand: { select: { name: true } },
      category: { select: { name: true } },
    },
  });
  const vocab = new Set();
  for (const item of catalog) {
    const sources = [item.name, item.brand?.name, item.category?.name].filter(Boolean);
    for (const src of sources) {
      for (const word of src.toLowerCase().split(/[^a-z0-9]+/)) {
        if (word.length >= 3) vocab.add(word);
      }
    }
  }
  const words = clean.split(/\s+/).filter(Boolean);
  let changed = false;
  const correctedWords = words.map((token) => {
    if (token.length < 3 || vocab.has(token)) return token;
    const maxDist = token.length <= 4 ? 1 : 2;
    let best = token;
    let bestDist = Infinity;
    for (const candidate of vocab) {
      if (Math.abs(candidate.length - token.length) > maxDist) continue;
      const dist = damerauLevenshtein(token, candidate);
      if (dist <= maxDist && dist < bestDist) {
        bestDist = dist;
        best = candidate;
      }
    }
    if (best !== token) changed = true;
    return best;
  });
  return changed ? correctedWords.join(' ') : null;
};

const buildWhere = (storeId, q) => ({
  storeId,
  deletedAt: null,
  isActive: true,
  OR: [
    { name: { contains: q, mode: 'insensitive' } },
    { brand: { name: { contains: q, mode: 'insensitive' } } },
    { category: { name: { contains: q, mode: 'insensitive' } } },
  ],
});

const runProductQuery = async (storeId, q, skip, take, sort) => {
  const where = buildWhere(storeId, q);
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

const searchProducts = async (storeId, q, skip, take, sort = 'relevance') => {
  const initial = await runProductQuery(storeId, q, skip, take, sort);
  if (initial.total > 0) {
    return { ...initial, correctedQuery: null };
  }
  const correctedQuery = await findCorrectedQuery(storeId, q);
  if (!correctedQuery) {
    return { ...initial, correctedQuery: null };
  }
  const fallback = await runProductQuery(storeId, correctedQuery, skip, take, sort);
  return {
    ...fallback,
    correctedQuery: fallback.total > 0 ? correctedQuery : null,
  };
};

const suggest = async (storeId, q, take = 8) => {
  const queryText = q.trim();
  if (!queryText) return [];
  const fetchByTerm = (term) =>
    prisma.product.findMany({
      where: {
        storeId,
        deletedAt: null,
        isActive: true,
        name: { contains: term, mode: 'insensitive' },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        images: { take: 1, orderBy: { sortOrder: 'asc' }, select: { cdnUrl: true } },
      },
      take,
      orderBy: { name: 'asc' },
    });

  let rows = await fetchByTerm(queryText);
  if (rows.length === 0) {
    const corrected = await findCorrectedQuery(storeId, queryText);
    if (corrected) {
      rows = await fetchByTerm(corrected);
    }
  }
  return rows;
};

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
