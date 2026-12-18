const service = require("./pengukuran.service");

async function getAll(req, res) {
  try {
    const data = await service.getAll(req.query);
    res.json({ success: true, data });
  } catch (err) {
    console.error("GET /pengukuran error:", err);
    res
      .status(500)
      .json({ success: false, message: "Gagal mengambil data pengukuran" });
  }
}

async function getById(req, res) {
  try {
    const data = await service.getById(req.params.id);
    if (!data) {
      return res
        .status(404)
        .json({ success: false, message: "Data pengukuran tidak ditemukan" });
    }
    res.json({ success: true, data });
  } catch (err) {
    console.error("GET /pengukuran/:id error:", err);
    res
      .status(500)
      .json({ success: false, message: "Gagal mengambil data pengukuran" });
  }
}

async function create(req, res) {
  try {
    const data = await service.createPengukuran(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    console.error("POST /pengukuran error:", err);
    res
      .status(500)
      .json({ success: false, message: "Gagal menambah data pengukuran" });
  }
}

async function update(req, res) {
  try {
    const data = await service.updatePengukuran(req.params.id, req.body);
    res.json({ success: true, data });
  } catch (err) {
    console.error("PUT /pengukuran/:id error:", err);
    res
      .status(500)
      .json({ success: false, message: "Gagal update data pengukuran" });
  }
}

async function remove(req, res) {
  try {
    const data = await service.deletePengukuran(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    console.error("DELETE /pengukuran/:id error:", err);
    res
      .status(500)
      .json({ success: false, message: "Gagal hapus data pengukuran" });
  }
}

module.exports = { getAll, getById, create, update, remove };
