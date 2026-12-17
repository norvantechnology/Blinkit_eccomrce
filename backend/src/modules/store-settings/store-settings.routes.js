const { Router } = require('express');
const controller = require('./store-settings.controller');
const usefulLinksService = require('./useful-links.service');
const { success } = require('../../utils/response');
const validator = require('./store-settings.validator');
const validateRequest = require('../../middlewares/validateRequest');
const authenticate = require('../../middlewares/authenticate');
const authorize = require('../../middlewares/authorize');

const publicRouter = Router();

publicRouter.get('/privacy-policy', controller.getPublicPrivacyPolicy);
publicRouter.get('/useful-links', async (_req, res, next) => {
  try {
    return success(res, { links: await usefulLinksService.getPublicLinks() });
  } catch (err) {
    next(err);
  }
});
publicRouter.get('/useful-links/:slug', async (req, res, next) => {
  try {
    return success(res, { page: await usefulLinksService.getPublicPageBySlug(req.params.slug) });
  } catch (err) {
    next(err);
  }
});

const adminRouter = Router();

adminRouter.get(
  '/privacy-policy',
  authenticate('admin'),
  authorize('store.manage'),
  controller.getAdminPrivacyPolicy,
);

adminRouter.patch(
  '/privacy-policy',
  authenticate('admin'),
  authorize('store.manage'),
  validateRequest(validator.updatePrivacyPolicySchema),
  controller.updatePrivacyPolicy,
);

adminRouter.get(
  '/fees',
  authenticate('admin'),
  authorize('store.manage'),
  controller.getFeeSettings,
);

adminRouter.patch(
  '/fees',
  authenticate('admin'),
  authorize('store.manage'),
  validateRequest(validator.updateFeeSettingsSchema),
  controller.updateFeeSettings,
);

module.exports = { publicRouter, adminRouter };
