const router = require('express').Router();
const controller = require('../controllers/dashboardController');
const { permission } = require('../middlewares/permission');

router.get('/', permission('dashboard.view'), controller.index);

module.exports = router;
