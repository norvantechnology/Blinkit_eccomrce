const { Router } = require('express');
const homeController = require('./home.controller');
const router = Router();
router.get('/feed', homeController.feed);
module.exports = router;
