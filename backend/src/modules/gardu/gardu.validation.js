const ApiError = require("../../utils/ApiError");

function validateGarduPayload(payload, isUpdate = false) {
  const kodeGardu = payload.idNama ?? payload.noGardu ?? payload.kode_gardu;

  // Wajib diisi saat bikin baru; saat update boleh nggak dikirim (nggak ganti kode)
  if (!isUpdate && !kodeGardu) {
    throw new ApiError(400, "Kode gardu wajib diisi");
  }

  if (
    payload.latitude !== undefined &&
    payload.latitude !== "" &&
    payload.latitude !== null
  ) {
    if (isNaN(Number(payload.latitude))) {
      throw new ApiError(400, "Latitude harus berupa angka");
    }
  }

  if (
    payload.longitude !== undefined &&
    payload.longitude !== "" &&
    payload.longitude !== null
  ) {
    if (isNaN(Number(payload.longitude))) {
      throw new ApiError(400, "Longitude harus berupa angka");
    }
  }

  if (
    payload.kapasitasKva !== undefined &&
    payload.kapasitasKva !== "" &&
    payload.kapasitasKva !== null
  ) {
    if (isNaN(Number(payload.kapasitasKva))) {
      throw new ApiError(400, "Kapasitas KVA harus berupa angka");
    }
  }
}

module.exports = { validateGarduPayload };
