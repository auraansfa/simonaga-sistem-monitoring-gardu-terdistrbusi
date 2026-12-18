const express = require("express");
const router = express.Router();
const garduController = require("./gardu.controller");
const { authenticate, authorize } = require("../../middleware/auth.middleware");

// Lihat data - semua orang boleh, nggak perlu login
router.get("/", garduController.getGardu);
router.get("/:id", garduController.getGarduById);

// Tambah/edit data - hanya SUPERVISOR & ADMIN
router.post(
  "/",
  authenticate,
  authorize("SUPERVISOR", "ADMIN"),
  garduController.createGardu,
);
router.put(
  "/:id",
  authenticate,
  authorize("SUPERVISOR", "ADMIN"),
  garduController.updateGardu,
);

// Hapus data - hanya SUPERVISOR & ADMIN
router.delete(
  "/:id",
  authenticate,
  authorize("SUPERVISOR", "ADMIN"),
  garduController.deleteGardu,
);

module.exports = router;
