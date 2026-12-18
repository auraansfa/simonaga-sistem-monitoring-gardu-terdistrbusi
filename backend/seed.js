// ============================================================
// seed.js — Script import data.mjs ke database lewat Prisma
// ============================================================
// CARA PAKAI:
// 1. Taruh file ini di folder Backend (sejajar dengan index.js)
// 2. Pastikan data.mjs juga ada di folder yang sama (data.js yang
//    sudah diganti namanya jadi data.mjs)
// 3. Jalankan: node seed.js
// ============================================================

const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// Helper: ubah "HH:MM" jadi objek Date (Prisma butuh Date utuh untuk kolom Time)
function toTime(hhmm) {
  if (!hhmm) return null;
  return new Date(`1970-01-01T${hhmm}:00Z`);
}

// Helper: ubah "YYYY-MM-DD" jadi Date, atau null kalau kosong
function toDate(str) {
  if (!str) return null;
  return new Date(str);
}

// Helper: ambil kode gardu dari "GD01 - JURUSAN 1" -> "GD01"
function ambilKodeGardu(noGardu) {
  return noGardu.split(" - ")[0].trim();
}

async function main() {
  console.log("Membaca data.mjs ...");
  const {
    garduList,
    pengukuranList,
    activityLogs,
    dataPerTahun,
    pengukuranSiangList,
    pengukuranMalamList,
  } = await import("./data.mjs");

  const garduIdMap = {}; // { "GD01": <id bigint dari database> }

  // ----------------------------------------------------------
  // 1) Import tabel GARDU + beban jurusan + beban tegangan
  // ----------------------------------------------------------
  console.log(`Import ${garduList.length} data gardu ...`);
  for (const g of garduList) {
    const created = await prisma.gardu.upsert({
      where: { kode_gardu: g.noGardu },
      update: {},
      create: {
        kode_gardu: g.noGardu,
        nama_gardu: g.namaGardu,
        ulp: g.ulp,
        penyulang: g.penyulang,
        wilayah_rayon: g.wilayahRayon,
        konstruksi: g.konstruksi,
        gardu_induk_trafo: g.garduIndukTrafo,
        latitude: g.latitude ? parseFloat(g.latitude) : null,
        longitude: g.longitude ? parseFloat(g.longitude) : null,
        google_maps_link: g.googleMapsLink,
        merek_trafo: g.merkTrafo,
        no_seri_trafo: g.noSeriTrafo,
        tipe_trafo: g.tipeTrafo,
        tahun_pembuatan: g.tahun,
        kapasitas_kva: g.kapasitasKva,
        inom: g.inom ? parseFloat(g.inom) : null,
        inominal_trfo: g.inominalTrfo,
        batas_overload_pct: g.batasOverload,
        status_trafo: g.statusTrafo,
        jumlah_jurusan: g.jumlahJurusan,
        alamat: g.lokasi,
        tanggal_pasang: toDate(g.tanggalPasang),
        tanggal_ukur_siang: toDate(g.tanggalUkurSiang),
        tanggal_ukur_malam: toDate(g.tanggalUkurMalam),
        catatan: g.catatan,
        status_operasional: g.status,
      },
    });
    garduIdMap[g.noGardu] = created.id;

    // --- Beban jurusan (siang) ---
    for (let i = 0; i < g.bebanSiang.jurusan.length; i++) {
      const j = g.bebanSiang.jurusan[i];
      await prisma.gardu_beban_jurusan.upsert({
        where: {
          gardu_id_periode_jurusan_ke: {
            gardu_id: created.id,
            periode: "siang",
            jurusan_ke: i + 1,
          },
        },
        update: {},
        create: {
          gardu_id: created.id,
          periode: "siang",
          jurusan_ke: i + 1,
          arus_r: j.r,
          arus_s: j.s,
          arus_t: j.t,
          arus_n: j.n,
        },
      });
    }

    // --- Beban jurusan (malam) ---
    for (let i = 0; i < g.bebanMalam.jurusan.length; i++) {
      const j = g.bebanMalam.jurusan[i];
      await prisma.gardu_beban_jurusan.upsert({
        where: {
          gardu_id_periode_jurusan_ke: {
            gardu_id: created.id,
            periode: "malam",
            jurusan_ke: i + 1,
          },
        },
        update: {},
        create: {
          gardu_id: created.id,
          periode: "malam",
          jurusan_ke: i + 1,
          arus_r: j.r,
          arus_s: j.s,
          arus_t: j.t,
          arus_n: j.n,
        },
      });
    }

    // --- Beban tegangan (siang) ---
    const ts = g.bebanSiang.tegangan;
    await prisma.gardu_beban_tegangan.upsert({
      where: { gardu_id_periode: { gardu_id: created.id, periode: "siang" } },
      update: {},
      create: {
        gardu_id: created.id,
        periode: "siang",
        rn: ts.rn,
        rs: ts.rs,
        sn: ts.sn,
        st: ts.st,
        tn: ts.tn,
        tr: ts.tr,
      },
    });

    // --- Beban tegangan (malam) ---
    const tm = g.bebanMalam.tegangan;
    await prisma.gardu_beban_tegangan.upsert({
      where: { gardu_id_periode: { gardu_id: created.id, periode: "malam" } },
      update: {},
      create: {
        gardu_id: created.id,
        periode: "malam",
        rn: tm.rn,
        rs: tm.rs,
        sn: tm.sn,
        st: tm.st,
        tn: tm.tn,
        tr: tm.tr,
      },
    });
  }

  // ----------------------------------------------------------
  // 2) Import tabel PENGUKURAN (ringkas, dashboard/laporan)
  // ----------------------------------------------------------
  console.log(`Import ${pengukuranList.length} data pengukuran ...`);
  for (const p of pengukuranList) {
    await prisma.pengukuran.create({
      data: {
        gardu_id: garduIdMap[p.noGardu] || null,
        no_gardu: p.noGardu,
        nama_gardu: p.namaGardu,
        penyulang: p.penyulang,
        tanggal: toDate(p.tanggal),
        waktu: toTime(p.waktu),
        tegangan: p.tegangan,
        arus_r: p.arusR,
        arus_s: p.arusS,
        arus_t: p.arusT,
        beban_kva: p.bebanKva,
        beban_persen: p.bebanPersen,
        status: p.status,
        petugas: p.petugas,
      },
    });
  }

  // ----------------------------------------------------------
  // 3) Import tabel PENGUKURAN_SIANG (detail per jurusan)
  // ----------------------------------------------------------
  console.log(`Import ${pengukuranSiangList.length} data pengukuran siang ...`);
  for (const p of pengukuranSiangList) {
    const kode = ambilKodeGardu(p.noGardu);
    await prisma.pengukuran_siang.create({
      data: {
        gardu_id: garduIdMap[kode] || null,
        no_gardu: p.noGardu,
        tanggal: toDate(p.tanggal),
        jam: toTime(p.jam),
        nama_petugas: p.namaPetugas,
        tegangan_ff_rs: p.teganganFasaFasa.rs,
        tegangan_ff_rt: p.teganganFasaFasa.rt,
        tegangan_ff_st: p.teganganFasaFasa.st,
        tegangan_ft_rn: p.teganganFasaTanah.rn,
        tegangan_ft_sn: p.teganganFasaTanah.sn,
        tegangan_ft_tn: p.teganganFasaTanah.tn,
        tap: p.tap,
        tahanan_n: p.tahananN,
        arus_ground: p.arusGround,
        beban_r: p.bebanJurusan.r,
        beban_s: p.bebanJurusan.s,
        beban_t: p.bebanJurusan.t,
        beban_n: p.bebanJurusan.n,
        nh_fuse_r: p.nhFuse.r,
        nh_fuse_s: p.nhFuse.s,
        nh_fuse_t: p.nhFuse.t,
      },
    });
  }

  // ----------------------------------------------------------
  // 4) Import tabel PENGUKURAN_MALAM (detail per jurusan)
  // ----------------------------------------------------------
  console.log(`Import ${pengukuranMalamList.length} data pengukuran malam ...`);
  for (const p of pengukuranMalamList) {
    const kode = ambilKodeGardu(p.noGardu);
    await prisma.pengukuran_malam.create({
      data: {
        gardu_id: garduIdMap[kode] || null,
        no_gardu: p.noGardu,
        tanggal: toDate(p.tanggal),
        jam: toTime(p.jam),
        nama_petugas: p.namaPetugas,
        antar_fasa_rs: p.antarFasa.rs,
        antar_fasa_rt: p.antarFasa.rt,
        antar_fasa_st: p.antarFasa.st,
        fasa_tanah_rn: p.fasaTanah.rn,
        fasa_tanah_sn: p.fasaTanah.sn,
        fasa_tanah_tn: p.fasaTanah.tn,
        beban_r: p.bebanJurusan.r,
        beban_s: p.bebanJurusan.s,
        beban_t: p.bebanJurusan.t,
        beban_n: p.bebanJurusan.n,
        nh_fuse_r: p.nhFuse.r,
        nh_fuse_s: p.nhFuse.s,
        nh_fuse_t: p.nhFuse.t,
      },
    });
  }

  // ----------------------------------------------------------
  // 5) Import ACTIVITY_LOG
  // ----------------------------------------------------------
  console.log(`Import ${activityLogs.length} data activity log ...`);
  for (const a of activityLogs) {
    await prisma.activity_log.create({
      data: {
        user_name: a.user,
        detail: a.detail,
        created_at: new Date(a.timestamp.replace(" ", "T") + ":00Z"),
      },
    });
  }

  // ----------------------------------------------------------
  // 6) Import PENGUKURAN_BULANAN (dari dataPerTahun, untuk grafik)
  // ----------------------------------------------------------
  console.log("Import data pengukuran bulanan (grafik per tahun) ...");
  for (const [tahun, arr] of Object.entries(dataPerTahun)) {
    for (let i = 0; i < arr.length; i++) {
      await prisma.pengukuran_bulanan.upsert({
        where: { tahun_bulan: { tahun: parseInt(tahun), bulan: i + 1 } },
        update: { jumlah_pengukuran: arr[i] },
        create: {
          tahun: parseInt(tahun),
          bulan: i + 1,
          jumlah_pengukuran: arr[i],
        },
      });
    }
  }

  console.log("✅ Seed selesai! Semua data berhasil dimasukkan ke database.");
}

main()
  .catch((e) => {
    console.error("❌ Terjadi error saat seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
