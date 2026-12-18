const express = require("express");
const router = express.Router();
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// Endpoint untuk mengambil semua data user: http://localhost:5000/api/user
router.get("/", async (req, res) => {
  try {
    const dataUser = await prisma.user.findMany(); // Mengambil data dari tabel user di database
    res.json(dataUser);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
