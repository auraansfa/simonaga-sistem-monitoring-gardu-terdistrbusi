const repo = require("./kubikel.repository");

function toFrontend(row) {
  if (!row) return null;
  return {
    id: row.id.toString(), // BigInt -> string, wajib biar gak error pas JSON.stringify
    garduInduk: row.gardu_induk,
    trafo: row.trafo,
    daya: row.daya !== null ? Number(row.daya) : null, // Decimal -> Number
    penyulang: row.penyulang,
    imLbs: row.im_lbs,
    cmVt: row.cm_vt,
    pb: row.pb,
    pgdbDm1a: row.pgdb_dm1a,
  };
}

function toDatabase(body) {
  return {
    gardu_induk: body.gardu_induk ?? body.garduInduk,
    trafo: body.trafo,
    daya: body.daya,
    penyulang: body.penyulang,
    im_lbs: body.im_lbs ?? body.imLbs,
    cm_vt: body.cm_vt ?? body.cmVt,
    pb: body.pb,
    pgdb_dm1a: body.pgdb_dm1a ?? body.pgdbDm1a,
  };
}

async function getAll() {
  const rows = await repo.findAll();
  return rows.map(toFrontend);
}

async function getById(id) {
  return toFrontend(await repo.findById(id));
}

async function createKubikel(body) {
  return toFrontend(await repo.create(toDatabase(body)));
}

async function updateKubikel(id, body) {
  return toFrontend(await repo.update(id, toDatabase(body)));
}

async function deleteKubikel(id) {
  await repo.remove(id);
  return { id };
}

module.exports = {
  getAll,
  getById,
  createKubikel,
  updateKubikel,
  deleteKubikel,
};
