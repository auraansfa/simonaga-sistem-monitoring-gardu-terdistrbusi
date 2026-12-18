const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function findAll(filter = {}) {
  const where = {};

  if (filter.status) where.status = filter.status;
  if (filter.penyulang) where.penyulang = filter.penyulang;
  if (filter.gardu_id) where.gardu_id = BigInt(filter.gardu_id);
  if (filter.tanggal) where.tanggal = new Date(filter.tanggal);

  return prisma.pengukuran.findMany({
    where,
    orderBy: { tanggal: "desc" },
  });
}

async function findById(id) {
  return prisma.pengukuran.findUnique({
    where: { id: BigInt(id) },
  });
}

async function create(data) {
  return prisma.pengukuran.create({ data });
}

async function update(id, data) {
  return prisma.pengukuran.update({
    where: { id: BigInt(id) },
    data,
  });
}

async function remove(id) {
  return prisma.pengukuran.delete({
    where: { id: BigInt(id) },
  });
}

module.exports = { findAll, findById, create, update, remove };
