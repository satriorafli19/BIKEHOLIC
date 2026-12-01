const transaksiModel = require('../models/transaksi');
const masterModel = require('../models/master');
const pembayaranModel = require('../models/pembayaran');
const { asyncHandler, text, nullable, required, toNumber, fail, pagination } = require('../utils/helpers');

function parseDetails(body, priceField) {
  const ids = [].concat(body.id_motor || []);
  const quantities = [].concat(body.qty || []);
  const prices = [].concat(body[priceField] || []);
  const details = [];

  for (let index = 0; index < ids.length; index += 1) {
    if (!text(ids[index])) continue;
    details.push({
      id_motor: toNumber(ids[index], 'Motor', { integer: true, min: 1 }),
      qty: toNumber(quantities[index], 'Quantity', { integer: true, min: 1 }),
      [priceField]: toNumber(prices[index], 'Harga', { min: 0 })
    });
  }
  if (!details.length) fail('Tambahkan minimal satu baris motor.');
  return details;
}

async function formOptions() {
  const [suppliers, pelanggan, motors, penjualanKredit] = await Promise.all([
    masterModel.all('supplier'),
    masterModel.all('pelanggan'),
    transaksiModel.allMotorOptions(),
    transaksiModel.allPenjualanKredit()
  ]);
  return { suppliers, pelanggan, motors, penjualanKredit };
}

const pembelianIndex = asyncHandler(async (req, res) => {
  await pembayaranModel.expireStaleQr();
  const { page, limit, offset } = pagination(req.query);
  const search = text(req.query.q);
  const result = await transaksiModel.listPembelian({ search, limit, offset });
  res.render('pembelian/index', {
    title: 'Data Pembelian',
    rows: result.rows,
    total: result.total,
    page,
    pages: Math.max(1, Math.ceil(result.total / limit)),
    search
  });
});

const pembelianCreate = asyncHandler(async (_req, res) => {
  const { suppliers, motors } = await formOptions();
  res.render('pembelian/form', {
    title: 'Tambah Pembelian',
    item: {},
    details: [],
    suppliers,
    motors,
    action: '/pembelian'
  });
});

const pembelianStore = asyncHandler(async (req, res) => {
  required(req.body, ['id_supplier', 'tanggal']);
  const data = {
    id_supplier: toNumber(req.body.id_supplier, 'Supplier', { integer: true, min: 1 }),
    tanggal: text(req.body.tanggal),
    keterangan: nullable(req.body.keterangan),
    details: parseDetails(req.body, 'harga_beli')
  };
  await transaksiModel.createPembelian(data, req.user.id);
  req.flash('success', 'Pembelian berhasil disimpan dan stok motor bertambah.');
  res.redirect('/pembelian');
});

const pembelianEdit = asyncHandler(async (req, res) => {
  const item = await transaksiModel.findPembelian(req.params.id);
  if (!item) fail('Pembelian tidak ditemukan.');
  const [details, { suppliers, motors }] = await Promise.all([
    transaksiModel.detailPembelian(item.id),
    formOptions()
  ]);
  res.render('pembelian/form', {
    title: 'Ubah Pembelian',
    item,
    details,
    suppliers,
    motors,
    action: `/pembelian/${item.id}/update`
  });
});

const pembelianUpdate = asyncHandler(async (req, res) => {
  required(req.body, ['id_supplier', 'tanggal']);
  const data = {
    id_supplier: toNumber(req.body.id_supplier, 'Supplier', { integer: true, min: 1 }),
    tanggal: text(req.body.tanggal),
    keterangan: nullable(req.body.keterangan),
    details: parseDetails(req.body, 'harga_beli')
  };
  await transaksiModel.updatePembelian(req.params.id, data);
  req.flash('success', 'Pembelian berhasil diubah.');
  res.redirect('/pembelian');
});

const pembelianCancel = asyncHandler(async (req, res) => {
  await transaksiModel.cancelPembelian(req.params.id);
  req.flash('success', 'Pembelian dibatalkan dan stok motor disesuaikan.');
  res.redirect('/pembelian');
});

const penjualanIndex = asyncHandler(async (req, res) => {
  await pembayaranModel.expireStaleQr();
  const { page, limit, offset } = pagination(req.query);
  const search = text(req.query.q);
  const result = await transaksiModel.listPenjualan({ search, limit, offset });
  res.render('penjualan/index', {
    title: 'Data Penjualan',
    rows: result.rows,
    total: result.total,
    page,
    pages: Math.max(1, Math.ceil(result.total / limit)),
    search
  });
});

const penjualanCreate = asyncHandler(async (_req, res) => {
  const { pelanggan, motors } = await formOptions();
  res.render('penjualan/form', {
    title: 'Tambah Penjualan',
    item: {},
    details: [],
    pelanggan,
    motors,
    action: '/penjualan'
  });
});

function parsePenjualan(body) {
  required(body, ['id_pelanggan', 'tanggal', 'metode_bayar', 'diskon', 'pajak']);
  const details = parseDetails(body, 'harga_jual');
  const metodeBayar = text(body.metode_bayar);
  if (!['tunai', 'kredit', 'qr'].includes(metodeBayar)) fail('Metode bayar tidak valid.');

  const subtotal = details.reduce((sum, detail) => sum + detail.qty * detail.harga_jual, 0);
  const diskon = toNumber(body.diskon, 'Diskon', { min: 0 });
  const pajak = toNumber(body.pajak, 'Pajak', { min: 0 });
  const dp = metodeBayar === 'qr' ? 0 : toNumber(body.dp || 0, 'DP', { min: 0 });
  const grandTotal = subtotal - diskon + pajak;
  if (grandTotal < 0) fail('Diskon tidak boleh melebihi total penjualan.');

  let tenorBulan = null;
  let angsuranPerBulan = 0;
  if (metodeBayar === 'kredit') {
    tenorBulan = toNumber(body.tenor_bulan, 'Tenor', { integer: true, min: 1, max: 120 });
    angsuranPerBulan = Math.ceil((grandTotal - dp) / tenorBulan);
    if (angsuranPerBulan <= 0) fail('DP tidak boleh melebihi total penjualan.');
  }

  return {
    id_pelanggan: toNumber(body.id_pelanggan, 'Pelanggan', { integer: true, min: 1 }),
    tanggal: text(body.tanggal),
    metode_bayar: metodeBayar,
    dp,
    tenor_bulan: tenorBulan,
    diskon,
    pajak,
    keterangan: nullable(body.keterangan),
    details,
    angsuran_per_bulan: angsuranPerBulan
  };
}

const penjualanStore = asyncHandler(async (req, res) => {
  const data = parsePenjualan(req.body);
  await transaksiModel.createPenjualan(data, req.user.id);
  req.flash('success', 'Penjualan berhasil disimpan dan stok motor berkurang.');
  res.redirect('/penjualan');
});

const penjualanEdit = asyncHandler(async (req, res) => {
  const item = await transaksiModel.findPenjualan(req.params.id);
  if (!item) fail('Penjualan tidak ditemukan.');
  const [details, { pelanggan, motors }] = await Promise.all([
    transaksiModel.detailPenjualan(item.id),
    formOptions()
  ]);
  res.render('penjualan/form', {
    title: 'Ubah Penjualan',
    item,
    details,
    pelanggan,
    motors,
    action: `/penjualan/${item.id}/update`
  });
});

const penjualanUpdate = asyncHandler(async (req, res) => {
  const data = parsePenjualan(req.body);
  await transaksiModel.updatePenjualan(req.params.id, data);
  req.flash('success', 'Penjualan berhasil diubah.');
  res.redirect('/penjualan');
});

const penjualanCancel = asyncHandler(async (req, res) => {
  await transaksiModel.cancelPenjualan(req.params.id);
  req.flash('success', 'Penjualan dibatalkan dan stok motor dikembalikan.');
  res.redirect('/penjualan');
});

const angsuranIndex = asyncHandler(async (req, res) => {
  const { page, limit, offset } = pagination(req.query);
  const search = text(req.query.q);
  const result = await transaksiModel.listAngsuran({ search, limit, offset });
  res.render('angsuran/index', {
    title: 'Data Angsuran',
    rows: result.rows,
    total: result.total,
    page,
    pages: Math.max(1, Math.ceil(result.total / limit)),
    search
  });
});

const angsuranCreate = asyncHandler(async (_req, res) => {
  const { penjualanKredit } = await formOptions();
  res.render('angsuran/form', {
    title: 'Tambah Angsuran',
    item: {},
    penjualanKredit,
    action: '/angsuran'
  });
});

async function parseAngsuran(body, excludeId = 0) {
  required(body, ['id_penjualan', 'angsuran_ke', 'tanggal_jatuh_tempo', 'jumlah', 'status_bayar']);
  const data = {
    id_penjualan: toNumber(body.id_penjualan, 'Penjualan', { integer: true, min: 1 }),
    angsuran_ke: toNumber(body.angsuran_ke, 'Angsuran ke', { integer: true, min: 1 }),
    tanggal_jatuh_tempo: text(body.tanggal_jatuh_tempo),
    jumlah: toNumber(body.jumlah, 'Jumlah', { min: 0 }),
    status_bayar: text(body.status_bayar),
    tanggal_bayar: nullable(body.tanggal_bayar)
  };
  if (!['belum', 'lunas'].includes(data.status_bayar)) fail('Status bayar tidak valid.');
  if (data.status_bayar === 'lunas' && !data.tanggal_bayar) {
    fail('Tanggal bayar wajib diisi bila angsuran lunas.');
  }
  if (data.status_bayar === 'belum') data.tanggal_bayar = null;

  const duplicate = await transaksiModel.findDuplicateAngsuran(data.id_penjualan, data.angsuran_ke, excludeId);
  if (duplicate) fail('Nomor angsuran untuk penjualan ini sudah digunakan.');
  return data;
}

const angsuranStore = asyncHandler(async (req, res) => {
  const data = await parseAngsuran(req.body);
  await transaksiModel.createAngsuran(data);
  req.flash('success', 'Angsuran berhasil ditambahkan.');
  res.redirect('/angsuran');
});

const angsuranEdit = asyncHandler(async (req, res) => {
  const item = await transaksiModel.findAngsuran(req.params.id);
  if (!item) fail('Angsuran tidak ditemukan.');
  const { penjualanKredit } = await formOptions();
  res.render('angsuran/form', {
    title: 'Ubah Angsuran',
    item,
    penjualanKredit,
    action: `/angsuran/${item.id}/update`
  });
});

const angsuranUpdate = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!await transaksiModel.findAngsuran(id)) fail('Angsuran tidak ditemukan.');
  const data = await parseAngsuran(req.body, id);
  await transaksiModel.updateAngsuran(id, data);
  req.flash('success', 'Angsuran berhasil diubah.');
  res.redirect('/angsuran');
});

const angsuranDestroy = asyncHandler(async (req, res) => {
  await transaksiModel.deleteAngsuran(req.params.id);
  req.flash('success', 'Angsuran berhasil dihapus.');
  res.redirect('/angsuran');
});

const angsuranPaid = asyncHandler(async (req, res) => {
  if (!await transaksiModel.findAngsuran(req.params.id)) fail('Angsuran tidak ditemukan.');
  await transaksiModel.markAngsuranPaid(req.params.id);
  req.flash('success', 'Angsuran ditandai lunas.');
  res.redirect('/angsuran');
});

module.exports = {
  pembelianIndex,
  pembelianCreate,
  pembelianStore,
  pembelianEdit,
  pembelianUpdate,
  pembelianCancel,
  penjualanIndex,
  penjualanCreate,
  penjualanStore,
  penjualanEdit,
  penjualanUpdate,
  penjualanCancel,
  angsuranIndex,
  angsuranCreate,
  angsuranStore,
  angsuranEdit,
  angsuranUpdate,
  angsuranDestroy,
  angsuranPaid
};
