const service = require('./dashboard.service');

async function getSummary(req, res) {
  try {
    const data = await service.getSummary();
    res.status(200).json({ data });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Terjadi kesalahan server' });
  }
}

module.exports = { getSummary };
