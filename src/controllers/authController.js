const bcrypt = require('bcryptjs');
const authModel = require('../models/auth');
const captcha = require('../services/captcha');
const { asyncHandler, text } = require('../utils/helpers');

function showLogin(req, res) {
  if (req.user) return res.redirect('/');
  res.render('auth/login', { title: 'Login', username: '' });
}

const login = asyncHandler(async (req, res) => {
  const username = text(req.body.username);
  const password = text(req.body.password);

  if (!captcha.verify(req)) {
    req.flash('error', 'Kode captcha salah atau sudah kedaluwarsa.');
    return res.render('auth/login', { title: 'Login', username });
  }

  if (!username || !password) {
    req.flash('error', 'Username dan password wajib diisi.');
    return res.render('auth/login', { title: 'Login', username });
  }

  const user = await authModel.findByUsername(username);
  if (!user || user.status !== 'aktif' || !bcrypt.compareSync(password, user.password_hash)) {
    req.flash('error', user && user.status !== 'aktif' ? 'Akun ini tidak aktif.' : 'Username atau password salah.');
    return res.render('auth/login', { title: 'Login', username });
  }

  req.session.userId = user.id;
  res.redirect('/');
});

function logout(req, res) {
  req.session = null;
  res.redirect('/login');
}

module.exports = { showLogin, login, logout };
