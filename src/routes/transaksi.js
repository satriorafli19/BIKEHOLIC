const router = require('express').Router();
const controller = require('../controllers/transaksiController');
const { permission } = require('../middlewares/permission');

router.get('/pembelian', permission('pembelian.view'), controller.pembelianIndex);
router.get('/pembelian/create', permission('pembelian.create'), controller.pembelianCreate);
router.post('/pembelian', permission('pembelian.create'), controller.pembelianStore);
router.get('/pembelian/:id/edit', permission('pembelian.update'), controller.pembelianEdit);
router.post('/pembelian/:id/update', permission('pembelian.update'), controller.pembelianUpdate);
router.post('/pembelian/:id/cancel', permission('pembelian.delete'), controller.pembelianCancel);

router.get('/penjualan', permission('penjualan.view'), controller.penjualanIndex);
router.get('/penjualan/create', permission('penjualan.create'), controller.penjualanCreate);
router.post('/penjualan', permission('penjualan.create'), controller.penjualanStore);
router.get('/penjualan/:id/edit', permission('penjualan.update'), controller.penjualanEdit);
router.post('/penjualan/:id/update', permission('penjualan.update'), controller.penjualanUpdate);
router.post('/penjualan/:id/cancel', permission('penjualan.delete'), controller.penjualanCancel);

router.get('/angsuran', permission('angsuran.view'), controller.angsuranIndex);
router.get('/angsuran/create', permission('angsuran.create'), controller.angsuranCreate);
router.post('/angsuran', permission('angsuran.create'), controller.angsuranStore);
router.get('/angsuran/:id/edit', permission('angsuran.update'), controller.angsuranEdit);
router.post('/angsuran/:id/update', permission('angsuran.update'), controller.angsuranUpdate);
router.post('/angsuran/:id/delete', permission('angsuran.delete'), controller.angsuranDestroy);
router.post('/angsuran/:id/paid', permission('angsuran.update'), controller.angsuranPaid);

module.exports = router;
