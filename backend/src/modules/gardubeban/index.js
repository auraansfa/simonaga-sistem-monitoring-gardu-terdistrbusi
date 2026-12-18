const express = require("express");
const { PrismaClient } = require("@prisma/client");
const { authenticate, authorize } = require("../../middleware/auth.middleware");
const { logActivity } = require("../../utils/activityLogger");

const router = express.Router();
const prisma = new PrismaClient();

const PERIODE = ["siang", "malam"];

function jurusanKosong() {
  return Array.from({ length: 6 }, () => ({ r: 0, s: 0, t: 0, n: 0 }));
}
function teganganKosong() {
  return { rn: 0, rs: 0, sn: 0, st: 0, tn: 0, tr: 0 };
}

async function ambilBebanPeriode(garduId, periode) {
  const jurusanRows = await prisma.gardu_beban_jurusan.findMany({
    where: { gardu_id: BigInt(garduId), periode },
    orderBy: { jurusan_ke: "asc" },
  });
  const teganganRow = await prisma.gardu_beban_tegangan.findUnique({
    where: { gardu_id_periode: { gardu_id: BigInt(garduId), periode } },
  });

  const jurusan = jurusanKosong();
  jurusanRows.forEach((row) => {
    const idx = row.jurusan_ke - 1;
    if (idx >= 0 && idx < 6) {
      jurusan[idx] = {
        r: row.arus_r !== null ? Number(row.arus_r) : 0,
        s: row.arus_s !== null ? Number(row.arus_s) : 0,
        t: row.arus_t !== null ? Number(row.arus_t) : 0,
        n: row.arus_n !== null ? Number(row.arus_n) : 0,
      };
    }
  });

  const tegangan = teganganRow
    ? {
        rn: Number(teganganRow.rn) || 0,
        rs: Number(teganganRow.rs) || 0,
        sn: Number(teganganRow.sn) || 0,
        st: Number(teganganRow.st) || 0,
        tn: Number(teganganRow.tn) || 0,
        tr: Number(teganganRow.tr) || 0,
      }
    : teganganKosong();

  return { jurusan, tegangan };
}

// Lihat data beban gardu (siang & malam) - semua orang boleh, sama seperti pengukuran-malam
router.get("/:garduId", async (req, res) => {
  try {
    const { garduId } = req.params;
    const [siang, malam] = await Promise.all([
      ambilBebanPeriode(garduId, "siang"),
      ambilBebanPeriode(garduId, "malam"),
    ]);
    res.json({ data: { siang, malam } });
  } catch (err) {
    res.status(500).json({
      pesan: "Gagal mengambil data beban gardu",
      error: err.message,
    });
  }
});

// Simpan data beban gardu (siang atau malam) - PETUGAS, SUPERVISOR, ADMIN boleh, sama seperti pengukuran-malam
router.put(
  "/:garduId/:periode",
  authenticate,
  authorize("PETUGAS", "SUPERVISOR", "ADMIN"),
  async (req, res) => {
    try {
      const { garduId, periode } = req.params;
      if (!PERIODE.includes(periode)) {
        return res
          .status(400)
          .json({ pesan: "Periode harus 'siang' atau 'malam'" });
      }
      const { jurusan, tegangan } = req.body;

      const ops = jurusan.map((j, i) =>
        prisma.gardu_beban_jurusan.upsert({
          where: {
            gardu_id_periode_jurusan_ke: {
              gardu_id: BigInt(garduId),
              periode,
              jurusan_ke: i + 1,
            },
          },
          update: { arus_r: j.r, arus_s: j.s, arus_t: j.t, arus_n: j.n },
          create: {
            gardu_id: BigInt(garduId),
            periode,
            jurusan_ke: i + 1,
            arus_r: j.r,
            arus_s: j.s,
            arus_t: j.t,
            arus_n: j.n,
          },
        }),
      );
      ops.push(
        prisma.gardu_beban_tegangan.upsert({
          where: { gardu_id_periode: { gardu_id: BigInt(garduId), periode } },
          update: tegangan,
          create: { gardu_id: BigInt(garduId), periode, ...tegangan },
        }),
      );
      await prisma.$transaction(ops);

      await logActivity(
        req,
        "UBAH",
        "Beban Gardu",
        `Mengubah beban ${periode} untuk gardu id ${garduId}`,
      );

      const data = await ambilBebanPeriode(garduId, periode);
      res.json({ data });
    } catch (err) {
      res.status(500).json({
        pesan: "Gagal menyimpan data beban gardu",
        error: err.message,
      });
    }
  },
);

module.exports = router;
