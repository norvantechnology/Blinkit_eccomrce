const Joi = require('joi');
const idParamSchema = Joi.object({ id: Joi.string().uuid().required() });
const addItemSchema = Joi.object({
  variantId: Joi.string().uuid().required(),
  quantity: Joi.number().integer().min(1).max(99).default(1),
});
const updateItemSchema = Joi.object({
  // 0 = remove item (Blinkit stepper can decrement to empty)
  quantity: Joi.number().integer().min(0).max(99).required(),
});
const couponSchema = Joi.object({
  code: Joi.string().min(2).max(40).required(),
});
module.exports = { idParamSchema, addItemSchema, updateItemSchema, couponSchema };
