const service = require("./pengukuranMalam.service");

async function getAll(req, res) {
  try {
    const data = await service.getAll();
    res.json({ success: true, data });
  } catch (err) {
    console.error("GET /pengukuran-malam error:", err);
    res
      .status(500)
      .json({
        success: false,
        message: "Gagal mengambil data pengukuran malam",
      });
  }
}

async function getById(req, res) {
  try {
    const data = await service.getById(req.params.id);
    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Data pengukuran malam tidak ditemukan",
      });
    }
    res.json({ success: true, data });
  } catch (err) {
    console.error("GET /pengukuran-malam/:id error:", err);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data pengukuran malam",
    });
  }
}

async function create(req, res) {
  try {
    const data = await service.createItem(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    console.error("POST /pengukuran-malam error:", err);
    res
      .status(500)
      .json({
        success: false,
        message: "Gagal menambah data pengukuran malam",
      });
  }
}

async function update(req, res) {
  try {
    const data = await service.updateItem(req.params.id, req.body);
    res.json({ success: true, data });
  } catch (err) {
    console.error("PUT /pengukuran-malam/:id error:", err);
    res
      .status(500)
      .json({ success: false, message: "Gagal update data pengukuran malam" });
  }
}

async function remove(req, res) {
  try {
    const data = await service.deleteItem(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    console.error("DELETE /pengukuran-malam/:id error:", err);
    res
      .status(500)
      .json({ success: false, message: "Gagal hapus data pengukuran malam" });
  }
}

module.exports = { getAll, getById, create, update, remove };
