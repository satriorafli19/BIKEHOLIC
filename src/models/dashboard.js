const { queryOne } = require('../config/database');

async function ringkasan() {
  const [motor, penjualan, angsuran] = await Promise.all([
    queryOne('SELECT COUNT(*) AS total_motor, COALESCE(SUM(stok), 0) AS total_stok FROM motor'),
    queryOne(
      `SELECT COUNT(*) AS total_penjualan, COALESCE(SUM(grand_total), 0) AS omzet
         FROM penjualan WHERE status <> 'batal'`
    ),
    queryOne(
      `SELECT COUNT(*) AS total_angsuran_belum, COALESCE(SUM(a.jumlah), 0) AS nominal_belum
          FROM angsuran a
          JOIN penjualan j ON j.id = a.id_penjualan
         WHERE a.status_bayar = 'belum' AND j.status <> 'batal'`
    )
  ]);
  return {
    totalMotor: Number(motor.total_motor),
    totalStok: Number(motor.total_stok),
    totalPenjualan: Number(penjualan.total_penjualan),
    omzet: Number(penjualan.omzet),
    totalAngsuranBelum: Number(angsuran.total_angsuran_belum),
    nominalBelum: Number(angsuran.nominal_belum)
  };
}

module.exports = { ringkasan };
