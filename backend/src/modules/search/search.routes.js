const { Router } = require('express');
const searchController = require('./search.controller');
const searchValidator = require('./search.validator');
const validateRequest = require('../../middlewares/validateRequest');
const authenticate = require('../../middlewares/authenticate');

const router = Router();
// Optional auth so logged-in users get search history recorded
router.get(
  '/',
  authenticate.optional('user'),
  validateRequest(searchValidator.searchQuerySchema, 'query'),
  searchController.search,
);
router.get('/suggestions', validateRequest(searchValidator.suggestQuerySchema, 'query'), searchController.suggestions);
router.get('/popular', searchController.popular);
router.get('/recent', authenticate('user'), searchController.recent);
router.delete('/recent', authenticate('user'), searchController.clearRecent);
router.post('/voice', authenticate.optional('user'), searchController.voiceStub);
router.post('/image', searchController.imageStub);
module.exports = router;
