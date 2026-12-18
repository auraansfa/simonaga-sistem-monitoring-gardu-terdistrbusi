const service = require('./laporan.service');

async function getLaporanGardu(req, res) {
  try {
    const data = await service.generateLaporanGardu();
    res.status(200).json({ message: "Data laporan gardu", data });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Terjadi kesalahan server' });
  }
}

module.exports = { getLaporanGardu };
