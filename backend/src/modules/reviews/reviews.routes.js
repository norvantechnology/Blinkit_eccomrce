const { Router } = require('express');
const authenticate = require('../../middlewares/authenticate');
const reviewsController = require('./reviews.controller');

const router = Router();

router.get('/order/:orderId', authenticate('user'), reviewsController.getOrderReview);
router.post('/order/:orderId', authenticate('user'), reviewsController.submitOrderReview);

router.get('/prescriptions', authenticate('user'), reviewsController.getPrescriptions);
router.post('/prescriptions', authenticate('user'), reviewsController.addPrescription);
router.delete('/prescriptions/:id', authenticate('user'), reviewsController.deletePrescription);

module.exports = router;
