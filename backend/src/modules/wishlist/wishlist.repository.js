const prisma = require('../../config/database');
const include = {
  variant: {
    include: {
      inventory: true,
      product: {
        include: {
          brand: true,
          images: { orderBy: { sortOrder: 'asc' }, take: 1 },
        },
      },
    },
  },
};
const findByUser = (userId) =>
  prisma.wishlist.findMany({ where: { userId }, include, orderBy: { createdAt: 'desc' } });
const findById = (id, userId) => prisma.wishlist.findFirst({ where: { id, userId }, include });
const findByVariant = (userId, variantId) =>
  prisma.wishlist.findUnique({ where: { userId_variantId: { userId, variantId } } });
const create = (data) => prisma.wishlist.create({ data, include });
const remove = (id) => prisma.wishlist.delete({ where: { id } });
module.exports = { findByUser, findById, findByVariant, create, remove };
