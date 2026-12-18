const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Placeholder sederhana: ambil semua data gardu sebagai bahan laporan
// Nanti bisa dikembangkan pakai library seperti exceljs atau pdfkit
async function generateLaporanGardu() {
  return prisma.gardu.findMany();
}

module.exports = { generateLaporanGardu };
