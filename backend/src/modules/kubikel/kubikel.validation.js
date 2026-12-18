function validateKubikelInput(body) {
  const errors = [];
  if (!body.garduInduk || typeof body.garduInduk !== "string") {
    errors.push("garduInduk wajib diisi (string)");
  }
  if (body.daya !== undefined && isNaN(Number(body.daya))) {
    errors.push("daya harus berupa angka");
  }
  return errors;
}

function validateKubikel(req, res, next) {
  const errors = validateKubikelInput(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: errors.join(", ") });
  }
  next();
}

module.exports = { validateKubikel };
