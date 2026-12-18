const {
  loginUser,
  getUserById,
  updateProfile: updateProfileService,
  changePassword,
  createUser,
  getAllUsers,
  deleteUser,
} = require("./auth.service");

async function login(req, res, next) {
  try {
    const { username, password } = req.body;
    const result = await loginUser(username, password);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

async function me(req, res, next) {
  try {
    const user = await getUserById(req.user.id);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

// BARU (Fase 7) - update profil user yang lagi login (nama, email, no_telepon, nip, jabatan)
async function updateProfile(req, res, next) {
  try {
    const { nama, email, no_telepon, nip, jabatan } = req.body;
    const user = await updateProfileService(req.user.id, {
      nama,
      email,
      no_telepon,
      nip,
      jabatan,
    });
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

async function updatePassword(req, res, next) {
  try {
    const { oldPassword, newPassword } = req.body;
    const result = await changePassword(req.user.id, oldPassword, newPassword);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

// Admin bikin user baru (Budi, Aura, dll)
async function addUser(req, res, next) {
  try {
    const { username, password, nama, role } = req.body;
    const user = await createUser(username, password, nama, role);
    res.status(201).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

// Admin lihat daftar semua user
async function listUsers(req, res, next) {
  try {
    const users = await getAllUsers();
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
}

// Admin hapus user
async function removeUser(req, res, next) {
  try {
    const result = await deleteUser(req.params.id);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  login,
  me,
  updateProfile,
  updatePassword,
  addUser,
  listUsers,
  removeUser,
};
