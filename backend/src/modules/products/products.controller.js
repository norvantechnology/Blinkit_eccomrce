const productsService = require('./products.service');
const { success } = require('../../utils/response');

const list = async (req, res, next) => {
  try { return success(res, await productsService.list(req.query)); }
  catch (err) { next(err); }
};
const getById = async (req, res, next) => {
  try { return success(res, { product: await productsService.getById(req.params.id) }); }
  catch (err) { next(err); }
};
const related = async (req, res, next) => {
  try { return success(res, { products: await productsService.getRelated(req.params.id, 'related') }); }
  catch (err) { next(err); }
};
const fbt = async (req, res, next) => {
  try { return success(res, { products: await productsService.getRelated(req.params.id, 'fbt') }); }
  catch (err) { next(err); }
};
const substitutes = async (req, res, next) => {
  try { return success(res, { products: await productsService.getRelated(req.params.id, 'substitute') }); }
  catch (err) { next(err); }
};
const adminList = async (req, res, next) => {
  try { return success(res, await productsService.adminList(req.query)); }
  catch (err) { next(err); }
};
const adminGetById = async (req, res, next) => {
  try { return success(res, { product: await productsService.adminGetById(req.params.id) }); }
  catch (err) { next(err); }
};
const adminCreate = async (req, res, next) => {
  try { return success(res, { product: await productsService.adminCreate(req.body) }, 'Product created', 201); }
  catch (err) { next(err); }
};
const adminUpdate = async (req, res, next) => {
  try { return success(res, { product: await productsService.adminUpdate(req.params.id, req.body) }, 'Product updated'); }
  catch (err) { next(err); }
};
const adminRemove = async (req, res, next) => {
  try {
    const result = await productsService.adminRemove(req.params.id);
    return success(res, result, result.message);
  } catch (err) { next(err); }
};
const adminCreateVariant = async (req, res, next) => {
  try { return success(res, { variant: await productsService.adminCreateVariant(req.params.id, req.body) }, 'Variant created', 201); }
  catch (err) { next(err); }
};
const adminUpdateVariant = async (req, res, next) => {
  try { return success(res, { variant: await productsService.adminUpdateVariant(req.params.id, req.params.variantId, req.body) }, 'Variant updated'); }
  catch (err) { next(err); }
};
const adminDeleteVariant = async (req, res, next) => {
  try {
    const result = await productsService.adminDeleteVariant(req.params.id, req.params.variantId);
    return success(res, result, result.message);
  } catch (err) { next(err); }
};
const adminAddImage = async (req, res, next) => {
  try { return success(res, { image: await productsService.adminAddImage(req.params.id, req.body) }, 'Image added', 201); }
  catch (err) { next(err); }
};
const adminDeleteImage = async (req, res, next) => {
  try {
    const result = await productsService.adminDeleteImage(req.params.id, req.params.imageId);
    return success(res, result, result.message);
  } catch (err) { next(err); }
};

module.exports = {
  list, getById, related, fbt, substitutes,
  adminList, adminGetById, adminCreate, adminUpdate, adminRemove,
  adminCreateVariant, adminUpdateVariant, adminDeleteVariant,
  adminAddImage, adminDeleteImage,
};
