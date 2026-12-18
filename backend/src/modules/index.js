const express = require("express");
const cors = require("cors");
const { PrismaClient } = require("@prisma/client");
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

// Pasang ke endpoint API
app.use("/api/auth", authRouter);
app.use("/api/gardu", garduRouter);
app.use("/api/pengukuran", pengukuranRouter);
app.use("/api/trafo", trafoRouter);
app.use("/api/user", userRouter);
app.use("/api/kubikel", kubikelRouter);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running di http://localhost:${PORT}`);
});
