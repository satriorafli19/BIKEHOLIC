const rbacModel = require('../models/rbac');
const { withTransaction } = require('../config/database');
const { asyncHandler, text, nullable, required, fail } = require('../utils/helpers');

const listRoles = asyncHandler(async (_req, res) => {
  const rows = await rbacModel.listRoles();
  res.render('roles/index', { title: 'Data Role', rows });
});

const createRole = asyncHandler(async (_req, res) => {
  res.render('roles/form', { title: 'Tambah Role', item: {}, action: '/roles' });
});

const storeRole = asyncHandler(async (req, res) => {
  const data = {
    kode: text(req.body.kode),
    nama: text(req.body.nama),
    deskripsi: nullable(req.body.deskripsi)
  };
  required(data, ['kode', 'nama']);
  data.kode = data.kode.toLowerCase();

  const id = await withTransaction(async (connection) => {
    const [result] = await connection.execute(
      'INSERT INTO roles (kode, nama, deskripsi) VALUES (?, ?, ?)',
      [data.kode, data.nama, data.deskripsi]
    );
    await rbacModel.audit(connection, req.user.id, 'create', 'roles', result.insertId, `kode=${data.kode}`);
    return result.insertId;
  });
  req.flash('success', 'Role berhasil ditambahkan. Berikan hak akses melalui matriks.');
  res.redirect(`/roles/${id}/permissions`);
});

const editRole = asyncHandler(async (req, res) => {
  const item = await rbacModel.findRole(req.params.id);
  if (!item) fail('Role tidak ditemukan.');
  res.render('roles/form', { title: 'Ubah Role', item, action: `/roles/${req.params.id}/update` });
});

const updateRole = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!await rbacModel.findRole(id)) fail('Role tidak ditemukan.');
  const data = {
    kode: text(req.body.kode).toLowerCase(),
    nama: text(req.body.nama),
    deskripsi: nullable(req.body.deskripsi)
  };
  required(data, ['kode', 'nama']);

  await withTransaction(async (connection) => {
    await connection.execute('UPDATE roles SET kode = ?, nama = ?, deskripsi = ? WHERE id = ?', [
      data.kode, data.nama, data.deskripsi, id
    ]);
    await rbacModel.audit(connection, req.user.id, 'update', 'roles', id, `kode=${data.kode}`);
  });
  req.flash('success', 'Role berhasil diubah.');
  res.redirect('/roles');
});

const destroyRole = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const role = await rbacModel.findRole(id);
  if (!role) fail('Role tidak ditemukan.');
  if (['admin', 'kasir', 'manager'].includes(role.kode)) fail('Role bawaan tidak dapat dihapus.');

  await withTransaction(async (connection) => {
    await connection.execute('DELETE FROM roles WHERE id = ?', [id]);
    await rbacModel.audit(connection, req.user.id, 'delete', 'roles', id, `kode=${role.kode}`);
  });
  req.flash('success', 'Role berhasil dihapus.');
  res.redirect('/roles');
});

async function loadMatrix(role) {
  const [permissions, selected] = await Promise.all([
    rbacModel.permissionsGrouped(),
    rbacModel.rolePermissionIds(role.id)
  ]);
  const grouped = permissions.reduce((result, permission) => {
    if (!result[permission.modul]) result[permission.modul] = [];
    result[permission.modul].push(permission);
    return result;
  }, {});
  return { grouped, selected };
}

const matrixIndex = asyncHandler(async (req, res) => {
  const roles = await rbacModel.listRoles();
  if (!roles.length) {
    req.flash('error', 'Belum ada role. Tambahkan role terlebih dahulu.');
    return res.redirect('/roles');
  }
  const requested = Number(req.query.role);
  const role = roles.find((item) => item.id === requested) || roles[0];
  const { grouped, selected } = await loadMatrix(role);
  res.render('roles/permissions', {
    title: 'Matriks Hak Akses',
    roles,
    role,
    grouped,
    selected
  });
});

const matrix = asyncHandler(async (req, res) => {
  const role = await rbacModel.findRole(req.params.id);
  if (!role) fail('Role tidak ditemukan.');
  const [roles, data] = await Promise.all([
    rbacModel.listRoles(),
    loadMatrix(role)
  ]);
  res.render('roles/permissions', {
    title: `Hak Akses ${role.nama}`,
    roles,
    role,
    grouped: data.grouped,
    selected: data.selected
  });
});

const saveMatrix = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const role = await rbacModel.findRole(id);
  if (!role) fail('Role tidak ditemukan.');
  const selected = [].concat(req.body.permission_ids || [])
    .map((value) => Number(value))
    .filter((value) => Number.isInteger(value) && value > 0);

  await withTransaction(async (connection) => {
    await rbacModel.syncLinks(connection, 'role_permissions', 'role_id', 'permission_id', id, selected);
    await rbacModel.audit(
      connection,
      req.user.id,
      'update_permissions',
      'roles',
      id,
      `permissions=${selected.join(',') || '-'}`
    );
  });
  req.flash('success', 'Hak akses role diperbarui dan langsung berlaku.');
  res.redirect(`/roles/${id}/permissions`);
});

const listPermissions = asyncHandler(async (_req, res) => {
  const rows = await rbacModel.listPermissions();
  res.render('permissions/index', { title: 'Data Permission', rows });
});

const createPermission = asyncHandler(async (_req, res) => {
  res.render('permissions/form', { title: 'Tambah Permission', item: {}, action: '/permissions' });
});

const storePermission = asyncHandler(async (req, res) => {
  const data = {
    kode: text(req.body.kode).toLowerCase(),
    nama: text(req.body.nama),
    modul: text(req.body.modul).toLowerCase(),
    deskripsi: nullable(req.body.deskripsi)
  };
  required(data, ['kode', 'nama', 'modul']);
  if (!/^[a-z0-9_]+\.[a-z0-9_]+$/.test(data.kode)) fail('Format kode permission harus modul.aksi.');

  await withTransaction(async (connection) => {
    const [result] = await connection.execute(
      'INSERT INTO permissions (kode, nama, modul, deskripsi) VALUES (?, ?, ?, ?)',
      [data.kode, data.nama, data.modul, data.deskripsi]
    );
    await rbacModel.audit(connection, req.user.id, 'create', 'permissions', result.insertId, `kode=${data.kode}`);
  });
  req.flash('success', 'Permission berhasil ditambahkan.');
  res.redirect('/permissions');
});

const destroyPermission = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const row = await rbacModel.findPermission(id);
  if (!row) fail('Permission tidak ditemukan.');

  await withTransaction(async (connection) => {
    await connection.execute('DELETE FROM permissions WHERE id = ?', [id]);
    await rbacModel.audit(connection, req.user.id, 'delete', 'permissions', id, `kode=${row.kode}`);
  });
  req.flash('success', 'Permission berhasil dihapus.');
  res.redirect('/permissions');
});

module.exports = {
  listRoles,
  createRole,
  storeRole,
  editRole,
  updateRole,
  destroyRole,
  matrixIndex,
  matrix,
  saveMatrix,
  listPermissions,
  createPermission,
  storePermission,
  destroyPermission
};
