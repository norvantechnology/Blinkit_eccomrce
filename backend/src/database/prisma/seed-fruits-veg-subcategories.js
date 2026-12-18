const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const BLINKIT_DATA = {
  'fresh-vegetables': [
    {
      slug: 'onion',
      name: 'Onion (Dungdi)',
      unit: '1 kg',
      mrp: 63,
      price: 47,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/f53c1ea1-cfa0-438b-a14c-b4f5ebeed7dd.png',
    },
    {
      slug: 'potato',
      name: 'Potato (Bateta)',
      unit: '1 kg',
      mrp: 40,
      price: 32,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/rc-upload-1779767007480-819.png',
    },
    {
      slug: 'tomato-hybrid',
      name: 'Hybrid Tomato (Tameta)',
      unit: '500 g',
      mrp: 23,
      price: 19,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/4ea129f5-d31b-4c96-8825-3680f77f4c5c.png',
    },
    {
      slug: 'green-capsicum-shimla-mirch',
      name: 'Green Capsicum (Shimla Mirch)',
      unit: '250 g',
      mrp: 22,
      price: 19,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/0908a205-26bf-4135-969a-9002b302069c.png',
    },
  ],
  'fresh-fruits': [
    {
      slug: 'banana-robusta',
      name: 'Banana (Keda)',
      unit: '3 pcs',
      mrp: 42,
      price: 35,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/rc-upload-1781861811153-216.png',
    },
    {
      slug: 'daily-apple',
      name: 'Daily Apple',
      unit: '500 g',
      mrp: 145,
      price: 112,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/327e0746-9ff0-4be3-8595-ba6504490aee.png',
    },
    {
      slug: 'pomegranate-2-pieces-dadam',
      name: 'Pomegranate - 2 pieces (350-450 g) (Dadam)',
      unit: '350 g',
      mrp: 231,
      price: 185,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=540/da/cms-assets/cms/product/2c831b23-8210-4f88-b640-8be421354367.png',
    },
    {
      slug: 'papaya-papayu',
      name: 'Papaya (Papayu)',
      unit: '700 g',
      mrp: 77,
      price: 67,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=540/da/cms-assets/cms/product/3d136a3b-7a9f-439f-af39-635511075de5.png',
    },
  ],
  exotics: [
    {
      slug: 'avocado-hass-tanzania',
      name: 'Avocado Hass - Tanzania',
      unit: '150 g',
      mrp: 132,
      price: 105,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/13bcc8e5-f1ad-4b04-a498-92bba4c0bc94.png',
    },
    {
      slug: 'kashmir-premium-harvest-blueberry',
      name: 'Kashmir Premium Harvest Kashmiri Blueberry',
      unit: '200 g',
      mrp: 799,
      price: 356,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=540/da/cms-assets/cms/product/b293572c-8f29-4510-a805-c01ac244179f.png',
    },
    {
      slug: 'broccoli-fresh',
      name: 'Broccoli',
      unit: '200 g',
      mrp: 42,
      price: 34,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/802c6f61-b62e-40b8-bc11-80fef6ae2d4e.png',
    },
    {
      slug: 'red-globe-grapes-lal-draaksh',
      name: 'Red-Globe Grapes (Lal Draaksh)',
      unit: '200 g',
      mrp: 110,
      price: 92,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/0bed6ca3-3132-4e18-9f34-2a6fb46102c1.png',
    },
  ],
  'coriander-others': [
    {
      slug: 'coriander-bunch-kothmir',
      name: 'Coriander Bunch (Kothmir)',
      unit: '100 g',
      mrp: 15,
      price: 12,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/cc8401ed-66f1-4d31-9e89-d5eace0a9665.png',
    },
    {
      slug: 'mint-leaves-pudina',
      name: 'Mint Leaves (Pudina Na Pand)',
      unit: '100 g',
      mrp: 28,
      price: 23,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/f20bf9d3-fe3b-4339-a25d-c8ce092280e2.png',
    },
    {
      slug: 'green-chilli-lila-marcha',
      name: 'Green Chilli (Lila Marcha)',
      unit: '100 g',
      mrp: 12,
      price: 11,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/9b4cd95e-3f9e-4305-92a0-16d9875c6b4d.png',
    },
    {
      slug: 'ginger-adu',
      name: 'Ginger (Adu)',
      unit: '200 g',
      mrp: 37,
      price: 31,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/e7c9461c-4a81-46cc-8215-5f9155026a6e.png',
    },
  ],
  'freshly-cut-sprouts': [
    {
      slug: 'green-moong-sprouts',
      name: 'Green Moong Sprouts (Fangavela Kathod)',
      unit: '150 g',
      mrp: 55,
      price: 48,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/cbc357af-38c8-45c8-8afa-a1a5703dc1af.png',
    },
    {
      slug: 'pineapple-cut-ananas',
      name: 'Pineapple Cut (Ananas)',
      unit: '200 g',
      mrp: 129,
      price: 107,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/1473f224-1d5f-4ae5-8402-623cbea0a846.png',
    },
    {
      slug: 'peeled-garlic-lasan',
      name: 'Peeled Garlic (Lasan)',
      unit: '100 g',
      mrp: 54,
      price: 43,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/d3dc6f2b-7d67-4e41-8da8-40d08967796e.png',
    },
    {
      slug: 'pomegranate-peeled-dadam',
      name: 'Pomegranate Peeled (Dadam)',
      unit: '100 g',
      mrp: 104,
      price: 91,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/6880ee6a-dc90-481c-b78f-313fd1183049.png',
    },
  ],
  'trusted-organics': [
    {
      slug: 'organically-grown-tomato-hybrid',
      name: 'Organically Grown Tomato (Hybrid) (Tameta)',
      unit: '500 g',
      mrp: 56,
      price: 45,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/dffff44f-b995-4ec9-86fb-d71e24da84ed.png',
    },
    {
      slug: 'organically-grown-potato',
      name: 'Organically Grown Potato (Bateta)',
      unit: '1 kg',
      mrp: 63,
      price: 50,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/95f29768-b526-4f9c-aa76-e018b2711fc8.png',
    },
    {
      slug: 'organically-grown-onion',
      name: 'Organically Grown - Onion (Dungdi)',
      unit: '500 g',
      mrp: 73,
      price: 60,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/03eebede-e824-488f-b27a-b2782905a88d.png',
    },
    {
      slug: 'organically-grown-green-cucumber',
      name: 'Organically Grown Green Cucumber (Kakdi)',
      unit: '500 g',
      mrp: 53,
      price: 43,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/rc-upload-1782466071068-10.png',
    },
  ],
  'flowers-leaves': [
    {
      slug: 'rose-flowers-petals-gulab',
      name: 'Rose (Flowers & Petals) (Gulab)',
      unit: '100 g',
      mrp: 82,
      price: 69,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/rc-upload-1783600714662-26.png',
    },
    {
      slug: 'pooja-flower-mix',
      name: 'Pooja Flower Mix (Phool Mix)',
      unit: '100 g',
      mrp: 60,
      price: 49,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/rc-upload-1773548322922-6.png',
    },
    {
      slug: 'igp-red-roses-mini-bouquet',
      name: 'IGP - Captivating Red Roses Mini Bouquet',
      unit: '1 pc',
      mrp: 249,
      price: 199,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/rc-upload-1769857743738-18.png',
    },
    {
      slug: 'curry-leaves-kadhi-patta',
      name: 'Curry Leaves (Kadhi Patta)',
      unit: '100 g',
      mrp: 21,
      price: 17,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/rc-upload-1780996492697-694.png',
    },
  ],
  seasonal: [
    {
      slug: 'organically-grown-kiran-watermelon',
      name: 'Organically Grown Kiran Watermelon',
      unit: '1.8 kg',
      mrp: 118,
      price: 103,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=540/da/cms-assets/cms/product/9dd7914b-d26b-41cc-9434-2b2723531b48.png',
    },
    {
      slug: 'sweet-lime-mosambi',
      name: 'Sweet Lime (Mosambi)',
      unit: '1 kg',
      mrp: 102,
      price: 81,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=540/da/cms-assets/cms/product/98a70607-18d3-4cba-87cf-0193ef733730.png',
    },
    {
      slug: 'red-carrot-gajar',
      name: 'Red Carrot (Gajar)',
      unit: '500 g',
      mrp: 43,
      price: 35,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/fb326622-ff7c-4c01-8705-778e458b67fe.png',
    },
    {
      slug: 'cauliflower-phulkobi',
      name: 'Cauliflower (Phulkobi)',
      unit: '400 g',
      mrp: 41,
      price: 35,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/rc-upload-1781245059163-746.png',
    },
  ],
  'frozen-veg': [
    {
      slug: 'spt-frozen-green-peas',
      name: 'SPT Frozen Green Peas',
      unit: '500 g',
      mrp: 169,
      price: 65,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/1626d372-8aaa-4466-8c3c-53e03fce2c6e.png',
    },
    {
      slug: 'safal-sweet-corn-frozen',
      name: 'Safal Sweet Corn (Frozen)',
      unit: '500 g',
      mrp: 100,
      price: 85,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/5e2fc112-2cc3-41fd-95ee-94ab450f20e7.png',
    },
    {
      slug: 'safal-frozen-mixed-vegetables',
      name: 'Safal Frozen Mixed Vegetables',
      unit: '500 g',
      mrp: 85,
      price: 73,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/47ce3df9-097d-4b98-957e-f1077591d019.png',
    },
    {
      slug: 'safal-frozen-green-peas',
      name: 'Safal Frozen Green Peas',
      unit: '500 g',
      mrp: 135,
      price: 108,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/a831a42a-a51e-41e9-9079-ff8c6c58f6e4.png',
    },
  ],
  hydroponic: [
    {
      slug: 'hydroponic-sweet-bell-pepper',
      name: 'Hydroponic Sweet Bell Pepper (Cocktail) (Shimla Mirch)',
      unit: '200 g',
      mrp: 100,
      price: 87,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/643623ac-05e1-4da8-a6c3-01bfee1cbd9b.png',
    },
    {
      slug: 'green-lettuce',
      name: 'Green Lettuce',
      unit: '100 g',
      mrp: 33,
      price: 28,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=450/da/cms-assets/cms/product/083c2cf1-36a0-4328-98a1-fbe6e0ec1d0a.png',
    },
    {
      slug: 'cherry-tomatoes-tameta',
      name: 'Cherry Tomatoes (Cherry Tameta)',
      unit: '200 g',
      mrp: 52,
      price: 41,
      image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=540/da/cms-assets/cms/product/d5673d4f-5d68-4129-9181-e96152253570.png',
    },
  ],
};

async function main() {
  const parent = await prisma.category.findFirst({
    where: { slug: 'fruits-vegetables' },
    include: { children: true },
  });
  if (!parent) throw new Error('fruits-vegetables category not found');

  const storeId = parent.storeId;
  const subBySlug = Object.fromEntries(parent.children.map((c) => [c.slug, c]));

  let brand = await prisma.brand.findFirst({ where: { storeId, name: 'Farm Fresh' } });
  if (!brand) {
    brand = await prisma.brand.create({
      data: { storeId, name: 'Farm Fresh', isActive: true },
    });
  }

  // Soft-delete earlier temporary Unsplash items not in BLINKIT_DATA
  const keepSlugs = new Set(
    Object.values(BLINKIT_DATA)
      .flat()
      .map((i) => i.slug),
  );
  const subIds = parent.children.map((c) => c.id);
  await prisma.product.updateMany({
    where: {
      storeId,
      categoryId: { in: [parent.id, ...subIds] },
      slug: { notIn: Array.from(keepSlugs) },
    },
    data: { isActive: false, deletedAt: new Date() },
  });

  let upserted = 0;
  for (const [subSlug, items] of Object.entries(BLINKIT_DATA)) {
    const subcat = subBySlug[subSlug];
    if (!subcat) continue;

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      const discountPercent = Math.round(((item.mrp - item.price) / item.mrp) * 100);
      const existing = await prisma.product.findFirst({
        where: { storeId, slug: item.slug },
        include: { variants: true, images: true },
      });

      if (existing) {
        await prisma.product.update({
          where: { id: existing.id },
          data: {
            categoryId: subcat.id,
            name: item.name,
            description: `Fresh ${item.name} (${item.unit}) delivered in minutes.`,
            isActive: true,
            deletedAt: null,
          },
        });
        await prisma.productImage.deleteMany({ where: { productId: existing.id } });
        await prisma.productImage.create({
          data: {
            productId: existing.id,
            s3Key: item.slug,
            cdnUrl: item.image,
            sortOrder: 0,
          },
        });
        if (existing.variants[0]) {
          await prisma.productVariant.update({
            where: { id: existing.variants[0].id },
            data: {
              weightOrSize: item.unit,
              mrp: item.mrp,
              sellingPrice: item.price,
              discountPercent,
              isActive: true,
            },
          });
        }
      } else {
        const sku = `FV-${subSlug.slice(0, 4).toUpperCase()}-${String(i + 1).padStart(2, '0')}-${Date.now().toString().slice(-4)}`;
        await prisma.product.create({
          data: {
            storeId,
            categoryId: subcat.id,
            brandId: brand.id,
            name: item.name,
            slug: item.slug,
            description: `Fresh ${item.name} (${item.unit}) delivered in minutes.`,
            isActive: true,
            images: {
              create: [{ s3Key: item.slug, cdnUrl: item.image, sortOrder: 0 }],
            },
            variants: {
              create: [
                {
                  sku,
                  weightOrSize: item.unit,
                  mrp: item.mrp,
                  sellingPrice: item.price,
                  discountPercent,
                  isActive: true,
                  inventory: {
                    create: { storeId, quantityAvailable: 100 },
                  },
                },
              ],
            },
          },
        });
      }
      upserted += 1;
    }
  }

  console.log(`Synced ${upserted} exact live Blinkit products across Fruits & Vegetables subcategories.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
