const prisma = require("../config/prisma");

/**
 * Catat satu aktivitas ke tabel activity_log.
 * Dipanggil setelah operasi create/update/delete berhasil.
 *
 * @param {object} req - request Express (butuh req.user dari middleware authenticate)
 * @param {string} aksi - "TAMBAH" | "UBAH" | "HAPUS"
 * @param {string} modul - nama modul, mis. "Gardu", "Pengukuran Siang"
 * @param {string} detail - deskripsi singkat, mis. "Menambahkan gardu GD-BLG-045"
 */
async function logActivity(req, aksi, modul, detail) {
  try {
    const userName = req.user?.username || "Sistem";
    await prisma.activity_log.create({
      data: {
        user_name: userName,
        aksi,
        modul,
        detail,
      },
    });
  } catch (err) {
    // Logging gagal TIDAK BOLEH bikin operasi utama ikut gagal.
    // Cukup catat di terminal server, jangan lempar error ke user.
    console.error("Gagal mencatat activity log:", err.message);
  }
}

module.exports = { logActivity };
