const masterModel = require('../models/master');
const { saveImage, deleteImage } = require('../services/storage');
const { asyncHandler, text, nullable, required, toNumber, fail, pagination } = require('../utils/helpers');

async function normalizeMotor(body, file) {
  const data = {
    kode_motor: text(body.kode_motor),
    id_supplier: toNumber(body.id_supplier, 'Supplier', { integer: true, min: 1 }),
    merk: text(body.merk),
    tipe: text(body.tipe),
    warna: nullable(body.warna),
    tahun: toNumber(body.tahun, 'Tahun', { integer: true, min: 1900, max: 2100 }),
    no_mesin: text(body.no_mesin),
    no_rangka: text(body.no_rangka),
    harga_beli: toNumber(body.harga_beli, 'Harga beli', { min: 0 }),
    harga_jual: toNumber(body.harga_jual, 'Harga jual', { min: 0 }),
    stok: toNumber(body.stok, 'Stok', { integer: true, min: 0 }),
    status: text(body.status)
  };
  required(data, ['kode_motor', 'merk', 'tipe', 'no_mesin', 'no_rangka', 'status']);
  if (!['tersedia', 'terjual'].includes(data.status)) fail('Status motor tidak valid.');
  if (file) data.gambar = await saveImage(file);
  return data;
}

function normalizePelanggan(body) {
  const data = {
    kode_pelanggan: text(body.kode_pelanggan),
    nama: text(body.nama),
    alamat: nullable(body.alamat),
    telepon: nullable(body.telepon),
    email: nullable(body.email),
    no_ktp: nullable(body.no_ktp),
    jenis_kelamin: nullable(body.jenis_kelamin)
  };
  required(data, ['kode_pelanggan', 'nama']);
  if (data.jenis_kelamin && !['L', 'P'].includes(data.jenis_kelamin)) fail('Jenis kelamin tidak valid.');
  return data;
}

function normalizeSupplier(body) {
  const data = {
    kode_supplier: text(body.kode_supplier),
    nama: text(body.nama),
    alamat: nullable(body.alamat),
    telepon: nullable(body.telepon),
    email: nullable(body.email)
  };
  required(data, ['kode_supplier', 'nama']);
  return data;
}

const NORMALIZERS = {
  motor: normalizeMotor,
  pelanggan: normalizePelanggan,
  supplier: normalizeSupplier
};

function createController(entity, folder, label) {
  const index = asyncHandler(async (req, res) => {
    const { page, limit, offset } = pagination(req.query);
    const search = text(req.query.q);
    const result = await masterModel.list(entity, { search, limit, offset });
    res.render(`${folder}/index`, {
      title: `Data ${label}`,
      rows: result.rows,
      total: result.total,
      page,
      pages: Math.max(1, Math.ceil(result.total / limit)),
      search
    });
  });

  const create = asyncHandler(async (_req, res) => {
    const extras = entity === 'motor' ? { suppliers: await masterModel.all('supplier') } : {};
    res.render(`${folder}/form`, {
      title: `Tambah ${label}`,
      item: {},
      action: `/${entity}`,
      ...extras
    });
  });

  const store = asyncHandler(async (req, res) => {
    const data = await NORMALIZERS[entity](req.body, req.file);
    try {
      await masterModel.create(entity, data);
    } catch (error) {
      if (data.gambar) await deleteImage(data.gambar);
      throw error;
    }
    req.flash('success', `${label} berhasil ditambahkan.`);
    res.redirect(`/${entity}`);
  });

  const edit = asyncHandler(async (req, res) => {
    const item = await masterModel.findById(entity, req.params.id);
    if (!item) fail(`${label} tidak ditemukan.`);
    const extras = entity === 'motor' ? { suppliers: await masterModel.all('supplier') } : {};
    res.render(`${folder}/form`, {
      title: `Ubah ${label}`,
      item,
      action: `/${entity}/${req.params.id}/update`,
      ...extras
    });
  });

  const update = asyncHandler(async (req, res) => {
    const existing = await masterModel.findById(entity, req.params.id);
    if (!existing) fail(`${label} tidak ditemukan.`);
    const data = await NORMALIZERS[entity](req.body, req.file);
    try {
      await masterModel.update(entity, req.params.id, data);
    } catch (error) {
      if (req.file && data.gambar) await deleteImage(data.gambar);
      throw error;
    }
    if (req.file && existing.gambar) await deleteImage(existing.gambar);
    req.flash('success', `${label} berhasil diubah.`);
    res.redirect(`/${entity}`);
  });

  const destroy = asyncHandler(async (req, res) => {
    const existing = await masterModel.findById(entity, req.params.id);
    if (!existing) fail(`${label} tidak ditemukan.`);
    if (entity === 'motor') {
      const [pembelian, penjualan] = await Promise.all([
        masterModel.countReference('pembelian_detail', 'id_motor', req.params.id),
        masterModel.countReference('penjualan_detail', 'id_motor', req.params.id)
      ]);
      if (Number(pembelian.total) > 0 || Number(penjualan.total) > 0) {
        fail('Motor masih digunakan oleh transaksi pembelian atau penjualan.');
      }
    }
    if (entity === 'supplier') {
      const used = await masterModel.countMotorBySupplier(req.params.id);
      if (Number(used.total) > 0) fail('Supplier masih digunakan oleh data motor.');
    }
    if (entity === 'pelanggan') {
      const used = await masterModel.countSalesByPelanggan(req.params.id);
      if (Number(used.total) > 0) fail('Pelanggan masih memiliki transaksi penjualan.');
    }
    await masterModel.remove(entity, req.params.id);
    if (entity === 'motor') await deleteImage(existing.gambar);
    req.flash('success', `${label} berhasil dihapus.`);
    res.redirect(`/${entity}`);
  });

  return { index, create, store, edit, update, destroy };
}

module.exports = {
  motor: createController('motor', 'motor', 'Motor'),
  pelanggan: createController('pelanggan', 'pelanggan', 'Pelanggan'),
  supplier: createController('supplier', 'supplier', 'Supplier')
};
