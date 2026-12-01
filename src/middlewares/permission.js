function permission(kode) {
  return (req, res, next) => {
    if (!req.user) {
      req.flash('error', 'Silakan login terlebih dahulu.');
      return res.redirect('/login');
    }
    if (!req.permissions.has(kode)) {
      return res.status(403).render('errors/403', {
        title: 'Akses Ditolak',
        kode
      });
    }
    next();
  };
}

module.exports = { permission };
