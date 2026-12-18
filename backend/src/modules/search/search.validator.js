const Joi = require('joi');
const searchQuerySchema = Joi.object({
  q: Joi.string().min(1).max(200).required(),
  type: Joi.string().valid('text', 'voice').optional(),
  sort: Joi.string().valid('relevance', 'newest', 'price_asc', 'price_desc', 'discount', 'name').optional(),
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional(),
  recordHistory: Joi.boolean().optional(),
});
const suggestQuerySchema = Joi.object({
  q: Joi.string().min(1).max(200).required(),
});
module.exports = { searchQuerySchema, suggestQuerySchema };
