const service = require('./audit.service');

async function getAll(req, res) {
  try {
    const data = await service.getAll();
    res.status(200).json({ data });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Terjadi kesalahan server' });
  }
}

module.exports = { getAll };
