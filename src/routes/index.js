const router = require('express').Router();

router.use(require('./auth'));
router.use(require('./dashboard'));
router.use(require('./master'));
router.use(require('./transaksi'));
router.use(require('./pembayaran'));
router.use(require('./rbac'));
router.use(require('./laporan'));

module.exports = router;
