const { Router } = require('express');
const ordersController = require('./orders.controller');
const ordersValidator = require('./orders.validator');
const validateRequest = require('../../middlewares/validateRequest');
const authenticate = require('../../middlewares/authenticate');

const router = Router();
router.use(authenticate('user'));

router.post('/', validateRequest(ordersValidator.placeOrderSchema), ordersController.placeOrder);
router.get('/', ordersController.list);
router.get(
  '/:id',
  validateRequest(ordersValidator.idParamSchema, 'params'),
  ordersController.getOne,
);
router.get(
  '/:id/track',
  validateRequest(ordersValidator.idParamSchema, 'params'),
  ordersController.track,
);
router.post(
  '/:id/cancel',
  validateRequest(ordersValidator.idParamSchema, 'params'),
  validateRequest(ordersValidator.cancelSchema),
  ordersController.cancel,
);
router.post(
  '/:id/reorder',
  validateRequest(ordersValidator.idParamSchema, 'params'),
  ordersController.reorder,
);
router.post(
  '/:id/report-issue',
  validateRequest(ordersValidator.idParamSchema, 'params'),
  validateRequest(ordersValidator.reportIssueSchema),
  ordersController.reportIssue,
);
router.get(
  '/:id/issues',
  validateRequest(ordersValidator.idParamSchema, 'params'),
  ordersController.listIssues,
);
router.post(
  '/:id/issues/:issueId/messages',
  ordersController.addIssueMessage,
);

module.exports = router;
