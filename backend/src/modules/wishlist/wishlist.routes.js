const { Router } = require('express');
const wishlistController = require('./wishlist.controller');
const wishlistValidator = require('./wishlist.validator');
const validateRequest = require('../../middlewares/validateRequest');
const authenticate = require('../../middlewares/authenticate');

const router = Router();
router.use(authenticate('user'));
router.get('/', wishlistController.list);
router.post('/', validateRequest(wishlistValidator.addSchema), wishlistController.add);
router.delete('/:id', validateRequest(wishlistValidator.idParamSchema, 'params'), wishlistController.remove);
router.post('/:id/move-to-cart', validateRequest(wishlistValidator.idParamSchema, 'params'), wishlistController.moveToCart);
module.exports = router;
