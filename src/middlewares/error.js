const { ValidationError } = require('../utils/helpers');

function notFound(req, res) {
  res.status(404).render('errors/404', { title: 'Halaman Tidak Ditemukan' });
}

function errorHandler(error, req, res, _next) {
  if (error instanceof ValidationError) {
    req.flash('error', error.message);
    return res.redirect(req.get('Referrer') || '/');
  }

  if (error && (error.code === 'ER_DUP_ENTRY' || error.errno === 1062)) {
    req.flash('error', 'Data dengan kode atau identitas tersebut sudah digunakan.');
    return res.redirect(req.get('Referrer') || '/');
  }

  if (error && error.code === 'ER_NO_REFERENCED_ROW_2') {
    req.flash('error', 'Data terkait tidak ditemukan atau tidak boleh dihapus.');
    return res.redirect(req.get('Referrer') || '/');
  }

  if (error && (error.code === 'ER_ROW_IS_REFERENCED_2' || error.errno === 1451)) {
    req.flash('error', 'Data ini masih digunakan oleh transaksi lain dan tidak dapat dihapus.');
    return res.redirect(req.get('Referrer') || '/');
  }

  if (error && (error.name === 'MulterError' || String(error.message).startsWith('Berkas gambar'))) {
    req.flash('error', error.message);
    return res.redirect(req.get('Referrer') || '/');
  }

  console.error('[error]', {
    name: error && error.name,
    message: error && error.message,
    code: error && error.code,
    errno: error && error.errno,
    sqlState: error && error.sqlState,
    sqlMessage: error && error.sqlMessage,
    method: req.method,
    path: req.originalUrl
  });
  res.status(500).render('errors/500', { title: 'Kesalahan Server' });
}

module.exports = { notFound, errorHandler };
