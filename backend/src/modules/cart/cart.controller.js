const cartService = require('./cart.service');
const { success } = require('../../utils/response');

const getCart = async (req, res, next) => {
  try { return success(res, { cart: await cartService.getCart(req.user.id) }); }
  catch (err) { next(err); }
};
const addItem = async (req, res, next) => {
  try { return success(res, { cart: await cartService.addItem(req.user.id, req.body) }, 'Added to cart', 201); }
  catch (err) { next(err); }
};
const updateItem = async (req, res, next) => {
  try { return success(res, { cart: await cartService.updateItem(req.user.id, req.params.id, req.body) }, 'Cart updated'); }
  catch (err) { next(err); }
};
const removeItem = async (req, res, next) => {
  try { return success(res, { cart: await cartService.removeItem(req.user.id, req.params.id) }, 'Item removed'); }
  catch (err) { next(err); }
};
const clearCart = async (req, res, next) => {
  try { return success(res, { cart: await cartService.clearCart(req.user.id) }, 'Cart cleared'); }
  catch (err) { next(err); }
};
const saveForLater = async (req, res, next) => {
  try { return success(res, { cart: await cartService.saveForLater(req.user.id, req.params.id) }, 'Updated'); }
  catch (err) { next(err); }
};
const applyCoupon = async (req, res, next) => {
  try { return success(res, { cart: await cartService.applyCoupon(req.user.id, req.body.code) }, 'Coupon applied'); }
  catch (err) { next(err); }
};
const removeCoupon = async (req, res, next) => {
  try { return success(res, { cart: await cartService.removeCoupon(req.user.id) }, 'Coupon removed'); }
  catch (err) { next(err); }
};

module.exports = {
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
  saveForLater,
  applyCoupon,
  removeCoupon,
};
