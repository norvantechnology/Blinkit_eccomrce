const { Router } = require('express');
const productsController = require('./products.controller');
const productsValidator = require('./products.validator');
const validateRequest = require('../../middlewares/validateRequest');
const authenticate = require('../../middlewares/authenticate');
const authorize = require('../../middlewares/authorize');
const { PERMISSIONS } = require('../../config/constants');

const publicRouter = Router();
publicRouter.get('/', validateRequest(productsValidator.listQuerySchema, 'query'), productsController.list);
publicRouter.get('/:id', validateRequest(productsValidator.idParamSchema, 'params'), productsController.getById);
publicRouter.get('/:id/related', validateRequest(productsValidator.idParamSchema, 'params'), productsController.related);
publicRouter.get('/:id/frequently-bought-together', validateRequest(productsValidator.idParamSchema, 'params'), productsController.fbt);
publicRouter.get('/:id/substitutes', validateRequest(productsValidator.idParamSchema, 'params'), productsController.substitutes);

const adminRouter = Router();
adminRouter.use(authenticate('admin'));
adminRouter.get('/products', authorize(PERMISSIONS.PRODUCTS_VIEW), validateRequest(productsValidator.listQuerySchema, 'query'), productsController.adminList);
adminRouter.get('/products/:id', authorize(PERMISSIONS.PRODUCTS_VIEW), validateRequest(productsValidator.uuidParamSchema, 'params'), productsController.adminGetById);
adminRouter.post('/products', authorize(PERMISSIONS.PRODUCTS_MANAGE), validateRequest(productsValidator.createProductSchema), productsController.adminCreate);
adminRouter.patch('/products/:id', authorize(PERMISSIONS.PRODUCTS_MANAGE), validateRequest(productsValidator.uuidParamSchema, 'params'), validateRequest(productsValidator.updateProductSchema), productsController.adminUpdate);
adminRouter.delete('/products/:id', authorize(PERMISSIONS.PRODUCTS_MANAGE), validateRequest(productsValidator.uuidParamSchema, 'params'), productsController.adminRemove);
adminRouter.post('/products/:id/variants', authorize(PERMISSIONS.PRODUCTS_MANAGE), validateRequest(productsValidator.uuidParamSchema, 'params'), validateRequest(productsValidator.createVariantSchema), productsController.adminCreateVariant);
adminRouter.patch('/products/:id/variants/:variantId', authorize(PERMISSIONS.PRODUCTS_MANAGE), validateRequest(productsValidator.variantParamSchema, 'params'), validateRequest(productsValidator.updateVariantSchema), productsController.adminUpdateVariant);
adminRouter.delete('/products/:id/variants/:variantId', authorize(PERMISSIONS.PRODUCTS_MANAGE), validateRequest(productsValidator.variantParamSchema, 'params'), productsController.adminDeleteVariant);
adminRouter.post('/products/:id/images', authorize(PERMISSIONS.PRODUCTS_MANAGE), validateRequest(productsValidator.uuidParamSchema, 'params'), validateRequest(productsValidator.createImageSchema), productsController.adminAddImage);
adminRouter.delete('/products/:id/images/:imageId', authorize(PERMISSIONS.PRODUCTS_MANAGE), validateRequest(productsValidator.imageParamSchema, 'params'), productsController.adminDeleteImage);

module.exports = { publicRouter, adminRouter };
