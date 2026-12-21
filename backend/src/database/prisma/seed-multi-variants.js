const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const EXTRA_VARIANT_PRESETS = [
  { match: /milk|lassi|buttermilk|curd|dahi/i, options: [{ weightOrSize: '500 ml', mult: 1.85 }, { weightOrSize: '1 ltr', mult: 3.4 }] },
  { match: /soft drink|cola|pepsi|sprite|juice|soda|water/i, options: [{ weightOrSize: '750 ml', mult: 1.75 }, { weightOrSize: '2 ltr', mult: 2.9 }] },
  { match: /apple|carrot|onion|potato|tomato|mosambi|avocado|cauliflower|ginger|lettuce|mint/i, options: [{ weightOrSize: '1 kg', mult: 1.9 }, { weightOrSize: '2 kg', mult: 3.6 }] },
  { match: /shampoo|spray|oil|wash|cleaner|lotion/i, options: [{ weightOrSize: '100 ml', mult: 0.6 }, { weightOrSize: '500 ml', mult: 1.45 }] },
  { match: /mukhvas|freshener|gulkand|dog food|chips|candy|atta|rice|tea|coffee/i, options: [{ weightOrSize: '500 g', mult: 1.75 }, { weightOrSize: '1 kg', mult: 3.2 }] },
];

function buildExtrasForProduct(product) {
  const base = product.variants[0];
  if (!base) return [];
  const baseMrp = Number(base.mrp);
  const basePrice = Number(base.sellingPrice);
  const baseWeight = String(base.weightOrSize || '').trim().toLowerCase();

  let preset = EXTRA_VARIANT_PRESETS.find((p) => p.match.test(product.name));
  if (!preset) {
    preset = {
      options: [
        { weightOrSize: 'Pack of 2', mult: 1.9 },
        { weightOrSize: 'Pack of 3', mult: 2.75 },
      ],
    };
  }

  return preset.options
    .filter((o) => o.weightOrSize.toLowerCase() !== baseWeight)
    .slice(0, 2)
    .map((opt, idx) => {
      const mrp = Math.max(10, Math.round(baseMrp * opt.mult));
      const sellingPrice = Math.max(10, Math.round(basePrice * opt.mult));
      const discountPercent = mrp > sellingPrice ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;
      const safeSlug = product.slug.replace(/[^a-z0-9]/gi, '').slice(0, 18).toUpperCase();
      const sku = `MV-${safeSlug}-${idx + 2}`;
      return {
        sku,
        weightOrSize: opt.weightOrSize,
        mrp,
        sellingPrice,
        discountPercent,
      };
    });
}

async function main() {
  const store = await prisma.store.findFirst({ where: { isActive: true } }) || await prisma.store.findFirst();
  if (!store) {
    throw new Error('No store found in database');
  }

  const categories = await prisma.category.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
  });

  let createdCount = 0;

  for (const cat of categories) {
    const products = await prisma.product.findMany({
      where: { categoryId: cat.id, isActive: true },
      take: 4,
      orderBy: { createdAt: 'asc' },
      include: { variants: { where: { isActive: true }, orderBy: { sellingPrice: 'asc' } } },
    });

    for (const product of products) {
      if (product.variants.length >= 2) continue;
      const extras = buildExtrasForProduct(product);
      for (const extra of extras) {
        const existing = await prisma.productVariant.findUnique({ where: { sku: extra.sku } });
        if (existing) continue;

        const created = await prisma.productVariant.create({
          data: {
            productId: product.id,
            sku: extra.sku,
            weightOrSize: extra.weightOrSize,
            mrp: extra.mrp,
            sellingPrice: extra.sellingPrice,
            discountPercent: extra.discountPercent,
            isActive: true,
          },
        });

        await prisma.inventory.create({
          data: {
            storeId: store.id,
            variantId: created.id,
            quantityAvailable: 45,
            quantityReserved: 0,
            lowStockThreshold: 5,
          },
        });
        createdCount += 1;
      }
    }
  }

  console.log(`Seeded ${createdCount} multi-variant options across categories.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
