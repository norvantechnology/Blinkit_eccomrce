const env = require('../../config/env');
const { AppError } = require('../../utils/errors');
const bannersRepository = require('./banners.repository');

const requireStoreId = () => {
  if (!env.defaultStoreId) throw new AppError('DEFAULT_STORE_ID is not configured', 500);
  return env.defaultStoreId;
};

const format = (b) => ({
  id: b.id,
  title: b.title,
  subtitle: b.subtitle,
  imageUrl: b.imageUrl,
  linkUrl: b.linkUrl,
  placement: b.placement,
  sortOrder: b.sortOrder,
  isActive: b.isActive,
  startsAt: b.startsAt,
  endsAt: b.endsAt,
});

const list = async (placement) => {
  const banners = await bannersRepository.findPublic(requireStoreId(), placement);
  return banners.map(format);
};

const adminList = async () => {
  const banners = await bannersRepository.findAllAdmin(requireStoreId());
  return banners.map(format);
};

const adminCreate = async (body) => {
  const banner = await bannersRepository.create({
    storeId: requireStoreId(),
    title: body.title,
    subtitle: body.subtitle || null,
    imageUrl: body.imageUrl,
    linkUrl: body.linkUrl || null,
    placement: body.placement || 'home_promo',
    sortOrder: body.sortOrder ?? 0,
    isActive: body.isActive ?? true,
    startsAt: body.startsAt || null,
    endsAt: body.endsAt || null,
  });
  return format(banner);
};

const adminUpdate = async (id, body) => {
  const existing = await bannersRepository.findById(id, requireStoreId());
  if (!existing) throw new AppError('Banner not found', 404);
  const banner = await bannersRepository.update(id, {
    ...(body.title !== undefined && { title: body.title }),
    ...(body.subtitle !== undefined && { subtitle: body.subtitle || null }),
    ...(body.imageUrl !== undefined && { imageUrl: body.imageUrl }),
    ...(body.linkUrl !== undefined && { linkUrl: body.linkUrl || null }),
    ...(body.placement !== undefined && { placement: body.placement }),
    ...(body.sortOrder !== undefined && { sortOrder: body.sortOrder }),
    ...(body.isActive !== undefined && { isActive: body.isActive }),
    ...(body.startsAt !== undefined && { startsAt: body.startsAt }),
    ...(body.endsAt !== undefined && { endsAt: body.endsAt }),
  });
  return format(banner);
};

const adminRemove = async (id) => {
  const existing = await bannersRepository.findById(id, requireStoreId());
  if (!existing) throw new AppError('Banner not found', 404);
  await bannersRepository.remove(id);
  return { message: 'Banner deleted' };
};

module.exports = { list, adminList, adminCreate, adminUpdate, adminRemove };
