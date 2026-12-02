const { Router } = require('express');
const brandsController = require('./brands.controller');
const brandsValidator = require('./brands.validator');
const validateRequest = require('../../middlewares/validateRequest');
const authenticate = require('../../middlewares/authenticate');
const authorize = require('../../middlewares/authorize');
const { PERMISSIONS } = require('../../config/constants');

const publicRouter = Router();
publicRouter.get('/', brandsController.list);

const adminRouter = Router();
adminRouter.use(authenticate('admin'));
adminRouter.get('/brands', authorize(PERMISSIONS.BRANDS_MANAGE), brandsController.adminList);
adminRouter.post('/brands', authorize(PERMISSIONS.BRANDS_MANAGE), validateRequest(brandsValidator.createBrandSchema), brandsController.adminCreate);
adminRouter.patch('/brands/:id', authorize(PERMISSIONS.BRANDS_MANAGE), validateRequest(brandsValidator.idParamSchema, 'params'), validateRequest(brandsValidator.updateBrandSchema), brandsController.adminUpdate);
adminRouter.delete('/brands/:id', authorize(PERMISSIONS.BRANDS_MANAGE), validateRequest(brandsValidator.idParamSchema, 'params'), brandsController.adminRemove);

module.exports = { publicRouter, adminRouter };
