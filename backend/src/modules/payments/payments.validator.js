const Joi = require('joi');

const initiateSchema = Joi.object({
  orderId: Joi.string().uuid().required(),
  method: Joi.string().valid('upi', 'card', 'netbanking', 'wallet', 'cod', 'gift_card').required(),
});

const verifySchema = Joi.object({
  orderId: Joi.string().uuid().required(),
  gatewayReference: Joi.string().max(120).allow('', null).optional(),
});

module.exports = { initiateSchema, verifySchema };
