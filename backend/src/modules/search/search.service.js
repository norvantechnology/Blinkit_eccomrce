const env = require('../../config/env');
const { AppError } = require('../../utils/errors');
const { parsePagination, paginationMeta } = require('../../utils/pagination');
const { formatProductCard } = require('../../utils/productCard');
const searchRepository = require('./search.repository');

const requireStoreId = () => {
  if (!env.defaultStoreId) throw new AppError('DEFAULT_STORE_ID is not configured', 500);
  return env.defaultStoreId;
};

const search = async (q, query, userId) => {
  const storeId = requireStoreId();
  const { page, limit, skip } = parsePagination(query);
  const { rows, total } = await searchRepository.searchProducts(storeId, q.trim(), skip, limit, query.sort);
  if (q.trim().length >= 2) {
    try { await searchRepository.recordHistory(userId || null, q.trim()); } catch (_) { /* ignore */ }
  }
  return {
    products: rows.map(formatProductCard),
    pagination: paginationMeta(total, page, limit),
  };
};

const suggestions = async (q) => {
  const rows = await searchRepository.suggest(requireStoreId(), q.trim());
  return rows.map((r) => ({ id: r.id, text: r.name, slug: r.slug }));
};

const recent = async (userId) => {
  const rows = await searchRepository.recentForUser(userId);
  return rows.map((r) => r.query);
};

const clearRecent = async (userId) => {
  await searchRepository.clearRecentForUser(userId);
  return { cleared: true };
};

const popular = async () => searchRepository.popular(requireStoreId());

module.exports = { search, suggestions, recent, clearRecent, popular };
