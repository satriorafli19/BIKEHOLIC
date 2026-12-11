const fs = require('node:fs');
const path = require('node:path');
const mysql = require('mysql2/promise');
const { db } = require('../src/config/env');

const MIGRATIONS = [
  'migrate_gambar_mediumtext.sql',
  'migrate_qr.sql',
  'migrate_qr_gateway.sql',
  'migrate_pembayaran_metode.sql'
];

const EXPECTED_COLUMNS = {
  motor: ['gambar'],
  pembelian: ['status_bayar', 'tanggal_bayar'],
  penjualan: ['tanggal_bayar'],
  pembayaran_qr: [
    'status_sebelumnya',
    'id_user_konfirmasi',
    'sumber',
    'gateway_transaction_id',
    'gateway_status',
    'metode',
    'snap_token',
    'snap_redirect_url',
    'payment_type',
    'payment_name',
    'va_number',
    'biller_code',
    'bill_key',
    'deeplink_url',
    'payment_code'
  ]
};

function stripUseStatements(sql) {
  return sql.replace(/^\s*USE\s+[^;]+;/gim, '');
}

async function tableExists(connection, table) {
  const [rows] = await connection.query(
    'SELECT COUNT(*) AS total FROM information_schema.tables WHERE table_schema = ? AND table_name = ?',
    [db.database, table]
  );
  return Number(rows[0].total) > 0;
}

async function existingColumns(connection) {
  const [rows] = await connection.query(
    'SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = ?',
    [db.database]
  );
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.table_name)) map.set(row.table_name, new Set());
    map.get(row.table_name).add(row.column_name);
  }
  return map;
}

async function main() {
  console.log(`Target database: ${db.user}@${db.host}:${db.port}/${db.database} (SSL ${db.ssl ? 'aktif' : 'nonaktif'})`);

  const connection = await mysql.createConnection({
    host: db.host,
    port: db.port,
    user: db.user,
    password: db.password,
    database: db.database,
    ssl: db.ssl,
    multipleStatements: true,
    connectTimeout: 15000
  });

  try {
    if (!(await tableExists(connection, 'pembayaran_qr'))) {
      throw new Error(`Database ${db.database} belum memiliki tabel dasar. Jalankan schema.sql terlebih dahulu.`);
    }

    for (const file of MIGRATIONS) {
      const sql = fs.readFileSync(path.join(__dirname, file), 'utf8');
      await connection.query(stripUseStatements(sql));
      console.log(`OK  ${file}`);
    }

    const columns = await existingColumns(connection);
    let missing = 0;
    for (const [table, expected] of Object.entries(EXPECTED_COLUMNS)) {
      const found = columns.get(table) || new Set();
      const absent = expected.filter((column) => !found.has(column));
      if (absent.length) {
        missing += 1;
        console.error(`MISS ${table}: ${absent.join(', ')}`);
      } else {
        console.log(`OK  ${table}: ${expected.length} kolom sesuai`);
      }
    }

    if (missing) {
      throw new Error('Masih ada kolom yang belum terbentuk. Periksa pesan MISS di atas.');
    }

    console.log('Migrasi selesai. Skema database sudah lengkap.');
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error('Gagal migrasi:', error.code ? `${error.code} - ${error.message}` : error.message);
  process.exitCode = 1;
});
