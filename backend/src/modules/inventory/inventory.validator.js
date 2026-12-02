const Joi = require('joi');
const variantParamSchema = Joi.object({ variantId: Joi.string().uuid().required() });
const adjustSchema = Joi.object({
  quantityAvailable: Joi.number().integer().min(0).optional(),
  delta: Joi.number().integer().optional(),
  lowStockThreshold: Joi.number().integer().min(0).optional(),
}).or('quantityAvailable', 'delta', 'lowStockThreshold');
module.exports = { variantParamSchema, adjustSchema };
