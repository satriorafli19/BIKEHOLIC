const { query } = require('../config/database');

async function loadUser(req, res, next) {
  req.user = null;
  req.permissions = new Set();

  if (!req.session || !req.session.userId) return next();

  try {
    const rows = await query(
      'SELECT id, username, nama, email, status FROM users WHERE id = ?',
      [req.session.userId]
    );
    const user = rows[0];

    if (!user || user.status !== 'aktif') {
      delete req.session.userId;
      return next();
    }

    req.user = user;
    const permissions = await query(
      `SELECT DISTINCT p.kode
         FROM user_roles ur
         JOIN role_permissions rp ON rp.role_id = ur.role_id
         JOIN permissions p ON p.id = rp.permission_id
        WHERE ur.user_id = ?`,
      [user.id]
    );
    req.permissions = new Set(permissions.map((item) => item.kode));
    next();
  } catch (error) {
    next(error);
  }
}

function requireAuth(req, res, next) {
  if (!req.user) {
    req.flash('error', 'Silakan login terlebih dahulu.');
    return res.redirect('/login');
  }
  next();
}

module.exports = { loadUser, requireAuth };
