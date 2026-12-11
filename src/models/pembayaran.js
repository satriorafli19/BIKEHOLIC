const crypto = require('node:crypto');
const { query, queryOne, withTransaction } = require('../config/database');
const { fail, text, dateOnly, dateTime, invoiceNumber } = require('../utils/helpers');
const midtrans = require('../services/midtrans');

const QR_DURASI_MENIT = 30;

const TRANSAKSI = {
  pembelian: { table: 'pembelian', kolomNominal: 'total', kolomStatus: 'status_bayar' },
  penjualan: { table: 'penjualan', kolomNominal: 'grand_total', kolomStatus: 'status' }
};

const PEMBAYARAN_FROM = `pembayaran_qr q
  LEFT JOIN pembelian pb ON q.modul = 'pembelian' AND pb.id = q.id_transaksi
  LEFT JOIN penjualan pj ON q.modul = 'penjualan' AND pj.id = q.id_transaksi`;

const PEMBAYARAN_SELECT = `SELECT q.*, q.no_faktur AS no_qr, COALESCE(pb.no_faktur, pj.no_faktur) AS no_faktur
  FROM ${PEMBAYARAN_FROM}`;

function meta(modul) {
  const found = TRANSAKSI[modul];
  if (!found) fail('Jenis transaksi tidak valid.');
  return found;
}

function listQrPayments({ search, limit, offset }) {
  const where = [];
  const params = [];
  if (search) {
    where.push('(q.no_faktur LIKE ? OR q.token LIKE ? OR pb.no_faktur LIKE ? OR pj.no_faktur LIKE ?)');
    params.push(...Array(4).fill(`%${search}%`));
  }
  const clause = where.length ? ` WHERE ${where.join(' AND ')}` : '';
  return Promise.all([
    query(`${PEMBAYARAN_SELECT}${clause} ORDER BY q.id DESC LIMIT ? OFFSET ?`, [...params, limit, offset]),
    query(`SELECT COUNT(*) AS total FROM ${PEMBAYARAN_FROM}${clause}`, params)
  ]).then(([rows, counts]) => ({ rows, total: counts[0].total }));
}

function findQrPayment(id) {
  return queryOne(`${PEMBAYARAN_SELECT} WHERE q.id = ?`, [id]);
}

function findQrPaymentByTransaksi(modul, idTransaksi) {
  meta(modul);
  return queryOne(
    `${PEMBAYARAN_SELECT} WHERE q.modul = ? AND q.id_transaksi = ? ORDER BY q.id DESC LIMIT 1`,
    [modul, idTransaksi]
  );
}

async function restoreStatusTransaksi(qr, connection) {
  const { table, kolomStatus } = meta(qr.modul);
  await connection.execute(
    `UPDATE ${table} SET ${kolomStatus} = ? WHERE id = ? AND ${kolomStatus} = 'menunggu'`,
    [qr.status_sebelumnya || 'belum', qr.id_transaksi]
  );
}

async function lunasiTransaksi(qr, connection) {
  const { table, kolomStatus } = meta(qr.modul);
  await connection.execute(
    `UPDATE ${table} SET ${kolomStatus} = 'lunas', tanggal_bayar = ? WHERE id = ?`,
    [dateOnly(), qr.id_transaksi]
  );
}

async function invalidateQr(modul, idTransaksi, connection) {
  meta(modul);
  const [rows] = await connection.execute(
    "SELECT * FROM pembayaran_qr WHERE modul = ? AND id_transaksi = ? AND status = 'menunggu' FOR UPDATE",
    [modul, idTransaksi]
  );
  if (!rows.length) return;
  await connection.execute(
    "UPDATE pembayaran_qr SET status = 'batal' WHERE modul = ? AND id_transaksi = ? AND status = 'menunggu'",
    [modul, idTransaksi]
  );
  for (const qr of rows) {
    await restoreStatusTransaksi(qr, connection);
  }
}

const METODE = {
  lokal: 'lokal',
  qris: 'midtrans',
  snap: 'snap'
};

function createPayment(modul, idTransaksi, metode = 'qris') {
  return withTransaction(async (connection) => {
    const sumber = METODE[metode];
    if (!sumber) fail('Metode pembayaran tidak valid.');
    if (sumber !== 'lokal' && !midtrans.isConfigured()) fail('Midtrans belum dikonfigurasi.');
    if (sumber === 'snap' && !midtrans.isSnapConfigured()) fail('Midtrans Snap belum dikonfigurasi.');
    const { table, kolomNominal } = meta(modul);
    const [rows] = await connection.execute(`SELECT * FROM ${table} WHERE id = ? FOR UPDATE`, [idTransaksi]);
    const header = rows[0];
    if (!header) fail('Transaksi tidak ditemukan.');
    if (header.status === 'batal') fail('Transaksi yang dibatalkan tidak dapat dibayar.');
    if (modul === 'pembelian' && header.status_bayar === 'lunas') fail('Pembelian ini sudah lunas.');
    if (modul === 'penjualan' && header.status === 'lunas') fail('Penjualan ini sudah lunas.');

    const jumlah = Number(header[kolomNominal]);
    if (!Number.isFinite(jumlah) || jumlah <= 0) fail('Nominal pembayaran tidak valid.');

    await invalidateQr(modul, idTransaksi, connection);

    const noFaktur = await invoiceNumber('QR', dateOnly(), connection, 'pembayaran_qr');
    const token = crypto.randomBytes(24).toString('hex');
    const expiredAt = dateTime(new Date(Date.now() + QR_DURASI_MENIT * 60 * 1000));
    const payload = ['PAY', noFaktur, jumlah.toFixed(2), token, expiredAt].join('|');
    const statusSebelumnya = modul === 'pembelian' ? header.status_bayar : 'menunggu';

    const [result] = await connection.execute(
      `INSERT INTO pembayaran_qr
        (no_faktur, modul, id_transaksi, jumlah, token, payload, status, status_sebelumnya, expired_at, sumber, metode)
       VALUES (?, ?, ?, ?, ?, ?, 'menunggu', ?, ?, ?, ?)`,
      [noFaktur, modul, idTransaksi, jumlah, token, payload, statusSebelumnya, expiredAt, sumber, metode]
    );
    const id = result.insertId;

    if (sumber === 'midtrans') {
      const charge = await midtrans.createQrisCharge(noFaktur, jumlah);
      if (!charge.transactionId) fail('Midtrans tidak mengembalikan ID transaksi.');
      await connection.execute(
        "UPDATE pembayaran_qr SET gateway_transaction_id = ?, gateway_status = ?, payment_type = 'qris' WHERE id = ?",
        [charge.transactionId, charge.transactionStatus, id]
      );
    } else if (sumber === 'snap') {
      const snap = await midtrans.createSnapTransaction(noFaktur, jumlah, id);
      if (!snap.token) fail('Midtrans tidak mengembalikan token Snap.');
      await connection.execute(
        'UPDATE pembayaran_qr SET snap_token = ?, snap_redirect_url = ? WHERE id = ?',
        [snap.token, snap.redirectUrl, id]
      );
    }

    if (modul === 'pembelian') {
      await connection.execute("UPDATE pembelian SET status_bayar = 'menunggu' WHERE id = ?", [idTransaksi]);
    } else {
      await connection.execute("UPDATE penjualan SET status = 'menunggu' WHERE id = ?", [idTransaksi]);
    }
    return id;
  });
}

function confirmQrPayment(id, userId, kode) {
  return withTransaction(async (connection) => {
    const [rows] = await connection.execute('SELECT * FROM pembayaran_qr WHERE id = ? FOR UPDATE', [id]);
    const qr = rows[0];
    if (!qr) fail('Pembayaran QR tidak ditemukan.');
    if (qr.status === 'lunas') fail('Pembayaran ini sudah dikonfirmasi.');
    if (qr.status !== 'menunggu') fail('QR pembayaran tidak aktif.');
    if (qr.sumber !== 'lokal') fail('Pembayaran gateway dikonfirmasi otomatis melalui webhook Midtrans.');

    const kodeKonfirmasi = text(kode).toUpperCase();
    const token = String(qr.token).toUpperCase();
    if (!kodeKonfirmasi) fail('Kode konfirmasi wajib diisi.');
    if (kodeKonfirmasi !== token && kodeKonfirmasi !== token.slice(0, 8)) {
      fail('Kode konfirmasi tidak sesuai dengan QR pembayaran.');
    }

    const { table, kolomNominal } = meta(qr.modul);
    const [headers] = await connection.execute(`SELECT * FROM ${table} WHERE id = ? FOR UPDATE`, [qr.id_transaksi]);
    const header = headers[0];
    if (!header || header.status === 'batal') fail('Transaksi tidak ditemukan atau sudah dibatalkan.');
    if (Number(header[kolomNominal]) !== Number(qr.jumlah)) fail('Nominal transaksi berubah. Silakan buat QR baru.');
    if (new Date(String(qr.expired_at).replace(' ', 'T')).getTime() <= Date.now()) {
      fail('QR sudah kedaluwarsa. Silakan buat QR baru.');
    }

    await connection.execute(
      "UPDATE pembayaran_qr SET status = 'lunas', paid_at = NOW(), id_user_konfirmasi = ? WHERE id = ?",
      [userId, id]
    );
    await lunasiTransaksi(qr, connection);
    return id;
  });
}

function paymentDetails(notifikasi) {
  const va = Array.isArray(notifikasi.va_numbers) && notifikasi.va_numbers[0] ? notifikasi.va_numbers[0] : {};
  return {
    transactionId: notifikasi.transaction_id ? String(notifikasi.transaction_id) : null,
    paymentType: notifikasi.payment_type ? String(notifikasi.payment_type) : null,
    paymentName: va.bank || notifikasi.store || notifikasi.bank || null,
    vaNumber: va.va_number || notifikasi.permata_va_number || null,
    billerCode: notifikasi.biller_code || null,
    billKey: notifikasi.bill_key || null,
    deeplinkUrl: notifikasi.deeplink_url || null,
    paymentCode: notifikasi.payment_code || null
  };
}

function applyGatewayStatus(notifikasi) {
  return withTransaction(async (connection) => {
    const statusGateway = String(notifikasi.transaction_status || '').toLowerCase();
    if (!statusGateway) fail('Status pembayaran Midtrans tidak valid.');
    const [rows] = await connection.execute(
      `SELECT * FROM pembayaran_qr
        WHERE gateway_transaction_id = ? OR no_faktur = ?
        ORDER BY id DESC LIMIT 1 FOR UPDATE`,
      [String(notifikasi.transaction_id || ''), String(notifikasi.order_id || '')]
    );
    const qr = rows[0];
    if (!qr) fail('Transaksi QR Midtrans tidak ditemukan.');
    if (!['midtrans', 'snap'].includes(qr.sumber)) fail('QR ini bukan pembayaran Midtrans.');
    if (notifikasi.gross_amount && Math.round(Number(notifikasi.gross_amount)) !== Math.round(Number(qr.jumlah))) {
      fail('Nominal notifikasi Midtrans tidak sesuai.');
    }

    const detail = paymentDetails(notifikasi);
    const fraudStatus = String(notifikasi.fraud_status || '').toLowerCase();
    const lunas = ['settlement', 'success'].includes(statusGateway)
      || (statusGateway === 'capture' && fraudStatus === 'accept');
    const challenge = statusGateway === 'capture' && fraudStatus === 'challenge';
    const gagal = ['expire', 'cancel', 'deny', 'failure'].includes(statusGateway);

    await connection.execute(
      `UPDATE pembayaran_qr SET
         gateway_transaction_id = COALESCE(?, gateway_transaction_id),
         gateway_status = ?,
         payment_type = COALESCE(?, payment_type),
         payment_name = COALESCE(?, payment_name),
         va_number = COALESCE(?, va_number),
         biller_code = COALESCE(?, biller_code),
         bill_key = COALESCE(?, bill_key),
         deeplink_url = COALESCE(?, deeplink_url),
         payment_code = COALESCE(?, payment_code)
       WHERE id = ?`,
      [
        detail.transactionId,
        statusGateway,
        detail.paymentType,
        detail.paymentName,
        detail.vaNumber,
        detail.billerCode,
        detail.billKey,
        detail.deeplinkUrl,
        detail.paymentCode,
        qr.id
      ]
    );

    if (challenge) return { id: qr.id, status: qr.status, diubah: false };
    if (!lunas && !gagal) return { id: qr.id, status: qr.status, diubah: false };
    if (lunas && qr.status === 'lunas') return { id: qr.id, status: qr.status, diubah: false };
    if (gagal && qr.status !== 'menunggu') return { id: qr.id, status: qr.status, diubah: false };

    if (lunas) {
      await connection.execute(
        "UPDATE pembayaran_qr SET status = 'lunas', paid_at = COALESCE(paid_at, NOW()), gateway_status = ? WHERE id = ?",
        [statusGateway, qr.id]
      );
      await lunasiTransaksi(qr, connection);
      return { id: qr.id, status: 'lunas', diubah: true };
    }

    const statusQr = statusGateway === 'expire' ? 'kedaluwarsa' : 'batal';
    const [result] = await connection.execute(
      "UPDATE pembayaran_qr SET status = ?, gateway_status = ? WHERE id = ? AND status = 'menunggu'",
      [statusQr, statusGateway, qr.id]
    );
    if (result.affectedRows) await restoreStatusTransaksi(qr, connection);
    return { id: qr.id, status: statusQr, diubah: Boolean(result.affectedRows) };
  });
}

function applyQrisNotification(notifikasi) {
  if (!midtrans.verifyNotification(notifikasi)) fail('Signature webhook Midtrans tidak valid.');
  return applyGatewayStatus(notifikasi);
}

function expireStaleQr() {
  return withTransaction(async (connection) => {
    const [rows] = await connection.execute(
      "SELECT * FROM pembayaran_qr WHERE sumber = 'lokal' AND status = 'menunggu' AND expired_at < NOW()"
    );
    for (const qr of rows) {
      const [result] = await connection.execute(
        "UPDATE pembayaran_qr SET status = 'kedaluwarsa' WHERE id = ? AND status = 'menunggu'",
        [qr.id]
      );
      if (result.affectedRows) await restoreStatusTransaksi(qr, connection);
    }
    return rows.length;
  });
}

function cancelQrPayment(id) {
  return withTransaction(async (connection) => {
    const [rows] = await connection.execute('SELECT * FROM pembayaran_qr WHERE id = ? FOR UPDATE', [id]);
    const qr = rows[0];
    if (!qr) fail('Pembayaran QR tidak ditemukan.');
    if (qr.status !== 'menunggu') fail('Hanya QR berstatus menunggu yang dapat dibatalkan.');
    if (qr.sumber !== 'lokal') fail('Pembayaran Midtrans dibatalkan melalui status gateway.');

    await connection.execute("UPDATE pembayaran_qr SET status = 'batal' WHERE id = ?", [id]);
    await restoreStatusTransaksi(qr, connection);
    return id;
  });
}

module.exports = {
  QR_DURASI_MENIT,
  listQrPayments,
  findQrPayment,
  findQrPaymentByTransaksi,
  createPayment,
  confirmQrPayment,
  applyQrisNotification,
  applyGatewayStatus,
  expireStaleQr,
  cancelQrPayment,
  invalidateQr
};
