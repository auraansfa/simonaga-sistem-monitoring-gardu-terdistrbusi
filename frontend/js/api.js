import { activityLogList } from "./data.js";

const API_BASE_URL = "/api";

// ==========================================
// AUTH HELPER
// ==========================================

function getAuthHeaders() {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// ==========================================
// REFRESH ACTIVITY LOG
// Dipanggil otomatis setelah tambah / edit / hapus berhasil, dan juga setiap
// kali Dashboard dibuka (lihat main.js), supaya "Aktivitas Terbaru" selalu
// terbaru tanpa refresh halaman. Return true kalau isi log berubah.
// Hanya ADMIN & SUPERVISOR yang boleh akses /activity-log, jadi PETUGAS dilewati.
// ==========================================

export async function refreshActivityLog() {
  try {
    const raw = localStorage.getItem("user");
    const role = raw ? JSON.parse(raw).role : null;
    if (role !== "ADMIN" && role !== "SUPERVISOR") return false;

    const freshLog = await getActivityLog(5);
    const berubah =
      JSON.stringify(freshLog) !== JSON.stringify(activityLogList);

    activityLogList.length = 0;
    activityLogList.push(...freshLog);
    return berubah;
  } catch (err) {
    // Gagal refresh log tidak boleh menggagalkan aksi tambah/edit/hapus
    console.error("Gagal refresh activity log:", err.message);
    return false;
  }
}

// ==========================================
// GARDU
// ==========================================

function mapDbToFrontend(row) {
  const jurusanKosong = () =>
    Array.from({ length: 6 }, () => ({ r: 0, s: 0, t: 0, n: 0 }));
  const teganganKosong = () => ({ rn: 0, sn: 0, tn: 0, rs: 0, st: 0, tr: 0 });

  return {
    id: row.id,
    // Label asal data: "gardu" (tab Data Gardu) / "analisa" (tab Analisa).
    // Data lama yang kolomnya kosong dianggap "gardu".
    sumber: row.sumber || "gardu",
    idNama: row.kode_gardu,
    kepanjangan: row.nama_gardu,
    noGardu: row.kode_gardu,
    namaGardu: row.nama_gardu,
    ulp: row.ulp,
    penyulang: row.penyulang,
    wilayahRayon: row.wilayah_rayon,
    konstruksi: row.konstruksi,
    garduIndukTrafo: row.gardu_induk_trafo,
    latitude: row.latitude,
    longitude: row.longitude,
    googleMapsLink: row.google_maps_link,
    merkTrafo: row.merek_trafo,
    merek: row.merek_trafo,
    noSeriTrafo: row.no_seri_trafo,
    noSeri: row.no_seri_trafo,
    tipeTrafo: row.tipe_trafo,
    type: row.tipe_trafo,
    tahun: row.tahun_pembuatan,
    tahunPembuatan: row.tahun_pembuatan,
    kapasitasKva: row.kapasitas_kva,
    inom: row.inom,
    inominalTrfo: row.inominal_trfo,
    batasOverload: row.batas_overload_pct,
    statusTrafo: row.status_trafo,
    jumlahJurusan: row.jumlah_jurusan,
    lokasi: row.alamat,
    tanggalPasang: toDateInputValue(row.tanggal_pasang),
    terakhirMutasi: toDateInputValue(row.terakhir_mutasi),
    ketMutasi: row.ket_mutasi,
    jumlahTrafo: row.jumlah_trafo,
    tanggalUkurSiang: row.tanggal_ukur_siang,
    tanggalUkurMalam: row.tanggal_ukur_malam,
    catatan: row.catatan,
    status: row.status_operasional,
    bebanSiang: { jurusan: jurusanKosong(), tegangan: teganganKosong() },
    bebanMalam: { jurusan: jurusanKosong(), tegangan: teganganKosong() },
  };
}

// ------------------------------------------------------------------
// MAPPING SEBALIKNYA: dari payload form (camelCase, mis. lokasi,
// wilayahRayon, merkTrafo) ke nama kolom database (snake_case, mis.
// alamat, wilayah_rayon, merek_trafo).
//
// PENTING: fungsi ini WAJIB dipakai sebelum createGardu/updateGardu
// mengirim data ke server. Sebelumnya payload dikirim mentah-mentah
// (camelCase) tanpa mapping, sehingga backend yang mengharapkan
// snake_case (lihat mapDbToFrontend di atas untuk daftar nama kolom)
// tidak mengenali sebagian besar field dan mengabaikannya — termasuk
// kasus Alamat yang tidak pernah tersimpan.
//
// Dua alias didukung untuk beberapa field karena dipakai dari dua
// form/modal berbeda: master-gardu.js (idNama/kepanjangan/merkTrafo/dst)
// dan modal lama di info.js (noGardu/namaGardu/merek/dst).
//
// EDIT DI SINI kalau nama kolom database berubah, atau kalau ternyata
// backend-mu SUDAH menerima payload camelCase langsung (di sisi server
// ada mapping sendiri) — kalau begitu, panggilan mapGarduFrontendToDb()
// di createGardu/updateGardu di bawah harus dihapus/diganti supaya tidak
// mapping dobel.
// ------------------------------------------------------------------
function mapGarduFrontendToDb(payload) {
  return {
    kode_gardu: payload.idNama ?? payload.noGardu,
    nama_gardu: payload.kepanjangan ?? payload.namaGardu,
    sumber: payload.sumber,
    ulp: payload.ulp,
    penyulang: payload.penyulang,
    wilayah_rayon: payload.wilayahRayon,
    konstruksi: payload.konstruksi,
    gardu_induk_trafo: payload.garduIndukTrafo,
    latitude: payload.latitude,
    longitude: payload.longitude,
    google_maps_link: payload.googleMapsLink,
    merek_trafo: payload.merkTrafo ?? payload.merek,
    no_seri_trafo: payload.noSeriTrafo ?? payload.noSeri,
    tipe_trafo: payload.tipeTrafo ?? payload.type,
    tahun_pembuatan: payload.tahun ?? payload.tahunPembuatan,
    kapasitas_kva: payload.kapasitasKva,
    inom: payload.inom,
    inominal_trfo: payload.inominalTrfo,
    batas_overload_pct: payload.batasOverload,
    status_trafo: payload.statusTrafo,
    jumlah_jurusan: payload.jumlahJurusan,
    alamat: payload.lokasi,
    tanggal_pasang: payload.tanggalPasang,
    terakhir_mutasi: payload.terakhirMutasi,
    ket_mutasi: payload.ketMutasi,
    jumlah_trafo: payload.jumlahTrafo,
    catatan: payload.catatan,
    status_operasional: payload.status,
  };
}

export async function getGardu() {
  const response = await fetch(`${API_BASE_URL}/gardu`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Gagal mengambil data gardu: ${response.status}`);
  }

  const result = await response.json();
  return result.data.map(mapDbToFrontend);
}
export async function createGardu(payload) {
  const response = await fetch(`${API_BASE_URL}/gardu`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(mapGarduFrontendToDb(payload)),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Sesi login habis, silakan login ulang");
    }
    throw new Error(`Gagal menambah data gardu: ${response.status}`);
  }

  const result = await response.json();
  await refreshActivityLog();
  return result;
}

export async function updateGardu(id, payload) {
  const response = await fetch(`${API_BASE_URL}/gardu/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(mapGarduFrontendToDb(payload)),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Sesi login habis, silakan login ulang");
    }
    throw new Error(`Gagal update data gardu: ${response.status}`);
  }

  const result = await response.json();
  await refreshActivityLog();
  return result;
}

export async function deleteGarduApi(id) {
  const response = await fetch(`${API_BASE_URL}/gardu/${id}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Sesi login habis, silakan login ulang");
    }
    throw new Error(`Gagal hapus data gardu: ${response.status}`);
  }

  const result = await response.json();
  await refreshActivityLog();
  return result;
}

// ==========================================
// KUBIKEL
// ==========================================

function mapKubikelDbToFrontend(row) {
  return {
    id: row.id,
    garduInduk: row.garduInduk ?? row.gardu_induk,
    imLbs: row.imLbs ?? row.im_lbs,
    cmVt: row.cmVt ?? row.cm_vt,
    pgdbDm1a: row.pgdbDm1a ?? row.pgdb_dm1a,
    gardu_induk: row.garduInduk ?? row.gardu_induk,
    im_lbs: row.imLbs ?? row.im_lbs,
    cm_vt: row.cmVt ?? row.cm_vt,
    pgdb_dm1a: row.pgdbDm1a ?? row.pgdb_dm1a,
    trafo: row.trafo,
    daya: row.daya,
    penyulang: row.penyulang,
    pb: row.pb,
  };
}

function mapKubikelFrontendToDb(payload) {
  return {
    gardu_induk: payload.gardu_induk ?? payload.garduInduk,
    trafo: payload.trafo,
    daya: payload.daya,
    penyulang: payload.penyulang,
    im_lbs: payload.im_lbs ?? payload.imLbs,
    cm_vt: payload.cm_vt ?? payload.cmVt,
    pb: payload.pb,
    pgdb_dm1a: payload.pgdb_dm1a ?? payload.pgdbDm1a,
  };
}

export async function getKubikel() {
  const response = await fetch(`${API_BASE_URL}/kubikel`);

  if (!response.ok) {
    throw new Error(`Gagal mengambil data kubikel: ${response.status}`);
  }

  const result = await response.json();
  return result.data.map(mapKubikelDbToFrontend);
}

export async function createKubikel(payload) {
  const response = await fetch(`${API_BASE_URL}/kubikel`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(mapKubikelFrontendToDb(payload)),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Sesi login habis, silakan login ulang");
    }
    throw new Error(`Gagal menambah data kubikel: ${response.status}`);
  }

  const result = await response.json();
  await refreshActivityLog();
  return result;
}

export async function updateKubikel(id, payload) {
  const response = await fetch(`${API_BASE_URL}/kubikel/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(mapKubikelFrontendToDb(payload)),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Sesi login habis, silakan login ulang");
    }
    throw new Error(`Gagal update data kubikel: ${response.status}`);
  }

  const result = await response.json();
  await refreshActivityLog();
  return result;
}

export async function deleteKubikelApi(id) {
  const response = await fetch(`${API_BASE_URL}/kubikel/${id}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Sesi login habis, silakan login ulang");
    }
    throw new Error(`Gagal hapus data kubikel: ${response.status}`);
  }

  const result = await response.json();
  await refreshActivityLog();
  return result;
}

// ==========================================
// PENGUKURAN
// ==========================================

function mapPengukuranDbToFrontend(row) {
  return {
    id: row.id,
    garduId: row.gardu_id,
    noGardu: row.no_gardu,
    namaGardu: row.nama_gardu,
    penyulang: row.penyulang,
    tanggal: row.tanggal,
    waktu: row.waktu,
    tegangan: row.tegangan,
    arusR: row.arus_r,
    arusS: row.arus_s,
    arusT: row.arus_t,
    bebanKva: row.beban_kva,
    bebanPersen: row.beban_persen,
    status: row.status,
    petugas: row.petugas,
  };
}

function mapPengukuranFrontendToDb(payload) {
  return {
    gardu_id: payload.gardu_id ?? payload.garduId,
    no_gardu: payload.no_gardu ?? payload.noGardu,
    nama_gardu: payload.nama_gardu ?? payload.namaGardu,
    penyulang: payload.penyulang,
    tanggal: payload.tanggal,
    waktu: payload.waktu,
    tegangan: payload.tegangan,
    arus_r: payload.arus_r ?? payload.arusR,
    arus_s: payload.arus_s ?? payload.arusS,
    arus_t: payload.arus_t ?? payload.arusT,
    beban_kva: payload.beban_kva ?? payload.bebanKva,
    beban_persen: payload.beban_persen ?? payload.bebanPersen,
    status: payload.status,
    petugas: payload.petugas,
  };
}

export async function getPengukuran() {
  const response = await fetch(`${API_BASE_URL}/pengukuran`);

  if (!response.ok) {
    throw new Error(`Gagal mengambil data pengukuran: ${response.status}`);
  }

  const result = await response.json();
  return result.data.map(mapPengukuranDbToFrontend);
}

export async function createPengukuran(payload) {
  const response = await fetch(`${API_BASE_URL}/pengukuran`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(mapPengukuranFrontendToDb(payload)),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Sesi login habis, silakan login ulang");
    }
    throw new Error(`Gagal menambah data pengukuran: ${response.status}`);
  }

  const result = await response.json();
  await refreshActivityLog();
  return result;
}

export async function updatePengukuran(id, payload) {
  const response = await fetch(`${API_BASE_URL}/pengukuran/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(mapPengukuranFrontendToDb(payload)),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Sesi login habis, silakan login ulang");
    }
    throw new Error(`Gagal update data pengukuran: ${response.status}`);
  }

  const result = await response.json();
  await refreshActivityLog();
  return result;
}

export async function deletePengukuranApi(id) {
  const response = await fetch(`${API_BASE_URL}/pengukuran/${id}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Sesi login habis, silakan login ulang");
    }
    throw new Error(`Gagal hapus data pengukuran: ${response.status}`);
  }

  const result = await response.json();
  await refreshActivityLog();
  return result;
}

// ==========================================
// HELPER TANGGAL & JAM
// (database balikin format ISO panjang, form HTML butuh format pendek)
// ==========================================

function toDateInputValue(val) {
  if (!val) return "";
  return String(val).slice(0, 10); // "2026-08-10T00:00:00.000Z" -> "2026-08-10"
}

function toTimeInputValue(val) {
  if (!val) return "";
  const str = String(val);
  const match = str.match(/T(\d{2}:\d{2})/);
  return match ? match[1] : str.slice(11, 16);
}

// ==========================================
// PENGUKURAN SIANG
// ==========================================

// Database balikin field flat snake_case (tegangan_ff_rs, dst).
// Tampilan (master-gardu.js) butuh bentuk nested camelCase
// (teganganFasaFasa.rs, dst) - mapping ini yang menjembatani.
function mapPengukuranSiangDbToFrontend(row) {
  return {
    id: row.id,
    garduId: row.gardu_id,
    noGardu: row.no_gardu,
    namaGardu: row.no_gardu,
    tanggal: toDateInputValue(row.tanggal),
    jam: toTimeInputValue(row.jam),
    namaPetugas: row.nama_petugas,
    teganganFasaFasa: {
      rs: row.tegangan_ff_rs,
      rt: row.tegangan_ff_rt,
      st: row.tegangan_ff_st,
    },
    teganganFasaTanah: {
      rn: row.tegangan_ft_rn,
      sn: row.tegangan_ft_sn,
      tn: row.tegangan_ft_tn,
    },
    tap: row.tap,
    tahananN: row.tahanan_n,
    arusGround: row.arus_ground,
    bebanJurusan: {
      r: row.beban_r,
      s: row.beban_s,
      t: row.beban_t,
      n: row.beban_n,
    },
    nhFuse: {
      r: row.nh_fuse_r,
      s: row.nh_fuse_s,
      t: row.nh_fuse_t,
    },
  };
}

export async function getPengukuranSiang() {
  const response = await fetch(`${API_BASE_URL}/pengukuran-siang`);
  if (!response.ok)
    throw new Error(
      `Gagal mengambil data pengukuran siang: ${response.status}`,
    );
  const result = await response.json();
  return result.data.map(mapPengukuranSiangDbToFrontend);
}

export async function createPengukuranSiang(payload) {
  const response = await fetch(`${API_BASE_URL}/pengukuran-siang`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Sesi login habis, silakan login ulang");
    }
    if (response.status === 403) {
      throw new Error("Kamu tidak punya izin untuk menambah data ini");
    }
    throw new Error(`Gagal menambah data pengukuran siang: ${response.status}`);
  }
  const result = await response.json();
  await refreshActivityLog();
  return result;
}

export async function updatePengukuranSiang(id, payload) {
  const response = await fetch(`${API_BASE_URL}/pengukuran-siang/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Sesi login habis, silakan login ulang");
    }
    if (response.status === 403) {
      throw new Error("Kamu tidak punya izin untuk mengubah data ini");
    }
    throw new Error(`Gagal update data pengukuran siang: ${response.status}`);
  }
  const result = await response.json();
  await refreshActivityLog();
  return result;
}

export async function deletePengukuranSiangApi(id) {
  const response = await fetch(`${API_BASE_URL}/pengukuran-siang/${id}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Sesi login habis, silakan login ulang");
    }
    if (response.status === 403) {
      throw new Error("Kamu tidak punya izin untuk menghapus data ini");
    }
    throw new Error(`Gagal hapus data pengukuran siang: ${response.status}`);
  }
  const result = await response.json();
  await refreshActivityLog();
  return result;
}

// ==========================================
// PENGUKURAN MALAM
// ==========================================

function mapPengukuranMalamDbToFrontend(row) {
  return {
    id: row.id,
    garduId: row.gardu_id,
    noGardu: row.no_gardu,
    namaGardu: row.no_gardu,
    tanggal: toDateInputValue(row.tanggal),
    jam: toTimeInputValue(row.jam),
    namaPetugas: row.nama_petugas,
    alamatGardu: row.alamat_gardu ?? "",
    antarFasa: {
      rs: row.antar_fasa_rs,
      rt: row.antar_fasa_rt,
      st: row.antar_fasa_st,
    },
    fasaTanah: {
      rn: row.fasa_tanah_rn,
      sn: row.fasa_tanah_sn,
      tn: row.fasa_tanah_tn,
    },
    bebanJurusan: {
      r: row.beban_r,
      s: row.beban_s,
      t: row.beban_t,
      n: row.beban_n,
    },
    nhFuse: {
      r: row.nh_fuse_r,
      s: row.nh_fuse_s,
      t: row.nh_fuse_t,
    },
  };
}

export async function getPengukuranMalam() {
  const response = await fetch(`${API_BASE_URL}/pengukuran-malam`);
  if (!response.ok)
    throw new Error(
      `Gagal mengambil data pengukuran malam: ${response.status}`,
    );
  const result = await response.json();
  return result.data.map(mapPengukuranMalamDbToFrontend);
}

export async function createPengukuranMalam(payload) {
  const response = await fetch(`${API_BASE_URL}/pengukuran-malam`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Sesi login habis, silakan login ulang");
    }
    if (response.status === 403) {
      throw new Error("Kamu tidak punya izin untuk menambah data ini");
    }
    throw new Error(`Gagal menambah data pengukuran malam: ${response.status}`);
  }
  const result = await response.json();
  await refreshActivityLog();
  return result;
}

export async function updatePengukuranMalam(id, payload) {
  const response = await fetch(`${API_BASE_URL}/pengukuran-malam/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Sesi login habis, silakan login ulang");
    }
    if (response.status === 403) {
      throw new Error("Kamu tidak punya izin untuk mengubah data ini");
    }
    throw new Error(`Gagal update data pengukuran malam: ${response.status}`);
  }
  const result = await response.json();
  await refreshActivityLog();
  return result;
}

export async function deletePengukuranMalamApi(id) {
  const response = await fetch(`${API_BASE_URL}/pengukuran-malam/${id}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Sesi login habis, silakan login ulang");
    }
    if (response.status === 403) {
      throw new Error("Kamu tidak punya izin untuk menghapus data ini");
    }
    throw new Error(`Gagal hapus data pengukuran malam: ${response.status}`);
  }
  const result = await response.json();
  await refreshActivityLog();
  return result;
}

// ==========================================
// ACTIVITY LOG
// ==========================================

export async function getActivityLog(limit = 5) {
  const response = await fetch(`${API_BASE_URL}/activity-log?limit=${limit}`, {
    headers: { ...getAuthHeaders() },
  });
  if (!response.ok) {
    throw new Error(`Gagal mengambil activity log: ${response.status}`);
  }
  const result = await response.json();
  return result.data;
}
// ==========================================
// BEBAN GARDU
// ==========================================

export async function getBebanGardu(garduId) {
  const response = await fetch(`${API_BASE_URL}/beban-gardu/${garduId}`, {
    headers: { ...getAuthHeaders() },
  });
  if (!response.ok) {
    throw new Error(`Gagal mengambil data beban gardu: ${response.status}`);
  }
  const result = await response.json();
  return result.data;
}

export async function saveBebanGardu(garduId, periode, payload) {
  const response = await fetch(
    `${API_BASE_URL}/beban-gardu/${garduId}/${periode}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify(payload),
    },
  );
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Sesi login habis, silakan login ulang");
    }
    throw new Error(`Gagal menyimpan beban gardu: ${response.status}`);
  }
  const result = await response.json();
  await refreshActivityLog();
  return result.data;
}
