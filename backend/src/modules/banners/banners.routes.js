const { Router } = require('express');
const bannersController = require('./banners.controller');
const bannersValidator = require('./banners.validator');
const validateRequest = require('../../middlewares/validateRequest');
const authenticate = require('../../middlewares/authenticate');
const authorize = require('../../middlewares/authorize');
const { PERMISSIONS } = require('../../config/constants');

const publicRouter = Router();
publicRouter.get('/', validateRequest(bannersValidator.listQuerySchema, 'query'), bannersController.list);

const adminRouter = Router();
adminRouter.use(authenticate('admin'));
adminRouter.get('/banners', authorize(PERMISSIONS.BANNERS_MANAGE), bannersController.adminList);
adminRouter.post('/banners', authorize(PERMISSIONS.BANNERS_MANAGE), validateRequest(bannersValidator.createBannerSchema), bannersController.adminCreate);
adminRouter.patch('/banners/:id', authorize(PERMISSIONS.BANNERS_MANAGE), validateRequest(bannersValidator.idParamSchema, 'params'), validateRequest(bannersValidator.updateBannerSchema), bannersController.adminUpdate);
adminRouter.delete('/banners/:id', authorize(PERMISSIONS.BANNERS_MANAGE), validateRequest(bannersValidator.idParamSchema, 'params'), bannersController.adminRemove);

module.exports = { publicRouter, adminRouter };
