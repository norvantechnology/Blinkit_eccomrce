const Joi = require('joi');
const placements = ['home_hero', 'home_promo', 'category', 'search'];
const idParamSchema = Joi.object({ id: Joi.string().uuid().required() });
const listQuerySchema = Joi.object({
  placement: Joi.string().valid(...placements).optional(),
});
const createBannerSchema = Joi.object({
  title: Joi.string().min(1).max(200).required(),
  subtitle: Joi.string().max(300).allow(null, '').optional(),
  imageUrl: Joi.string().uri().required(),
  linkUrl: Joi.string().max(500).allow(null, '').optional(),
  placement: Joi.string().valid(...placements).default('home_promo'),
  sortOrder: Joi.number().integer().min(0).optional(),
  isActive: Joi.boolean().optional(),
  startsAt: Joi.date().iso().allow(null).optional(),
  endsAt: Joi.date().iso().allow(null).optional(),
});
const updateBannerSchema = createBannerSchema.fork(
  ['title', 'imageUrl'],
  (s) => s.optional(),
).min(1);
module.exports = { idParamSchema, listQuerySchema, createBannerSchema, updateBannerSchema };
