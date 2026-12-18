const repository = require("./pengukuran.repository");

// DB (snake_case) -> Frontend (snake_case juga, tapi angka Decimal dirapikan jadi Number)
function mapDbToFrontend(row) {
  if (!row) return null;

  return {
    id: row.id,
    gardu_id: row.gardu_id !== null ? row.gardu_id.toString() : null,
    no_gardu: row.no_gardu,
    nama_gardu: row.nama_gardu,
    penyulang: row.penyulang,
    tanggal: row.tanggal,
    waktu: row.waktu,
    tegangan: row.tegangan !== null ? Number(row.tegangan) : null,
    arus_r: row.arus_r !== null ? Number(row.arus_r) : null,
    arus_s: row.arus_s !== null ? Number(row.arus_s) : null,
    arus_t: row.arus_t !== null ? Number(row.arus_t) : null,
    beban_kva: row.beban_kva !== null ? Number(row.beban_kva) : null,
    beban_persen: row.beban_persen !== null ? Number(row.beban_persen) : null,
    status: row.status,
    petugas: row.petugas,
    created_at: row.created_at,
  };
}

// Frontend -> DB (siapkan payload buat Prisma create/update)
function mapFrontendToDb(payload) {
  const data = {
    no_gardu: payload.no_gardu,
    nama_gardu: payload.nama_gardu ?? null,
    penyulang: payload.penyulang ?? null,
    tanggal: payload.tanggal ? new Date(payload.tanggal) : undefined,
    waktu: payload.waktu ? new Date(`1970-01-01T${payload.waktu}`) : null,
    tegangan: payload.tegangan ?? null,
    arus_r: payload.arus_r ?? null,
    arus_s: payload.arus_s ?? null,
    arus_t: payload.arus_t ?? null,
    beban_kva: payload.beban_kva ?? null,
    beban_persen: payload.beban_persen ?? null,
    status: payload.status ?? null,
    petugas: payload.petugas ?? null,
  };

  if (
    payload.gardu_id !== undefined &&
    payload.gardu_id !== null &&
    payload.gardu_id !== ""
  ) {
    data.gardu_id = BigInt(payload.gardu_id);
  }

  return data;
}

async function getAll(filter) {
  const rows = await repository.findAll(filter);
  return rows.map(mapDbToFrontend);
}

async function getById(id) {
  const row = await repository.findById(id);
  return mapDbToFrontend(row);
}

async function createPengukuran(payload) {
  const data = mapFrontendToDb(payload);
  const row = await repository.create(data);
  return mapDbToFrontend(row);
}

async function updatePengukuran(id, payload) {
  const data = mapFrontendToDb(payload);
  const row = await repository.update(id, data);
  return mapDbToFrontend(row);
}

async function deletePengukuran(id) {
  const row = await repository.remove(id);
  return mapDbToFrontend(row);
}

module.exports = {
  getAll,
  getById,
  createPengukuran,
  updatePengukuran,
  deletePengukuran,
};
