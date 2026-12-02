const walletService = require('./wallet.service');
const { success } = require('../../utils/response');

const getWallet = async (req, res, next) => {
  try {
    return success(res, { wallet: await walletService.getWallet(req.user.id) });
  } catch (err) {
    next(err);
  }
};

module.exports = { getWallet };
