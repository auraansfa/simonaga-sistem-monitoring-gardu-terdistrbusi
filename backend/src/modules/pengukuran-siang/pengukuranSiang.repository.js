const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function findAll() {
  return prisma.pengukuran_siang.findMany({ orderBy: { tanggal: "desc" } });
}

async function findById(id) {
  return prisma.pengukuran_siang.findUnique({ where: { id: BigInt(id) } });
}

async function create(data) {
  return prisma.pengukuran_siang.create({ data });
}

async function update(id, data) {
  return prisma.pengukuran_siang.update({ where: { id: BigInt(id) }, data });
}

async function remove(id) {
  return prisma.pengukuran_siang.delete({ where: { id: BigInt(id) } });
}

module.exports = { findAll, findById, create, update, remove };
