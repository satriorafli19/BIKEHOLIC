const fs = require('node:fs');
const path = require('node:path');
const mysql = require('mysql2/promise');
const { db } = require('../src/config/env');

async function main() {
  const connection = await mysql.createConnection({
    host: db.host,
    port: db.port,
    user: db.user,
    password: db.password,
    ssl: db.ssl,
    multipleStatements: true
  });

  try {
    await connection.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
    await connection.query(fs.readFileSync(path.join(__dirname, 'migrate_gambar_mediumtext.sql'), 'utf8'));
    await connection.query(fs.readFileSync(path.join(__dirname, 'migrate_qr.sql'), 'utf8'));
    await connection.query(fs.readFileSync(path.join(__dirname, 'migrate_qr_gateway.sql'), 'utf8'));
    await connection.query(fs.readFileSync(path.join(__dirname, 'migrate_pembayaran_metode.sql'), 'utf8'));
    await connection.query(fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8'));

    const tables = ['users', 'roles', 'permissions', 'supplier', 'pelanggan', 'motor', 'pembelian', 'penjualan', 'angsuran', 'pembayaran_qr'];
    const counts = await Promise.all(tables.map(async (table) => {
      const [rows] = await connection.query(`SELECT COUNT(*) AS total FROM ${table}`);
      return `${table}: ${rows[0].total}`;
    }));
    console.log('Database siap digunakan.');
    console.log(counts.join(' | '));
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error('Gagal menyiapkan database:', error.message);
  process.exitCode = 1;
});
