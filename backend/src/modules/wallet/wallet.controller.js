const walletService = require('./wallet.service');
const { success } = require('../../utils/response');

const getWallet = async (req, res, next) => {
  try {
    return success(res, { wallet: await walletService.getWallet(req.user.id) });
  } catch (err) {
    next(err);
  }
};

const redeemGiftCard = async (req, res, next) => {
  try {
    const result = await walletService.redeemGiftCard(req.user.id, req.body.code);
    const wallet = await walletService.getWallet(req.user.id);
    return success(res, { ...result, wallet }, `₹${result.credited} added to wallet`);
  } catch (err) {
    next(err);
  }
};

const topupWallet = async (req, res, next) => {
  try {
    const result = await walletService.topupWallet(req.user.id, req.body.amount, req.body.note);
    const wallet = await walletService.getWallet(req.user.id);
    return success(res, { ...result, wallet }, `₹${result.credited} added to wallet`);
  } catch (err) {
    next(err);
  }
};

module.exports = { getWallet, redeemGiftCard, topupWallet };
