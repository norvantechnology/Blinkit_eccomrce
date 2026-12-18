const ordersService = require('./orders.service');
const { success } = require('../../utils/response');

const checkoutSummary = async (req, res, next) => {
  try {
    return success(res, await ordersService.checkoutSummary(req.user.id, req.body));
  } catch (err) {
    next(err);
  }
};

const placeOrder = async (req, res, next) => {
  try {
    const order = await ordersService.placeOrder(req.user.id, req.body);
    return success(res, { order }, 'Order placed', 201);
  } catch (err) {
    next(err);
  }
};

const list = async (req, res, next) => {
  try {
    return success(res, await ordersService.listOrders(req.user.id, req.query));
  } catch (err) {
    next(err);
  }
};

const getOne = async (req, res, next) => {
  try {
    return success(res, { order: await ordersService.getOrder(req.user.id, req.params.id) });
  } catch (err) {
    next(err);
  }
};

const track = async (req, res, next) => {
  try {
    return success(res, await ordersService.trackOrder(req.user.id, req.params.id));
  } catch (err) {
    next(err);
  }
};

const cancel = async (req, res, next) => {
  try {
    const order = await ordersService.cancelOrder(req.user.id, req.params.id, req.body?.reason);
    return success(res, { order }, 'Order cancelled');
  } catch (err) {
    next(err);
  }
};

const reorder = async (req, res, next) => {
  try {
    const cart = await ordersService.reorder(req.user.id, req.params.id);
    return success(res, { cart }, 'Items added to cart');
  } catch (err) {
    next(err);
  }
};

const reportIssue = async (req, res, next) => {
  try {
    const issue = await ordersService.reportIssue(req.user.id, req.params.id, req.body);
    return success(res, { issue }, 'Issue reported', 201);
  } catch (err) {
    next(err);
  }
};

const listIssues = async (req, res, next) => {
  try {
    const issues = await ordersService.listOrderIssues(req.user.id, req.params.id);
    return success(res, { issues });
  } catch (err) {
    next(err);
  }
};

const addIssueMessage = async (req, res, next) => {
  try {
    const message = await ordersService.addCustomerMessage(
      req.user.id,
      req.params.id,
      req.params.issueId,
      req.body?.message,
    );
    return success(res, { message }, 'Message sent', 201);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  checkoutSummary,
  placeOrder,
  list,
  getOne,
  track,
  cancel,
  reorder,
  reportIssue,
  listIssues,
  addIssueMessage,
};
