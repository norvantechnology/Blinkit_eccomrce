const adminOpsService = require('./admin-ops.service');
const { success } = require('../../utils/response');

const getDashboard = async (_req, res, next) => {
  try { return success(res, await adminOpsService.getDashboard()); }
  catch (err) { next(err); }
};

const listOrders = async (req, res, next) => {
  try { return success(res, await adminOpsService.listOrders(req.query)); }
  catch (err) { next(err); }
};

const getOrderById = async (req, res, next) => {
  try { return success(res, { order: await adminOpsService.getOrderById(req.params.id) }); }
  catch (err) { next(err); }
};

const updateOrderStatus = async (req, res, next) => {
  try {
    const order = await adminOpsService.updateOrderStatus(req.params.id, req.body);
    return success(res, { order }, 'Order status updated');
  } catch (err) { next(err); }
};

const refundOrder = async (req, res, next) => {
  try {
    const result = await adminOpsService.refundOrder(req.params.id, req.body || {});
    return success(res, result, 'Refund processed');
  } catch (err) { next(err); }
};

const listOrderIssues = async (req, res, next) => {
  try { return success(res, { issues: await adminOpsService.listOrderIssues(req.query) }); }
  catch (err) { next(err); }
};

const updateOrderIssue = async (req, res, next) => {
  try {
    const issue = await adminOpsService.updateOrderIssue(req.params.id, req.body);
    return success(res, { issue }, 'Issue updated');
  } catch (err) { next(err); }
};

const addOrderIssueMessage = async (req, res, next) => {
  try {
    const message = await adminOpsService.addOrderIssueMessage(
      req.params.id,
      req.user?.id,
      req.body?.message,
    );
    return success(res, { message }, 'Reply sent', 201);
  } catch (err) { next(err); }
};

const listCoupons = async (_req, res, next) => {
  try { return success(res, { coupons: await adminOpsService.listCoupons() }); }
  catch (err) { next(err); }
};

const createCoupon = async (req, res, next) => {
  try {
    const coupon = await adminOpsService.createCoupon(req.body);
    return success(res, { coupon }, 'Coupon created', 201);
  } catch (err) { next(err); }
};

const updateCoupon = async (req, res, next) => {
  try {
    const coupon = await adminOpsService.updateCoupon(req.params.id, req.body);
    return success(res, { coupon }, 'Coupon updated');
  } catch (err) { next(err); }
};

const deleteCoupon = async (req, res, next) => {
  try {
    const result = await adminOpsService.deleteCoupon(req.params.id);
    return success(res, result, result.message);
  } catch (err) { next(err); }
};

const listDeals = async (_req, res, next) => {
  try { return success(res, { deals: await adminOpsService.listDeals() }); }
  catch (err) { next(err); }
};

const updateDeal = async (req, res, next) => {
  try {
    const deal = await adminOpsService.updateDeal(req.params.variantId, req.body);
    return success(res, { deal }, 'Deal price updated');
  } catch (err) { next(err); }
};

const listPayments = async (req, res, next) => {
  try { return success(res, { payments: await adminOpsService.listPayments(req.query) }); }
  catch (err) { next(err); }
};

const listWallets = async (_req, res, next) => {
  try { return success(res, await adminOpsService.listWallets()); }
  catch (err) { next(err); }
};

const adjustWallet = async (req, res, next) => {
  try {
    const result = await adminOpsService.adjustWallet(req.params.userId, req.body);
    return success(res, result, 'Wallet updated');
  } catch (err) { next(err); }
};

const getReports = async (req, res, next) => {
  try { return success(res, await adminOpsService.getReports(req.query)); }
  catch (err) { next(err); }
};

const getLanguages = async (_req, res, next) => {
  try { return success(res, { languages: await adminOpsService.getLanguages() }); }
  catch (err) { next(err); }
};

const saveLanguages = async (req, res, next) => {
  try {
    const languages = await adminOpsService.saveLanguages(req.body.languages);
    return success(res, { languages }, 'Languages saved');
  } catch (err) { next(err); }
};

const listAuditLogs = async (req, res, next) => {
  try { return success(res, await adminOpsService.listAuditLogs(req.query)); }
  catch (err) { next(err); }
};

const listCustomers = async (req, res, next) => {
  try { return success(res, await adminOpsService.listCustomers(req.query)); }
  catch (err) { next(err); }
};

const toggleCustomerStatus = async (req, res, next) => {
  try {
    const customer = await adminOpsService.toggleCustomerStatus(req.params.id, req.body.isActive);
    return success(res, { customer }, 'Customer status updated');
  } catch (err) { next(err); }
};

const listRiders = async (_req, res, next) => {
  try { return success(res, { riders: await adminOpsService.listRiders() }); }
  catch (err) { next(err); }
};

const createRider = async (req, res, next) => {
  try {
    const rider = await adminOpsService.createRider(req.body);
    return success(res, { rider }, 'Delivery partner added', 201);
  } catch (err) { next(err); }
};

const updateRider = async (req, res, next) => {
  try {
    const rider = await adminOpsService.updateRider(req.params.id, req.body);
    return success(res, { rider }, 'Delivery partner updated');
  } catch (err) { next(err); }
};

const listStaff = async (req, res, next) => {
  try { return success(res, { staff: await adminOpsService.listStaff(req.query) }); }
  catch (err) { next(err); }
};

const toggleStaffStatus = async (req, res, next) => {
  try {
    const staff = await adminOpsService.toggleStaffStatus(req.params.id, req.body.isActive);
    return success(res, { staff }, 'Staff status updated');
  } catch (err) { next(err); }
};

const listRolesAndPermissions = async (_req, res, next) => {
  try { return success(res, await adminOpsService.listRolesAndPermissions()); }
  catch (err) { next(err); }
};

const assignRider = async (req, res, next) => {
  try {
    const result = await adminOpsService.assignRider(req.params.id, req.body.riderId);
    return success(res, result, 'Delivery partner assigned');
  } catch (err) { next(err); }
};

const createStaff = async (req, res, next) => {
  try {
    const staff = await adminOpsService.createStaff(req.body);
    return success(res, { staff }, 'Staff account created', 201);
  } catch (err) { next(err); }
};

const updateRolePermissions = async (req, res, next) => {
  try {
    const data = await adminOpsService.updateRolePermissions(req.params.id, req.body.permissionKeys);
    return success(res, data, 'Role permissions updated');
  } catch (err) { next(err); }
};

module.exports = {
  getDashboard,
  listOrders,
  getOrderById,
  updateOrderStatus,
  assignRider,
  refundOrder,
  listOrderIssues,
  updateOrderIssue,
  addOrderIssueMessage,
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  listDeals,
  updateDeal,
  listPayments,
  listWallets,
  adjustWallet,
  getReports,
  getLanguages,
  saveLanguages,
  listAuditLogs,
  listCustomers,
  toggleCustomerStatus,
  listRiders,
  createRider,
  updateRider,
  listStaff,
  createStaff,
  toggleStaffStatus,
  listRolesAndPermissions,
  updateRolePermissions,
};
