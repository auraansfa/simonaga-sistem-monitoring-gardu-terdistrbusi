const express = require("express");
const router = express.Router();

// Kalau filenya sudah ada controller/logika lain, bisa di-import di sini.
// Atau tulis endpoint dasarnya:
router.get("/", (req, res) => {
  res.json({ message: "Modul Audit Berjalan" });
});

module.exports = router;
