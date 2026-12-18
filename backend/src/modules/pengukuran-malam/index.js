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
    const data = await prisma.pengukuran_malam.findMany({
      orderBy: [{ tanggal: "desc" }, { id: "desc" }],
    });
    res.json({ data });
  } catch (err) {
    res.status(500).json({
      pesan: "Gagal mengambil data pengukuran malam",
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
      const created = await prisma.pengukuran_malam.create({
        data: {
          gardu_id: b.garduId ? BigInt(b.garduId) : undefined,
          no_gardu: b.noGardu,
          tanggal: toDate(b.tanggal),
          jam: toTime(b.jam),
          nama_petugas: b.namaPetugas,
          alamat_gardu: b.alamatGardu,
          antar_fasa_rs: b.antarFasa?.rs,
          antar_fasa_rt: b.antarFasa?.rt,
          antar_fasa_st: b.antarFasa?.st,
          fasa_tanah_rn: b.fasaTanah?.rn,
          fasa_tanah_sn: b.fasaTanah?.sn,
          fasa_tanah_tn: b.fasaTanah?.tn,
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
        "Pengukuran Malam",
        `Menambahkan pengukuran malam untuk ${b.noGardu}`,
      );
      res.status(201).json({ data: created });
    } catch (err) {
      res.status(500).json({
        pesan: "Gagal menambah data pengukuran malam",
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
      const updated = await prisma.pengukuran_malam.update({
        where: { id: BigInt(req.params.id) },
        data: {
          no_gardu: b.noGardu,
          tanggal: toDate(b.tanggal),
          jam: toTime(b.jam),
          nama_petugas: b.namaPetugas,
          alamat_gardu: b.alamatGardu,
          antar_fasa_rs: b.antarFasa?.rs,
          antar_fasa_rt: b.antarFasa?.rt,
          antar_fasa_st: b.antarFasa?.st,
          fasa_tanah_rn: b.fasaTanah?.rn,
          fasa_tanah_sn: b.fasaTanah?.sn,
          fasa_tanah_tn: b.fasaTanah?.tn,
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
        "Pengukuran Malam",
        `Mengubah pengukuran malam untuk ${b.noGardu}`,
      );
      res.json({ data: updated });
    } catch (err) {
      res.status(500).json({
        pesan: "Gagal update data pengukuran malam",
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
      const deleted = await prisma.pengukuran_malam.delete({
        where: { id: BigInt(req.params.id) },
      });
      await logActivity(
        req,
        "HAPUS",
        "Pengukuran Malam",
        `Menghapus pengukuran malam untuk ${deleted.no_gardu}`,
      );
      res.json({ pesan: "Data pengukuran malam berhasil dihapus" });
    } catch (err) {
      res.status(500).json({
        pesan: "Gagal hapus data pengukuran malam",
        error: err.message,
      });
    }
  },
);

module.exports = router;
