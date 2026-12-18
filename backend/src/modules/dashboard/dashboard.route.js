const express = require('express');
const router = express.Router();
const controller = require('./dashboard.controller');
const { authenticate } = require('../auth/auth.middleware');

router.get('/summary', authenticate, controller.getSummary);

module.exports = router;
