const wishlistService = require('./wishlist.service');
const { success } = require('../../utils/response');

const list = async (req, res, next) => {
  try { return success(res, { items: await wishlistService.list(req.user.id) }); }
  catch (err) { next(err); }
};
const add = async (req, res, next) => {
  try { return success(res, { item: await wishlistService.add(req.user.id, req.body.variantId) }, 'Added to wishlist', 201); }
  catch (err) { next(err); }
};
const remove = async (req, res, next) => {
  try {
    const result = await wishlistService.remove(req.user.id, req.params.id);
    return success(res, result, result.message);
  } catch (err) { next(err); }
};
const moveToCart = async (req, res, next) => {
  try { return success(res, { cart: await wishlistService.moveToCart(req.user.id, req.params.id) }, 'Moved to cart'); }
  catch (err) { next(err); }
};
module.exports = { list, add, remove, moveToCart };
