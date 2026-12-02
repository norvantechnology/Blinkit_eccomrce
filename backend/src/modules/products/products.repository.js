const prisma = require('../../config/database');
const { productListInclude, productDetailInclude } = require('../../utils/productCard');
const { isUuid } = require('../../utils/slugify');

const baseWhere = (storeId) => ({
  storeId,
  deletedAt: null,
  isActive: true,
});

const findMany = async (storeId, { category, brand, q, sort, skip, take }) => {
  const where = {
    ...baseWhere(storeId),
    ...(category
      ? {
          category: isUuid(category)
            ? { id: category }
            : { slug: category },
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
          ],
        }
      : {}),
  };

  let orderBy = { createdAt: 'desc' };
  if (sort === 'name') orderBy = { name: 'asc' };
  if (sort === 'newest') orderBy = { createdAt: 'desc' };

  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: productListInclude,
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
    where: { id, storeId },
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

const findByCategorySlug = (storeId, slug, take = 12) =>
  prisma.product.findMany({
    where: { ...baseWhere(storeId), category: { slug } },
    include: productListInclude,
    orderBy: { createdAt: 'desc' },
    take,
  });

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
  createImage,
  deleteImage,
  findImage,
  upsertInventory,
  findRecent,
  findByCategorySlug,
};
