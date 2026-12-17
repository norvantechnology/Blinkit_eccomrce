const prisma = require('../../config/database');
const variantInclude = {
  variant: {
    include: {
      product: { select: { id: true, name: true, slug: true } },
    },
  },
};
const list = (storeId) =>
  prisma.inventory.findMany({
    where: { storeId },
    include: variantInclude,
    orderBy: { updatedAt: 'desc' },
  });
const findByVariant = (variantId, storeId) =>
  prisma.inventory.findFirst({ where: { variantId, storeId }, include: variantInclude });
const update = (id, data) => prisma.inventory.update({ where: { id }, data });
module.exports = { list, findByVariant, update };
