const { Router } = require('express');
const searchController = require('./search.controller');
const searchValidator = require('./search.validator');
const validateRequest = require('../../middlewares/validateRequest');
const authenticate = require('../../middlewares/authenticate');

const router = Router();
router.get('/', validateRequest(searchValidator.searchQuerySchema, 'query'), searchController.search);
router.get('/suggestions', validateRequest(searchValidator.suggestQuerySchema, 'query'), searchController.suggestions);
router.get('/popular', searchController.popular);
router.get('/recent', authenticate('user'), searchController.recent);
router.post('/voice', searchController.voiceStub);
router.post('/image', searchController.imageStub);
module.exports = router;
