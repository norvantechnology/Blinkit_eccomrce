/**
 * Milestone 2 catalog seed - categories (local Blinkit-style tiles), L2 subcategories,
 * multi-photo Blinkit products, rich product attributes, inventory, related shelves, banners.
 * Idempotent: upserts by slug / sku.
 */
const crypto = require('node:crypto');
const { slugify } = require('../../utils/slugify');
const blinkitData = require('./blinkitCatalogData.json');
const SUBCATEGORIES = require('./blinkitSubcategories.json');
const petCareProducts = require('./blinkitPetCareProducts.json');
const pharmaBabyProducts = require('./blinkitPharmaBabyProducts.json');

/** Local 270×270 crops — product art only (baked category titles removed). */
const CAT = (slug) => `https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/c-${slug}.png`;

const CATEGORIES = [
  { name: 'Paan Corner', imageUrl: CAT('paan-corner') },
  { name: 'Dairy, Bread & Eggs', imageUrl: CAT('dairy-bread-eggs') },
  { name: 'Fruits & Vegetables', imageUrl: CAT('fruits-vegetables') },
  { name: 'Cold Drinks & Juices', imageUrl: CAT('cold-drinks-juices') },
  { name: 'Snacks & Munchies', imageUrl: CAT('snacks-munchies') },
  { name: 'Breakfast & Instant Food', imageUrl: CAT('breakfast-instant-food') },
  { name: 'Sweet Tooth', imageUrl: CAT('sweet-tooth') },
  { name: 'Bakery & Biscuits', imageUrl: CAT('bakery-biscuits') },
  { name: 'Tea, Coffee & Milk Drinks', imageUrl: CAT('tea-coffee-milk-drinks') },
  { name: 'Atta, Rice & Dal', imageUrl: CAT('atta-rice-dal') },
  { name: 'Masala, Oil & More', imageUrl: CAT('masala-oil-more') },
  { name: 'Sauces & Spreads', imageUrl: CAT('sauces-spreads') },
  { name: 'Chicken, Meat & Fish', imageUrl: CAT('chicken-meat-fish') },
  { name: 'Organic & Healthy Living', imageUrl: CAT('organic-healthy-living') },
  { name: 'Baby Care', imageUrl: CAT('baby-care') },
  { name: 'Pharma & Wellness', imageUrl: CAT('pharma-wellness') },
  { name: 'Cleaning Essentials', imageUrl: CAT('cleaning-essentials') },
  { name: 'Home & Office', imageUrl: CAT('home-office') },
  { name: 'Personal Care', imageUrl: CAT('personal-care') },
  { name: 'Pet Care', imageUrl: CAT('pet-care') },
];

const BRANDS = ['Amul', 'Mother Dairy', 'Britannia', 'Nestle', 'Parle', 'Haldiram', 'Coca-Cola', 'Pepsi', 'Fortune', 'Tata', 'Surf Excel', 'Dove', 'Lay\'s', 'Maggi', 'Tropicana'];

/** Sample products: categorySlug, brand, name, size, mrp, price, image */
const PRODUCTS = [
  { cat: 'dairy-bread-eggs', brand: 'Amul', name: 'Amul Taaza Toned Milk', size: '500 ml', mrp: 28, price: 27, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-amul-taaza-toned-milk.jpg' },
  { cat: 'dairy-bread-eggs', brand: 'Amul', name: 'Amul Butter', size: '100 g', mrp: 60, price: 58, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-amul-butter.jpg' },
  { cat: 'dairy-bread-eggs', brand: 'Britannia', name: 'Britannia Brown Bread', size: '400 g', mrp: 50, price: 45, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-britannia-brown-bread.jpg' },
  { cat: 'dairy-bread-eggs', brand: 'Mother Dairy', name: 'Mother Dairy Classic Curd', size: '400 g', mrp: 35, price: 32, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-mother-dairy-classic-curd.jpg' },
  { cat: 'fruits-vegetables', brand: null, name: 'Onion', size: '1 kg', mrp: 40, price: 32, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-onion.jpg' },
  { cat: 'fruits-vegetables', brand: null, name: 'Tomato - Hybrid', size: '500 g', mrp: 30, price: 22, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-tomato-hybrid.jpg' },
  { cat: 'fruits-vegetables', brand: null, name: 'Banana Robusta', size: '6 pieces', mrp: 50, price: 42, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-banana-robusta.jpg' },
  { cat: 'fruits-vegetables', brand: null, name: 'Potato', size: '1 kg', mrp: 45, price: 35, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-potato.jpg' },
  { cat: 'cold-drinks-juices', brand: 'Tropicana', name: 'Tropicana Mixed Fruit Juice', size: '1 L', mrp: 135, price: 119, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-tropicana-mixed-fruit-juice.jpg' },
  { cat: 'snacks-munchies', brand: 'Lay\'s', name: 'Lay\'s India\'s Magic Masala', size: '52 g', mrp: 20, price: 20, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-lays-indias-magic-masala.jpg' },
  { cat: 'snacks-munchies', brand: 'Haldiram', name: 'Haldiram\'s Aloo Bhujia', size: '200 g', mrp: 55, price: 50, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-haldirams-aloo-bhujia.jpg' },
  { cat: 'breakfast-instant-food', brand: 'Maggi', name: 'Maggi 2-Minute Masala Noodles', size: '70 g', mrp: 14, price: 12, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-maggi-2-minute-masala-noodles.jpg' },
  { cat: 'breakfast-instant-food', brand: 'Nestle', name: 'Nestle Everyday Dairy Whitener', size: '200 g', mrp: 110, price: 99, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-nestle-everyday-dairy-whitener.jpg' },
  { cat: 'sweet-tooth', brand: 'Cadbury', name: 'Cadbury Dairy Milk Silk', size: '60 g', mrp: 85, price: 80, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-cadbury-dairy-milk-silk.jpg' },
  { cat: 'bakery-biscuits', brand: 'Parle', name: 'Parle-G Gold Biscuits', size: '1 kg', mrp: 120, price: 110, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-parle-g-gold-biscuits.jpg' },
  { cat: 'tea-coffee-milk-drinks', brand: 'Tata', name: 'Tata Tea Premium', size: '500 g', mrp: 290, price: 275, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-tata-tea-premium.jpg' },
  { cat: 'atta-rice-dal', brand: 'Fortune', name: 'Fortune Chakki Fresh Atta', size: '5 kg', mrp: 310, price: 279, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-fortune-chakki-fresh-atta.jpg' },
  { cat: 'atta-rice-dal', brand: 'Tata', name: 'Tata Sampann Toor Dal', size: '1 kg', mrp: 180, price: 165, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-tata-sampann-toor-dal.jpg' },
  { cat: 'masala-oil-more', brand: 'Fortune', name: 'Fortune Sunlite Refined Sunflower Oil', size: '1 L', mrp: 160, price: 145, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-fortune-sunlite-refined-sunflower-oil.jpg' },
  { cat: 'personal-care', brand: 'Dove', name: 'Dove Cream Beauty Bathing Bar', size: '3x100 g', mrp: 180, price: 165, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-dove-cream-beauty-bathing-bar.jpg' },
  { cat: 'cleaning-essentials', brand: 'Surf Excel', name: 'Surf Excel Matic Front Load Detergent', size: '1 kg', mrp: 230, price: 210, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-surf-excel-matic-front-load-detergent.jpg' },
  { cat: 'pharma-wellness', brand: null, name: 'Dettol Antiseptic Liquid', size: '250 ml', mrp: 120, price: 110, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-dettol-antiseptic-liquid.jpg' },
  { cat: 'baby-care', brand: null, name: 'Pampers Baby Dry Pants M', size: '56 pieces', mrp: 799, price: 699, image: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/p-pampers-baby-dry-pants-m.jpg' },
];

const BANNERS = [
  {
    title: 'Pharmacy at your doorstep!',
    subtitle: 'Cough syrups, pain relief sprays & more',
    imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=90,metadata=none,w=1404/layout-engine/2023-07/pharmacy-WEB.jpg',
    linkUrl: '/c/pharma-wellness',
    placement: 'home_promo',
    sortOrder: 1,
  },
  {
    title: 'Pet care supplies at your door',
    subtitle: 'Food, treats, toys & more',
    imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=90,metadata=none,w=1404/layout-engine/2026-01/pet_crystal_WEB-1.png',
    linkUrl: '/c/pet-care',
    placement: 'home_promo',
    sortOrder: 2,
  },
  {
    title: 'No time for a diaper run?',
    subtitle: 'Get baby care essentials',
    imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=90,metadata=none,w=1404/layout-engine/2026-01/baby_crystal_WEB-1.png',
    linkUrl: '/c/baby-care',
    placement: 'home_promo',
    sortOrder: 3,
  },
  {
    title: 'Stock up on daily essentials',
    subtitle: 'Get farm-fresh goodness & a range of exotic fruits, vegetables, eggs & more',
    imageUrl: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/b-hero-essentials.jpg',
    linkUrl: '/#categories',
    placement: 'home_hero',
    sortOrder: 0,
  },
];

const discount = (mrp, price) => {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 10000) / 100;
};

const makeSku = (slug) => {
  const raw = `SKU-${slug}`.toUpperCase();
  if (raw.length <= 60) return raw;
  const hash = crypto.createHash('sha1').update(slug).digest('hex').slice(0, 6).toUpperCase();
  return `${raw.slice(0, 53)}-${hash}`;
};

const sanitizeAttributes = (attrs) => {
  if (!Array.isArray(attrs) || !attrs.length) return null;
  return attrs.map((a) => {
    let val = String(a.value || '');
    if (/Customer Care/i.test(a.label)) {
      val = val.replace(/blinkit\.com/gi, 'tapigrocery.com');
    } else if (/^Seller$/i.test(a.label)) {
      val = 'TAPI GROCERY PRIVATE LIMITED';
    }
    return {
      label: a.label,
      value: val,
      ...(a.collapsed !== undefined ? { collapsed: Boolean(a.collapsed) } : {}),
    };
  });
};

async function linkRelatedPair(prisma, productId, relatedProductId, type) {
  if (!productId || !relatedProductId || productId === relatedProductId) return;
  await prisma.productRelated.upsert({
    where: {
      productId_relatedProductId_type: { productId, relatedProductId, type },
    },
    update: {},
    create: { productId, relatedProductId, type },
  });
}

async function seedCatalog(prisma, storeId) {
  console.log('  → Seeding Milestone 2 catalog…');

  const categoryIds = {};
  for (let i = 0; i < CATEGORIES.length; i += 1) {
    const c = CATEGORIES[i];
    const slug = slugify(c.name);
    const row = await prisma.category.upsert({
      where: { storeId_slug: { storeId, slug } },
      update: { name: c.name, imageUrl: c.imageUrl, parentId: null, sortOrder: i, isActive: true },
      create: {
        storeId,
        name: c.name,
        slug,
        imageUrl: c.imageUrl,
        sortOrder: i,
        isActive: true,
      },
    });
    categoryIds[slug] = row.id;
  }

  for (const sub of SUBCATEGORIES) {
    const parentId = categoryIds[sub.parentSlug];
    if (!parentId) continue;
    const row = await prisma.category.upsert({
      where: { storeId_slug: { storeId, slug: sub.slug } },
      update: { name: sub.name, imageUrl: sub.imageUrl, parentId, sortOrder: sub.sortOrder, isActive: true },
      create: {
        storeId,
        name: sub.name,
        slug: sub.slug,
        imageUrl: sub.imageUrl,
        parentId,
        sortOrder: sub.sortOrder,
        isActive: true,
      },
    });
    categoryIds[sub.slug] = row.id;
  }
  console.log(`  ✓ ${CATEGORIES.length} categories + ${SUBCATEGORIES.length} subcategories`);

  const brandNames = new Set([...BRANDS, 'Cadbury']);
  for (const bp of blinkitData.products || []) {
    if (bp.brand) brandNames.add(bp.brand);
  }
  for (const pp of [...petCareProducts, ...pharmaBabyProducts]) {
    if (pp.brand) brandNames.add(pp.brand);
  }

  const brandIds = {};
  for (const name of brandNames) {
    const row = await prisma.brand.upsert({
      where: { storeId_name: { storeId, name } },
      update: { isActive: true },
      create: { storeId, name, isActive: true },
    });
    brandIds[name] = row.id;
  }
  console.log(`  ✓ ${Object.keys(brandIds).length} brands`);

  const allProducts = [
    ...PRODUCTS.map((p, idx) => ({
      ...p,
      slug: slugify(p.name),
      images: [p.image],
      dietType: 'veg',
      shelfPosition: p.cat === 'dairy-bread-eggs' ? idx : null,
      description: `${p.name} - delivered in minutes`,
      nutritionalInfo: null,
      ingredients: null,
      shelfLife: null,
      storageInstructions: null,
      manufacturerDetails: null,
      attributes: null,
    })),
    ...(blinkitData.products || []).map((bp) => ({
      ...bp,
      shelfPosition:
        bp.isHomepageShelfItem && typeof bp.shelfOrder === 'number'
          ? bp.shelfOrder
          : bp.slug === 'doki-murg-mughlai-chicken-jerky-for-humans'
            ? 15
            : typeof bp.shelfOrder === 'number'
              ? 100 + bp.shelfOrder
              : null,
      attributes: sanitizeAttributes(bp.attributes),
    })),
    ...[...petCareProducts, ...pharmaBabyProducts].map((pp) => ({
      ...pp,
      shelfPosition: typeof pp.shelfOrder === 'number' ? 100 + pp.shelfOrder : null,
      description: `${pp.name} - delivered in minutes`,
      nutritionalInfo: null,
      ingredients: null,
      shelfLife: null,
      storageInstructions: null,
      manufacturerDetails: null,
      attributes: null,
    })),
  ];

  const productIdsBySlug = {};
  let productCount = 0;
  for (const p of allProducts) {
    const categoryId = categoryIds[p.cat];
    if (!categoryId) {
      console.warn(`  ⚠ skip product "${p.name}" - missing category ${p.cat}`);
      continue;
    }
    const slug = p.slug || slugify(p.name);
    const brandId = p.brand ? brandIds[p.brand] || null : null;
    const productData = {
      name: p.name,
      categoryId,
      brandId,
      description: p.description || `${p.name} - delivered in minutes`,
      nutritionalInfo: p.nutritionalInfo || null,
      ingredients: p.ingredients || null,
      shelfLife: p.shelfLife || null,
      storageInstructions: p.storageInstructions || null,
      manufacturerDetails: p.manufacturerDetails || null,
      dietType: p.dietType || null,
      attributes: p.attributes ?? undefined,
      shelfPosition: p.shelfPosition ?? null,
      isActive: true,
      deletedAt: null,
    };

    const product = await prisma.product.upsert({
      where: { storeId_slug: { storeId, slug } },
      update: productData,
      create: {
        storeId,
        slug,
        ...productData,
      },
    });
    productIdsBySlug[slug] = product.id;

    const sku = makeSku(slug);
    const disc = discount(p.mrp, p.price);
    const variant = await prisma.productVariant.upsert({
      where: { sku },
      update: {
        productId: product.id,
        weightOrSize: p.size,
        mrp: p.mrp,
        sellingPrice: p.price,
        discountPercent: disc,
        isActive: true,
      },
      create: {
        productId: product.id,
        sku,
        weightOrSize: p.size,
        mrp: p.mrp,
        sellingPrice: p.price,
        discountPercent: disc,
        isActive: true,
      },
    });

    const imageList = Array.isArray(p.images) && p.images.length ? p.images : [p.image].filter(Boolean);
    const existingImgs = await prisma.productImage.findMany({
      where: { productId: product.id },
      orderBy: { sortOrder: 'asc' },
    });
    const sameGallery =
      existingImgs.length === imageList.length &&
      existingImgs.every((img, idx) => img.cdnUrl === imageList[idx] && img.sortOrder === idx);

    if (!sameGallery) {
      await prisma.productImage.deleteMany({ where: { productId: product.id } });
      await prisma.productImage.createMany({
        data: imageList.map((cdnUrl, sortOrder) => ({
          productId: product.id,
          cdnUrl,
          sortOrder,
        })),
      });
    }

    await prisma.inventory.upsert({
      where: { variantId: variant.id },
      update: { quantityAvailable: p.stock ?? 100, quantityReserved: 0, storeId },
      create: {
        storeId,
        variantId: variant.id,
        quantityAvailable: p.stock ?? 100,
        quantityReserved: 0,
        lowStockThreshold: 5,
      },
    });
    productCount += 1;
  }
  console.log(`  ✓ ${productCount} products + multi-photo galleries + variants + inventory`);

  // Related / FBT / Substitutes for dairy & Blinkit shelves
  const dairy = await prisma.product.findMany({
    where: { storeId, categoryId: categoryIds['dairy-bread-eggs'], deletedAt: null },
    take: 4,
  });
  if (dairy.length >= 2) {
    for (let i = 0; i < dairy.length - 1; i += 1) {
      await linkRelatedPair(prisma, dairy[i].id, dairy[i + 1].id, 'fbt');
      await linkRelatedPair(prisma, dairy[i].id, dairy[i + 1].id, 'related');
    }
  }

  // Link DOKi & Blinkit products' Similar / People also bought / Related shelves
  for (const bp of blinkitData.products || []) {
    const pid = productIdsBySlug[bp.slug];
    if (!pid) continue;
    for (const targetSlug of bp.similarSlugs || []) {
      await linkRelatedPair(prisma, pid, productIdsBySlug[targetSlug], 'substitute');
    }
    for (const targetSlug of bp.relatedSlugs || []) {
      await linkRelatedPair(prisma, pid, productIdsBySlug[targetSlug], 'fbt');
    }
  }

  // Link DOKi You might also like + shelf item cross-recommendations
  const dokiId = productIdsBySlug['doki-murg-mughlai-chicken-jerky-for-humans'];
  const snackShelfSlugs = (blinkitData.products || [])
    .filter((p) => p.cat === 'snacks-munchies' && p.isHomepageShelfItem)
    .slice(0, 10)
    .map((p) => p.slug);
  if (dokiId) {
    for (const s of snackShelfSlugs) {
      await linkRelatedPair(prisma, dokiId, productIdsBySlug[s], 'related');
    }
  }

  for (const catKey of ['snacks-munchies', 'mouth-fresheners', 'cold-drinks-juices', 'candies-gums']) {
    const catSlugs = (blinkitData.products || [])
      .filter((p) => p.cat === catKey || (catKey === 'snacks-munchies' && p.cat === 'chips-crisps'))
      .map((p) => p.slug);
    for (let i = 0; i < catSlugs.length; i += 1) {
      const pid = productIdsBySlug[catSlugs[i]];
      for (let off = 1; off <= 6 && off < catSlugs.length; off += 1) {
        const peer = productIdsBySlug[catSlugs[(i + off) % catSlugs.length]];
        await linkRelatedPair(prisma, pid, peer, off <= 3 ? 'substitute' : 'related');
      }
    }
  }

  for (const b of BANNERS) {
    const existing = await prisma.banner.findFirst({
      where: { storeId, title: b.title, placement: b.placement },
    });
    if (existing) {
      await prisma.banner.update({
        where: { id: existing.id },
        data: { ...b, isActive: true },
      });
    } else {
      await prisma.banner.create({
        data: { storeId, ...b, isActive: true },
      });
    }
  }
  console.log(`  ✓ ${BANNERS.length} banners`);
  console.log('  ✓ Milestone 2 catalog seed done');
}

module.exports = { seedCatalog };
