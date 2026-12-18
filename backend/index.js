require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { PrismaClient } = require("@prisma/client");
const errorHandler = require("./src/middleware/errorHandler");

const app = express();
const prisma = new PrismaClient();

BigInt.prototype.toJSON = function () {
  return this.toString();
};

app.use(cors());
app.use(express.json());

// Import modul yang sudah ada foldernya
const authRouter = require("./src/modules/auth");
const garduRouter = require("./src/modules/gardu");
const pengukuranRouter = require("./src/modules/pengukuran");
const trafoRouter = require("./src/modules/trafo");
const userRouter = require("./src/modules/user");
const kubikelRouter = require("./src/modules/kubikel");
const rekapSemesterRouter = require("./src/modules/rekapSemester");
const garduRekapRouter = require("./src/modules/garduRekap");
const trafoRekapRouter = require("./src/modules/trafoRekap");
const garduLwlRekapRouter = require("./src/modules/garduLwlRekap");
const rekapLaporanGabunganRouter = require("./src/modules/rekapLaporanGabungan");
const pengukuranSiangRouter = require("./src/modules/pengukuran-siang");
const pengukuranMalamRouter = require("./src/modules/pengukuran-malam");
const gardubebanRouter = require("./src/modules/gardubeban");
const activityLogRouter = require("./src/modules/activity-log");

// Pasang ke endpoint API
app.use("/api/auth", authRouter);
app.use("/api/gardu", garduRouter);
app.use("/api/pengukuran", pengukuranRouter);
app.use("/api/trafo", trafoRouter);
app.use("/api/user", userRouter);
app.use("/api/kubikel", kubikelRouter);
app.use("/api/rekap-semester", rekapSemesterRouter);
app.use("/api/gardu-rekap", garduRekapRouter);
app.use("/api/trafo-rekap", trafoRekapRouter);
app.use("/api/gardu-lwl-rekap", garduLwlRekapRouter);
app.use("/api/rekap-laporan-gabungan", rekapLaporanGabunganRouter);
app.use("/api/pengukuran-siang", pengukuranSiangRouter);
app.use("/api/pengukuran-malam", pengukuranMalamRouter);
app.use("/api/beban-gardu", gardubebanRouter);
app.use("/api/activity-log", activityLogRouter);
console.log(
  "activity-log router jumlah route:",
  activityLogRouter.stack.length,
);

app.get("/api/test123", (req, res) => {
  res.json({ ok: true, pesan: "server yang benar sudah jalan" });
});

// WAJIB PALING BAWAH, setelah semua route
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running di http://localhost:${PORT}`);
});
