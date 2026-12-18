const Joi = require('joi');

const updatePrivacyPolicySchema = Joi.object({
  locale: Joi.string().valid('en', 'hi', 'gu').default('en'),
  markdown: Joi.string().min(20).max(50000).required(),
});

const updateFeeSettingsSchema = Joi.object({
  deliveryFee: Joi.number().min(0).max(500),
  freeDeliveryAbove: Joi.number().min(0).max(5000),
  handlingFee: Joi.number().min(0).max(200),
  smallCartFee: Joi.number().min(0).max(200),
  smallCartAbove: Joi.number().min(0).max(2000),
  surgeMode: Joi.string().valid('off', 'auto', 'on'),
  surgeFee: Joi.number().min(0).max(500),
  surgeAbove: Joi.number().min(0).max(5000),
  orderThreshold: Joi.number().integer().min(1).max(500),
}).min(1);

module.exports = { updatePrivacyPolicySchema, updateFeeSettingsSchema };
