const prisma = require('../../config/database');
const env = require('../../config/env');
const { AppError } = require('../../utils/errors');
const { slugify, isUuid } = require('../../utils/slugify');
const categoriesRepository = require('./categories.repository');

const requireStoreId = () => {
  if (!env.defaultStoreId) {
    throw new AppError('DEFAULT_STORE_ID is not configured', 500);
  }
  return env.defaultStoreId;
};

const formatCategory = (cat) => ({
  id: cat.id,
  name: cat.name,
  slug: cat.slug,
  imageUrl: cat.imageUrl,
  parentId: cat.parentId,
  sortOrder: cat.sortOrder,
  isActive: cat.isActive,
  ...(cat.children
    ? {
        children: cat.children.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          imageUrl: c.imageUrl,
          sortOrder: c.sortOrder,
          isActive: c.isActive,
        })),
      }
    : {}),
});

const listTopLevel = async () => {
  const storeId = requireStoreId();
  const categories = await categoriesRepository.findTopLevel(storeId);
  return categories.map(formatCategory);
};

const resolveCategory = async (idOrSlug, storeId) => {
  if (isUuid(idOrSlug)) {
    return categoriesRepository.findById(idOrSlug, storeId);
  }
  return categoriesRepository.findBySlug(storeId, idOrSlug);
};

const listSubcategories = async (idOrSlug) => {
  const storeId = requireStoreId();
  const parent = await resolveCategory(idOrSlug, storeId);
  if (!parent) {
    throw new AppError('Category not found', 404);
  }
  const children = await categoriesRepository.findSubcategories(parent.id, storeId);
  return children.map(formatCategory);
};

const adminList = async () => {
  const storeId = requireStoreId();
  const categories = await categoriesRepository.findAllAdmin(storeId);
  return categories.map(formatCategory);
};

const adminCreate = async (body) => {
  const storeId = requireStoreId();
  const slug = body.slug || slugify(body.name);
  if (body.parentId) {
    const parent = await categoriesRepository.findById(body.parentId, storeId);
    if (!parent) throw new AppError('Parent category not found', 404);
  }
  const category = await categoriesRepository.create({
    storeId,
    name: body.name,
    slug,
    imageUrl: body.imageUrl || null,
    parentId: body.parentId || null,
    sortOrder: body.sortOrder ?? 0,
    isActive: body.isActive ?? true,
  });
  return formatCategory(category);
};

const adminUpdate = async (id, body) => {
  const storeId = requireStoreId();
  const existing = await categoriesRepository.findById(id, storeId);
  if (!existing) throw new AppError('Category not found', 404);

  const category = await categoriesRepository.update(id, {
    ...(body.name !== undefined && { name: body.name }),
    ...(body.slug !== undefined && { slug: body.slug }),
    ...(body.imageUrl !== undefined && { imageUrl: body.imageUrl }),
    ...(body.parentId !== undefined && { parentId: body.parentId }),
    ...(body.sortOrder !== undefined && { sortOrder: body.sortOrder }),
    ...(body.isActive !== undefined && { isActive: body.isActive }),
  });
  return formatCategory(category);
};

const adminRemove = async (id) => {
  const storeId = requireStoreId();
  const existing = await categoriesRepository.findById(id, storeId);
  if (!existing) throw new AppError('Category not found', 404);

  // Collect this category and all descendant sub-categories
  const allCats = await prisma.category.findMany({
    where: { storeId },
    select: { id: true, parentId: true },
  });
  const toDeleteIds = [];
  const queue = [id];
  while (queue.length) {
    const cur = queue.shift();
    toDeleteIds.push(cur);
    for (const c of allCats) {
      if (c.parentId === cur && !toDeleteIds.includes(c.id)) {
        queue.push(c.id);
      }
    }
  }

  await prisma.$transaction(async (tx) => {
    const products = await tx.product.findMany({
      where: { storeId, categoryId: { in: toDeleteIds } },
      select: {
        id: true,
        variants: {
          select: {
            _count: { select: { orderItems: true } },
          },
        },
      },
    });

    const deletableProductIds = [];
    const orderedProductIds = [];
    for (const p of products) {
      const hasOrders = p.variants.some((v) => v._count.orderItems > 0);
      if (hasOrders) orderedProductIds.push(p.id);
      else deletableProductIds.push(p.id);
    }

    if (deletableProductIds.length) {
      await tx.product.deleteMany({ where: { id: { in: deletableProductIds } } });
    }

    if (orderedProductIds.length) {
      // Preserve historical order references by moving ordered products to a hidden archive category
      const archiveCat = await tx.category.upsert({
        where: { storeId_slug: { storeId, slug: '__archived-catalog' } },
        update: { isActive: false },
        create: { storeId, name: 'Archived', slug: '__archived-catalog', isActive: false, sortOrder: 9999 },
      });
      await tx.product.updateMany({
        where: { id: { in: orderedProductIds } },
        data: { categoryId: archiveCat.id, isActive: false, deletedAt: new Date() },
      });
    }

    // Delete any saved category guides for these categories
    await tx.storeSetting.deleteMany({
      where: { storeId, key: { in: toDeleteIds.map((cid) => `category_guide:${cid}`) } },
    });

    // Delete children bottom-up (reverse BFS order) so parentId FK never blocks
    for (let i = toDeleteIds.length - 1; i >= 0; i--) {
      await tx.category.delete({ where: { id: toDeleteIds[i] } });
    }
  });

  return { message: 'Category and its sub-categories deleted', deletedCount: toDeleteIds.length };
};

const adminCreateSubcategory = async (parentId, body) => {
  return adminCreate({ ...body, parentId });
};

const adminListSubcategories = async (parentId) => {
  return listSubcategories(parentId);
};

const buildDefaultCategoryGuide = (category, subCategories = []) => {
  const name = category.name;
  const subItems =
    subCategories.length > 0
      ? subCategories.map((s) => ({
          heading: s.name,
          description: `Explore fresh and popular ${s.name.toLowerCase()} handpicked for everyday needs.`,
        }))
      : [
          {
            heading: `Everyday ${name}`,
            description: `Essential ${name.toLowerCase()} picks from trusted household brands for daily use.`,
          },
          {
            heading: `Value & Combo Packs`,
            description: `Multi-packs and family-size ${name.toLowerCase()} options with instant savings.`,
          },
        ];

  return {
    title: `Buy ${name} Online`,
    intro: `${name} products are everyday essentials designed for quality, convenience, and value. Browse trusted brands and curated packs available for instant doorstep delivery.\n\nOrder ${name} online and enjoy quick 8-minute delivery with easy returns for complete peace of mind.`,
    typesHeading: 'Types',
    types: subItems,
    usesHeading: 'Uses',
    uses: [
      {
        heading: 'Daily Essentials',
        description: `Keep your home stocked with top-rated ${name.toLowerCase()} products.`,
        bullets: [
          { label: 'Home & Kitchen', text: 'Ideal for everyday family routines and regular restocking.' },
          { label: 'On-Demand Delivery', text: 'Delivered fresh to your doorstep in minutes whenever you run low.' },
        ],
      },
      {
        heading: 'Smart Value Shopping',
        description: 'Compare pack sizes, MRP discounts, and combos in one place.',
        bullets: [
          { label: 'Verified Quality', text: 'Sourced from dark-store inventory with strict freshness checks.' },
          { label: 'Multi-Pack Savings', text: 'Save more on combo packs and popular bestsellers.' },
        ],
      },
    ],
    benefitsHeading: 'Benefits',
    benefits: [
      {
        heading: 'Superfast Doorstep Delivery',
        description: `Get ${name.toLowerCase()} delivered in 8 minutes from your nearest dark store.`,
      },
      {
        heading: 'Wide Brand Selection',
        description: 'Choose from leading national and regional brands with transparent pricing.',
      },
      {
        heading: 'Easy Returns & Quality Assurance',
        description: 'Every item undergoes quality checks before dispatch with hassle-free support.',
      },
    ],
    faqs: [
      {
        q: `1. What types of ${name} are available online?`,
        a: `You can shop a wide range of ${name.toLowerCase()} including ${
          subCategories.length ? subCategories.map((s) => s.name).join(', ') : 'top brands and multi-packs'
        }.`,
      },
      {
        q: `2. How fast is ${name} delivery?`,
        a: 'Orders are fulfilled from your nearest dark store and typically delivered within 8 to 15 minutes.',
      },
      {
        q: `3. Are discounts and combo offers available on ${name}?`,
        a: `Yes, many ${name.toLowerCase()} items carry instant MRP discounts and seasonal promo codes at checkout.`,
      },
      {
        q: `4. Can I return or report an issue with ${name} items?`,
        a: 'Yes, you can raise an issue directly from your order details page for quick resolution or wallet refund.',
      },
      {
        q: `5. Where can I buy ${name} online?`,
        a: `You can order ${name.toLowerCase()} online right here with live inventory and real-time order tracking.`,
      },
    ],
    seoTitle: `Buy ${name} at Online grocery store in India`,
    seoBody: `Skip crowded supermarkets and order ${name} online with doorstep delivery and easy returns.\n\nWe deliver ${name} across Delhi, Gurgaon, Kolkata, Lucknow, Mumbai, Bengaluru, Ahmedabad, Noida, Ghaziabad, Faridabad, Hyderabad, Jaipur, Pune, Chennai, Chandigarh, Ludhiana, Vadodara, Surat, Indore, Kochi, and more.`,
    priceListTitle: `${name} Price List`,
  };
};

const getGuideBySlug = async (slug) => {
  const storeId = requireStoreId();
  const category = await prisma.category.findFirst({
    where: { storeId, slug, isActive: true },
    include: {
      children: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
    },
  });
  if (!category) throw new AppError('Category not found', 404);

  const categoryIds = [category.id, ...category.children.map((c) => c.id)];
  const [setting, products] = await Promise.all([
    prisma.storeSetting.findUnique({
      where: { storeId_key: { storeId, key: `category_guide:${category.id}` } },
    }),
    prisma.product.findMany({
      where: { storeId, isActive: true, deletedAt: null, categoryId: { in: categoryIds } },
      include: { variants: { where: { isActive: true }, orderBy: { sellingPrice: 'asc' }, take: 1 } },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
  ]);

  const defaults = buildDefaultCategoryGuide(category, category.children);
  let saved = null;
  if (setting?.value) {
    try {
      saved = JSON.parse(setting.value);
    } catch {
      saved = null;
    }
  }

  const guide = saved ? { ...defaults, ...saved } : defaults;
  const priceList = products
    .filter((p) => p.variants[0])
    .map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: Number(p.variants[0].sellingPrice),
    }));

  return {
    category: { id: category.id, name: category.name, slug: category.slug },
    guide,
    priceList,
    lastUpdated: new Date().toLocaleDateString('en-US'),
  };
};

const adminGetGuide = async (id) => {
  const storeId = requireStoreId();
  const category = await prisma.category.findFirst({
    where: { id, storeId },
    include: { children: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } } },
  });
  if (!category) throw new AppError('Category not found', 404);
  const setting = await prisma.storeSetting.findUnique({
    where: { storeId_key: { storeId, key: `category_guide:${id}` } },
  });
  const defaults = buildDefaultCategoryGuide(category, category.children);
  let saved = null;
  if (setting?.value) {
    try {
      saved = JSON.parse(setting.value);
    } catch {
      saved = null;
    }
  }
  return {
    category: { id: category.id, name: category.name, slug: category.slug },
    guide: saved ? { ...defaults, ...saved } : defaults,
    isCustomized: Boolean(saved),
  };
};

const adminSaveGuide = async (id, body) => {
  const storeId = requireStoreId();
  const existing = await categoriesRepository.findById(id, storeId);
  if (!existing) throw new AppError('Category not found', 404);

  const payload = {
    title: String(body.title || `Buy ${existing.name} Online`).trim(),
    intro: String(body.intro || '').trim(),
    typesHeading: String(body.typesHeading || 'Types').trim(),
    types: Array.isArray(body.types) ? body.types : [],
    usesHeading: String(body.usesHeading || 'Uses').trim(),
    uses: Array.isArray(body.uses) ? body.uses : [],
    benefitsHeading: String(body.benefitsHeading || 'Benefits').trim(),
    benefits: Array.isArray(body.benefits) ? body.benefits : [],
    faqs: Array.isArray(body.faqs) ? body.faqs : [],
    seoTitle: String(body.seoTitle || '').trim(),
    seoBody: String(body.seoBody || '').trim(),
    priceListTitle: String(body.priceListTitle || `${existing.name} Price List`).trim(),
  };

  await prisma.storeSetting.upsert({
    where: { storeId_key: { storeId, key: `category_guide:${id}` } },
    update: { value: JSON.stringify(payload) },
    create: { storeId, key: `category_guide:${id}`, value: JSON.stringify(payload) },
  });

  return adminGetGuide(id);
};

module.exports = {
  listTopLevel,
  listSubcategories,
  getGuideBySlug,
  adminList,
  adminCreate,
  adminUpdate,
  adminRemove,
  adminCreateSubcategory,
  adminListSubcategories,
  adminGetGuide,
  adminSaveGuide,
  formatCategory,
};
