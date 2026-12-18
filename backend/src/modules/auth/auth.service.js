const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");
const ApiError = require("../../utils/ApiError");

const prisma = new PrismaClient();

const VALID_ROLES = ["ADMIN", "SUPERVISOR", "PETUGAS"];

// Field profile yang boleh ditampilkan/dikembalikan ke frontend (jangan pernah kirim password_hash)
const PROFILE_SELECT = {
  id: true,
  username: true,
  nama: true,
  email: true,
  no_telepon: true,
  nip: true,
  jabatan: true,
  role: true,
};

async function loginUser(username, password) {
  if (!username || !password) {
    throw new ApiError(400, "Username dan password wajib diisi");
  }

  const user = await prisma.user.findUnique({ where: { username } });

  if (!user) {
    throw new ApiError(401, "Username atau password salah");
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);

  if (!isMatch) {
    throw new ApiError(401, "Username atau password salah");
  }

  const payload = {
    id: user.id.toString(),
    username: user.username,
    role: user.role,
  };

  const token = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: "8h",
  });

  return { token, user: payload };
}

async function getUserById(id) {
  const user = await prisma.user.findUnique({
    where: { id: BigInt(id) },
    select: PROFILE_SELECT,
  });

  if (!user) {
    throw new ApiError(404, "User tidak ditemukan");
  }

  return user;
}

// BARU (Fase 7) - user update profil dia sendiri: nama, email, no_telepon, nip, jabatan
async function updateProfile(
  userId,
  { nama, email, no_telepon, nip, jabatan },
) {
  const user = await prisma.user.findUnique({ where: { id: BigInt(userId) } });

  if (!user) {
    throw new ApiError(404, "User tidak ditemukan");
  }

  const updated = await prisma.user.update({
    where: { id: BigInt(userId) },
    data: {
      // pakai `?? user.field` biar kalau frontend gak kirim field tertentu, nilai lama gak ketimpa jadi null
      nama: nama !== undefined ? nama : user.nama,
      email: email !== undefined ? email : user.email,
      no_telepon: no_telepon !== undefined ? no_telepon : user.no_telepon,
      nip: nip !== undefined ? nip : user.nip,
      jabatan: jabatan !== undefined ? jabatan : user.jabatan,
    },
    select: PROFILE_SELECT,
  });

  return updated;
}

async function changePassword(userId, oldPassword, newPassword) {
  if (!oldPassword || !newPassword) {
    throw new ApiError(400, "Password lama dan password baru wajib diisi");
  }

  if (newPassword.length < 6) {
    throw new ApiError(400, "Password baru minimal 6 karakter");
  }

  const user = await prisma.user.findUnique({ where: { id: BigInt(userId) } });

  if (!user) {
    throw new ApiError(404, "User tidak ditemukan");
  }

  const isMatch = await bcrypt.compare(oldPassword, user.password_hash);

  if (!isMatch) {
    throw new ApiError(401, "Password lama salah");
  }

  const newHash = await bcrypt.hash(newPassword, 10);

  await prisma.user.update({
    where: { id: BigInt(userId) },
    data: { password_hash: newHash },
  });

  return { message: "Password berhasil diubah" };
}

// Hanya dipanggil oleh ADMIN - bikin user baru (Budi, Aura, dll)
async function createUser(username, password, nama, role) {
  if (!username || !password || !role) {
    throw new ApiError(400, "Username, password, dan role wajib diisi");
  }

  if (password.length < 6) {
    throw new ApiError(400, "Password minimal 6 karakter");
  }

  if (!VALID_ROLES.includes(role)) {
    throw new ApiError(
      400,
      `Role harus salah satu dari: ${VALID_ROLES.join(", ")}`,
    );
  }

  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    throw new ApiError(409, `Username '${username}' sudah dipakai`);
  }

  const password_hash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: { username, password_hash, nama, role },
    select: { id: true, username: true, nama: true, role: true },
  });

  return user;
}

// Hanya dipanggil oleh ADMIN - lihat semua user yang ada
async function getAllUsers() {
  return prisma.user.findMany({
    select: {
      id: true,
      username: true,
      nama: true,
      role: true,
      created_at: true,
    },
    orderBy: { created_at: "asc" },
  });
}

// Hanya dipanggil oleh ADMIN - hapus user
async function deleteUser(id) {
  const user = await prisma.user.findUnique({ where: { id: BigInt(id) } });
  if (!user) {
    throw new ApiError(404, "User tidak ditemukan");
  }
  await prisma.user.delete({ where: { id: BigInt(id) } });
  return { message: "User berhasil dihapus" };
}

module.exports = {
  loginUser,
  getUserById,
  updateProfile,
  changePassword,
  createUser,
  getAllUsers,
  deleteUser,
};
