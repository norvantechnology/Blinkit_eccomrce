const reviewsService = require('./reviews.service');
const { success } = require('../../utils/response');

const getOrderReview = async (req, res, next) => {
  try {
    return success(res, await reviewsService.getOrderReview(req.params.orderId, req.user.id));
  } catch (err) {
    next(err);
  }
};

const submitOrderReview = async (req, res, next) => {
  try {
    const data = await reviewsService.submitOrderReview(req.params.orderId, req.user, req.body);
    return success(res, data, 'Thank you for rating your order!', 201);
  } catch (err) {
    next(err);
  }
};

const getPrescriptions = async (req, res, next) => {
  try {
    return success(res, { prescriptions: await reviewsService.getPrescriptions(req.user.id) });
  } catch (err) {
    next(err);
  }
};

const addPrescription = async (req, res, next) => {
  try {
    const prescription = await reviewsService.addPrescription(req.user.id, req.body);
    return success(res, { prescription }, 'Prescription uploaded', 201);
  } catch (err) {
    next(err);
  }
};

const deletePrescription = async (req, res, next) => {
  try {
    const prescriptions = await reviewsService.deletePrescription(req.user.id, req.params.id);
    return success(res, { prescriptions }, 'Prescription removed');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getOrderReview,
  submitOrderReview,
  getPrescriptions,
  addPrescription,
  deletePrescription,
};
