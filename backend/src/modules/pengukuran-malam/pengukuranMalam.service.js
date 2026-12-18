const repository = require("./pengukuranMalam.repository");

function mapDbToFrontend(row) {
  if (!row) return null;
  return {
    id: row.id.toString(),
    noGardu: row.no_gardu,
    tanggal: row.tanggal ? row.tanggal.toISOString().slice(0, 10) : null,
    jam: row.jam ? row.jam.toISOString().slice(11, 16) : null,
    namaPetugas: row.nama_petugas,
    alamatGardu: row.alamat_gardu ?? "",
    antarFasa: {
      rs: row.antar_fasa_rs !== null ? Number(row.antar_fasa_rs) : 0,
      rt: row.antar_fasa_rt !== null ? Number(row.antar_fasa_rt) : 0,
      st: row.antar_fasa_st !== null ? Number(row.antar_fasa_st) : 0,
    },
    fasaTanah: {
      rn: row.fasa_tanah_rn !== null ? Number(row.fasa_tanah_rn) : 0,
      sn: row.fasa_tanah_sn !== null ? Number(row.fasa_tanah_sn) : 0,
      tn: row.fasa_tanah_tn !== null ? Number(row.fasa_tanah_tn) : 0,
    },
    bebanJurusan: {
      r: row.beban_r !== null ? Number(row.beban_r) : 0,
      s: row.beban_s !== null ? Number(row.beban_s) : 0,
      t: row.beban_t !== null ? Number(row.beban_t) : 0,
      n: row.beban_n !== null ? Number(row.beban_n) : 0,
    },
    nhFuse: {
      r: row.nh_fuse_r !== null ? Number(row.nh_fuse_r) : 0,
      s: row.nh_fuse_s !== null ? Number(row.nh_fuse_s) : 0,
      t: row.nh_fuse_t !== null ? Number(row.nh_fuse_t) : 0,
    },
  };
}

function mapFrontendToDb(payload) {
  return {
    gardu_id: payload.garduId ? BigInt(payload.garduId) : null,
    no_gardu: payload.noGardu,
    tanggal: payload.tanggal ? new Date(payload.tanggal) : undefined,
    jam: payload.jam ? new Date(`1970-01-01T${payload.jam}:00Z`) : null,
    nama_petugas: payload.namaPetugas ?? null,
    alamat_gardu: payload.alamatGardu ?? null,
    antar_fasa_rs: payload.antarFasa?.rs ?? null,
    antar_fasa_rt: payload.antarFasa?.rt ?? null,
    antar_fasa_st: payload.antarFasa?.st ?? null,
    fasa_tanah_rn: payload.fasaTanah?.rn ?? null,
    fasa_tanah_sn: payload.fasaTanah?.sn ?? null,
    fasa_tanah_tn: payload.fasaTanah?.tn ?? null,
    beban_r: payload.bebanJurusan?.r ?? null,
    beban_s: payload.bebanJurusan?.s ?? null,
    beban_t: payload.bebanJurusan?.t ?? null,
    beban_n: payload.bebanJurusan?.n ?? null,
    nh_fuse_r: payload.nhFuse?.r ?? null,
    nh_fuse_s: payload.nhFuse?.s ?? null,
    nh_fuse_t: payload.nhFuse?.t ?? null,
  };
}

async function getAll() {
  const rows = await repository.findAll();
  return rows.map(mapDbToFrontend);
}
async function getById(id) {
  const row = await repository.findById(id);
  return mapDbToFrontend(row);
}
async function createItem(payload) {
  const row = await repository.create(mapFrontendToDb(payload));
  return mapDbToFrontend(row);
}

async function updateItem(id, payload) {
  const row = await repository.update(id, mapFrontendToDb(payload));
  return mapDbToFrontend(row);
}

async function deleteItem(id) {
  const row = await repository.remove(id);
  return mapDbToFrontend(row);
}

module.exports = { getAll, getById, createItem, updateItem, deleteItem };
