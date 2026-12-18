const { PrismaClient } = require("@prisma/client");

// Inisialisasi instance Prisma Client tunggal
const prisma = new PrismaClient();

module.exports = prisma;
