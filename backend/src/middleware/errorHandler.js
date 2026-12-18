const ApiError = require("../utils/ApiError");

function errorHandler(err, req, res, next) {
  console.error(err); // log lengkap di server buat debugging

  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  // Error Prisma yang umum: constraint unique gagal (misal kode_gardu duplikat)
  if (err.code === "P2002") {
    return res.status(409).json({
      success: false,
      message: `Data dengan ${err.meta?.target?.join(", ")} sudah ada`,
    });
  }

  // Error nggak terduga -> jangan bocorin detail teknis ke client
  return res.status(500).json({
    success: false,
    message: "Terjadi kesalahan pada server",
  });
}

module.exports = errorHandler;
