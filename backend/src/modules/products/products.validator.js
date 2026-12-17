const Joi = require('joi');

const idParamSchema = Joi.object({ id: Joi.string().required() }); // uuid or slug
const uuidParamSchema = Joi.object({ id: Joi.string().uuid().required() });
const variantParamSchema = Joi.object({
  id: Joi.string().uuid().required(),
  variantId: Joi.string().uuid().required(),
});
const imageParamSchema = Joi.object({
  id: Joi.string().uuid().required(),
  imageId: Joi.string().uuid().required(),
});

const listQuerySchema = Joi.object({
  category: Joi.string().optional(),
  brand: Joi.string().optional(),
  q: Joi.string().max(200).allow('').optional(),
  sort: Joi.string().valid('price_asc', 'price_desc', 'discount', 'newest', 'name').optional(),
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(200).optional(),
});

const createProductSchema = Joi.object({
  name: Joi.string().min(1).max(200).required(),
  slug: Joi.string().max(220).optional(),
  categoryId: Joi.string().uuid().required(),
  brandId: Joi.string().uuid().allow(null).optional(),
  description: Joi.string().allow(null, '').optional(),
  nutritionalInfo: Joi.string().allow(null, '').optional(),
  ingredients: Joi.string().allow(null, '').optional(),
  shelfLife: Joi.string().allow(null, '').optional(),
  storageInstructions: Joi.string().allow(null, '').optional(),
  manufacturerDetails: Joi.string().allow(null, '').optional(),
  dietType: Joi.string().valid('veg', 'non_veg', 'egg').allow(null, '').optional(),
  attributes: Joi.any().optional(),
  shelfPosition: Joi.number().integer().min(0).allow(null).optional(),
  isActive: Joi.boolean().optional(),
  variant: Joi.object({
    sku: Joi.string().max(60).required(),
    weightOrSize: Joi.string().max(80).required(),
    mrp: Joi.number().positive().required(),
    sellingPrice: Joi.number().positive().required(),
    stock: Joi.number().integer().min(0).optional(),
  }).optional(),
  imageUrl: Joi.string().max(1000).allow('', null).optional(),
  images: Joi.array().items(Joi.string().max(1000)).optional(),
});

const updateProductSchema = Joi.object({
  name: Joi.string().min(1).max(200).optional(),
  slug: Joi.string().max(220).optional(),
  categoryId: Joi.string().uuid().optional(),
  brandId: Joi.string().uuid().allow(null).optional(),
  description: Joi.string().allow(null, '').optional(),
  nutritionalInfo: Joi.string().allow(null, '').optional(),
  ingredients: Joi.string().allow(null, '').optional(),
  shelfLife: Joi.string().allow(null, '').optional(),
  storageInstructions: Joi.string().allow(null, '').optional(),
  manufacturerDetails: Joi.string().allow(null, '').optional(),
  dietType: Joi.string().valid('veg', 'non_veg', 'egg').allow(null, '').optional(),
  attributes: Joi.any().optional(),
  shelfPosition: Joi.number().integer().min(0).allow(null).optional(),
  isActive: Joi.boolean().optional(),
}).min(1);

const createVariantSchema = Joi.object({
  sku: Joi.string().max(60).required(),
  weightOrSize: Joi.string().max(80).required(),
  mrp: Joi.number().positive().required(),
  sellingPrice: Joi.number().positive().required(),
  discountPercent: Joi.number().min(0).max(100).optional(),
  isActive: Joi.boolean().optional(),
  stock: Joi.number().integer().min(0).optional(),
});

const updateVariantSchema = createVariantSchema.fork(['sku', 'weightOrSize', 'mrp', 'sellingPrice'], (s) => s.optional()).min(1);

const createImageSchema = Joi.object({
  cdnUrl: Joi.string().max(1000).required(),
  s3Key: Joi.string().allow(null, '').optional(),
  variantId: Joi.string().uuid().allow(null).optional(),
  sortOrder: Joi.number().integer().min(0).optional(),
});

module.exports = {
  idParamSchema,
  uuidParamSchema,
  variantParamSchema,
  imageParamSchema,
  listQuerySchema,
  createProductSchema,
  updateProductSchema,
  createVariantSchema,
  updateVariantSchema,
  createImageSchema,
};
