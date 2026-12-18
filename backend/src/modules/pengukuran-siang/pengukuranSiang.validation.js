function validateCreate(req, res, next) {
  const { noGardu, tanggal } = req.body;
  if (!noGardu || !String(noGardu).trim()) {
    return res.status(400).json({ success: false, message: "noGardu wajib diisi" });
  }
  if (!tanggal) {
    return res.status(400).json({ success: false, message: "tanggal wajib diisi" });
  }
  next();
}

module.exports = { validateCreate };
