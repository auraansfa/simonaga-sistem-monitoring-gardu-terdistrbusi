const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function getAll() {
  return prisma.auditLog.findMany({ orderBy: { createdAt: "desc" } });
}

// Dipanggil dari module lain untuk mencatat aktivitas, contoh:
//   const { logAction } = require("../audit/audit.service");
//   await logAction({ userId: req.user.id, aksi: "CREATE", detail: "Tambah gardu baru" });
async function logAction({ userId, aksi, detail }) {
  return prisma.auditLog.create({ data: { userId, aksi, detail } });
}

module.exports = { getAll, logAction };
