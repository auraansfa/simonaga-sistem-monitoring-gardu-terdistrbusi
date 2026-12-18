const express = require("express");
const { PrismaClient } = require("@prisma/client");
const { authenticate, authorize } = require("../../middleware/auth.middleware");
const { logActivity } = require("../../utils/activityLogger");

const router = express.Router();
const prisma = new PrismaClient();

const toTime = (jam) => (jam ? new Date(`1970-01-01T${jam}:00`) : undefined);
const toDate = (tgl) => (tgl ? new Date(tgl) : undefined);

// Lihat data - semua orang boleh
router.get("/", async (req, res) => {
  try {
    const data = await prisma.pengukuran_siang.findMany({
      orderBy: [{ tanggal: "desc" }, { id: "desc" }],
    });
    res.json({ data });
  } catch (err) {
    res.status(500).json({
      pesan: "Gagal mengambil data pengukuran siang",
      error: err.message,
    });
  }
});

// Tambah data - PETUGAS, SUPERVISOR, ADMIN boleh input pengukuran
router.post(
  "/",
  authenticate,
  authorize("PETUGAS", "SUPERVISOR", "ADMIN"),
  async (req, res) => {
    try {
      const b = req.body;
      const created = await prisma.pengukuran_siang.create({
        data: {
          gardu_id: b.garduId ? BigInt(b.garduId) : undefined,
          no_gardu: b.noGardu,
          tanggal: toDate(b.tanggal),
          jam: toTime(b.jam),
          nama_petugas: b.namaPetugas,
          tegangan_ff_rs: b.teganganFasaFasa?.rs,
          tegangan_ff_rt: b.teganganFasaFasa?.rt,
          tegangan_ff_st: b.teganganFasaFasa?.st,
          tegangan_ft_rn: b.teganganFasaTanah?.rn,
          tegangan_ft_sn: b.teganganFasaTanah?.sn,
          tegangan_ft_tn: b.teganganFasaTanah?.tn,
          tap: b.tap,
          tahanan_n: b.tahananN,
          arus_ground: b.arusGround,
          beban_r: b.bebanJurusan?.r,
          beban_s: b.bebanJurusan?.s,
          beban_t: b.bebanJurusan?.t,
          beban_n: b.bebanJurusan?.n,
          nh_fuse_r: b.nhFuse?.r,
          nh_fuse_s: b.nhFuse?.s,
          nh_fuse_t: b.nhFuse?.t,
        },
      });
      await logActivity(
        req,
        "TAMBAH",
        "Pengukuran Siang",
        `Menambahkan pengukuran siang untuk ${b.noGardu}`,
      );
      res.status(201).json({ data: created });
    } catch (err) {
      res.status(500).json({
        pesan: "Gagal menambah data pengukuran siang",
        error: err.message,
      });
    }
  },
);

// Edit data - PETUGAS, SUPERVISOR, ADMIN boleh
router.put(
  "/:id",
  authenticate,
  authorize("PETUGAS", "SUPERVISOR", "ADMIN"),
  async (req, res) => {
    try {
      const b = req.body;
      const updated = await prisma.pengukuran_siang.update({
        where: { id: BigInt(req.params.id) },
        data: {
          no_gardu: b.noGardu,
          tanggal: toDate(b.tanggal),
          jam: toTime(b.jam),
          nama_petugas: b.namaPetugas,
          tegangan_ff_rs: b.teganganFasaFasa?.rs,
          tegangan_ff_rt: b.teganganFasaFasa?.rt,
          tegangan_ff_st: b.teganganFasaFasa?.st,
          tegangan_ft_rn: b.teganganFasaTanah?.rn,
          tegangan_ft_sn: b.teganganFasaTanah?.sn,
          tegangan_ft_tn: b.teganganFasaTanah?.tn,
          tap: b.tap,
          tahanan_n: b.tahananN,
          arus_ground: b.arusGround,
          beban_r: b.bebanJurusan?.r,
          beban_s: b.bebanJurusan?.s,
          beban_t: b.bebanJurusan?.t,
          beban_n: b.bebanJurusan?.n,
          nh_fuse_r: b.nhFuse?.r,
          nh_fuse_s: b.nhFuse?.s,
          nh_fuse_t: b.nhFuse?.t,
        },
      });
      await logActivity(
        req,
        "UBAH",
        "Pengukuran Siang",
        `Mengubah pengukuran siang untuk ${b.noGardu}`,
      );
      res.json({ data: updated });
    } catch (err) {
      res.status(500).json({
        pesan: "Gagal update data pengukuran siang",
        error: err.message,
      });
    }
  },
);

// Hapus data - sesuai aturan tabel role: hapus hanya SUPERVISOR & ADMIN
router.delete(
  "/:id",
  authenticate,
  authorize("SUPERVISOR", "ADMIN"),
  async (req, res) => {
    try {
      const deleted = await prisma.pengukuran_siang.delete({
        where: { id: BigInt(req.params.id) },
      });
      await logActivity(
        req,
        "HAPUS",
        "Pengukuran Siang",
        `Menghapus pengukuran siang untuk ${deleted.no_gardu}`,
      );
      res.json({ pesan: "Data pengukuran siang berhasil dihapus" });
    } catch (err) {
      res
        .status(500)
        .json({
          pesan: "Gagal hapus data pengukuran siang",
          error: err.message,
        });
    }
  },
);

module.exports = router;
