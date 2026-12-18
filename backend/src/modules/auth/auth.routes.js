const express = require("express");
const router = express.Router();
const {
  login,
  me,
  updateProfile,
  updatePassword,
  addUser,
  listUsers,
  removeUser,
} = require("./auth.controller");
const { authenticate, authorize } = require("../../middleware/auth.middleware");

router.post("/login", login);
router.get("/me", authenticate, me);
router.put("/profile", authenticate, updateProfile); // BARU (Fase 7)
router.put("/change-password", authenticate, updatePassword);

// Hanya ADMIN yang boleh kelola user lain
router.post("/users", authenticate, authorize("ADMIN"), addUser);
router.get("/users", authenticate, authorize("ADMIN"), listUsers);
router.delete("/users/:id", authenticate, authorize("ADMIN"), removeUser);

module.exports = router;
