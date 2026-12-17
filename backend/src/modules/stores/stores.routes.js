const { Router } = require('express');
const authenticate = require('../../middlewares/authenticate');
const authorize = require('../../middlewares/authorize');
const storesController = require('./stores.controller');

const publicRouter = Router();
publicRouter.get('/', storesController.listStores);
publicRouter.get('/nearest', storesController.findNearestStore);

const adminRouter = Router();
adminRouter.use(authenticate('admin'));
adminRouter.get('/', authorize('store.manage', 'dashboard.view'), storesController.adminListStores);
adminRouter.post('/', authorize('store.manage'), storesController.adminCreateStore);
adminRouter.patch('/:id', authorize('store.manage'), storesController.adminUpdateStore);

module.exports = { publicRouter, adminRouter };

