const bcrypt = require('bcryptjs');
const rbacModel = require('../models/rbac');
const masterModel = require('../models/master');
const { withTransaction } = require('../config/database');
const { asyncHandler, text, nullable, required, fail } = require('../utils/helpers');

const index = asyncHandler(async (_req, res) => {
  const rows = await rbacModel.listUsers();
  res.render('users/index', { title: 'Data User', rows });
});

const create = asyncHandler(async (_req, res) => {
  res.render('users/form', { title: 'Tambah User', item: {}, action: '/users' });
});

const store = asyncHandler(async (req, res) => {
  const data = {
    username: text(req.body.username),
    nama: text(req.body.nama),
    email: nullable(req.body.email),
    status: text(req.body.status)
  };
  const password = text(req.body.password);
  required(data, ['username', 'nama', 'status']);
  if (password.length < 6) fail('Password minimal 6 karakter.');
  if (!['aktif', 'nonaktif'].includes(data.status)) fail('Status user tidak valid.');

  await withTransaction(async (connection) => {
    const [result] = await connection.execute(
      'INSERT INTO users (username, password_hash, nama, email, status) VALUES (?, ?, ?, ?, ?)',
      [data.username, bcrypt.hashSync(password, 10), data.nama, data.email, data.status]
    );
    await rbacModel.audit(connection, req.user.id, 'create', 'users', result.insertId, `username=${data.username}`);
  });
  req.flash('success', 'User berhasil ditambahkan.');
  res.redirect('/users');
});

const edit = asyncHandler(async (req, res) => {
  const item = await rbacModel.findUser(req.params.id);
  if (!item) fail('User tidak ditemukan.');
  res.render('users/form', {
    title: 'Ubah User',
    item,
    action: `/users/${req.params.id}/update`
  });
});

const update = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await rbacModel.findUser(id);
  if (!existing) fail('User tidak ditemukan.');

  const data = {
    username: text(req.body.username),
    nama: text(req.body.nama),
    email: nullable(req.body.email),
    status: text(req.body.status)
  };
  required(data, ['username', 'nama', 'status']);
  if (!['aktif', 'nonaktif'].includes(data.status)) fail('Status user tidak valid.');
  const password = text(req.body.password);
  if (password && password.length < 6) fail('Password minimal 6 karakter.');

  await withTransaction(async (connection) => {
    await connection.execute(
      'UPDATE users SET username = ?, nama = ?, email = ?, status = ? WHERE id = ?',
      [data.username, data.nama, data.email, data.status, id]
    );
    if (password) {
      await connection.execute('UPDATE users SET password_hash = ? WHERE id = ?', [bcrypt.hashSync(password, 10), id]);
    }
    await rbacModel.audit(connection, req.user.id, 'update', 'users', id, `username=${data.username}`);
  });
  req.flash('success', 'User berhasil diubah.');
  res.redirect('/users');
});

const destroy = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) fail('Tidak dapat menghapus akun yang sedang digunakan.');
  if (!await rbacModel.findUser(id)) fail('User tidak ditemukan.');
  const references = await Promise.all([
    masterModel.countReference('audit_logs', 'actor_id', id),
    masterModel.countReference('pembelian', 'id_user', id),
    masterModel.countReference('penjualan', 'id_user', id)
  ]);
  if (references.some((reference) => Number(reference.total) > 0)) {
    fail('User masih memiliki riwayat transaksi atau audit dan tidak dapat dihapus.');
  }

  await withTransaction(async (connection) => {
    await connection.execute('DELETE FROM users WHERE id = ?', [id]);
    await rbacModel.audit(connection, req.user.id, 'delete', 'users', id, null);
  });
  req.flash('success', 'User berhasil dihapus.');
  res.redirect('/users');
});

const roles = asyncHandler(async (req, res) => {
  const user = await rbacModel.findUser(req.params.id);
  if (!user) fail('User tidak ditemukan.');
  const [allRoles, selected] = await Promise.all([
    rbacModel.allRoles(),
    rbacModel.userRoleIds(user.id)
  ]);
  res.render('users/roles', { title: 'Tetapkan Role', user, allRoles, selected });
});

const saveRoles = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const user = await rbacModel.findUser(id);
  if (!user) fail('User tidak ditemukan.');
  const selected = [].concat(req.body.role_ids || [])
    .map((value) => Number(value))
    .filter((value) => Number.isInteger(value) && value > 0);

  await withTransaction(async (connection) => {
    await rbacModel.syncLinks(connection, 'user_roles', 'user_id', 'role_id', id, selected);
    await rbacModel.audit(connection, req.user.id, 'assign_role', 'users', id, `roles=${selected.join(',') || '-'}`);
  });
  req.flash('success', 'Role user berhasil diperbarui.');
  res.redirect('/users');
});

module.exports = { index, create, store, edit, update, destroy, roles, saveRoles };
