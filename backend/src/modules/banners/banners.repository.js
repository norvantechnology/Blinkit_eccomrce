const prisma = require('../../config/database');

const findPublic = (storeId, placement) => {
  const now = new Date();
  return prisma.banner.findMany({
    where: {
      storeId,
      isActive: true,
      ...(placement ? { placement } : {}),
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ],
    },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
  });
};

const findAllAdmin = (storeId) =>
  prisma.banner.findMany({ where: { storeId }, orderBy: [{ placement: 'asc' }, { sortOrder: 'asc' }] });

const findById = (id, storeId) =>
  prisma.banner.findFirst({ where: { id, storeId } });

const create = (data) => prisma.banner.create({ data });
const update = (id, data) => prisma.banner.update({ where: { id }, data });
const remove = (id) => prisma.banner.delete({ where: { id } });

module.exports = { findPublic, findAllAdmin, findById, create, update, remove };
