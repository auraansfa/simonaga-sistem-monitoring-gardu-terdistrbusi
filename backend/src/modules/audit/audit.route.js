const express = require('express');
const router = express.Router();
const controller = require('./audit.controller');
const { authenticate, authorize } = require('../auth/auth.middleware');

// Hanya admin yang boleh lihat log audit
router.get('/', authenticate, authorize('admin'), controller.getAll);

module.exports = router;
