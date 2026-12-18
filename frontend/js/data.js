// ============================================================
// data.js — SUMBER DATA UTAMA APLIKASI MONITORING GARDU PLN
// ============================================================
// Disusun urut MENGIKUTI TAB APLIKASI, bukan per tipe data:
//
//   BAGIAN A — 📊 DASHBOARD
//   BAGIAN B — ℹ️  INFO GARDU
//   BAGIAN C — 📝 MASTER GARDU (Input Data)
//   BAGIAN D — 📄 LAPORAN
//   BAGIAN E — 🔌 KUBIKEL
//
// ------------------------------------------------------------
// PENTING soal cara kerja import (WAJIB DIBACA SEBELUM EDIT):
// ------------------------------------------------------------
// Semua file lain (dashboard.js, info-gardu.js, master-gardu.js,
// laporan.js) nge-import ARRAY YANG SAMA dari sini. Di JavaScript,
// array/object di-import "by reference", bukan di-copy — jadi
// sebenarnya cuma ada SATU array di memori. Kalau satu file
// push/splice/ubah isi array, perubahan itu otomatis kelihatan juga
// di semua file lain yang import array yang sama.
//
//   ✅ BOLEH   : garduList.push(...), garduList[0].status = "Normal", dst.
//   ❌ JANGAN  : garduList = [...data baru...]  (re-assign pakai "=")
//                -> ini cuma ganti variabel LOKAL di file itu saja,
//                   bukan array aslinya, dan bikin file lain jadi
//                   tidak sinkron.
//
// ⚠️ BEBERAPA DATA DIPAKAI LEBIH DARI SATU HALAMAN (tidak bisa benar-
// benar "dipisah total" karena memang saling pakai data yang sama):
//   - garduList        -> dipakai INFO GARDU *dan* MASTER GARDU
//   - pengukuranList   -> dipakai DASHBOARD *dan* LAPORAN
// Supaya tetap gampang dibaca, data begini ditaruh di bagian halaman
// utamanya (garduList di BAGIAN B, pengukuranList di BAGIAN D), lalu
// dikasih catatan silang di bagian satunya.
// ============================================================

// ┌──────────────────────────────────────────────────────────┐
// │  BAGIAN A — 📊 DASHBOARD                                  │
// │  File terkait: dashboard.js                               │
// │  Isi: activityLogList                                     │
// │  (Dashboard JUGA menampilkan 5 data teratas dari            │
// │   pengukuranList — lihat BAGIAN D di bawah)                │
// └──────────────────────────────────────────────────────────┘

export let activityLogList = [];

// ┌──────────────────────────────────────────────────────────┐
// │  BAGIAN B — ℹ️  INFO GARDU                                 │
// └──────────────────────────────────────────────────────────┘

export let garduList = [];

// ------------------------------------------------------------
// HELPER SUMBER DATA GARDU
// Tiap gardu punya label "sumber":
//   "gardu"   -> dibuat dari tab Data Gardu
//   "analisa" -> dibuat dari tab Analisa
// Data lama yang belum punya label dianggap "gardu".
// ------------------------------------------------------------

export const getSumber = (g) => g.sumber || "gardu";

// Hanya gardu master (dipakai untuk tampilan tab Data Gardu)
export const getGarduMaster = () =>
  garduList.filter((g) => getSumber(g) === "gardu");

// ┌──────────────────────────────────────────────────────────┐
// │  BAGIAN C — 📝 MASTER GARDU (Input Data)                  │
// └──────────────────────────────────────────────────────────┘

export let pengukuranSiangList = [
  {
    id: "PS-000001",
    noGardu: "GD01 - JURUSAN 1",
    namaGardu: "GD01 - JURUSAN 1",
    penyulang: "GADA",
    tanggal: "2026-08-10",
    jam: "09:00",
    namaPetugas: "Budi Santoso",
    teganganFasaFasa: { rs: 380, rt: 379, st: 381 },
    teganganFasaTanah: { rn: 220, sn: 219, tn: 221 },
    tap: 3,
    tahananN: 1.2,
    arusGround: 0.8,
    bebanJurusan: { r: 30, s: 28, t: 32, n: 5 },
    nhFuse: { r: 63, s: 63, t: 63 },
  },
];

export let pengukuranMalamList = [
  {
    id: "PM-000001",
    noGardu: "GD01 - JURUSAN 1",
    namaGardu: "GD01 - JURUSAN 1",
    penyulang: "GADA",
    tanggal: "2026-08-10",
    jam: "20:00",
    namaPetugas: "Budi Santoso",
    alamatGardu: "jalan raya babengket",
    antarFasa: { rs: 381, rt: 380, st: 380 },
    fasaTanah: { rn: 221, sn: 220, tn: 222 },
    bebanJurusan: { r: 20, s: 19, t: 21, n: 3 },
    nhFuse: { r: 63, s: 63, t: 63 },
  },
];

// ┌──────────────────────────────────────────────────────────┐
// │  BAGIAN D — 📄 LAPORAN                                     │
// └──────────────────────────────────────────────────────────┘

export let pengukuranList = [
  {
    id: "PGK-000008",
    noGardu: "GD03",
    namaGardu: "KEDUNG BADAK 01",
    penyulang: "ASTER",
    tanggal: "2026-08-14",
    waktu: "13:45",
    tegangan: 372,
    arusR: 40,
    arusS: 38,
    arusT: 42,
    bebanKva: 92,
    bebanPersen: 92,
    status: "Bermasalah",
    petugas: "Ahmad Fauzi",
  },
  {
    id: "PGK-000007",
    noGardu: "GD01",
    namaGardu: "BOGOR BARU 01",
    penyulang: "GADA",
    tanggal: "2026-08-13",
    waktu: "10:15",
    tegangan: 380,
    arusR: 30,
    arusS: 28,
    arusT: 32,
    bebanKva: 60,
    bebanPersen: 60,
    status: "Normal",
    petugas: "Budi Santoso",
  },
  {
    id: "PGK-000006",
    noGardu: "GD02",
    namaGardu: "BOGOR BARU 02",
    penyulang: "BREND",
    tanggal: "2026-08-12",
    waktu: "09:40",
    tegangan: 379,
    arusR: 45,
    arusS: 42,
    arusT: 48,
    bebanKva: 64,
    bebanPersen: 64,
    status: "Normal",
    petugas: "Siti Aminah",
  },
  {
    id: "PGK-000005",
    noGardu: "GD05",
    namaGardu: "KRACAK 02",
    penyulang: "MORTIR",
    tanggal: "2026-08-11",
    waktu: "14:20",
    tegangan: 381,
    arusR: 55,
    arusS: 52,
    arusT: 58,
    bebanKva: 70,
    bebanPersen: 70,
    status: "Normal",
    petugas: "Dedi Kurniawan",
  },
];

// ┌──────────────────────────────────────────────────────────┐
// │  BAGIAN E — 🔌 KUBIKEL                                     │
// │  Isi: kubikelList (rekap kubikel per gardu induk)           │
// └──────────────────────────────────────────────────────────┘

export let kubikelList = [];
