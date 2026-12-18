const jwt = require("jsonwebtoken");
const ApiError = require("../utils/ApiError");

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new ApiError(401, "Token tidak ditemukan, silakan login"));
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return next(new ApiError(401, "Token tidak valid atau sudah kedaluwarsa"));
  }
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Belum login"));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, "Tidak punya izin untuk aksi ini"));
    }
    next();
  };
}

module.exports = { authenticate, authorize };
