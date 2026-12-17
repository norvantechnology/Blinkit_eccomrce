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
  // Blinkit home: no "New arrivals" — crystal promos + category product rails only.
  const [categories, hero, promos, snacks, mouthFresheners, drinks, candies, bathBody, printStore] = await Promise.all([
    categoriesService.listTopLevel(),
    bannersService.list('home_hero'),
    bannersService.list('home_promo'),
    productsRepository.findByCategorySlug(storeId, 'snacks-munchies', 16),
    productsRepository.findByCategorySlug(storeId, 'mouth-fresheners', 15),
    productsRepository.findByCategorySlug(storeId, 'cold-drinks-juices', 15),
    productsRepository.findByCategorySlug(storeId, 'candies-gums', 15),
    productsRepository.findByCategorySlug(storeId, 'bath-body', 15),
    productsRepository.findByCategorySlug(storeId, 'print-store', 15),
  ]);

  const nameBySlug = new Map();
  for (const c of categories) {
    nameBySlug.set(c.slug, c.name);
    for (const sub of c.children || []) {
      nameBySlug.set(sub.slug, sub.name);
    }
  }

  const shelves = [
    { id: 'snacks-munchies', title: nameBySlug.get('snacks-munchies') || 'Snacks & Munchies', products: snacks.map(formatProductCard) },
    { id: 'mouth-fresheners', title: 'Mouth fresheners', products: mouthFresheners.map(formatProductCard) },
    { id: 'cold-drinks-juices', title: nameBySlug.get('cold-drinks-juices') || 'Cold Drinks & Juices', products: drinks.map(formatProductCard) },
    { id: 'candies-gums', title: 'Candies & Gums', products: candies.map(formatProductCard) },
    { id: 'bath-body', title: nameBySlug.get('bath-body') || 'Bath & Body', products: bathBody.map(formatProductCard) },
    { id: 'print-store', title: nameBySlug.get('print-store') || 'Print Store', products: printStore.map(formatProductCard) },
  ].filter((s) => s.products.length > 0);

  return {
    banners: { hero, promos },
    categories,
    shelves,
  };
};

module.exports = { feed };
