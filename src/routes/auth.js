const router = require('express').Router();
const controller = require('../controllers/authController');
const captcha = require('../services/captcha');
const { requireAuth } = require('../middlewares/auth');

router.get('/login', controller.showLogin);
router.get('/captcha', (req, res) => {
  const { data, entry } = captcha.generate();
  req.session.captcha = entry;
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  res.type('svg').send(data);
});
router.post('/login', controller.login);
router.post('/logout', requireAuth, controller.logout);

module.exports = router;
