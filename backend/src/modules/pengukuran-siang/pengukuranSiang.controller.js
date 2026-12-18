const service = require("./pengukuranSiang.service");

async function getAll(req, res) {
  try {
    const data = await service.getAll();
    res.json({ success: true, data });
  } catch (err) {
    console.error("GET /pengukuran-siang error:", err);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data pengukuran siang",
    });
  }
}

async function getById(req, res) {
  try {
    const data = await service.getById(req.params.id);
    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Data pengukuran siang tidak ditemukan",
      });
    }
    res.json({ success: true, data });
  } catch (err) {
    console.error("GET /pengukuran-siang/:id error:", err);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data pengukuran siang",
    });
  }
}

async function create(req, res) {
  try {
    const data = await service.createItem(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    console.error("POST /pengukuran-siang error:", err);
    res.status(500).json({
      success: false,
      message: "Gagal menambah data pengukuran siang",
    });
  }
}

async function update(req, res) {
  try {
    const data = await service.updateItem(req.params.id, req.body);
    res.json({ success: true, data });
  } catch (err) {
    console.error("PUT /pengukuran-siang/:id error:", err);
    res.status(500).json({
      success: false,
      message: "Gagal update data pengukuran siang",
    });
  }
}

async function remove(req, res) {
  try {
    const data = await service.deleteItem(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    console.error("DELETE /pengukuran-siang/:id error:", err);
    res.status(500).json({
      success: false,
      message: "Gagal hapus data pengukuran siang",
    });
  }
}

module.exports = { getAll, getById, create, update, remove };
