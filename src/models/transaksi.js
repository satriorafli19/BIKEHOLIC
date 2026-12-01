const { query, queryOne, withTransaction } = require('../config/database');
const { fail, dateOnly, addMonths, invoiceNumber } = require('../utils/helpers');
const { invalidateQr } = require('./pembayaran');

const PEMBELIAN_SELECT = `SELECT p.*, s.nama AS nama_supplier, u.nama AS nama_user
                            FROM pembelian p
                            JOIN supplier s ON s.id = p.id_supplier
                            JOIN users u ON u.id = p.id_user`;

const PENJUALAN_SELECT = `SELECT j.*, p.nama AS nama_pelanggan, u.nama AS nama_user
                            FROM penjualan j
                            JOIN pelanggan p ON p.id = j.id_pelanggan
                            JOIN users u ON u.id = j.id_user`;

const ANGSURAN_SELECT = `SELECT a.*, j.no_faktur, p.nama AS nama_pelanggan
                           FROM angsuran a
                           JOIN penjualan j ON j.id = a.id_penjualan
                           JOIN pelanggan p ON p.id = j.id_pelanggan`;

async function listWithSearch(select, countFrom, searchColumns, search, limit, offset, orderColumn) {
  const where = [];
  const params = [];
  if (search) {
    where.push(`(${searchColumns.map((column) => `${column} LIKE ?`).join(' OR ')})`);
    params.push(...searchColumns.map(() => `%${search}%`));
  }
  const clause = where.length ? ` WHERE ${where.join(' AND ')}` : '';
  const [rows, counts] = await Promise.all([
    query(`${select}${clause} ORDER BY ${orderColumn} DESC LIMIT ? OFFSET ?`, [...params, limit, offset]),
    query(`SELECT COUNT(*) AS total FROM ${countFrom}${clause}`, params)
  ]);
  return { rows, total: counts[0].total };
}

const PEMBELIAN_FROM = `pembelian p
                         JOIN supplier s ON s.id = p.id_supplier
                         JOIN users u ON u.id = p.id_user`;

const PENJUALAN_FROM = `penjualan j
                         JOIN pelanggan p ON p.id = j.id_pelanggan
                         JOIN users u ON u.id = j.id_user`;

const ANGSURAN_FROM = `angsuran a
                         JOIN penjualan j ON j.id = a.id_penjualan
                         JOIN pelanggan p ON p.id = j.id_pelanggan`;

function listPembelian({ search, limit, offset }) {
  return listWithSearch(PEMBELIAN_SELECT, PEMBELIAN_FROM, ['p.no_faktur', 's.nama', 'u.nama'], search, limit, offset, 'p.id');
}

function listPenjualan({ search, limit, offset }) {
  return listWithSearch(PENJUALAN_SELECT, PENJUALAN_FROM, ['j.no_faktur', 'p.nama', 'u.nama'], search, limit, offset, 'j.id');
}

function listAngsuran({ search, limit, offset }) {
  return listWithSearch(ANGSURAN_SELECT, ANGSURAN_FROM, ['j.no_faktur', 'p.nama'], search, limit, offset, 'a.id');
}

async function findHeader(table, id) {
  return queryOne(`SELECT * FROM ${table} WHERE id = ?`, [id]);
}

async function findDetails(table, id) {
  const column = table === 'pembelian' ? 'id_pembelian' : 'id_penjualan';
  return query(`SELECT d.*, m.kode_motor, m.merk, m.tipe FROM ${table}_detail d
                JOIN motor m ON m.id = d.id_motor
                WHERE d.${column} = ? ORDER BY d.id ASC`, [id]);
}

function findPembelian(id) {
  return findHeader('pembelian', id);
}

function detailPembelian(id) {
  return findDetails('pembelian', id);
}

function findPenjualan(id) {
  return findHeader('penjualan', id);
}

function detailPenjualan(id) {
  return findDetails('penjualan', id);
}

function findAngsuran(id) {
  return queryOne(`${ANGSURAN_SELECT} WHERE a.id = ?`, [id]);
}

async function tambahStok(connection, idMotor, qty) {
  await connection.execute("UPDATE motor SET stok = stok + ?, status = 'tersedia' WHERE id = ?", [qty, idMotor]);
}

async function kembalikanStok(connection, idMotor, qty) {
  await connection.execute(`UPDATE motor
                              SET stok = stok + ?,
                                  status = CASE WHEN stok + ? = 0 THEN 'terjual' ELSE 'tersedia' END
                            WHERE id = ?`, [qty, qty, idMotor]);
}

async function kurangiStokTanpaCek(connection, idMotor, qty) {
  await connection.execute(`UPDATE motor
                              SET stok = stok - ?,
                                  status = CASE WHEN stok - ? = 0 THEN 'terjual' ELSE 'tersedia' END
                            WHERE id = ?`, [qty, qty, idMotor]);
}

async function kurangiStok(connection, idMotor, qty) {
  const [rows] = await connection.execute('SELECT stok, kode_motor FROM motor WHERE id = ? FOR UPDATE', [idMotor]);
  if (!rows.length) fail('Motor yang dipilih tidak ditemukan.');
  if (Number(rows[0].stok) < qty) {
    fail(`Stok ${rows[0].kode_motor} tidak cukup (tersedia ${rows[0].stok}, diminta ${qty}).`);
  }
  await connection.execute(`UPDATE motor
                              SET stok = stok - ?,
                                  status = CASE WHEN stok - ? = 0 THEN 'terjual' ELSE 'tersedia' END
                            WHERE id = ?`, [qty, qty, idMotor]);
}

function statusAwalPenjualan(metodeBayar) {
  if (metodeBayar === 'kredit') return 'cicilan';
  if (metodeBayar === 'qr') return 'menunggu';
  return 'lunas';
}

function hitungDetail(details, priceField) {
  return details.map((detail) => ({
    id_motor: detail.id_motor,
    qty: detail.qty,
    price: detail[priceField],
    subtotal: detail.qty * detail[priceField]
  }));
}

async function regenerateAngsuran(connection, idPenjualan, tanggal, tenor, jumlah) {
  await connection.execute('DELETE FROM angsuran WHERE id_penjualan = ?', [idPenjualan]);
  if (!tenor || !jumlah) return;
  for (let ke = 1; ke <= tenor; ke += 1) {
    await connection.execute(
      `INSERT INTO angsuran (id_penjualan, angsuran_ke, tanggal_jatuh_tempo, jumlah, status_bayar)
       VALUES (?, ?, ?, ?, 'belum')`,
      [idPenjualan, ke, addMonths(tanggal, ke), jumlah]
    );
  }
}

function createPembelian(data, userId) {
  return withTransaction(async (connection) => {
    const items = hitungDetail(data.details, 'harga_beli');
    const total = items.reduce((sum, item) => sum + item.subtotal, 0);
    const noFaktur = await invoiceNumber('PB', data.tanggal, connection, 'pembelian');
    const [result] = await connection.execute(
      `INSERT INTO pembelian (no_faktur, id_supplier, id_user, tanggal, total, keterangan, status)
       VALUES (?, ?, ?, ?, ?, ?, 'aktif')`,
      [noFaktur, data.id_supplier, userId, data.tanggal, total, data.keterangan || null]
    );
    const id = result.insertId;
    for (const item of items) {
      await connection.execute(
        'INSERT INTO pembelian_detail (id_pembelian, id_motor, qty, harga_beli, subtotal) VALUES (?, ?, ?, ?, ?)',
        [id, item.id_motor, item.qty, item.price, item.subtotal]
      );
      await tambahStok(connection, item.id_motor, item.qty);
    }
    return id;
  });
}

function updatePembelian(id, data) {
  return withTransaction(async (connection) => {
    const [rows] = await connection.execute('SELECT * FROM pembelian WHERE id = ? FOR UPDATE', [id]);
    const header = rows[0];
    if (!header) fail('Pembelian tidak ditemukan.');
    if (header.status !== 'aktif') fail('Pembelian yang sudah dibatalkan tidak dapat diubah.');
    if (header.status_bayar === 'lunas') fail('Pembelian yang sudah lunas tidak dapat diubah.');
    await invalidateQr('pembelian', id, connection);

    const [oldDetails] = await connection.execute('SELECT * FROM pembelian_detail WHERE id_pembelian = ?', [id]);
    for (const detail of oldDetails) {
      await kurangiStokTanpaCek(connection, detail.id_motor, detail.qty);
    }
    await connection.execute('DELETE FROM pembelian_detail WHERE id_pembelian = ?', [id]);

    const items = hitungDetail(data.details, 'harga_beli');
    const total = items.reduce((sum, item) => sum + item.subtotal, 0);
    for (const item of items) {
      await connection.execute(
        'INSERT INTO pembelian_detail (id_pembelian, id_motor, qty, harga_beli, subtotal) VALUES (?, ?, ?, ?, ?)',
        [id, item.id_motor, item.qty, item.price, item.subtotal]
      );
      await tambahStok(connection, item.id_motor, item.qty);
    }
    await connection.execute(
      'UPDATE pembelian SET id_supplier = ?, tanggal = ?, total = ?, keterangan = ? WHERE id = ?',
      [data.id_supplier, data.tanggal, total, data.keterangan || null, id]
    );
    return id;
  });
}

function cancelPembelian(id) {
  return withTransaction(async (connection) => {
    const [rows] = await connection.execute('SELECT * FROM pembelian WHERE id = ? FOR UPDATE', [id]);
    const header = rows[0];
    if (!header) fail('Pembelian tidak ditemukan.');
    if (header.status !== 'aktif') fail('Pembelian ini sudah dibatalkan.');
    if (header.status_bayar === 'lunas') fail('Pembelian yang sudah lunas tidak dapat dibatalkan.');
    await invalidateQr('pembelian', id, connection);

    const [details] = await connection.execute('SELECT * FROM pembelian_detail WHERE id_pembelian = ?', [id]);
    for (const detail of details) {
      await kurangiStokTanpaCek(connection, detail.id_motor, detail.qty);
    }
    await connection.execute("UPDATE pembelian SET status = 'batal' WHERE id = ?", [id]);
    return id;
  });
}

function createPenjualan(data, userId) {
  return withTransaction(async (connection) => {
    const items = hitungDetail(data.details, 'harga_jual');
    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
    const grandTotal = subtotal - data.diskon + data.pajak;
    const noFaktur = await invoiceNumber('PJ', data.tanggal, connection, 'penjualan');
    const [result] = await connection.execute(
      `INSERT INTO penjualan
        (no_faktur, id_pelanggan, id_user, tanggal, metode_bayar, dp, tenor_bulan, diskon, pajak, grand_total, status, keterangan)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        noFaktur,
        data.id_pelanggan,
        userId,
        data.tanggal,
        data.metode_bayar,
        data.dp,
        data.tenor_bulan || null,
        data.diskon,
        data.pajak,
        grandTotal,
        statusAwalPenjualan(data.metode_bayar),
        data.keterangan || null
      ]
    );
    const id = result.insertId;
    for (const item of items) {
      await kurangiStok(connection, item.id_motor, item.qty);
      await connection.execute(
        'INSERT INTO penjualan_detail (id_penjualan, id_motor, qty, harga_jual, subtotal) VALUES (?, ?, ?, ?, ?)',
        [id, item.id_motor, item.qty, item.price, item.subtotal]
      );
    }
    if (data.metode_bayar === 'kredit') {
      await regenerateAngsuran(connection, id, data.tanggal, data.tenor_bulan, data.angsuran_per_bulan);
    }
    return id;
  });
}

function updatePenjualan(id, data) {
  return withTransaction(async (connection) => {
    const [rows] = await connection.execute('SELECT * FROM penjualan WHERE id = ? FOR UPDATE', [id]);
    const header = rows[0];
    if (!header) fail('Penjualan tidak ditemukan.');
    if (header.status === 'batal') fail('Penjualan yang sudah dibatalkan tidak dapat diubah.');
    if (header.metode_bayar === 'qr' && header.status === 'lunas') {
      fail('Penjualan yang sudah dibayar via QR tidak dapat diubah.');
    }
    if (header.metode_bayar === 'qr') await invalidateQr('penjualan', id, connection);
    const [paid] = await connection.execute(
      "SELECT COUNT(*) AS total FROM angsuran WHERE id_penjualan = ? AND status_bayar = 'lunas'",
      [id]
    );
    if (paid[0].total > 0) fail('Penjualan yang memiliki angsuran lunas tidak dapat diubah.');

    const [oldDetails] = await connection.execute('SELECT * FROM penjualan_detail WHERE id_penjualan = ?', [id]);
    for (const detail of oldDetails) {
      await kembalikanStok(connection, detail.id_motor, detail.qty);
    }
    await connection.execute('DELETE FROM penjualan_detail WHERE id_penjualan = ?', [id]);

    const items = hitungDetail(data.details, 'harga_jual');
    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
    const grandTotal = subtotal - data.diskon + data.pajak;
    for (const item of items) {
      await kurangiStok(connection, item.id_motor, item.qty);
      await connection.execute(
        'INSERT INTO penjualan_detail (id_penjualan, id_motor, qty, harga_jual, subtotal) VALUES (?, ?, ?, ?, ?)',
        [id, item.id_motor, item.qty, item.price, item.subtotal]
      );
    }
    await regenerateAngsuran(connection, id, data.tanggal, data.tenor_bulan, data.angsuran_per_bulan);
    await connection.execute(
      `UPDATE penjualan
          SET id_pelanggan = ?, tanggal = ?, metode_bayar = ?, dp = ?, tenor_bulan = ?,
              diskon = ?, pajak = ?, grand_total = ?, status = ?, keterangan = ?
        WHERE id = ?`,
      [
        data.id_pelanggan,
        data.tanggal,
        data.metode_bayar,
        data.dp,
        data.tenor_bulan || null,
        data.diskon,
        data.pajak,
        grandTotal,
        statusAwalPenjualan(data.metode_bayar),
        data.keterangan || null,
        id
      ]
    );
    return id;
  });
}

function cancelPenjualan(id) {
  return withTransaction(async (connection) => {
    const [rows] = await connection.execute('SELECT * FROM penjualan WHERE id = ? FOR UPDATE', [id]);
    const header = rows[0];
    if (!header) fail('Penjualan tidak ditemukan.');
    if (header.status === 'batal') fail('Penjualan ini sudah dibatalkan.');
    if (header.metode_bayar === 'qr' && header.status === 'lunas') {
      fail('Penjualan yang sudah dibayar via QR tidak dapat dibatalkan.');
    }
    await invalidateQr('penjualan', id, connection);

    const [details] = await connection.execute('SELECT * FROM penjualan_detail WHERE id_penjualan = ?', [id]);
    for (const detail of details) {
      await kembalikanStok(connection, detail.id_motor, detail.qty);
    }
    await connection.execute('DELETE FROM angsuran WHERE id_penjualan = ?', [id]);
    await connection.execute("UPDATE penjualan SET status = 'batal' WHERE id = ?", [id]);
    return id;
  });
}

function allPenjualanKredit() {
  return query(`SELECT id, no_faktur, grand_total, dp FROM penjualan
                WHERE metode_bayar = 'kredit' AND status <> 'batal' ORDER BY id DESC`);
}

function allMotorOptions() {
  return query('SELECT id, kode_motor, merk, tipe, harga_beli, harga_jual, stok FROM motor ORDER BY kode_motor ASC');
}

async function findDuplicateAngsuran(idPenjualan, angsuranKe, excludeId = 0) {
  return queryOne(
    'SELECT id FROM angsuran WHERE id_penjualan = ? AND angsuran_ke = ? AND id <> ?',
    [idPenjualan, angsuranKe, excludeId]
  );
}

async function createAngsuran(data) {
  const result = await query(
    `INSERT INTO angsuran (id_penjualan, angsuran_ke, tanggal_jatuh_tempo, jumlah, status_bayar, tanggal_bayar)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [data.id_penjualan, data.angsuran_ke, data.tanggal_jatuh_tempo, data.jumlah, data.status_bayar, data.tanggal_bayar || null]
  );
  return result.insertId;
}

async function updateAngsuran(id, data) {
  await query(
    `UPDATE angsuran
        SET id_penjualan = ?, angsuran_ke = ?, tanggal_jatuh_tempo = ?, jumlah = ?, status_bayar = ?, tanggal_bayar = ?
      WHERE id = ?`,
    [data.id_penjualan, data.angsuran_ke, data.tanggal_jatuh_tempo, data.jumlah, data.status_bayar, data.tanggal_bayar || null, id]
  );
  return id;
}

function deleteAngsuran(id) {
  return query('DELETE FROM angsuran WHERE id = ?', [id]);
}

function markAngsuranPaid(id) {
  return query(
    "UPDATE angsuran SET status_bayar = 'lunas', tanggal_bayar = ? WHERE id = ?",
    [dateOnly(), id]
  );
}

module.exports = {
  listPembelian,
  listPenjualan,
  listAngsuran,
  findPembelian,
  detailPembelian,
  findPenjualan,
  detailPenjualan,
  findAngsuran,
  createPembelian,
  updatePembelian,
  cancelPembelian,
  createPenjualan,
  updatePenjualan,
  cancelPenjualan,
  allPenjualanKredit,
  allMotorOptions,
  findDuplicateAngsuran,
  createAngsuran,
  updateAngsuran,
  deleteAngsuran,
  markAngsuranPaid
};
