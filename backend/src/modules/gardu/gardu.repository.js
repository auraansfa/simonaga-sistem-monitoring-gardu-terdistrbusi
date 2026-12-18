const prisma = require("../../config/prisma");

const findAllGardu = async () => {
  return await prisma.gardu.findMany();
};

const findGarduById = async (id) => {
  return await prisma.gardu.findUnique({
    where: { id: BigInt(id) },
  });
};

const createGardu = async (data) => {
  return await prisma.gardu.create({ data });
};

const updateGardu = async (id, data) => {
  return await prisma.gardu.update({
    where: { id: BigInt(id) },
    data,
  });
};

const deleteGardu = async (id) => {
  return await prisma.gardu.delete({
    where: { id: BigInt(id) },
  });
};

module.exports = {
  findAllGardu,
  findGarduById,
  createGardu,
  updateGardu,
  deleteGardu,
};
