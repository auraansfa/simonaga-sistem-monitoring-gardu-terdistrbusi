const express = require("express");
const router = express.Router();
const { getActivityLog } = require("./activity-log.controller");
const { authenticate, authorize } = require("../../middleware/auth.middleware");

// Lihat log aktivitas - hanya ADMIN & SUPERVISOR (sama seperti Settings)
router.get("/", authenticate, authorize("ADMIN", "SUPERVISOR"), getActivityLog);

module.exports = router;
