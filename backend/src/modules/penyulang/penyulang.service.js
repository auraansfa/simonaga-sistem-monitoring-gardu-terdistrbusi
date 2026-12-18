const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function getAll() {
  return prisma.penyulang.findMany();
}

async function getById(id) {
  const data = await prisma.penyulang.findUnique({ where: { id: Number(id) } });
  if (!data) {
    const error = new Error('Data tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }
  return data;
}

async function create(payload) {
  return prisma.penyulang.create({ data: payload });
}

async function update(id, payload) {
  await getById(id); // pastikan datanya ada dulu
  return prisma.penyulang.update({ where: { id: Number(id) }, data: payload });
}

async function remove(id) {
  await getById(id);
  return prisma.penyulang.delete({ where: { id: Number(id) } });
}

module.exports = { getAll, getById, create, update, remove };
