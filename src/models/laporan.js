const { query } = require('../config/database');

function periodClause(column, awal, akhir) {
  const where = [];
  const params = [];
  if (awal) {
    where.push(`${column} >= ?`);
    params.push(awal);
  }
  if (akhir) {
    where.push(`${column} <= ?`);
    params.push(akhir);
  }
  return { sql: where.length ? ` WHERE ${where.join(' AND ')}` : '', params };
}

function penjualan(awal, akhir) {
  const period = periodClause('j.tanggal', awal, akhir);
  return query(
    `SELECT j.no_faktur, j.tanggal, p.nama AS nama_pelanggan, u.nama AS nama_user,
            j.metode_bayar, j.diskon, j.pajak, j.grand_total, j.status
       FROM penjualan j
       JOIN pelanggan p ON p.id = j.id_pelanggan
       JOIN users u ON u.id = j.id_user
       ${period.sql}
      ORDER BY j.tanggal DESC, j.id DESC`,
    period.params
  );
}

function stok(awal, akhir) {
  const period = periodClause('DATE(m.created_at)', awal, akhir);
  return query(
    `SELECT m.kode_motor, m.merk, m.tipe, m.warna, m.tahun, m.stok,
            m.harga_beli, m.harga_jual, s.nama AS nama_supplier, m.status, m.created_at
       FROM motor m
       LEFT JOIN supplier s ON s.id = m.id_supplier
       ${period.sql}
      ORDER BY m.kode_motor ASC`,
    period.params
  );
}

function angsuran(awal, akhir) {
  const where = ["j.status <> 'batal'"];
  const params = [];
  if (awal) {
    where.push('a.tanggal_jatuh_tempo >= ?');
    params.push(awal);
  }
  if (akhir) {
    where.push('a.tanggal_jatuh_tempo <= ?');
    params.push(akhir);
  }
  return query(
    `SELECT j.no_faktur, p.nama AS nama_pelanggan, a.angsuran_ke, a.tanggal_jatuh_tempo,
            a.jumlah, a.status_bayar, a.tanggal_bayar
       FROM angsuran a
       JOIN penjualan j ON j.id = a.id_penjualan
       JOIN pelanggan p ON p.id = j.id_pelanggan
      WHERE ${where.join(' AND ')}
      ORDER BY a.tanggal_jatuh_tempo ASC, a.id ASC`,
    params
  );
}

module.exports = { penjualan, stok, angsuran };
