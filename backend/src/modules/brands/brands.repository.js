const prisma = require('../../config/database');

const findAll = (storeId, { activeOnly = true } = {}) =>
  prisma.brand.findMany({
    where: { storeId, ...(activeOnly ? { isActive: true } : {}) },
    orderBy: { name: 'asc' },
  });

const findById = (id, storeId) =>
  prisma.brand.findFirst({ where: { id, ...(storeId ? { storeId } : {}) } });

const create = (data) => prisma.brand.create({ data });
const update = (id, data) => prisma.brand.update({ where: { id }, data });
const remove = (id) => prisma.brand.delete({ where: { id } });

module.exports = { findAll, findById, create, update, remove };
