const env = require('../../config/env');
const { AppError } = require('../../utils/errors');
const brandsRepository = require('./brands.repository');

const requireStoreId = () => {
  if (!env.defaultStoreId) throw new AppError('DEFAULT_STORE_ID is not configured', 500);
  return env.defaultStoreId;
};

const format = (b) => ({
  id: b.id,
  name: b.name,
  logoUrl: b.logoUrl,
  isActive: b.isActive,
});

const list = async () => {
  const brands = await brandsRepository.findAll(requireStoreId());
  return brands.map(format);
};

const adminList = async () => {
  const brands = await brandsRepository.findAll(requireStoreId(), { activeOnly: false });
  return brands.map(format);
};

const adminCreate = async (body) => {
  const storeId = requireStoreId();
  try {
    const brand = await brandsRepository.create({
      storeId,
      name: body.name,
      logoUrl: body.logoUrl || null,
      isActive: body.isActive ?? true,
    });
    return format(brand);
  } catch (err) {
    if (err.code === 'P2002') throw new AppError('Brand already exists', 409);
    throw err;
  }
};

const adminUpdate = async (id, body) => {
  const storeId = requireStoreId();
  const existing = await brandsRepository.findById(id, storeId);
  if (!existing) throw new AppError('Brand not found', 404);
  const brand = await brandsRepository.update(id, {
    ...(body.name !== undefined && { name: body.name }),
    ...(body.logoUrl !== undefined && { logoUrl: body.logoUrl || null }),
    ...(body.isActive !== undefined && { isActive: body.isActive }),
  });
  return format(brand);
};

const adminRemove = async (id) => {
  const storeId = requireStoreId();
  const existing = await brandsRepository.findById(id, storeId);
  if (!existing) throw new AppError('Brand not found', 404);
  await brandsRepository.remove(id);
  return { message: 'Brand deleted' };
};

module.exports = { list, adminList, adminCreate, adminUpdate, adminRemove };
