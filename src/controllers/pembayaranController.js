const QRCode = require('qrcode');
const pembayaranModel = require('../models/pembayaran');
const midtrans = require('../services/midtrans');
const env = require('../config/env');
const { asyncHandler, text, required, toNumber, fail, pagination, ValidationError } = require('../utils/helpers');

const pembayaranIndex = asyncHandler(async (req, res) => {
  await pembayaranModel.expireStaleQr();
  const { page, limit, offset } = pagination(req.query);
  const search = text(req.query.q);
  const result = await pembayaranModel.listQrPayments({ search, limit, offset });
  res.render('pembayaran/index', {
    title: 'Pembayaran QR',
    rows: result.rows,
    total: result.total,
    page,
    pages: Math.max(1, Math.ceil(result.total / limit)),
    search
  });
});

const pembayaranStore = asyncHandler(async (req, res) => {
  required(req.body, ['modul', 'id_transaksi']);
  const modul = text(req.body.modul);
  const idTransaksi = toNumber(req.body.id_transaksi, 'Transaksi', { integer: true, min: 1 });
  const metode = text(req.body.metode) || (env.qrMode === 'midtrans' ? 'qris' : 'lokal');
  const id = await pembayaranModel.createPayment(modul, idTransaksi, metode);
  req.flash('success', metode === 'snap'
    ? 'Pembayaran Midtrans dibuat. Pilih metode: VA, GoPay, ShopeePay, QRIS, atau lainnya.'
    : metode === 'qris'
      ? 'QRIS Midtrans dibuat. Pindai dengan DANA atau aplikasi m-banking.'
      : 'QR pembayaran dibuat. Konfirmasi setelah nominal diterima.');
  res.redirect(`/pembayaran/${id}`);
});

const pembayaranTerkait = asyncHandler(async (req, res) => {
  await pembayaranModel.expireStaleQr();
  const idTransaksi = toNumber(req.params.id, 'Transaksi', { integer: true, min: 1 });
  const item = await pembayaranModel.findQrPaymentByTransaksi(req.params.modul, idTransaksi);
  if (!item) fail('QR pembayaran untuk transaksi ini tidak ditemukan.');
  res.redirect(`/pembayaran/${item.id}`);
});

const pembayaranShow = asyncHandler(async (req, res) => {
  await pembayaranModel.expireStaleQr();
  const item = await pembayaranModel.findQrPayment(req.params.id);
  if (!item) fail('Pembayaran QR tidak ditemukan.');
  let qrDataUrl = null;
  let qrError = '';
  if (item.sumber === 'midtrans') {
    if (item.status === 'menunggu' && item.gateway_transaction_id) {
      try {
        qrDataUrl = await midtrans.fetchQrImage(item.gateway_transaction_id);
      } catch (error) {
        qrError = error.message;
      }
    }
  } else if (item.sumber === 'lokal') {
    qrDataUrl = await QRCode.toDataURL(item.payload, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#111827', light: '#ffffff' }
    });
  }
  res.render('pembayaran/qr', { title: 'Detail Pembayaran', item, qrDataUrl, qrError });
});

const pembayaranConfirm = asyncHandler(async (req, res) => {
  await pembayaranModel.expireStaleQr();
  await pembayaranModel.confirmQrPayment(req.params.id, req.user.id, text(req.body.kode_konfirmasi));
  req.flash('success', 'Pembayaran QR dikonfirmasi dan transaksi ditandai lunas.');
  res.redirect(`/pembayaran/${req.params.id}`);
});

const pembayaranCancel = asyncHandler(async (req, res) => {
  await pembayaranModel.cancelQrPayment(req.params.id);
  req.flash('success', 'QR pembayaran dibatalkan.');
  res.redirect('/pembayaran');
});

const pembayaranWebhook = asyncHandler(async (req, res) => {
  try {
    const result = await pembayaranModel.applyQrisNotification(req.body);
    res.status(200).json({ received: true, ...result });
  } catch (error) {
    if (error instanceof ValidationError) {
      return res.status(401).json({ received: false, message: error.message });
    }
    throw error;
  }
});

const pembayaranSync = asyncHandler(async (req, res) => {
  const item = await pembayaranModel.findQrPayment(req.params.id);
  if (!item) fail('Pembayaran tidak ditemukan.');
  if (!['midtrans', 'snap'].includes(item.sumber)) fail('Pembayaran ini bukan transaksi Midtrans.');
  const status = await midtrans.getStatus(item.gateway_transaction_id || item.no_faktur);
  const result = await pembayaranModel.applyGatewayStatus(status.raw);
  req.flash(result.diubah ? 'success' : 'info', result.diubah
    ? `Status pembayaran diperbarui menjadi ${result.status}.`
    : 'Status pembayaran belum berubah.');
  res.redirect(`/pembayaran/${req.params.id}`);
});

module.exports = {
  pembayaranIndex,
  pembayaranStore,
  pembayaranTerkait,
  pembayaranShow,
  pembayaranConfirm,
  pembayaranCancel,
  pembayaranWebhook,
  pembayaranSync
};
