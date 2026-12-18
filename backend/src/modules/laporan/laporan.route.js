const express = require('express');
const router = express.Router();
const controller = require('./laporan.controller');
const { authenticate } = require('../auth/auth.middleware');

router.get('/gardu', authenticate, controller.getLaporanGardu);

module.exports = router;
