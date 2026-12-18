const { Router } = require('express');
const authenticate = require('../../middlewares/authenticate');
const authorize = require('../../middlewares/authorize');
const adminOpsController = require('./admin-ops.controller');
const usefulLinksService = require('../store-settings/useful-links.service');
const { success } = require('../../utils/response');

const router = Router();
router.use(authenticate('admin'));

router.get('/dashboard', authorize('dashboard.view'), adminOpsController.getDashboard);

router.get('/orders', authorize('orders.view'), adminOpsController.listOrders);
router.get('/orders/:id', authorize('orders.view'), adminOpsController.getOrderById);
router.patch('/orders/:id/status', authorize('orders.manage'), adminOpsController.updateOrderStatus);
router.post('/orders/:id/assign-rider', authorize('orders.manage'), adminOpsController.assignRider);
router.post('/orders/:id/refund', authorize('orders.refund'), adminOpsController.refundOrder);

router.get('/order-issues', authorize('orders.view', 'support.manage'), adminOpsController.listOrderIssues);
router.patch('/order-issues/:id', authorize('orders.manage', 'support.manage'), adminOpsController.updateOrderIssue);
router.post('/order-issues/:id/messages', authorize('orders.manage', 'support.manage'), adminOpsController.addOrderIssueMessage);

router.get('/coupons', authorize('coupons.manage'), adminOpsController.listCoupons);
router.post('/coupons', authorize('coupons.manage'), adminOpsController.createCoupon);
router.patch('/coupons/:id', authorize('coupons.manage'), adminOpsController.updateCoupon);
router.delete('/coupons/:id', authorize('coupons.manage'), adminOpsController.deleteCoupon);

router.get('/deals', authorize('deals.manage'), adminOpsController.listDeals);
router.patch('/deals/:variantId', authorize('deals.manage'), adminOpsController.updateDeal);

router.get('/payments', authorize('payments.view'), adminOpsController.listPayments);
router.get('/wallets', authorize('wallet.manage'), adminOpsController.listWallets);
router.post('/wallets/:userId/adjust', authorize('wallet.manage'), adminOpsController.adjustWallet);

router.get('/reports', authorize('reports.view'), adminOpsController.getReports);

router.get('/languages', authorize('store.manage'), adminOpsController.getLanguages);
router.put('/languages', authorize('store.manage'), adminOpsController.saveLanguages);

router.get('/audit-logs', authorize('audit.view'), adminOpsController.listAuditLogs);

router.get('/customers', authorize('customers.view'), adminOpsController.listCustomers);
router.patch('/customers/:id/status', authorize('customers.view'), adminOpsController.toggleCustomerStatus);

router.get('/riders', authorize('riders.view'), adminOpsController.listRiders);
router.post('/riders', authorize('riders.view'), adminOpsController.createRider);
router.patch('/riders/:id', authorize('riders.view'), adminOpsController.updateRider);

router.get('/staff', authorize('staff.view', 'roles.manage'), adminOpsController.listStaff);
router.post('/staff', authorize('staff.view', 'roles.manage'), adminOpsController.createStaff);
router.patch('/staff/:id/status', authorize('staff.view', 'roles.manage'), adminOpsController.toggleStaffStatus);

router.get('/roles', authorize('roles.manage'), adminOpsController.listRolesAndPermissions);
router.put('/roles/:id/permissions', authorize('roles.manage'), adminOpsController.updateRolePermissions);

router.get('/useful-links', authorize('store.manage'), async (_req, res, next) => {
  try { return success(res, { links: await usefulLinksService.adminGetAll() }); }
  catch (err) { next(err); }
});
router.put('/useful-links', authorize('store.manage'), async (req, res, next) => {
  try { return success(res, { links: await usefulLinksService.adminSaveAll(req.body.links) }, 'Useful links saved'); }
  catch (err) { next(err); }
});

module.exports = router;
