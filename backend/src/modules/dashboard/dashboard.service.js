const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function getSummary() {
  // Sesuaikan nama model di bawah ini dengan yang ada di schema.prisma kamu
  const [totalGardu, totalTrafo, totalKubikel, totalPenyulang] = await Promise.all([
    prisma.gardu.count(),
    prisma.trafo.count(),
    prisma.kubikel.count(),
    prisma.penyulang.count(),
  ]);

  return { totalGardu, totalTrafo, totalKubikel, totalPenyulang };
}

module.exports = { getSummary };
