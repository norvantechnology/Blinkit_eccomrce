const { Router } = require('express');
const ordersController = require('./orders.controller');
const ordersValidator = require('./orders.validator');
const validateRequest = require('../../middlewares/validateRequest');
const authenticate = require('../../middlewares/authenticate');

const router = Router();
router.use(authenticate('user'));

router.post(
  '/summary',
  validateRequest(ordersValidator.checkoutSummarySchema),
  ordersController.checkoutSummary,
);

module.exports = router;
