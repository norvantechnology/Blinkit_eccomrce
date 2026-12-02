const { Router } = require('express');
const inventoryController = require('./inventory.controller');
const inventoryValidator = require('./inventory.validator');
const validateRequest = require('../../middlewares/validateRequest');
const authenticate = require('../../middlewares/authenticate');
const authorize = require('../../middlewares/authorize');
const { PERMISSIONS } = require('../../config/constants');

const adminRouter = Router();
adminRouter.use(authenticate('admin'));
adminRouter.get('/inventory', authorize(PERMISSIONS.INVENTORY_MANAGE), inventoryController.list);
adminRouter.patch('/inventory/:variantId/adjust', authorize(PERMISSIONS.INVENTORY_MANAGE), validateRequest(inventoryValidator.variantParamSchema, 'params'), validateRequest(inventoryValidator.adjustSchema), inventoryController.adjust);
module.exports = { adminRouter };
