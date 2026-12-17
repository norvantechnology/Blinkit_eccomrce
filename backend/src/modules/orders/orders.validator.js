const Joi = require('joi');

const idParamSchema = Joi.object({
  id: Joi.string().uuid().required(),
});

const checkoutSummarySchema = Joi.object({
  addressId: Joi.string().uuid().optional(),
  couponCode: Joi.string().max(40).allow('', null).optional(),
  walletAmount: Joi.number().min(0).optional(),
});

const placeOrderSchema = Joi.object({
  addressId: Joi.string().uuid().required(),
  paymentMethod: Joi.string().valid('cod', 'upi', 'card', 'wallet', 'netbanking').required(),
  couponCode: Joi.string().max(40).allow('', null).optional(),
  walletAmount: Joi.number().min(0).optional(),
  deliveryInstructions: Joi.string().max(500).allow('', null).optional(),
});

const cancelSchema = Joi.object({
  reason: Joi.string().max(300).allow('', null).optional(),
});

const reportIssueSchema = Joi.object({
  type: Joi.string().valid('missing', 'damaged', 'other').required(),
  itemId: Joi.string().uuid().allow(null).optional(),
  description: Joi.string().min(3).max(1000).required(),
  images: Joi.array().items(Joi.string().uri()).max(5).optional(),
});

module.exports = {
  idParamSchema,
  checkoutSummarySchema,
  placeOrderSchema,
  cancelSchema,
  reportIssueSchema,
};
