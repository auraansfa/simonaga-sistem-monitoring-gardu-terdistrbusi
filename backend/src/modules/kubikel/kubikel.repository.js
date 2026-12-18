const prisma = require("../../config/prisma"); // sesuaikan path Prisma client kamu

async function findAll() {
  return prisma.kubikel_rekap.findMany({ orderBy: { id: "asc" } });
}

async function findById(id) {
  return prisma.kubikel_rekap.findUnique({ where: { id: BigInt(id) } });
}

async function create(data) {
  return prisma.kubikel_rekap.create({ data });
}

async function update(id, data) {
  return prisma.kubikel_rekap.update({ where: { id: BigInt(id) }, data });
}

async function remove(id) {
  return prisma.kubikel_rekap.delete({ where: { id: BigInt(id) } });
}

module.exports = { findAll, findById, create, update, remove };
