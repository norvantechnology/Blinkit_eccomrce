/**
 * Milestone 2 catalog seed - categories (Blinkit CDN tiles), brands, products, inventory, banners.
 * Idempotent: upserts by slug / sku.
 */
const { slugify } = require('../../utils/slugify');

const CATEGORIES = [
  { name: 'Paan Corner', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2022-11/Slice-2_10.png' },
  { name: 'Dairy, Bread & Eggs', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2022-11/Slice-3_9.png' },
  { name: 'Fruits & Vegetables', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2022-11/Slice-4_9.png' },
  { name: 'Cold Drinks & Juices', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2022-11/Slice-5_4.png' },
  { name: 'Snacks & Munchies', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2022-11/Slice-6_5.png' },
  { name: 'Breakfast & Instant Food', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2022-11/Slice-7_3.png' },
  { name: 'Sweet Tooth', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2022-11/Slice-8_4.png' },
  { name: 'Bakery & Biscuits', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2025-11/Slice-7-1_0.png' },
  { name: 'Tea, Coffee & Milk Drinks', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2022-11/Slice-10.png' },
  { name: 'Atta, Rice & Dal', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2022-11/Slice-11.png' },
  { name: 'Masala, Oil & More', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2022-11/Slice-12.png' },
  { name: 'Sauces & Spreads', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2022-11/Slice-13.png' },
  { name: 'Chicken, Meat & Fish', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2022-11/Slice-14.png' },
  { name: 'Organic & Healthy Living', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2022-11/Slice-15.png' },
  { name: 'Baby Care', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2022-11/Slice-16.png' },
  { name: 'Pharma & Wellness', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2022-11/Slice-17.png' },
  { name: 'Cleaning Essentials', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2022-11/Slice-18.png' },
  { name: 'Home & Office', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2022-11/Slice-19.png' },
  { name: 'Personal Care', imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=270/layout-engine/2022-11/Slice-20.png' },
  { name: 'Pet Care', imageUrl: '/catalog/c-pet-care.png' },
];

const BRANDS = ['Amul', 'Mother Dairy', 'Britannia', 'Nestle', 'Parle', 'Haldiram', 'Coca-Cola', 'Pepsi', 'Fortune', 'Tata', 'Surf Excel', 'Dove', 'Lay\'s', 'Maggi', 'Tropicana'];

/** Sample products: categorySlug, brand, name, size, mrp, price, image */
const PRODUCTS = [
  { cat: 'dairy-bread-eggs', brand: 'Amul', name: 'Amul Taaza Toned Milk', size: '500 ml', mrp: 28, price: 27, image: '/catalog/p-amul-taaza-toned-milk.jpg' },
  { cat: 'dairy-bread-eggs', brand: 'Amul', name: 'Amul Butter', size: '100 g', mrp: 60, price: 58, image: '/catalog/p-amul-butter.jpg' },
  { cat: 'dairy-bread-eggs', brand: 'Britannia', name: 'Britannia Brown Bread', size: '400 g', mrp: 50, price: 45, image: '/catalog/p-britannia-brown-bread.jpg' },
  { cat: 'dairy-bread-eggs', brand: 'Mother Dairy', name: 'Mother Dairy Classic Curd', size: '400 g', mrp: 35, price: 32, image: '/catalog/p-mother-dairy-classic-curd.jpg' },
  { cat: 'fruits-vegetables', brand: null, name: 'Onion', size: '1 kg', mrp: 40, price: 32, image: '/catalog/p-onion.jpg' },
  { cat: 'fruits-vegetables', brand: null, name: 'Tomato - Hybrid', size: '500 g', mrp: 30, price: 22, image: '/catalog/p-tomato-hybrid.jpg' },
  { cat: 'fruits-vegetables', brand: null, name: 'Banana Robusta', size: '6 pieces', mrp: 50, price: 42, image: '/catalog/p-banana-robusta.jpg' },
  { cat: 'fruits-vegetables', brand: null, name: 'Potato', size: '1 kg', mrp: 45, price: 35, image: '/catalog/p-potato.jpg' },
  { cat: 'cold-drinks-juices', brand: 'Coca-Cola', name: 'Coca-Cola Soft Drink', size: '750 ml', mrp: 45, price: 40, image: '/catalog/p-coca-cola-soft-drink.jpg' },
  { cat: 'cold-drinks-juices', brand: 'Tropicana', name: 'Tropicana Mixed Fruit Juice', size: '1 L', mrp: 135, price: 119, image: '/catalog/p-tropicana-mixed-fruit-juice.jpg' },
  { cat: 'snacks-munchies', brand: 'Lay\'s', name: 'Lay\'s India\'s Magic Masala', size: '52 g', mrp: 20, price: 20, image: '/catalog/p-lays-indias-magic-masala.jpg' },
  { cat: 'snacks-munchies', brand: 'Haldiram', name: 'Haldiram\'s Aloo Bhujia', size: '200 g', mrp: 55, price: 50, image: '/catalog/p-haldirams-aloo-bhujia.jpg' },
  { cat: 'breakfast-instant-food', brand: 'Maggi', name: 'Maggi 2-Minute Masala Noodles', size: '70 g', mrp: 14, price: 12, image: '/catalog/p-maggi-2-minute-masala-noodles.jpg' },
  { cat: 'breakfast-instant-food', brand: 'Nestle', name: 'Nestle Everyday Dairy Whitener', size: '200 g', mrp: 110, price: 99, image: '/catalog/p-nestle-everyday-dairy-whitener.jpg' },
  { cat: 'sweet-tooth', brand: 'Cadbury', name: 'Cadbury Dairy Milk Silk', size: '60 g', mrp: 85, price: 80, image: '/catalog/p-cadbury-dairy-milk-silk.jpg' },
  { cat: 'bakery-biscuits', brand: 'Parle', name: 'Parle-G Gold Biscuits', size: '1 kg', mrp: 120, price: 110, image: '/catalog/p-parle-g-gold-biscuits.jpg' },
  { cat: 'tea-coffee-milk-drinks', brand: 'Tata', name: 'Tata Tea Premium', size: '500 g', mrp: 290, price: 275, image: '/catalog/p-tata-tea-premium.jpg' },
  { cat: 'atta-rice-dal', brand: 'Fortune', name: 'Fortune Chakki Fresh Atta', size: '5 kg', mrp: 310, price: 279, image: '/catalog/p-fortune-chakki-fresh-atta.jpg' },
  { cat: 'atta-rice-dal', brand: 'Tata', name: 'Tata Sampann Toor Dal', size: '1 kg', mrp: 180, price: 165, image: '/catalog/p-tata-sampann-toor-dal.jpg' },
  { cat: 'masala-oil-more', brand: 'Fortune', name: 'Fortune Sunlite Refined Sunflower Oil', size: '1 L', mrp: 160, price: 145, image: '/catalog/p-fortune-sunlite-refined-sunflower-oil.jpg' },
  { cat: 'personal-care', brand: 'Dove', name: 'Dove Cream Beauty Bathing Bar', size: '3x100 g', mrp: 180, price: 165, image: '/catalog/p-dove-cream-beauty-bathing-bar.jpg' },
  { cat: 'cleaning-essentials', brand: 'Surf Excel', name: 'Surf Excel Matic Front Load Detergent', size: '1 kg', mrp: 230, price: 210, image: '/catalog/p-surf-excel-matic-front-load-detergent.jpg' },
  { cat: 'pharma-wellness', brand: null, name: 'Dettol Antiseptic Liquid', size: '250 ml', mrp: 120, price: 110, image: '/catalog/p-dettol-antiseptic-liquid.jpg' },
  { cat: 'baby-care', brand: null, name: 'Pampers Baby Dry Pants M', size: '56 pieces', mrp: 799, price: 699, image: '/catalog/p-pampers-baby-dry-pants-m.jpg' },
];

const BANNERS = [
  {
    title: 'Pharmacy at your doorstep!',
    subtitle: 'Cough syrups, pain relief sprays & more',
    imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=720/layout-engine/2023-07/pharmacy-WEB.jpg',
    linkUrl: '/c/pharma-wellness',
    placement: 'home_promo',
    sortOrder: 1,
  },
  {
    title: 'Pet care supplies at your door',
    subtitle: 'Food, treats, toys & more',
    imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=720/layout-engine/2026-01/pet_crystal_WEB-1.png',
    linkUrl: '/c/pet-care',
    placement: 'home_promo',
    sortOrder: 2,
  },
  {
    title: 'No time for a diaper run?',
    subtitle: 'Get baby care essentials',
    imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=720/layout-engine/2026-01/baby_crystal_WEB-1.png',
    linkUrl: '/c/baby-care',
    placement: 'home_promo',
    sortOrder: 3,
  },
  {
    title: 'Fresh fruits & vegetables',
    subtitle: 'Farm-fresh picks delivered in minutes',
    imageUrl: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=2700/layout-engine/2026-01/Frame-1437256605-2-2.jpg',
    linkUrl: '/c/fruits-vegetables',
    placement: 'home_hero',
    sortOrder: 0,
  },
];

const discount = (mrp, price) => {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 10000) / 100;
};

async function seedCatalog(prisma, storeId) {
  console.log('  → Seeding Milestone 2 catalog…');

  const categoryIds = {};
  for (let i = 0; i < CATEGORIES.length; i += 1) {
    const c = CATEGORIES[i];
    const slug = slugify(c.name);
    const row = await prisma.category.upsert({
      where: { storeId_slug: { storeId, slug } },
      update: { name: c.name, imageUrl: c.imageUrl, sortOrder: i, isActive: true },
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
  console.log(`  ✓ ${CATEGORIES.length} categories`);

  const brandIds = {};
  for (const name of BRANDS) {
    const row = await prisma.brand.upsert({
      where: { storeId_name: { storeId, name } },
      update: { isActive: true },
      create: { storeId, name, isActive: true },
    });
    brandIds[name] = row.id;
  }
  // Cadbury used in products but not in BRANDS list
  for (const extra of ['Cadbury']) {
    if (!brandIds[extra]) {
      const row = await prisma.brand.upsert({
        where: { storeId_name: { storeId, name: extra } },
        update: { isActive: true },
        create: { storeId, name: extra, isActive: true },
      });
      brandIds[extra] = row.id;
    }
  }
  console.log(`  ✓ ${Object.keys(brandIds).length} brands`);

  let productCount = 0;
  for (const p of PRODUCTS) {
    const categoryId = categoryIds[p.cat];
    if (!categoryId) {
      console.warn(`  ⚠ skip product "${p.name}" - missing category ${p.cat}`);
      continue;
    }
    const slug = slugify(p.name);
    const brandId = p.brand ? brandIds[p.brand] || null : null;
    const product = await prisma.product.upsert({
      where: { storeId_slug: { storeId, slug } },
      update: {
        name: p.name,
        categoryId,
        brandId,
        description: `${p.name} - delivered in minutes`,
        isActive: true,
        deletedAt: null,
      },
      create: {
        storeId,
        categoryId,
        brandId,
        name: p.name,
        slug,
        description: `${p.name} - delivered in minutes`,
        isActive: true,
      },
    });

    const sku = `SKU-${slug}`.slice(0, 60).toUpperCase();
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

    const existingImg = await prisma.productImage.findFirst({
      where: { productId: product.id },
      orderBy: { sortOrder: 'asc' },
    });
    if (existingImg) {
      await prisma.productImage.update({
        where: { id: existingImg.id },
        data: { cdnUrl: p.image, sortOrder: 0 },
      });
    } else {
      await prisma.productImage.create({
        data: { productId: product.id, cdnUrl: p.image, sortOrder: 0 },
      });
    }

    await prisma.inventory.upsert({
      where: { variantId: variant.id },
      update: { quantityAvailable: 100, quantityReserved: 0, storeId },
      create: {
        storeId,
        variantId: variant.id,
        quantityAvailable: 100,
        quantityReserved: 0,
        lowStockThreshold: 5,
      },
    });
    productCount += 1;
  }
  console.log(`  ✓ ${productCount} products + variants + inventory`);

  // Related / FBT for first dairy products
  const dairy = await prisma.product.findMany({
    where: { storeId, categoryId: categoryIds['dairy-bread-eggs'], deletedAt: null },
    take: 4,
  });
  if (dairy.length >= 2) {
    for (let i = 0; i < dairy.length - 1; i += 1) {
      await prisma.productRelated.upsert({
        where: {
          productId_relatedProductId_type: {
            productId: dairy[i].id,
            relatedProductId: dairy[i + 1].id,
            type: 'fbt',
          },
        },
        update: {},
        create: {
          productId: dairy[i].id,
          relatedProductId: dairy[i + 1].id,
          type: 'fbt',
        },
      });
      await prisma.productRelated.upsert({
        where: {
          productId_relatedProductId_type: {
            productId: dairy[i].id,
            relatedProductId: dairy[i + 1].id,
            type: 'related',
          },
        },
        update: {},
        create: {
          productId: dairy[i].id,
          relatedProductId: dairy[i + 1].id,
          type: 'related',
        },
      });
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
