const garduService = require("./gardu.service");
const { logActivity } = require("../../utils/activityLogger");

const getGardu = async (req, res, next) => {
  try {
    const data = await garduService.getAllGardu();
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const getGarduById = async (req, res, next) => {
  try {
    const data = await garduService.getGarduById(req.params.id);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const createGardu = async (req, res, next) => {
  try {
    const data = await garduService.createGardu(req.body);
    await logActivity(
      req,
      "TAMBAH",
      "Gardu",
      `Menambahkan gardu ${data.kode_gardu}`,
    );
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const updateGardu = async (req, res, next) => {
  try {
    const data = await garduService.updateGardu(req.params.id, req.body);
    await logActivity(
      req,
      "UBAH",
      "Gardu",
      `Mengubah data gardu ${data.kode_gardu}`,
    );
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const deleteGardu = async (req, res, next) => {
  try {
    await garduService.deleteGardu(req.params.id);
    await logActivity(
      req,
      "HAPUS",
      "Gardu",
      `Menghapus gardu dengan id ${req.params.id}`,
    );
    res.status(200).json({ success: true, message: "Gardu berhasil dihapus" });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getGardu,
  getGarduById,
  createGardu,
  updateGardu,
  deleteGardu,
};
