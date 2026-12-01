const laporanModel = require('../models/laporan');
const { asyncHandler, text, csvCell, formatRupiah } = require('../utils/helpers');

const JENIS = {
  penjualan: {
    title: 'Laporan Penjualan',
    view: 'laporan/penjualan',
    filename: 'laporan-penjualan.csv',
    header: ['No Faktur', 'Tanggal', 'Pelanggan', 'Kasir', 'Metode Bayar', 'Diskon', 'Pajak', 'Grand Total', 'Status'],
    columns: (row) => [
      row.no_faktur, row.tanggal, row.nama_pelanggan, row.nama_user, row.metode_bayar,
      row.diskon, row.pajak, row.grand_total, row.status
    ]
  },
  stok: {
    title: 'Laporan Stok',
    view: 'laporan/stok',
    filename: 'laporan-stok.csv',
    header: ['Kode', 'Merk', 'Tipe', 'Warna', 'Tahun', 'Supplier', 'Stok', 'Harga Beli', 'Harga Jual', 'Status'],
    columns: (row) => [
      row.kode_motor, row.merk, row.tipe, row.warna, row.tahun, row.nama_supplier,
      row.stok, row.harga_beli, row.harga_jual, row.status
    ]
  },
  angsuran: {
    title: 'Laporan Angsuran',
    view: 'laporan/angsuran',
    filename: 'laporan-angsuran.csv',
    header: ['No Faktur', 'Pelanggan', 'Angsuran Ke', 'Jatuh Tempo', 'Jumlah', 'Status Bayar', 'Tanggal Bayar'],
    columns: (row) => [
      row.no_faktur, row.nama_pelanggan, row.angsuran_ke, row.tanggal_jatuh_tempo,
      row.jumlah, row.status_bayar, row.tanggal_bayar
    ]
  }
};

function judul(jenis) {
  const meta = JENIS[jenis];
  if (!meta) throw new Error('Jenis laporan tidak ditemukan.');
  return meta;
}

function ringkasan(jenis, rows) {
  if (jenis === 'penjualan') {
    return {
      label: 'Total Penjualan',
      nilai: formatRupiah(rows.filter((row) => row.status !== 'batal').reduce((sum, row) => sum + Number(row.grand_total), 0))
    };
  }
  if (jenis === 'stok') {
    return {
      label: 'Total Nilai Stok',
      nilai: formatRupiah(rows.reduce((sum, row) => sum + Number(row.stok) * Number(row.harga_beli), 0))
    };
  }
  return {
    label: 'Total Angsuran',
    nilai: formatRupiah(rows.reduce((sum, row) => sum + Number(row.jumlah), 0))
  };
}

function sendCsv(res, meta, rows) {
  const lines = [meta.header, ...rows.map(meta.columns)]
    .map((cells) => cells.map(csvCell).join(';'))
    .join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${meta.filename}"`);
  res.send(`\ufeff${lines}`);
}

function createReport(jenis) {
  const show = asyncHandler(async (req, res) => {
    const meta = judul(jenis);
    const awal = text(req.query.periode_awal);
    const akhir = text(req.query.periode_akhir);
    const rows = await laporanModel[jenis](awal, akhir);
    res.render(meta.view, {
      title: meta.title,
      jenis,
      rows,
      awal,
      akhir,
      summary: ringkasan(jenis, rows)
    });
  });

  const exportCsv = asyncHandler(async (req, res) => {
    const meta = judul(jenis);
    const rows = await laporanModel[jenis](text(req.query.periode_awal), text(req.query.periode_akhir));
    sendCsv(res, meta, rows);
  });

  return { show, exportCsv };
}

module.exports = {
  penjualan: createReport('penjualan'),
  stok: createReport('stok'),
  angsuran: createReport('angsuran')
};
