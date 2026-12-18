const express = require('express');
const router = express.Router();
const controller = require('./notifikasi.controller');
const { authenticate, authorize } = require('../auth/auth.middleware');

// GET boleh diakses siapa saja yang sudah login (tanpa batasan role)
router.get('/', authenticate, controller.getAll);
router.get('/:id', authenticate, controller.getById);

// POST, PUT, DELETE dibatasi hanya admin & teknisi (sesuaikan sendiri)
router.post('/', authenticate, authorize('admin', 'teknisi'), controller.create);
router.put('/:id', authenticate, authorize('admin', 'teknisi'), controller.update);
router.delete('/:id', authenticate, authorize('admin'), controller.remove);

module.exports = router;
