const { Router } = require('express');
const cartController = require('./cart.controller');
const cartValidator = require('./cart.validator');
const validateRequest = require('../../middlewares/validateRequest');
const authenticate = require('../../middlewares/authenticate');

const router = Router();
router.use(authenticate('user'));

router.get('/', cartController.getCart);
router.delete('/', cartController.clearCart);
router.post('/items', validateRequest(cartValidator.addItemSchema), cartController.addItem);
router.patch('/items/:id', validateRequest(cartValidator.idParamSchema, 'params'), validateRequest(cartValidator.updateItemSchema), cartController.updateItem);
router.delete('/items/:id', validateRequest(cartValidator.idParamSchema, 'params'), cartController.removeItem);
router.patch('/items/:id/save-for-later', validateRequest(cartValidator.idParamSchema, 'params'), cartController.saveForLater);
router.post('/apply-coupon', validateRequest(cartValidator.couponSchema), cartController.applyCoupon);
router.delete('/remove-coupon', cartController.removeCoupon);

module.exports = router;
