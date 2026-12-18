const service = require('./notifikasi.service');

async function getAll(req, res) {
  try {
    const data = await service.getAll();
    res.status(200).json({ data });
  } catch (err) {
    res.status(err.statusCode || 500).json({ message: err.message || 'Terjadi kesalahan server' });
  }
}

async function getById(req, res) {
  try {
    const data = await service.getById(req.params.id);
    res.status(200).json({ data });
  } catch (err) {
    res.status(err.statusCode || 500).json({ message: err.message || 'Terjadi kesalahan server' });
  }
}

async function create(req, res) {
  try {
    const data = await service.create(req.body);
    res.status(201).json({ message: 'Berhasil ditambahkan', data });
  } catch (err) {
    res.status(err.statusCode || 500).json({ message: err.message || 'Terjadi kesalahan server' });
  }
}

async function update(req, res) {
  try {
    const data = await service.update(req.params.id, req.body);
    res.status(200).json({ message: 'Berhasil diupdate', data });
  } catch (err) {
    res.status(err.statusCode || 500).json({ message: err.message || 'Terjadi kesalahan server' });
  }
}

async function remove(req, res) {
  try {
    await service.remove(req.params.id);
    res.status(200).json({ message: 'Berhasil dihapus' });
  } catch (err) {
    res.status(err.statusCode || 500).json({ message: err.message || 'Terjadi kesalahan server' });
  }
}

module.exports = { getAll, getById, create, update, remove };
