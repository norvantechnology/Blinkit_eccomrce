const { Router } = require('express');
const paymentsController = require('./payments.controller');
const paymentsValidator = require('./payments.validator');
const validateRequest = require('../../middlewares/validateRequest');
const authenticate = require('../../middlewares/authenticate');

const router = Router();
router.use(authenticate('user'));

router.post(
  '/initiate',
  validateRequest(paymentsValidator.initiateSchema),
  paymentsController.initiate,
);
router.post(
  '/verify',
  validateRequest(paymentsValidator.verifySchema),
  paymentsController.verify,
);

module.exports = router;
