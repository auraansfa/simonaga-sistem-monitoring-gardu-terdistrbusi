const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function getAll() {
  return prisma.notifikasi.findMany();
}

async function getById(id) {
  const data = await prisma.notifikasi.findUnique({ where: { id: Number(id) } });
  if (!data) {
    const error = new Error('Data tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }
  return data;
}

async function create(payload) {
  return prisma.notifikasi.create({ data: payload });
}

async function update(id, payload) {
  await getById(id); // pastikan datanya ada dulu
  return prisma.notifikasi.update({ where: { id: Number(id) }, data: payload });
}

async function remove(id) {
  await getById(id);
  return prisma.notifikasi.delete({ where: { id: Number(id) } });
}

module.exports = { getAll, getById, create, update, remove };
