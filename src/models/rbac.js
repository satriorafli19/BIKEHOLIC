const { query, queryOne } = require('../config/database');

async function audit(connection, actorId, aksi, entity, entityId, detail) {
  await connection.execute(
    'INSERT INTO audit_logs (actor_id, aksi, entity, entity_id, detail) VALUES (?, ?, ?, ?, ?)',
    [actorId, aksi, entity, entityId, detail || null]
  );
}

async function syncLinks(connection, table, keyColumn, valueColumn, key, values) {
  await connection.execute(`DELETE FROM ${table} WHERE ${keyColumn} = ?`, [key]);
  for (const value of values) {
    await connection.execute(
      `INSERT INTO ${table} (${keyColumn}, ${valueColumn}) VALUES (?, ?)`,
      [key, value]
    );
  }
}

function listUsers() {
  return query(`SELECT u.*, GROUP_CONCAT(r.nama ORDER BY r.nama SEPARATOR ', ') AS daftar_role
                  FROM users u
                  LEFT JOIN user_roles ur ON ur.user_id = u.id
                  LEFT JOIN roles r ON r.id = ur.role_id
                 GROUP BY u.id
                 ORDER BY u.id ASC`);
}

function findUser(id) {
  return queryOne('SELECT id, username, nama, email, status FROM users WHERE id = ?', [id]);
}

async function createUser(data) {
  const result = await query(
    'INSERT INTO users (username, password_hash, nama, email, status) VALUES (?, ?, ?, ?, ?)',
    [data.username, data.password_hash, data.nama, data.email || null, data.status]
  );
  return result.insertId;
}

async function updateUser(id, data) {
  const fields = [];
  const values = [];
  for (const field of ['username', 'nama', 'email', 'status']) {
    if (data[field] !== undefined) {
      fields.push(`${field} = ?`);
      values.push(data[field]);
    }
  }
  if (data.password_hash) {
    fields.push('password_hash = ?');
    values.push(data.password_hash);
  }
  if (fields.length) {
    await query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, [...values, id]);
  }
}

function deleteUser(id) {
  return query('DELETE FROM users WHERE id = ?', [id]);
}

function userRoleIds(id) {
  return query('SELECT role_id FROM user_roles WHERE user_id = ?', [id]).then((rows) => rows.map((row) => row.role_id));
}

function allRoles() {
  return query('SELECT * FROM roles ORDER BY kode ASC');
}

function listRoles() {
  return query(`SELECT r.*,
                       (SELECT COUNT(*) FROM role_permissions rp WHERE rp.role_id = r.id) AS jumlah_permission,
                       (SELECT COUNT(*) FROM user_roles ur WHERE ur.role_id = r.id) AS jumlah_user
                  FROM roles r ORDER BY r.id ASC`);
}

function findRole(id) {
  return queryOne('SELECT * FROM roles WHERE id = ?', [id]);
}

async function createRole(data) {
  const result = await query(
    'INSERT INTO roles (kode, nama, deskripsi) VALUES (?, ?, ?)',
    [data.kode, data.nama, data.deskripsi || null]
  );
  return result.insertId;
}

async function updateRole(id, data) {
  await query('UPDATE roles SET kode = ?, nama = ?, deskripsi = ? WHERE id = ?', [
    data.kode,
    data.nama,
    data.deskripsi || null,
    id
  ]);
}

function deleteRole(id) {
  return query('DELETE FROM roles WHERE id = ?', [id]);
}

function listPermissions() {
  return query('SELECT * FROM permissions ORDER BY modul ASC, kode ASC');
}

function permissionsGrouped() {
  return query('SELECT * FROM permissions ORDER BY modul ASC, kode ASC');
}

async function createPermission(data) {
  const result = await query(
    'INSERT INTO permissions (kode, nama, modul, deskripsi) VALUES (?, ?, ?, ?)',
    [data.kode, data.nama, data.modul, data.deskripsi || null]
  );
  return result.insertId;
}

function findPermission(id) {
  return queryOne('SELECT * FROM permissions WHERE id = ?', [id]);
}

function deletePermission(id) {
  return query('DELETE FROM permissions WHERE id = ?', [id]);
}

function rolePermissionIds(roleId) {
  return query('SELECT permission_id FROM role_permissions WHERE role_id = ?', [roleId])
    .then((rows) => rows.map((row) => row.permission_id));
}

module.exports = {
  audit,
  syncLinks,
  listUsers,
  findUser,
  createUser,
  updateUser,
  deleteUser,
  userRoleIds,
  allRoles,
  listRoles,
  findRole,
  createRole,
  updateRole,
  deleteRole,
  listPermissions,
  permissionsGrouped,
  createPermission,
  findPermission,
  deletePermission,
  rolePermissionIds
};
