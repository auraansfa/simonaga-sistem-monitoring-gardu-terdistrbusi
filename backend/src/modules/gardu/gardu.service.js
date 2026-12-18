const garduRepository = require("./gardu.repository");
const ApiError = require("../../utils/ApiError");
const { validateGarduPayload } = require("./gardu.validation");

const getAllGardu = async () => {
  return await garduRepository.findAllGardu();
};

const getGarduById = async (id) => {
  const gardu = await garduRepository.findGarduById(id);
  if (!gardu) {
    throw new ApiError(404, "Gardu tidak ditemukan");
  }
  return gardu;
};

const toNumber = (val) => (val !== "" && val != null ? Number(val) : null);
const toInt = (val) => (val !== "" && val != null ? parseInt(val, 10) : null);
const toDate = (val) => (val ? new Date(val) : null);

// payload dari frontend (camelCase) -> kolom database (snake_case)
// Lengkap semua kolom yang ada di schema gardu - sebelumnya banyak yang ke-drop
const mapPayloadToDb = (payload) => {
  return {
    kode_gardu:
      payload.idNama ?? payload.noGardu ?? payload.kode_gardu ?? undefined,
    nama_gardu:
      payload.kepanjangan ?? payload.namaGardu ?? payload.nama_gardu ?? null,
    ...(payload.sumber ? { sumber: payload.sumber } : {}),
    ulp: payload.ulp || null,
    penyulang: payload.penyulang || null,
    wilayah_rayon: payload.wilayahRayon ?? payload.wilayah_rayon ?? null,
    konstruksi: payload.konstruksi || null,
    gardu_induk_trafo:
      payload.garduIndukTrafo ?? payload.gardu_induk_trafo ?? null,
    latitude: toNumber(payload.latitude),
    longitude: toNumber(payload.longitude),
    google_maps_link:
      payload.googleMapsLink ?? payload.google_maps_link ?? null,
    merek_trafo:
      payload.merkTrafo ?? payload.merek ?? payload.merek_trafo ?? null,
    no_seri_trafo:
      payload.noSeriTrafo ?? payload.noSeri ?? payload.no_seri_trafo ?? null,
    tipe_trafo: payload.tipeTrafo ?? payload.type ?? payload.tipe_trafo ?? null,
    tahun_pembuatan:
      payload.tahun ??
      payload.tahunPembuatan ??
      payload.tahun_pembuatan ??
      null,
    kapasitas_kva: toNumber(payload.kapasitasKva ?? payload.kapasitas_kva),
    inom: toNumber(payload.inom),
    inominal_trfo: toNumber(payload.inominalTrfo ?? payload.inominal_trfo),
    batas_overload_pct:
      toNumber(payload.batasOverload ?? payload.batas_overload_pct) ?? 80,
    status_trafo: payload.statusTrafo ?? payload.status_trafo ?? null,
    jumlah_jurusan: toInt(payload.jumlahJurusan ?? payload.jumlah_jurusan),
    alamat: payload.lokasi ?? payload.alamat ?? null,
    tanggal_pasang: toDate(payload.tanggalPasang ?? payload.tanggal_pasang),
    terakhir_mutasi: toDate(payload.terakhirMutasi ?? payload.terakhir_mutasi),
    ket_mutasi: payload.ketMutasi ?? payload.ket_mutasi ?? null,
    jumlah_trafo: toInt(payload.jumlahTrafo ?? payload.jumlah_trafo) ?? 1,
    tanggal_ukur_siang: toDate(payload.tanggalUkurSiang),
    tanggal_ukur_malam: toDate(payload.tanggalUkurMalam),
    catatan: payload.catatan || null,
    status_operasional:
      payload.status ?? payload.status_operasional ?? "Belum Diukur",
  };
};
const createGardu = async (payload) => {
  validateGarduPayload(payload, false);
  const dataDb = mapPayloadToDb(payload);
  return await garduRepository.createGardu(dataDb);
};

const updateGardu = async (id, payload) => {
  validateGarduPayload(payload, true);
  const dataDb = mapPayloadToDb(payload);
  return await garduRepository.updateGardu(id, dataDb);
};

const deleteGardu = async (id) => {
  return await garduRepository.deleteGardu(id);
};

module.exports = {
  getAllGardu,
  getGarduById,
  createGardu,
  updateGardu,
  deleteGardu,
};
