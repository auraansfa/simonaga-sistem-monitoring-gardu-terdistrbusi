const repository = require("./pengukuranSiang.repository");

function mapDbToFrontend(row) {
  if (!row) return null;
  return {
    id: row.id.toString(),
    noGardu: row.no_gardu,
    tanggal: row.tanggal ? row.tanggal.toISOString().slice(0, 10) : null,
    jam: row.jam ? row.jam.toISOString().slice(11, 16) : null,
    namaPetugas: row.nama_petugas,
    teganganFasaFasa: {
      rs: row.tegangan_ff_rs !== null ? Number(row.tegangan_ff_rs) : 0,
      rt: row.tegangan_ff_rt !== null ? Number(row.tegangan_ff_rt) : 0,
      st: row.tegangan_ff_st !== null ? Number(row.tegangan_ff_st) : 0,
    },
    teganganFasaTanah: {
      rn: row.tegangan_ft_rn !== null ? Number(row.tegangan_ft_rn) : 0,
      sn: row.tegangan_ft_sn !== null ? Number(row.tegangan_ft_sn) : 0,
      tn: row.tegangan_ft_tn !== null ? Number(row.tegangan_ft_tn) : 0,
    },
    tap: row.tap !== null ? Number(row.tap) : 0,
    tahananN: row.tahanan_n !== null ? Number(row.tahanan_n) : 0,
    arusGround: row.arus_ground !== null ? Number(row.arus_ground) : 0,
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
    tegangan_ff_rs: payload.teganganFasaFasa?.rs ?? null,
    tegangan_ff_rt: payload.teganganFasaFasa?.rt ?? null,
    tegangan_ff_st: payload.teganganFasaFasa?.st ?? null,
    tegangan_ft_rn: payload.teganganFasaTanah?.rn ?? null,
    tegangan_ft_sn: payload.teganganFasaTanah?.sn ?? null,
    tegangan_ft_tn: payload.teganganFasaTanah?.tn ?? null,
    tap: payload.tap ?? null,
    tahanan_n: payload.tahananN ?? null,
    arus_ground: payload.arusGround ?? null,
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
