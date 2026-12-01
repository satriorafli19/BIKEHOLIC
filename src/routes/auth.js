const router = require('express').Router();
const controller = require('../controllers/authController');
const { requireAuth } = require('../middlewares/auth');

router.get('/login', controller.showLogin);
router.post('/login', controller.login);
router.post('/logout', requireAuth, controller.logout);

module.exports = router;
