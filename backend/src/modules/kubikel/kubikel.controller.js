const service = require("./kubikel.service");

async function getAll(req, res) {
  try {
    res.json({ success: true, data: await service.getAll() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

async function getById(req, res) {
  try {
    const data = await service.getById(req.params.id);
    if (!data)
      return res
        .status(404)
        .json({ success: false, message: "Data tidak ditemukan" });
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

async function create(req, res) {
  try {
    res
      .status(201)
      .json({ success: true, data: await service.createKubikel(req.body) });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
}

async function update(req, res) {
  try {
    res.json({
      success: true,
      data: await service.updateKubikel(req.params.id, req.body),
    });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
}

async function remove(req, res) {
  try {
    await service.deleteKubikel(req.params.id);
    res.json({ success: true, message: "Data berhasil dihapus" });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
}

module.exports = { getAll, getById, create, update, remove };
