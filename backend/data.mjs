// ============================================================
// data.js — SUMBER DATA UTAMA APLIKASI MONITORING GARDU PLN
// ============================================================
// File ini berisi SEMUA data (state) yang dipakai BERSAMA-SAMA oleh:
//   - info-gardu.js    (Tab "Info Gardu": Data Trafo & Beban Gardu)
//   - dashboard.js     (Tab "Dashboard": ringkasan, grafik, aktivitas)
//   - laporan.js       (Tab "Laporan": rekap pengukuran per penyulang)
//   - master-gardu.js  (Tab "Input Data": Data Gardu, Beban Siang/Malam,
//                        Analisa Trafo)
//
// PENTING soal cara kerja import:
// Semua file di atas nge-import ARRAY YANG SAMA dari sini (garduList,
// pengukuranList, dst). Di JavaScript, array/object di-import "by
// reference", bukan di-copy. Jadi kalau salah satu file melakukan
// push/splice/ubah isi array (mis. garduList.push(...)), perubahan itu
// otomatis "kelihatan" juga di semua file lain yang import array yang
// sama -- karena sebenarnya cuma ada SATU array di memori.
//
// -> Konsekuensinya: JANGAN PERNAH re-assign array-nya pakai "=" dari
//    file lain (mis. import {garduList} from "./data.js"; lalu
//    garduList = [...] ) karena itu cuma akan mengganti variabel lokal,
//    bukan array aslinya, dan bikin data di file lain jadi tidak sinkron.
//    Selalu ubah ISI-nya (push, splice, atau ganti properti tiap item).
//
// EDIT DI SINI kalau mau:
// - Nambah/kurangi/ganti data gardu contoh          -> "garduList"
// - Ganti data pengukuran ringkas (Dashboard/Laporan) -> "pengukuranList"
// - Ganti data pengukuran detail siang (Master)      -> "pengukuranSiangList"
// - Ganti data pengukuran detail malam (Master)       -> "pengukuranMalamList"
// - Ganti riwayat aktivitas (Dashboard)               -> "activityLogs"
// - Ganti data grafik jumlah pengukuran per tahun     -> "dataPerTahun"
// ============================================================

// ============================================================
// 1) GARDU LIST — DATA UTAMA SETIAP GARDU
// ============================================================
// CATATAN PENTING: info-gardu.js dan master-gardu.js sama-sama
// menampilkan/mengedit data gardu ini, TAPI keduanya pakai nama field
// yang berbeda untuk data yang sebenarnya sama persis. Supaya SATU
// data gardu ini bisa dipakai utuh oleh KEDUA file tanpa error, tiap
// gardu di bawah ini sengaja punya field "kembar" (isinya sama, cuma
// nama field-nya beda):
//
//   info-gardu.js pakai   : noGardu, namaGardu, merek, noSeri, type,
//                           tahunPembuatan, lokasi
//   master-gardu.js pakai : idNama, kepanjangan, merkTrafo, noSeriTrafo,
//                           tipeTrafo, tahun, garduIndukTrafo
//
// -> KALAU EDIT SALAH SATU PASANGAN (misalnya ganti nama gardu lewat
//    modal "Edit Data" di info-gardu.js, atau lewat modal "Edit Data
//    Gardu" di master-gardu.js), field pasangannya TIDAK ikut ke-update
//    otomatis oleh kode yang sudah ada (masing-masing modal cuma
//    nyimpen ke field miliknya sendiri). Ini keterbatasan bawaan dari
//    2 modal yang terpisah tsb, bukan masalah di file data ini.
export let garduList = [
  {
    id: "G-001",

    // --- Identitas gardu (dobel: dipakai info-gardu.js & master-gardu.js) ---
    noGardu: "GD01",
    idNama: "GD01",
    namaGardu: "BOGOR BARU 01",
    kepanjangan: "BOGOR BARU 01",

    ulp: "Leuwiliang",
    penyulang: "GADA",
    wilayahRayon: "LEUWILIANG",

    // --- Spesifikasi trafo ---
    kapasitasKva: 100,
    inom: "150",
    inominalTrfo: 150,
    batasOverload: 80,
    merek: "Trafindo",
    merkTrafo: "Trafindo",
    noSeri: "TR-2019-0001",
    noSeriTrafo: "TR-2019-0001",
    type: "3 Fasa",
    tipeTrafo: "OD",
    tahunPembuatan: "2019",
    tahun: "2019",
    konstruksi: "PORTAL",
    jumlahJurusan: 4,
    statusTrafo: "ORI",

    // --- Lokasi & koordinat ---
    lokasi: "Jl. Raya Bogor Baru No. 1, Leuwiliang",
    garduIndukTrafo: "BOGOR BARU - 1",
    latitude: "-6.55123",
    longitude: "106.68912",
    googleMapsLink: "https://maps.app.goo.gl/contohGD01",

    // --- Ringkasan jumlah gardu (kolom di tabel Data Gardu master-gardu.js) ---
    jumlahGarduTotal: 6,
    jumlahGarduPerPenyulang: 1,

    // --- Status & tanggal pengukuran ---
    status: "Normal", // 'Normal' | 'Bermasalah' | 'Belum Diukur'
    tanggalPasang: "2019-05-10",
    tanggalUkurSiang: "2026-08-10",
    tanggalUkurMalam: "2026-08-10",
    lastMeasured: "2026-08-10",
    catatan: "Kondisi baik, tidak ada temuan berarti pada saat inspeksi.",

    // --- Data Beban Siang/Malam (dipakai tab "Beban Gardu" di info-gardu.js) ---
    bebanSiang: {
      jurusan: [
        { r: 30, s: 28, t: 32, n: 5 },
        { r: 25, s: 24, t: 26, n: 4 },
        { r: 20, s: 22, t: 19, n: 3 },
        { r: 15, s: 14, t: 16, n: 2 },
      ],
      tegangan: { rn: 220, sn: 219, tn: 221, rs: 380, st: 381, tr: 379 },
    },
    bebanMalam: {
      jurusan: [
        { r: 20, s: 19, t: 21, n: 3 },
        { r: 16, s: 15, t: 17, n: 3 },
        { r: 13, s: 14, t: 12, n: 2 },
        { r: 10, s: 9, t: 11, n: 1 },
      ],
      tegangan: { rn: 221, sn: 220, tn: 222, rs: 381, st: 380, tr: 380 },
    },
  },

  {
    id: "G-002",
    noGardu: "GD02",
    idNama: "GD02",
    namaGardu: "BOGOR BARU 02",
    kepanjangan: "BOGOR BARU 02",

    ulp: "Leuwiliang",
    penyulang: "BREND",
    wilayahRayon: "LEUWILIANG",

    kapasitasKva: 160,
    inom: "240",
    inominalTrfo: 240,
    batasOverload: 80,
    merek: "Bambang Djaja",
    merkTrafo: "Bambang Djaja",
    noSeri: "TR-2018-0002",
    noSeriTrafo: "TR-2018-0002",
    type: "3 Fasa",
    tipeTrafo: "ID",
    tahunPembuatan: "2018",
    tahun: "2018",
    konstruksi: "CANTOL",
    jumlahJurusan: 4,
    statusTrafo: "ORI",

    lokasi: "Jl. Raya Bogor Baru No. 2, Leuwiliang",
    garduIndukTrafo: "BOGOR BARU - 2",
    latitude: "-6.55210",
    longitude: "106.69011",
    googleMapsLink: "https://maps.app.goo.gl/contohGD02",

    jumlahGarduTotal: 6,
    jumlahGarduPerPenyulang: 1,

    status: "Normal",
    tanggalPasang: "2018-03-22",
    tanggalUkurSiang: "2026-08-11",
    tanggalUkurMalam: "2026-08-11",
    lastMeasured: "2026-08-11",
    catatan: "Sudah dilakukan pengecatan ulang kubikel bulan lalu.",

    bebanSiang: {
      jurusan: [
        { r: 45, s: 42, t: 48, n: 6 },
        { r: 38, s: 36, t: 40, n: 5 },
        { r: 30, s: 28, t: 32, n: 4 },
        { r: 22, s: 20, t: 24, n: 3 },
      ],
      tegangan: { rn: 219, sn: 220, tn: 221, rs: 379, st: 380, tr: 381 },
    },
    bebanMalam: {
      jurusan: [
        { r: 28, s: 26, t: 30, n: 4 },
        { r: 24, s: 22, t: 25, n: 3 },
        { r: 19, s: 18, t: 20, n: 3 },
        { r: 14, s: 13, t: 15, n: 2 },
      ],
      tegangan: { rn: 220, sn: 221, tn: 219, rs: 380, st: 379, tr: 380 },
    },
  },

  {
    id: "G-003",
    noGardu: "GD03",
    idNama: "GD03",
    namaGardu: "KEDUNG BADAK 01",
    kepanjangan: "KEDUNG BADAK 01",

    ulp: "Leuwiliang",
    penyulang: "ASTER",
    wilayahRayon: "LEUWILIANG",

    kapasitasKva: 100,
    inom: "150",
    inominalTrfo: 150,
    batasOverload: 80,
    merek: "Starlite",
    merkTrafo: "Starlite",
    noSeri: "TR-2020-0003",
    noSeriTrafo: "TR-2020-0003",
    type: "3 Fasa",
    tipeTrafo: "OD",
    tahunPembuatan: "2020",
    tahun: "2020",
    konstruksi: "PORTAL",
    jumlahJurusan: 4,
    statusTrafo: "REV",

    lokasi: "Jl. Kedung Badak Raya, Leuwiliang",
    garduIndukTrafo: "KEDUNG BADAK - 1",
    latitude: "-6.56011",
    longitude: "106.79433",
    googleMapsLink: "https://maps.app.goo.gl/contohGD03",

    jumlahGarduTotal: 6,
    jumlahGarduPerPenyulang: 1,

    // Sengaja dibuat OVERLOAD supaya banner peringatan Dashboard & badge
    // "Bermasalah" di Laporan/Master ada contoh datanya.
    status: "Bermasalah",
    tanggalPasang: "2020-02-14",
    tanggalUkurSiang: "2026-08-12",
    tanggalUkurMalam: "2026-08-12",
    lastMeasured: "2026-08-12",
    catatan:
      "Beban siang melebihi batas overload (>80%), perlu evaluasi pelepasan/pemindahan beban.",

    bebanSiang: {
      jurusan: [
        { r: 40, s: 38, t: 42, n: 6 },
        { r: 38, s: 36, t: 40, n: 5 },
        { r: 35, s: 34, t: 36, n: 5 },
        { r: 30, s: 28, t: 32, n: 4 },
      ],
      // total R=143, S=136, T=150 -> T/150 = 100% (OVERLOAD)
      tegangan: { rn: 215, sn: 210, tn: 218, rs: 372, st: 368, tr: 370 },
    },
    bebanMalam: {
      jurusan: [
        { r: 34, s: 32, t: 36, n: 5 },
        { r: 30, s: 29, t: 32, n: 4 },
        { r: 26, s: 25, t: 27, n: 4 },
        { r: 20, s: 19, t: 22, n: 3 },
      ],
      // total R=110, S=105, T=117 -> T/150 = 78% (masih tinggi tapi normal)
      tegangan: { rn: 218, sn: 216, tn: 219, rs: 376, st: 374, tr: 375 },
    },
  },

  {
    id: "G-004",
    noGardu: "GD04",
    idNama: "GD04",
    namaGardu: "KRACAK 01",
    kepanjangan: "KRACAK 01",

    ulp: "Leuwiliang",
    penyulang: "KANON",
    wilayahRayon: "LEUWILIANG",

    kapasitasKva: 50,
    inom: "75",
    inominalTrfo: 75,
    batasOverload: 80,
    merek: "Trafindo",
    merkTrafo: "Trafindo",
    noSeri: "TR-2017-0004",
    noSeriTrafo: "TR-2017-0004",
    type: "3 Fasa",
    tipeTrafo: "OD",
    tahunPembuatan: "2017",
    tahun: "2017",
    konstruksi: "CANTOL",
    jumlahJurusan: 4,
    statusTrafo: "ORI",

    lokasi: "Jl. Raya Kracak, Leuwiliang",
    garduIndukTrafo: "KRACAK - 1",
    latitude: "-6.61233",
    longitude: "106.72344",
    googleMapsLink: "https://maps.app.goo.gl/contohGD04",

    jumlahGarduTotal: 6,
    jumlahGarduPerPenyulang: 1,

    // Sengaja dibuat BELUM DIUKUR (semua nilai 0) sebagai contoh gardu
    // yang belum sempat dicatat petugas.
    status: "Belum Diukur",
    tanggalPasang: "2017-11-02",
    tanggalUkurSiang: "",
    tanggalUkurMalam: "",
    lastMeasured: "",
    catatan: "Belum dilakukan pengukuran beban siang/malam.",

    bebanSiang: {
      jurusan: [
        { r: 0, s: 0, t: 0, n: 0 },
        { r: 0, s: 0, t: 0, n: 0 },
        { r: 0, s: 0, t: 0, n: 0 },
        { r: 0, s: 0, t: 0, n: 0 },
      ],
      tegangan: { rn: 0, sn: 0, tn: 0, rs: 0, st: 0, tr: 0 },
    },
    bebanMalam: {
      jurusan: [
        { r: 0, s: 0, t: 0, n: 0 },
        { r: 0, s: 0, t: 0, n: 0 },
        { r: 0, s: 0, t: 0, n: 0 },
        { r: 0, s: 0, t: 0, n: 0 },
      ],
      tegangan: { rn: 0, sn: 0, tn: 0, rs: 0, st: 0, tr: 0 },
    },
  },

  {
    id: "G-005",
    noGardu: "GD05",
    idNama: "GD05",
    namaGardu: "KRACAK 02",
    kepanjangan: "KRACAK 02",

    ulp: "Leuwiliang",
    penyulang: "MORTIR",
    wilayahRayon: "LEUWILIANG",

    kapasitasKva: 200,
    inom: "300",
    inominalTrfo: 300,
    batasOverload: 80,
    merek: "Bambang Djaja",
    merkTrafo: "Bambang Djaja",
    noSeri: "TR-2021-0005",
    noSeriTrafo: "TR-2021-0005",
    type: "3 Fasa",
    tipeTrafo: "ID",
    tahunPembuatan: "2021",
    tahun: "2021",
    konstruksi: "PORTAL",
    jumlahJurusan: 4,
    statusTrafo: "ORI",

    lokasi: "Jl. Raya Kracak No. 5, Leuwiliang",
    garduIndukTrafo: "KRACAK - 2",
    latitude: "-6.61890",
    longitude: "106.73101",
    googleMapsLink: "https://maps.app.goo.gl/contohGD05",

    jumlahGarduTotal: 6,
    jumlahGarduPerPenyulang: 1,

    status: "Normal",
    tanggalPasang: "2021-03-01",
    tanggalUkurSiang: "2026-08-13",
    tanggalUkurMalam: "2026-08-13",
    lastMeasured: "2026-08-13",
    catatan: "Kondisi baik, keseimbangan beban antar fasa terjaga.",

    bebanSiang: {
      jurusan: [
        { r: 55, s: 52, t: 58, n: 7 },
        { r: 48, s: 46, t: 50, n: 6 },
        { r: 40, s: 38, t: 42, n: 5 },
        { r: 32, s: 30, t: 34, n: 4 },
      ],
      tegangan: { rn: 221, sn: 220, tn: 222, rs: 381, st: 380, tr: 382 },
    },
    bebanMalam: {
      jurusan: [
        { r: 33, s: 31, t: 35, n: 4 },
        { r: 29, s: 28, t: 30, n: 4 },
        { r: 24, s: 23, t: 25, n: 3 },
        { r: 19, s: 18, t: 20, n: 3 },
      ],
      tegangan: { rn: 220, sn: 219, tn: 221, rs: 380, st: 379, tr: 381 },
    },
  },

  {
    id: "G-006",
    noGardu: "GD06",
    idNama: "GD06",
    namaGardu: "KRACAK 03",
    kepanjangan: "KRACAK 03",

    ulp: "Leuwiliang",
    penyulang: "BASOKA",
    wilayahRayon: "LEUWILIANG",

    kapasitasKva: 100,
    inom: "150",
    inominalTrfo: 150,
    batasOverload: 80,
    merek: "Starlite",
    merkTrafo: "Starlite",
    noSeri: "TR-2016-0006",
    noSeriTrafo: "TR-2016-0006",
    type: "3 Fasa",
    tipeTrafo: "OD",
    tahunPembuatan: "2016",
    tahun: "2016",
    konstruksi: "CANTOL",
    jumlahJurusan: 4,
    statusTrafo: "ORI",

    lokasi: "Jl. Raya Kracak No. 9, Leuwiliang",
    garduIndukTrafo: "KRACAK - 3",
    latitude: "-6.62344",
    longitude: "106.73897",
    googleMapsLink: "https://maps.app.goo.gl/contohGD06",

    jumlahGarduTotal: 6,
    jumlahGarduPerPenyulang: 1,

    status: "Normal",
    tanggalPasang: "2016-07-19",
    tanggalUkurSiang: "2026-08-14",
    tanggalUkurMalam: "2026-08-14",
    lastMeasured: "2026-08-14",
    catatan: "Perlu pengecekan ulang sambungan netral pada jurusan 3.",

    bebanSiang: {
      jurusan: [
        { r: 28, s: 26, t: 30, n: 5 },
        { r: 22, s: 21, t: 24, n: 4 },
        { r: 18, s: 17, t: 19, n: 3 },
        { r: 12, s: 11, t: 13, n: 2 },
      ],
      tegangan: { rn: 219, sn: 220, tn: 218, rs: 378, st: 379, tr: 377 },
    },
    bebanMalam: {
      jurusan: [
        { r: 16, s: 15, t: 17, n: 3 },
        { r: 12, s: 12, t: 13, n: 2 },
        { r: 10, s: 9, t: 11, n: 2 },
        { r: 7, s: 6, t: 8, n: 1 },
      ],
      tegangan: { rn: 220, sn: 219, tn: 220, rs: 379, st: 378, tr: 379 },
    },
  },
];

// ============================================================
// 2) PENGUKURAN LIST — DIPAKAI DASHBOARD & LAPORAN (Rekap Pengukuran)
// ============================================================
// Ini data pengukuran versi "ringkas" (satu baris = satu hasil ukur),
// dipakai oleh:
// - dashboard.js  -> tabel "Pengukuran Terbaru" (ambil 5 data teratas)
// - laporan.js    -> sub-tab "Gardu Bermasalah" & "Beban Tertinggi",
//                    serta tombol "Ekspor CSV/Excel"
//
// Diurutkan dari TANGGAL PALING BARU ke PALING LAMA (karena dashboard
// & beberapa bagian cuma ambil beberapa baris teratas / ".slice(0, 5)").
//
// EDIT DI SINI kalau mau nambah histori pengukuran baru -> tinggal
// tambahkan object baru di urutan PALING ATAS array ini.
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
  {
    id: "PGK-000004",
    noGardu: "GD06",
    namaGardu: "KRACAK 03",
    penyulang: "BASOKA",
    tanggal: "2026-08-10",
    waktu: "11:05",
    tegangan: 378,
    arusR: 28,
    arusS: 26,
    arusT: 30,
    bebanKva: 57,
    bebanPersen: 57,
    status: "Normal",
    petugas: "Ahmad Fauzi",
  },
  {
    id: "PGK-000003",
    noGardu: "GD03",
    namaGardu: "KEDUNG BADAK 01",
    penyulang: "ASTER",
    tanggal: "2026-08-09",
    waktu: "20:30",
    tegangan: 376,
    arusR: 34,
    arusS: 32,
    arusT: 36,
    bebanKva: 82,
    bebanPersen: 82,
    status: "Bermasalah",
    petugas: "Budi Santoso",
  },
  {
    id: "PGK-000002",
    noGardu: "GD02",
    namaGardu: "BOGOR BARU 02",
    penyulang: "BREND",
    tanggal: "2026-08-08",
    waktu: "21:00",
    tegangan: 380,
    arusR: 28,
    arusS: 26,
    arusT: 30,
    bebanKva: 47,
    bebanPersen: 47,
    status: "Normal",
    petugas: "Siti Aminah",
  },
  {
    id: "PGK-000001",
    noGardu: "GD01",
    namaGardu: "BOGOR BARU 01",
    penyulang: "GADA",
    tanggal: "2026-08-07",
    waktu: "20:45",
    tegangan: 381,
    arusR: 20,
    arusS: 19,
    arusT: 21,
    bebanKva: 38,
    bebanPersen: 38,
    status: "Normal",
    petugas: "Dedi Kurniawan",
  },
];

// ============================================================
// 3) ACTIVITY LOGS — RIWAYAT AKTIVITAS TERBARU (Dashboard)
// ============================================================
// Dipakai di kartu "Riwayat Aktivitas Terbaru" pada dashboard.js.
// Format "timestamp": "YYYY-MM-DD HH:MM" (bagian jam diambil dengan
// timestamp.split(" ")[1] di dashboard.js, jadi JANGAN ubah formatnya).
//
// EDIT DI SINI: tambahkan log baru di urutan PALING ATAS supaya
// muncul duluan di ".slice(0, 5)".
export let activityLogs = [
  {
    timestamp: "2026-08-14 13:50",
    user: "Ahmad Fauzi",
    detail:
      "Menambahkan data pengukuran beban siang untuk gardu GD03 - KEDUNG BADAK 01.",
  },
  {
    timestamp: "2026-08-13 10:20",
    user: "Budi Santoso",
    detail: "Memperbarui data trafo gardu GD01 - BOGOR BARU 01.",
  },
  {
    timestamp: "2026-08-12 09:45",
    user: "Siti Aminah",
    detail:
      "Menginput pengukuran beban malam untuk gardu GD02 - BOGOR BARU 02.",
  },
  {
    timestamp: "2026-08-11 14:25",
    user: "Dedi Kurniawan",
    detail:
      "Mereset data beban gardu GD05 - KRACAK 02 sebelum pengukuran ulang.",
  },
  {
    timestamp: "2026-08-10 11:10",
    user: "Ahmad Fauzi",
    detail: "Mengekspor laporan rekap pengukuran ke CSV/Excel.",
  },
  {
    timestamp: "2026-08-09 20:35",
    user: "Budi Santoso",
    detail:
      "Menandai gardu GD03 - KEDUNG BADAK 01 berstatus Bermasalah karena overload.",
  },
];

// ============================================================
// 4) DATA PER TAHUN — GRAFIK "Jumlah Pengukuran per Bulan" (Dashboard)
// ============================================================
// Tiap key = tahun (harus cocok dengan <option value="..."> di dropdown
// filter tahun pada dashboard.js). Tiap value = array 7 angka untuk
// bulan Jan s/d Jul (label bulan-nya di-hardcode di initMeasurementChart()
// dashboard.js -> kalau mau nambah bulan Agustus dst, tambah juga
// labelnya di sana).
//
// EDIT DI SINI kalau mau: nambah tahun baru (jangan lupa tambah juga
// <option> tahunnya di dashboard.js), atau ganti angka-angka bulanan.
export let dataPerTahun = {
  2026: [18, 20, 16, 22, 19, 21, 17],
  2025: [15, 17, 14, 18, 16, 19, 15],
  2024: [12, 14, 11, 15, 13, 16, 12],
};

// ============================================================
// 5) PENGUKURAN SIANG LIST — Tab "Pengukuran Beban Siang" (master-gardu.js)
// ============================================================
// Data pengukuran DETAIL (tegangan fasa-fasa, fasa-tanah, tap, tahanan N,
// arus ground, beban per jurusan, NH Fuse) hasil ukur pada jam kerja
// siang. "noGardu" sengaja diformat "KODE - JURUSAN X" (mis. "GD01 -
// JURUSAN 1") supaya bisa "dikenali" otomatis oleh fungsi
// cariGarduInduk() di master-gardu.js (dicocokkan ke field idNama pada
// garduList di atas) untuk perhitungan di tab "ANALISA PERHITUNGAN TRAFO".
//
// EDIT DI SINI: tambahkan data baru di urutan PALING ATAS (dipakai
// dengan .unshift() saat input baru lewat form, jadi urutan terbaru ada
// di atas).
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
  {
    id: "PS-000002",
    noGardu: "GD02 - JURUSAN 1",
    namaGardu: "GD02 - JURUSAN 1",
    penyulang: "BREND",
    tanggal: "2026-08-11",
    jam: "09:30",
    namaPetugas: "Siti Aminah",
    teganganFasaFasa: { rs: 379, rt: 380, st: 381 },
    teganganFasaTanah: { rn: 219, sn: 220, tn: 221 },
    tap: 2,
    tahananN: 1.0,
    arusGround: 0.6,
    bebanJurusan: { r: 45, s: 42, t: 48, n: 6 },
    nhFuse: { r: 100, s: 100, t: 100 },
  },
  {
    id: "PS-000003",
    noGardu: "GD03 - JURUSAN 1",
    namaGardu: "GD03 - JURUSAN 1",
    penyulang: "ASTER",
    tanggal: "2026-08-12",
    jam: "13:00",
    namaPetugas: "Ahmad Fauzi",
    teganganFasaFasa: { rs: 372, rt: 370, st: 368 },
    teganganFasaTanah: { rn: 215, sn: 210, tn: 218 },
    tap: 4,
    tahananN: 1.5,
    arusGround: 1.2,
    bebanJurusan: { r: 40, s: 38, t: 42, n: 6 },
    nhFuse: { r: 63, s: 63, t: 63 },
  },
  {
    id: "PS-000004",
    noGardu: "GD04 - JURUSAN 1",
    namaGardu: "GD04 - JURUSAN 1",
    penyulang: "KANON",
    tanggal: "2026-08-13",
    jam: "10:00",
    namaPetugas: "Dedi Kurniawan",
    teganganFasaFasa: { rs: 0, rt: 0, st: 0 },
    teganganFasaTanah: { rn: 0, sn: 0, tn: 0 },
    tap: 0,
    tahananN: 0,
    arusGround: 0,
    bebanJurusan: { r: 0, s: 0, t: 0, n: 0 },
    nhFuse: { r: 0, s: 0, t: 0 },
  },
  {
    id: "PS-000005",
    noGardu: "GD05 - JURUSAN 1",
    namaGardu: "GD05 - JURUSAN 1",
    penyulang: "MORTIR",
    tanggal: "2026-08-13",
    jam: "11:15",
    namaPetugas: "Budi Santoso",
    teganganFasaFasa: { rs: 381, rt: 382, st: 380 },
    teganganFasaTanah: { rn: 221, sn: 220, tn: 222 },
    tap: 3,
    tahananN: 0.9,
    arusGround: 0.5,
    bebanJurusan: { r: 55, s: 52, t: 58, n: 7 },
    nhFuse: { r: 100, s: 100, t: 100 },
  },
  {
    id: "PS-000006",
    noGardu: "GD06 - JURUSAN 1",
    namaGardu: "GD06 - JURUSAN 1",
    penyulang: "BASOKA",
    tanggal: "2026-08-14",
    jam: "09:50",
    namaPetugas: "Siti Aminah",
    teganganFasaFasa: { rs: 378, rt: 377, st: 379 },
    teganganFasaTanah: { rn: 219, sn: 220, tn: 218 },
    tap: 2,
    tahananN: 1.1,
    arusGround: 0.7,
    bebanJurusan: { r: 28, s: 26, t: 30, n: 5 },
    nhFuse: { r: 63, s: 63, t: 63 },
  },
  {
    id: "PS-000007",
    noGardu: "GD01 - JURUSAN 2",
    namaGardu: "GD01 - JURUSAN 2",
    penyulang: "GADA",
    tanggal: "2026-08-14",
    jam: "09:20",
    namaPetugas: "Ahmad Fauzi",
    teganganFasaFasa: { rs: 380, rt: 379, st: 380 },
    teganganFasaTanah: { rn: 220, sn: 219, tn: 220 },
    tap: 3,
    tahananN: 1.0,
    arusGround: 0.6,
    bebanJurusan: { r: 25, s: 24, t: 26, n: 4 },
    nhFuse: { r: 63, s: 63, t: 50 },
  },
  {
    id: "PS-000008",
    noGardu: "GD03 - JURUSAN 2",
    namaGardu: "GD03 - JURUSAN 2",
    penyulang: "ASTER",
    tanggal: "2026-08-15",
    jam: "13:30",
    namaPetugas: "Dedi Kurniawan",
    teganganFasaFasa: { rs: 371, rt: 369, st: 367 },
    teganganFasaTanah: { rn: 214, sn: 209, tn: 217 },
    tap: 4,
    tahananN: 1.6,
    arusGround: 1.3,
    bebanJurusan: { r: 38, s: 36, t: 40, n: 5 },
    nhFuse: { r: 63, s: 63, t: 63 },
  },
];

// ============================================================
// 6) PENGUKURAN MALAM LIST — Tab "Pengukuran Beban Malam" (master-gardu.js)
// ============================================================
// Sama seperti pengukuranSiangList, bedanya field tegangan pakai nama
// "antarFasa" & "fasaTanah" (bukan "teganganFasaFasa"/"teganganFasaTanah"),
// dan tidak ada field tap/tahananN/arusGround (memang tidak ditampilkan
// di form/tabel Beban Malam pada master-gardu.js).
export let pengukuranMalamList = [
  {
    id: "PM-000001",
    noGardu: "GD01 - JURUSAN 1",
    namaGardu: "GD01 - JURUSAN 1",
    penyulang: "GADA",
    tanggal: "2026-08-10",
    jam: "20:00",
    namaPetugas: "Budi Santoso",
    antarFasa: { rs: 381, rt: 380, st: 380 },
    fasaTanah: { rn: 221, sn: 220, tn: 222 },
    bebanJurusan: { r: 20, s: 19, t: 21, n: 3 },
    nhFuse: { r: 63, s: 63, t: 63 },
  },
  {
    id: "PM-000002",
    noGardu: "GD02 - JURUSAN 1",
    namaGardu: "GD02 - JURUSAN 1",
    penyulang: "BREND",
    tanggal: "2026-08-11",
    jam: "20:30",
    namaPetugas: "Siti Aminah",
    antarFasa: { rs: 380, rt: 379, st: 380 },
    fasaTanah: { rn: 220, sn: 221, tn: 219 },
    bebanJurusan: { r: 28, s: 26, t: 30, n: 4 },
    nhFuse: { r: 100, s: 100, t: 100 },
  },
  {
    id: "PM-000003",
    noGardu: "GD03 - JURUSAN 1",
    namaGardu: "GD03 - JURUSAN 1",
    penyulang: "ASTER",
    tanggal: "2026-08-12",
    jam: "21:00",
    namaPetugas: "Ahmad Fauzi",
    antarFasa: { rs: 376, rt: 375, st: 374 },
    fasaTanah: { rn: 218, sn: 216, tn: 219 },
    bebanJurusan: { r: 34, s: 32, t: 36, n: 5 },
    nhFuse: { r: 63, s: 63, t: 63 },
  },
  {
    id: "PM-000004",
    noGardu: "GD04 - JURUSAN 1",
    namaGardu: "GD04 - JURUSAN 1",
    penyulang: "KANON",
    tanggal: "2026-08-13",
    jam: "20:15",
    namaPetugas: "Dedi Kurniawan",
    antarFasa: { rs: 0, rt: 0, st: 0 },
    fasaTanah: { rn: 0, sn: 0, tn: 0 },
    bebanJurusan: { r: 0, s: 0, t: 0, n: 0 },
    nhFuse: { r: 0, s: 0, t: 0 },
  },
  {
    id: "PM-000005",
    noGardu: "GD05 - JURUSAN 1",
    namaGardu: "GD05 - JURUSAN 1",
    penyulang: "MORTIR",
    tanggal: "2026-08-13",
    jam: "21:30",
    namaPetugas: "Budi Santoso",
    antarFasa: { rs: 380, rt: 381, st: 379 },
    fasaTanah: { rn: 220, sn: 219, tn: 221 },
    bebanJurusan: { r: 33, s: 31, t: 35, n: 4 },
    nhFuse: { r: 100, s: 100, t: 100 },
  },
  {
    id: "PM-000006",
    noGardu: "GD06 - JURUSAN 1",
    namaGardu: "GD06 - JURUSAN 1",
    penyulang: "BASOKA",
    tanggal: "2026-08-14",
    jam: "20:50",
    namaPetugas: "Siti Aminah",
    antarFasa: { rs: 379, rt: 378, st: 379 },
    fasaTanah: { rn: 220, sn: 219, tn: 220 },
    bebanJurusan: { r: 16, s: 15, t: 17, n: 3 },
    nhFuse: { r: 63, s: 63, t: 63 },
  },
  {
    id: "PM-000007",
    noGardu: "GD01 - JURUSAN 2",
    namaGardu: "GD01 - JURUSAN 2",
    penyulang: "GADA",
    tanggal: "2026-08-14",
    jam: "20:10",
    namaPetugas: "Ahmad Fauzi",
    antarFasa: { rs: 381, rt: 380, st: 381 },
    fasaTanah: { rn: 221, sn: 220, tn: 222 },
    bebanJurusan: { r: 16, s: 15, t: 17, n: 3 },
    nhFuse: { r: 63, s: 63, t: 50 },
  },
  {
    id: "PM-000008",
    noGardu: "GD03 - JURUSAN 2",
    namaGardu: "GD03 - JURUSAN 2",
    penyulang: "ASTER",
    tanggal: "2026-08-15",
    jam: "21:15",
    namaPetugas: "Dedi Kurniawan",
    antarFasa: { rs: 375, rt: 374, st: 373 },
    fasaTanah: { rn: 217, sn: 215, tn: 218 },
    bebanJurusan: { r: 30, s: 29, t: 32, n: 4 },
    nhFuse: { r: 63, s: 63, t: 63 },
  },
];
