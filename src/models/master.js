const { query, queryOne } = require('../config/database');

const ENTITIES = {
  motor: {
    table: 'motor',
    codeField: 'kode_motor',
    select: `SELECT m.*, s.nama AS nama_supplier FROM motor m
             LEFT JOIN supplier s ON s.id = m.id_supplier`,
    countFrom: 'motor m LEFT JOIN supplier s ON s.id = m.id_supplier',
    searchFields: ['m.kode_motor', 'm.merk', 'm.tipe', 'm.no_mesin'],
    orderColumn: 'm.id',
    fields: ['kode_motor', 'id_supplier', 'merk', 'tipe', 'warna', 'tahun', 'no_mesin', 'no_rangka', 'harga_beli', 'harga_jual', 'stok', 'gambar', 'status']
  },
  pelanggan: {
    table: 'pelanggan',
    codeField: 'kode_pelanggan',
    select: 'SELECT * FROM pelanggan',
    countFrom: 'pelanggan',
    searchFields: ['kode_pelanggan', 'nama', 'telepon', 'no_ktp'],
    orderColumn: 'id',
    fields: ['kode_pelanggan', 'nama', 'alamat', 'telepon', 'email', 'no_ktp', 'jenis_kelamin']
  },
  supplier: {
    table: 'supplier',
    codeField: 'kode_supplier',
    select: 'SELECT * FROM supplier',
    countFrom: 'supplier',
    searchFields: ['kode_supplier', 'nama', 'telepon', 'email'],
    orderColumn: 'id',
    fields: ['kode_supplier', 'nama', 'alamat', 'telepon', 'email']
  }
};

function configOf(entity) {
  const config = ENTITIES[entity];
  if (!config) throw new Error(`Entitas tidak dikenal: ${entity}`);
  return config;
}

async function list(entity, { search = '', limit, offset } = {}) {
  const config = configOf(entity);
  const where = [];
  const params = [];
  if (search) {
    const clauses = config.searchFields.map((field) => `${field} LIKE ?`);
    where.push(`(${clauses.join(' OR ')})`);
    params.push(...clauses.map(() => `%${search}%`));
  }
  const clause = where.length ? ` WHERE ${where.join(' AND ')}` : '';
  const [rows, counts] = await Promise.all([
    query(`${config.select}${clause} ORDER BY ${config.orderColumn} DESC LIMIT ? OFFSET ?`, [...params, limit, offset]),
    query(`SELECT COUNT(*) AS total FROM ${config.countFrom}${clause}`, params)
  ]);
  return { rows, total: counts[0].total };
}

function findById(entity, id) {
  const config = configOf(entity);
  return queryOne(`${config.select} WHERE ${config.orderColumn} = ?`, [id]);
}

function all(entity) {
  const config = configOf(entity);
  return query(`SELECT * FROM ${config.table} ORDER BY nama ASC, id ASC`);
}

async function create(entity, data) {
  const config = configOf(entity);
  const fields = config.fields.filter((field) => data[field] !== undefined);
  const placeholders = fields.map(() => '?').join(', ');
  const values = fields.map((field) => data[field]);
  const result = await query(`INSERT INTO ${config.table} (${fields.join(', ')}) VALUES (${placeholders})`, values);
  return result.insertId;
}

async function update(entity, id, data) {
  const config = configOf(entity);
  const fields = config.fields.filter((field) => data[field] !== undefined);
  const assignments = fields.map((field) => `${field} = ?`).join(', ');
  if (assignments) {
    await query(`UPDATE ${config.table} SET ${assignments} WHERE id = ?`, [...fields.map((field) => data[field]), id]);
  }
}

function remove(entity, id) {
  const config = configOf(entity);
  return query(`DELETE FROM ${config.table} WHERE id = ?`, [id]);
}

function countMotorBySupplier(id) {
  return queryOne('SELECT COUNT(*) AS total FROM motor WHERE id_supplier = ?', [id]);
}

function countSalesByPelanggan(id) {
  return queryOne('SELECT COUNT(*) AS total FROM penjualan WHERE id_pelanggan = ?', [id]);
}

function countReference(table, column, id) {
  return queryOne(`SELECT COUNT(*) AS total FROM ${table} WHERE ${column} = ?`, [id]);
}

module.exports = {
  ENTITIES,
  list,
  findById,
  all,
  create,
  update,
  remove,
  countMotorBySupplier,
  countSalesByPelanggan,
  countReference
};
