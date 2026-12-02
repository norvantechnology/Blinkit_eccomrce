const env = require('../../config/env');
const { AppError } = require('../../utils/errors');
const { formatProductCard } = require('../../utils/productCard');
const categoriesService = require('../categories/categories.service');
const bannersService = require('../banners/banners.service');
const productsRepository = require('../products/products.repository');

const requireStoreId = () => {
  if (!env.defaultStoreId) throw new AppError('DEFAULT_STORE_ID is not configured', 500);
  return env.defaultStoreId;
};

const feed = async () => {
  const storeId = requireStoreId();
  const [categories, hero, promos, newest, dairy, snacks, drinks] = await Promise.all([
    categoriesService.listTopLevel(),
    bannersService.list('home_hero'),
    bannersService.list('home_promo'),
    productsRepository.findRecent(storeId, 12),
    productsRepository.findByCategorySlug(storeId, 'dairy-bread-eggs', 10),
    productsRepository.findByCategorySlug(storeId, 'snacks-munchies', 10),
    productsRepository.findByCategorySlug(storeId, 'cold-drinks-juices', 10),
  ]);

  const shelves = [
    { id: 'new-arrivals', title: 'New arrivals', products: newest.map(formatProductCard) },
    { id: 'dairy-bread-eggs', title: 'Dairy, Bread & Eggs', products: dairy.map(formatProductCard) },
    { id: 'snacks-munchies', title: 'Snacks & Munchies', products: snacks.map(formatProductCard) },
    { id: 'cold-drinks-juices', title: 'Cold Drinks & Juices', products: drinks.map(formatProductCard) },
  ].filter((s) => s.products.length > 0);

  return {
    banners: { hero, promos },
    categories,
    shelves,
  };
};

module.exports = { feed };
