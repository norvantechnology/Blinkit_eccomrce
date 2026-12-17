const prisma = require('../../config/database');
const { productListInclude, productDetailInclude } = require('../../utils/productCard');
const { isUuid } = require('../../utils/slugify');

const baseWhere = (storeId, includeInactive = false) => ({
  storeId,
  deletedAt: null,
  ...(includeInactive ? {} : { isActive: true }),
});

const resolveCategoryIds = async (storeId, category) => {
  if (!category) return null;
  const parent = await prisma.category.findFirst({
    where: {
      storeId,
      ...(isUuid(category) ? { id: category } : { slug: category }),
    },
    select: { id: true },
  });
  if (!parent) {
    // Keep exact filter so empty results stay empty for unknown slugs
    return isUuid(category) ? [category] : null;
  }
  const children = await prisma.category.findMany({
    where: { storeId, parentId: parent.id, isActive: true },
    select: { id: true },
  });
  return [parent.id, ...children.map((c) => c.id)];
};

const findMany = async (storeId, { category, brand, q, sort, skip, take, includeInactive = false }) => {
  const categoryIds = await resolveCategoryIds(storeId, category);
  const where = {
    ...baseWhere(storeId, includeInactive),
    ...(categoryIds
      ? { categoryId: { in: categoryIds } }
      : category
        ? {
            category: isUuid(category) ? { id: category } : { slug: category },
          }
        : {}),
    ...(brand
      ? {
          brand: isUuid(brand) ? { id: brand } : { name: brand },
        }
      : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { brand: { name: { contains: q, mode: 'insensitive' } } },
            { variants: { some: { sku: { contains: q, mode: 'insensitive' } } } },
          ],
        }
      : {}),
  };

  let orderBy = [{ shelfPosition: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }];
  if (sort === 'name') orderBy = { name: 'asc' };
  if (sort === 'newest') orderBy = [{ shelfPosition: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }];

  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: includeInactive ? productDetailInclude : productListInclude,
      orderBy,
      skip,
      take,
    }),
    prisma.product.count({ where }),
  ]);

  // price sorts need in-memory because price is on variant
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

const findByIdOrSlug = (storeId, idOrSlug) =>
  prisma.product.findFirst({
    where: {
      storeId,
      deletedAt: null,
      ...(isUuid(idOrSlug) ? { id: idOrSlug } : { slug: idOrSlug }),
    },
    include: productDetailInclude,
  });

const findByIdAdmin = (storeId, id) =>
  prisma.product.findFirst({
    where: { id, storeId, deletedAt: null },
    include: productDetailInclude,
  });

const findRelated = (productId, type, storeId) =>
  prisma.productRelated.findMany({
    where: { productId, type, relatedProduct: { storeId, deletedAt: null, isActive: true } },
    include: { relatedProduct: { include: productListInclude } },
  });

const create = (data) => prisma.product.create({ data, include: productDetailInclude });
const update = (id, data) => prisma.product.update({ where: { id }, data, include: productDetailInclude });
const softDelete = (id) =>
  prisma.product.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });

const createVariant = (data) => prisma.productVariant.create({ data, include: { inventory: true } });
const updateVariant = (id, data) => prisma.productVariant.update({ where: { id }, data, include: { inventory: true } });
const deleteVariant = (id) => prisma.productVariant.delete({ where: { id } });
const findVariant = (id, productId) =>
  prisma.productVariant.findFirst({ where: { id, productId } });

const createImage = (data) => prisma.productImage.create({ data });
const deleteImage = (id) => prisma.productImage.delete({ where: { id } });
const findImage = (id, productId) => prisma.productImage.findFirst({ where: { id, productId } });

const upsertInventory = (storeId, variantId, quantityAvailable) =>
  prisma.inventory.upsert({
    where: { variantId },
    update: { quantityAvailable, storeId },
    create: { storeId, variantId, quantityAvailable, quantityReserved: 0, lowStockThreshold: 5 },
  });

const findRecent = (storeId, take = 12) =>
  prisma.product.findMany({
    where: baseWhere(storeId),
    include: productListInclude,
    orderBy: { createdAt: 'desc' },
    take,
  });

const findByCategorySlug = async (storeId, slug, take = 12) => {
  const categoryIds = await resolveCategoryIds(storeId, slug);
  return prisma.product.findMany({
    where: {
      ...baseWhere(storeId),
      ...(categoryIds
        ? { categoryId: { in: categoryIds } }
        : { category: { slug } }),
    },
    include: productListInclude,
    orderBy: [{ shelfPosition: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }],
    take,
  });
};

/** Count active products under an L1 category (includes L2 children). */
const countByCategorySlug = async (storeId, slug) => {
  const categoryIds = await resolveCategoryIds(storeId, slug);
  if (!categoryIds?.length) return 0;
  return prisma.product.count({
    where: { ...baseWhere(storeId), categoryId: { in: categoryIds } },
  });
};

module.exports = {
  findMany,
  findByIdOrSlug,
  findByIdAdmin,
  findRelated,
  create,
  update,
  softDelete,
  createVariant,
  updateVariant,
  deleteVariant,
  findVariant,
  countByCategorySlug,
  createImage,
  deleteImage,
  findImage,
  upsertInventory,
  findRecent,
  findByCategorySlug,
};
