const prisma = require('../../config/database');
const list = (storeId) =>
  prisma.inventory.findMany({
    where: { storeId },
    include: {
      variant: { include: { product: { select: { id: true, name: true, slug: true } } } },
    },
    orderBy: { updatedAt: 'desc' },
  });
const findByVariant = (variantId, storeId) =>
  prisma.inventory.findFirst({ where: { variantId, storeId } });
const update = (id, data) => prisma.inventory.update({ where: { id }, data });
module.exports = { list, findByVariant, update };
