function validateCreate(req, res, next) {
  const { no_gardu, tanggal } = req.body;

  if (!no_gardu || !String(no_gardu).trim()) {
    return res
      .status(400)
      .json({ success: false, message: "no_gardu wajib diisi" });
  }
  if (!tanggal) {
    return res
      .status(400)
      .json({ success: false, message: "tanggal wajib diisi" });
  }

  next();
}

function validateUpdate(req, res, next) {
  const { no_gardu, tanggal } = req.body;

  if (no_gardu !== undefined && !String(no_gardu).trim()) {
    return res
      .status(400)
      .json({ success: false, message: "no_gardu tidak boleh kosong" });
  }
  if (tanggal !== undefined && !tanggal) {
    return res
      .status(400)
      .json({ success: false, message: "tanggal tidak boleh kosong" });
  }

  next();
}

module.exports = { validateCreate, validateUpdate };
