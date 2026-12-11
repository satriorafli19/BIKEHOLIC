const router = require('express').Router();
const controller = require('../controllers/pembayaranController');
const { permission } = require('../middlewares/permission');

router.get('/pembayaran', permission('pembayaran.view'), controller.pembayaranIndex);
router.post('/pembayaran/qr', permission('pembayaran.create'), controller.pembayaranStore);
router.get('/pembayaran/transaksi/:modul/:id', permission('pembayaran.view'), controller.pembayaranTerkait);
router.post('/pembayaran/webhook/qris', controller.pembayaranWebhook);
router.post('/pembayaran/webhook/midtrans', controller.pembayaranWebhook);
router.get('/pembayaran/:id', permission('pembayaran.view'), controller.pembayaranShow);
router.post('/pembayaran/:id/confirm', permission('pembayaran.confirm'), controller.pembayaranConfirm);
router.post('/pembayaran/:id/sync', permission('pembayaran.confirm'), controller.pembayaranSync);
router.post('/pembayaran/:id/cancel', permission('pembayaran.confirm'), controller.pembayaranCancel);

module.exports = router;
