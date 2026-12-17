const { Router } = require('express');
const couponsController = require('./coupons.controller');

const router = Router();
router.get('/available', couponsController.available);
module.exports = router;
