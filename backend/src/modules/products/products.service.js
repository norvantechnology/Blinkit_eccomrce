const env = require('../../config/env');
const { AppError } = require('../../utils/errors');
const { slugify } = require('../../utils/slugify');
const { parsePagination, paginationMeta } = require('../../utils/pagination');
const {
  formatProductCard,
  formatProductDetail,
  formatVariant,
} = require('../../utils/productCard');
const productsRepository = require('./products.repository');

const requireStoreId = () => {
  if (!env.defaultStoreId) throw new AppError('DEFAULT_STORE_ID is not configured', 500);
  return env.defaultStoreId;
};

const list = async (query) => {
  const storeId = requireStoreId();
  const { page, limit, skip } = parsePagination(query);
  const { rows, total } = await productsRepository.findMany(storeId, {
    category: query.category,
    brand: query.brand,
    q: query.q,
    sort: query.sort,
    skip,
    take: limit,
  });
  return {
    products: rows.map(formatProductCard),
    pagination: paginationMeta(total, page, limit),
  };
};

const getById = async (idOrSlug) => {
  const product = await productsRepository.findByIdOrSlug(requireStoreId(), idOrSlug);
  if (!product || !product.isActive) throw new AppError('Product not found', 404);
  return formatProductDetail(product);
};

const getRelated = async (id, type) => {
  const storeId = requireStoreId();
  const product = await productsRepository.findByIdOrSlug(storeId, id);
  if (!product) throw new AppError('Product not found', 404);
  const rows = await productsRepository.findRelated(product.id, type, storeId);
  return rows.map((r) => formatProductCard(r.relatedProduct));
};

const adminList = async (query) => {
  const storeId = requireStoreId();
  const { page, limit, skip } = parsePagination(query);
  const { rows, total } = await productsRepository.findMany(storeId, {
    category: query.category,
    brand: query.brand,
    q: query.q,
    sort: query.sort,
    skip,
    take: limit,
    includeInactive: true,
  });
  return {
    products: rows.map(formatProductDetail),
    pagination: paginationMeta(total, page, limit),
  };
};

const adminGetById = async (id) => {
  const storeId = requireStoreId();
  const product = await productsRepository.findByIdAdmin(storeId, id);
  if (!product) throw new AppError('Product not found', 404);
  return formatProductDetail(product);
};

const adminCreate = async (body) => {
  const storeId = requireStoreId();
  const slug = body.slug || slugify(body.name);
  const disc =
    body.variant && body.variant.mrp > body.variant.sellingPrice
      ? Math.round(((body.variant.mrp - body.variant.sellingPrice) / body.variant.mrp) * 10000) / 100
      : 0;

  try {
    const imageUrls = Array.isArray(body.images) && body.images.length
      ? body.images.map((u) => String(u).trim()).filter(Boolean)
      : body.imageUrl && String(body.imageUrl).trim()
        ? [String(body.imageUrl).trim()]
        : [];
    const product = await productsRepository.create({
      storeId,
      categoryId: body.categoryId,
      brandId: body.brandId || null,
      name: body.name,
      slug,
      description: body.description || null,
      nutritionalInfo: body.nutritionalInfo || null,
      ingredients: body.ingredients || null,
      shelfLife: body.shelfLife || null,
      storageInstructions: body.storageInstructions || null,
      manufacturerDetails: body.manufacturerDetails || null,
      dietType: body.dietType || null,
      shelfPosition: body.shelfPosition !== undefined ? body.shelfPosition : null,
      isActive: body.isActive ?? true,
      ...(imageUrls.length
        ? {
            images: {
              create: imageUrls.map((cdnUrl, sortOrder) => ({ cdnUrl, sortOrder })),
            },
          }
        : {}),
      ...(body.variant
        ? {
            variants: {
              create: {
                sku: body.variant.sku,
                weightOrSize: body.variant.weightOrSize,
                mrp: body.variant.mrp,
                sellingPrice: body.variant.sellingPrice,
                discountPercent: disc,
                isActive: true,
                inventory: {
                  create: {
                    storeId,
                    quantityAvailable: body.variant.stock ?? 0,
                    quantityReserved: 0,
                    lowStockThreshold: 5,
                  },
                },
              },
            },
          }
        : {}),
    });
    return formatProductDetail(product);
  } catch (err) {
    if (err.code === 'P2002') throw new AppError('Product slug or SKU already exists', 409);
    throw err;
  }
};

const adminUpdate = async (id, body) => {
  const storeId = requireStoreId();
  const existing = await productsRepository.findByIdAdmin(storeId, id);
  if (!existing) throw new AppError('Product not found', 404);
  const product = await productsRepository.update(id, {
    ...(body.name !== undefined && { name: body.name }),
    ...(body.slug !== undefined && { slug: body.slug }),
    ...(body.categoryId !== undefined && { categoryId: body.categoryId }),
    ...(body.brandId !== undefined && { brandId: body.brandId }),
    ...(body.description !== undefined && { description: body.description }),
    ...(body.nutritionalInfo !== undefined && { nutritionalInfo: body.nutritionalInfo }),
    ...(body.ingredients !== undefined && { ingredients: body.ingredients }),
    ...(body.shelfLife !== undefined && { shelfLife: body.shelfLife }),
    ...(body.storageInstructions !== undefined && { storageInstructions: body.storageInstructions }),
    ...(body.manufacturerDetails !== undefined && { manufacturerDetails: body.manufacturerDetails }),
    ...(body.dietType !== undefined && { dietType: body.dietType || null }),
    ...(body.attributes !== undefined && { attributes: body.attributes }),
    ...(body.shelfPosition !== undefined && { shelfPosition: body.shelfPosition }),
    ...(body.isActive !== undefined && { isActive: body.isActive }),
  });
  return formatProductDetail(product);
};

const adminRemove = async (id) => {
  const storeId = requireStoreId();
  const existing = await productsRepository.findByIdAdmin(storeId, id);
  if (!existing) throw new AppError('Product not found', 404);
  await productsRepository.softDelete(id);
  return { message: 'Product deleted' };
};

const adminCreateVariant = async (productId, body) => {
  const storeId = requireStoreId();
  const product = await productsRepository.findByIdAdmin(storeId, productId);
  if (!product) throw new AppError('Product not found', 404);
  const disc =
    body.mrp > body.sellingPrice
      ? Math.round(((body.mrp - body.sellingPrice) / body.mrp) * 10000) / 100
      : body.discountPercent || 0;
  try {
    const variant = await productsRepository.createVariant({
      productId,
      sku: body.sku,
      weightOrSize: body.weightOrSize,
      mrp: body.mrp,
      sellingPrice: body.sellingPrice,
      discountPercent: disc,
      isActive: body.isActive ?? true,
      inventory: {
        create: {
          storeId,
          quantityAvailable: body.stock ?? 0,
          quantityReserved: 0,
          lowStockThreshold: 5,
        },
      },
    });
    return formatVariant(variant);
  } catch (err) {
    if (err.code === 'P2002') throw new AppError('SKU already exists', 409);
    throw err;
  }
};

const adminUpdateVariant = async (productId, variantId, body) => {
  const storeId = requireStoreId();
  const product = await productsRepository.findByIdAdmin(storeId, productId);
  if (!product) throw new AppError('Product not found', 404);
  const existing = await productsRepository.findVariant(variantId, productId);
  if (!existing) throw new AppError('Variant not found', 404);
  const variant = await productsRepository.updateVariant(variantId, {
    ...(body.sku !== undefined && { sku: body.sku }),
    ...(body.weightOrSize !== undefined && { weightOrSize: body.weightOrSize }),
    ...(body.mrp !== undefined && { mrp: body.mrp }),
    ...(body.sellingPrice !== undefined && { sellingPrice: body.sellingPrice }),
    ...(body.discountPercent !== undefined && { discountPercent: body.discountPercent }),
    ...(body.isActive !== undefined && { isActive: body.isActive }),
  });
  if (body.stock !== undefined) {
    await productsRepository.upsertInventory(storeId, variantId, body.stock);
  }
  return formatVariant(variant);
};

const adminDeleteVariant = async (productId, variantId) => {
  const storeId = requireStoreId();
  const product = await productsRepository.findByIdAdmin(storeId, productId);
  if (!product) throw new AppError('Product not found', 404);
  const existing = await productsRepository.findVariant(variantId, productId);
  if (!existing) throw new AppError('Variant not found', 404);
  await productsRepository.deleteVariant(variantId);
  return { message: 'Variant deleted' };
};

const adminAddImage = async (productId, body) => {
  const storeId = requireStoreId();
  const product = await productsRepository.findByIdAdmin(storeId, productId);
  if (!product) throw new AppError('Product not found', 404);
  const image = await productsRepository.createImage({
    productId,
    cdnUrl: body.cdnUrl,
    s3Key: body.s3Key || null,
    variantId: body.variantId || null,
    sortOrder: body.sortOrder ?? 0,
  });
  return image;
};

const adminDeleteImage = async (productId, imageId) => {
  const storeId = requireStoreId();
  const product = await productsRepository.findByIdAdmin(storeId, productId);
  if (!product) throw new AppError('Product not found', 404);
  const image = await productsRepository.findImage(imageId, productId);
  if (!image) throw new AppError('Image not found', 404);
  await productsRepository.deleteImage(imageId);
  return { message: 'Image deleted' };
};

module.exports = {
  list,
  getById,
  getRelated,
  adminList,
  adminGetById,
  adminCreate,
  adminUpdate,
  adminRemove,
  adminCreateVariant,
  adminUpdateVariant,
  adminDeleteVariant,
  adminAddImage,
  adminDeleteImage,
  requireStoreId,
};
