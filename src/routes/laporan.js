const router = require('express').Router();
const controller = require('../controllers/laporanController');
const { permission } = require('../middlewares/permission');

router.get('/laporan', permission('laporan.view'), (_req, res) => res.redirect('/laporan/penjualan'));

for (const jenis of ['penjualan', 'stok', 'angsuran']) {
  router.get(`/laporan/${jenis}`, permission('laporan.view'), controller[jenis].show);
  router.get(`/laporan/${jenis}/export`, permission('laporan.export'), controller[jenis].exportCsv);
}

module.exports = router;
