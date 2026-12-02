const Joi = require('joi');

const idParamSchema = Joi.object({ id: Joi.string().uuid().required() });

const createBrandSchema = Joi.object({
  name: Joi.string().min(1).max(120).required(),
  logoUrl: Joi.string().uri().allow(null, '').optional(),
  isActive: Joi.boolean().optional(),
});

const updateBrandSchema = Joi.object({
  name: Joi.string().min(1).max(120).optional(),
  logoUrl: Joi.string().uri().allow(null, '').optional(),
  isActive: Joi.boolean().optional(),
}).min(1);

module.exports = { idParamSchema, createBrandSchema, updateBrandSchema };
