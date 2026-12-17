const { Router } = require('express');
const walletController = require('./wallet.controller');
const authenticate = require('../../middlewares/authenticate');

const router = Router();
router.use(authenticate('user'));
router.get('/', walletController.getWallet);
router.post('/redeem-gift', walletController.redeemGiftCard);
router.post('/topup', walletController.topupWallet);
module.exports = router;
