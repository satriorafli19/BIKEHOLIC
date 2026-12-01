USE db_penjualan_motor;

INSERT INTO users (id, username, password_hash, nama, email, status) VALUES
  (1, 'admin', '$2a$10$6Nsbse8MllvslRz9dmI/0eOzmcH2I6g.UXQKLYAVXGs.vR7/9x2FG', 'Administrator', 'admin@example.com', 'aktif'),
  (2, 'kasir', '$2a$10$/gl2cIhkM9d6FRaU9WL.neXEAMCCod5Su4oSrGaogOwaut3hKSPlG', 'Kasir Utama', 'kasir@example.com', 'aktif'),
  (3, 'manager', '$2a$10$pSA.D6EUdZfDntFTtTFYu.9h45HK0DIgMD.mWjZ0aG89ISx9UEa3W', 'Manager Cabang', 'manager@example.com', 'aktif')
ON DUPLICATE KEY UPDATE username = VALUES(username), password_hash = VALUES(password_hash), nama = VALUES(nama), email = VALUES(email), status = VALUES(status);

INSERT INTO roles (id, kode, nama, deskripsi) VALUES
  (1, 'admin', 'Administrator', 'Mengelola seluruh data, transaksi, laporan, dan RBAC'),
  (2, 'kasir', 'Kasir', 'Melayani penjualan dan angsuran'),
  (3, 'manager', 'Manager', 'Melihat seluruh data dan laporan')
ON DUPLICATE KEY UPDATE kode = VALUES(kode), nama = VALUES(nama), deskripsi = VALUES(deskripsi);

INSERT INTO permissions (kode, nama, modul) VALUES
  ('dashboard.view', 'Lihat dashboard', 'dashboard'),
  ('user.view', 'Lihat user', 'user'),
  ('user.create', 'Tambah user', 'user'),
  ('user.update', 'Ubah user', 'user'),
  ('user.delete', 'Hapus user', 'user'),
  ('user.assign_role', 'Tetapkan role user', 'user'),
  ('role.view', 'Lihat role', 'role'),
  ('role.create', 'Tambah role', 'role'),
  ('role.update', 'Ubah role', 'role'),
  ('role.delete', 'Hapus role', 'role'),
  ('permission.view', 'Lihat permission', 'permission'),
  ('permission.create', 'Tambah permission', 'permission'),
  ('permission.delete', 'Hapus permission', 'permission'),
  ('motor.view', 'Lihat motor', 'motor'),
  ('motor.create', 'Tambah motor', 'motor'),
  ('motor.update', 'Ubah motor', 'motor'),
  ('motor.delete', 'Hapus motor', 'motor'),
  ('pelanggan.view', 'Lihat pelanggan', 'pelanggan'),
  ('pelanggan.create', 'Tambah pelanggan', 'pelanggan'),
  ('pelanggan.update', 'Ubah pelanggan', 'pelanggan'),
  ('pelanggan.delete', 'Hapus pelanggan', 'pelanggan'),
  ('supplier.view', 'Lihat supplier', 'supplier'),
  ('supplier.create', 'Tambah supplier', 'supplier'),
  ('supplier.update', 'Ubah supplier', 'supplier'),
  ('supplier.delete', 'Hapus supplier', 'supplier'),
  ('pembelian.view', 'Lihat pembelian', 'pembelian'),
  ('pembelian.create', 'Tambah pembelian', 'pembelian'),
  ('pembelian.update', 'Ubah pembelian', 'pembelian'),
  ('pembelian.delete', 'Batalkan pembelian', 'pembelian'),
  ('penjualan.view', 'Lihat penjualan', 'penjualan'),
  ('penjualan.create', 'Tambah penjualan', 'penjualan'),
  ('penjualan.update', 'Ubah penjualan', 'penjualan'),
  ('penjualan.delete', 'Batalkan penjualan', 'penjualan'),
  ('angsuran.view', 'Lihat angsuran', 'angsuran'),
  ('angsuran.create', 'Tambah angsuran', 'angsuran'),
  ('angsuran.update', 'Ubah angsuran', 'angsuran'),
  ('angsuran.delete', 'Hapus angsuran', 'angsuran'),
  ('pembayaran.view', 'Lihat pembayaran QR', 'pembayaran'),
  ('pembayaran.create', 'Buat QR pembayaran', 'pembayaran'),
  ('pembayaran.confirm', 'Konfirmasi pembayaran QR', 'pembayaran'),
  ('laporan.view', 'Lihat laporan', 'laporan'),
  ('laporan.export', 'Ekspor laporan CSV', 'laporan')
ON DUPLICATE KEY UPDATE nama = VALUES(nama), modul = VALUES(modul);

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT 1, id FROM permissions;

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT 2, id FROM permissions WHERE kode IN (
  'dashboard.view', 'motor.view', 'pembelian.view',
  'pelanggan.view', 'pelanggan.create', 'pelanggan.update', 'pelanggan.delete',
  'penjualan.view', 'penjualan.create', 'penjualan.update', 'penjualan.delete',
  'angsuran.view', 'angsuran.create', 'angsuran.update', 'angsuran.delete',
  'pembayaran.view', 'pembayaran.create', 'pembayaran.confirm'
);

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT 3, id FROM permissions WHERE kode IN (
  'dashboard.view', 'user.view', 'role.view', 'permission.view',
  'motor.view', 'pelanggan.view', 'supplier.view', 'pembelian.view',
  'penjualan.view', 'angsuran.view', 'pembayaran.view', 'laporan.view', 'laporan.export'
);

INSERT IGNORE INTO user_roles (user_id, role_id) VALUES
  (1, 1), (2, 2), (3, 3);

INSERT INTO supplier (id, kode_supplier, nama, alamat, telepon, email) VALUES
  (1, 'SUP-001', 'Honda Abadi', 'Jl. Merdeka No. 10', '021-1111111', 'honda@example.com'),
  (2, 'SUP-002', 'Yamaha Jaya', 'Jl. Sudirman No. 22', '021-2222222', 'yamaha@example.com'),
  (3, 'SUP-003', 'Suzuki Sejahtera', 'Jl. Gatot Subroto No. 35', '021-3333333', 'suzuki@example.com'),
  (4, 'SUP-004', 'Kawasaki Prima', 'Jl. Ahmad Yani No. 14', '021-4444444', 'kawasaki.prima@example.com'),
  (5, 'SUP-005', 'Yamaha Putra', 'Jl. Pahlawan No. 7', '021-5555555', 'yamaha.putra@example.com'),
  (6, 'SUP-006', 'Honda Sejahtera', 'Jl. Cempaka No. 18', '021-6666666', 'honda.sejahtera@example.com'),
  (7, 'SUP-007', 'Suzuki Abadi', 'Jl. Kenanga No. 9', '021-7777777', 'suzuki.abadi@example.com'),
  (8, 'SUP-008', 'Vespa Nusantara', 'Jl. Mawar No. 21', '021-8888888', 'vespa.nusantara@example.com'),
  (9, 'SUP-009', 'Kawasaki Jaya', 'Jl. Rajawali No. 3', '022-1111111', 'kawasaki.jaya@example.com'),
  (10, 'SUP-010', 'Yamaha Mandiri', 'Jl. Merdeka No. 44', '022-2222222', 'yamaha.mandiri@example.com'),
  (11, 'SUP-011', 'Honda Kencana', 'Jl. Flamboyan No. 6', '022-3333333', 'honda.kencana@example.com'),
  (12, 'SUP-012', 'Suzuki Mulya', 'Jl. Kaktus No. 12', '022-4444444', 'suzuki.mulya@example.com'),
  (13, 'SUP-013', 'Piaggio Indonesia', 'Jl. Diponegoro No. 25', '022-5555555', 'piaggio@example.com'),
  (14, 'SUP-014', 'Kawasaki Setia', 'Jl. Sudirman No. 31', '023-1111111', 'kawasaki.setia@example.com'),
  (15, 'SUP-015', 'Yamaha Bersama', 'Jl. Urip Sumoharjo No. 8', '023-2222222', 'yamaha.bersama@example.com'),
  (16, 'SUP-016', 'Honda Utama', 'Jl. Gatot Subroto No. 17', '023-3333333', 'honda.utama@example.com'),
  (17, 'SUP-017', 'Suzuki Jaya Abadi', 'Jl. Basuki Rahmat No. 5', '023-4444444', 'suzuki.jayaabadi@example.com'),
  (18, 'SUP-018', 'Vespa Klasik', 'Jl. Kembang No. 11', '023-5555555', 'vespa.klasik@example.com'),
  (19, 'SUP-019', 'Kawasaki Nusantara', 'Jl. Pemuda No. 27', '024-1111111', 'kawasaki.nusantara@example.com'),
  (20, 'SUP-020', 'Yamaha Sejahtera', 'Jl. Pattimura No. 4', '024-2222222', 'yamaha.sejahtera@example.com'),
  (21, 'SUP-021', 'Honda Mitra', 'Jl. Hayam Wuruk No. 19', '024-3333333', 'honda.mitra@example.com'),
  (22, 'SUP-022', 'Suzuki Prima', 'Jl. S. Parman No. 36', '024-4444444', 'suzuki.prima@example.com'),
  (23, 'SUP-023', 'Vespa Modern', 'Jl. Teuku Umar No. 13', '024-5555555', 'vespa.modern@example.com'),
  (24, 'SUP-024', 'Kawasaki Abadi Jaya', 'Jl. Sutomo No. 22', '025-1111111', 'kawasaki.abadijaya@example.com'),
  (25, 'SUP-025', 'Yamaha Karya', 'Jl. Veteran No. 15', '025-2222222', 'yamaha.karya@example.com'),
  (26, 'SUP-026', 'Honda Bangsa', 'Jl. A. Yani No. 40', '025-3333333', 'honda.bangsa@example.com'),
  (27, 'SUP-027', 'Suzuki Kencana', 'Jl. Brigjen Katamso No. 2', '025-4444444', 'suzuki.kencana@example.com'),
  (28, 'SUP-028', 'Vespa Raya', 'Jl. Jend. Ahmad Yani No. 51', '025-5555555', 'vespa.raya@example.com'),
  (29, 'SUP-029', 'Kawasaki Motorindo', 'Jl. Raya Darmo No. 29', '026-1111111', 'kawasaki.motorindo@example.com'),
  (30, 'SUP-030', 'Yamaha Dinamika', 'Jl. Raya Kuningan No. 6', '026-2222222', 'yamaha.dinamika@example.com'),
  (31, 'SUP-031', 'Honda Gelar', 'Jl. Raya Cilandak No. 33', '026-3333333', 'honda.gelar@example.com'),
  (32, 'SUP-032', 'Suzuki Artha', 'Jl. Raya Bogor No. 45', '026-4444444', 'suzuki.artha@example.com'),
  (33, 'SUP-033', 'Vespa Bella', 'Jl. Raya Jakarta No. 12', '026-5555555', 'vespa.bella@example.com'),
  (34, 'SUP-034', 'Kawasaki Tirta', 'Jl. Pengampon No. 18', '027-1111111', 'kawasaki.tirta@example.com'),
  (35, 'SUP-035', 'Yamahamart Pusat', 'Jl. Taman Suropati No. 9', '027-2222222', 'yamahamart@example.com'),
  (36, 'SUP-036', 'Honda Prima Jaya', 'Jl. Kebon Jeruk No. 26', '027-3333333', 'honda.primajaya@example.com'),
  (37, 'SUP-037', 'Suzuki Metro', 'Jl. Cengkareng No. 14', '027-4444444', 'suzuki.metro@example.com'),
  (38, 'SUP-038', 'Vespa Lampung', 'Jl. Pattimura No. 31', '028-1111111', 'vespa.lampung@example.com'),
  (39, 'SUP-039', 'Kawasaki Palembang', 'Jl. Dempo No. 7', '028-2222222', 'kawasaki.palembang@example.com'),
  (40, 'SUP-040', 'Yamaha Sriwijaya', 'Jl. Kapten A. Rivai No. 20', '028-3333333', 'yamaha.sriwijaya@example.com'),
  (41, 'SUP-041', 'Honda Banjar', 'Jl. Ahmad Yani No. 62', '029-1111111', 'honda.banjar@example.com'),
  (42, 'SUP-042', 'Suzuki Banjarmasin', 'Jl. Brigjen H. Hasan Basri No. 11', '029-2222222', 'suzuki.banjarmasin@example.com'),
  (43, 'SUP-043', 'Vespa Kalimantan', 'Jl. S. Parman No. 54', '029-3333333', 'vespa.kalimantan@example.com')
ON DUPLICATE KEY UPDATE kode_supplier = VALUES(kode_supplier), nama = VALUES(nama), alamat = VALUES(alamat), telepon = VALUES(telepon), email = VALUES(email);

INSERT INTO pelanggan (id, kode_pelanggan, nama, alamat, telepon, email, no_ktp, jenis_kelamin) VALUES
  (1, 'PEL-001', 'Andi Saputra', 'Jl. Melati No. 5', '0812-1111-1111', 'andi@example.com', '3201010101010001', 'L'),
  (2, 'PEL-002', 'Budi Santoso', 'Jl. Mawar No. 8', '0812-2222-2222', 'budi@example.com', '3201010101010002', 'L'),
  (3, 'PEL-003', 'Siti Rahma', 'Jl. Anggrek No. 12', '0812-3333-3333', 'siti@example.com', '3201010101010003', 'P'),
  (4, 'PEL-004', 'Rizky Pratama', 'Jl. Melati No. 6', '0812-1111-1112', 'rizky.pratama@example.com', '3201010101010004', 'L'),
  (5, 'PEL-005', 'Dewi Anggraini', 'Jl. Mawar No. 9', '0812-2222-2223', 'dewi.anggraini@example.com', '3201010101010005', 'P'),
  (6, 'PEL-006', 'Fajar Nugroho', 'Jl. Anggrek No. 15', '0812-3333-3334', 'fajar.nugroho@example.com', '3201010101010006', 'L'),
  (7, 'PEL-007', 'Nadia Putri', 'Jl. Kenanga No. 4', '0813-1111-1111', 'nadia.putri@example.com', '3201010101010007', 'P'),
  (8, 'PEL-008', 'Arif Wicaksono', 'Jl. Cempaka No. 27', '0813-2222-2222', 'arif.wicaksono@example.com', '3201010101010008', 'L'),
  (9, 'PEL-009', 'Siti Aminah', 'Jl. Kembang No. 3', '0813-3333-3333', 'siti.aminah@example.com', '3201010101010009', 'P'),
  (10, 'PEL-010', 'Bambang Suryanto', 'Jl. Merdeka No. 51', '0813-4444-4444', 'bambang.suryanto@example.com', '3201010101010010', 'L'),
  (11, 'PEL-011', 'Ratna Kusuma', 'Jl. Sudirman No. 19', '0813-5555-5555', 'ratna.kusuma@example.com', '3201010101010011', 'P'),
  (12, 'PEL-012', 'Agus Setiawan', 'Jl. Pahlawan No. 23', '0856-1111-1111', 'agus.setiawan@example.com', '3201010101010012', 'L'),
  (13, 'PEL-013', 'Maya Sari', 'Jl. Flamboyan No. 8', '0856-2222-2222', 'maya.sari@example.com', '3201010101010013', 'P'),
  (14, 'PEL-014', 'Hendra Gunawan', 'Jl. Cendana No. 14', '0856-3333-3333', 'hendra.gunawan@example.com', '3201010101010014', 'L'),
  (15, 'PEL-015', 'Fitri Handayani', 'Jl. Damar No. 11', '0856-4444-4444', 'fitri.handayani@example.com', '3201010101010015', 'P'),
  (16, 'PEL-016', 'Wahyu Hidayat', 'Jl. Suren No. 30', '0857-1111-1111', 'wahyu.hidayat@example.com', '3201010101010016', 'L'),
  (17, 'PEL-017', 'Lina Marlina', 'Jl. Ketapang No. 17', '0857-2222-2222', 'lina.marlina@example.com', '3201010101010017', 'P'),
  (18, 'PEL-018', 'Eko Susanto', 'Jl. Raya Barat No. 42', '0857-3333-3333', 'eko.susanto@example.com', '3201010101010018', 'L'),
  (19, 'PEL-019', 'Yuliana Rahmawati', 'Jl. Raya Timur No. 7', '0857-4444-4444', 'yuliana.rahmawati@example.com', '3201010101010019', 'P'),
  (20, 'PEL-020', 'Dedi Kurniawan', 'Jl. Mutiara No. 12', '0821-1111-1111', 'dedi.kurniawan@example.com', '3201010101010020', 'L'),
  (21, 'PEL-021', 'Nur Aini', 'Jl. Intan No. 5', '0821-2222-2222', 'nur.aini@example.com', '3201010101010021', 'P'),
  (22, 'PEL-022', 'Slamet Riyadi', 'Jl. Berlian No. 21', '0821-3333-3333', 'slamet.riyadi@example.com', '3201010101010022', 'L'),
  (23, 'PEL-023', 'Poppy Amelia', 'Jl. Zamrud No. 16', '0821-4444-4444', 'poppy.amelia@example.com', '3201010101010023', 'P'),
  (24, 'PEL-024', 'Budiarto Prasetyo', 'Jl. Gatot Subroto No. 58', '0822-1111-1111', 'budiarto.prasetyo@example.com', '3201010101010024', 'L'),
  (25, 'PEL-025', 'Sri Wahyuni', 'Jl. Ahmad Yani No. 33', '0822-2222-2222', 'sri.wahyuni@example.com', '3201010101010025', 'P'),
  (26, 'PEL-026', 'Roni Saputra', 'Jl. Diponegoro No. 26', '0822-3333-3333', 'roni.saputra@example.com', '3201010101010026', 'L'),
  (27, 'PEL-027', 'Titin Supriyati', 'Jl. Teuku Umar No. 38', '0822-4444-4444', 'titin.supriyati@example.com', '3201010101010027', 'P'),
  (28, 'PEL-028', 'Iwan Permana', 'Jl. Jend. Sudirman No. 61', '0852-1111-1111', 'iwan.permana@example.com', '3201010101010028', 'L'),
  (29, 'PEL-029', 'Wulan Dari', 'Jl. Pemuda No. 13', '0852-2222-2222', 'wulan.dari@example.com', '3201010101010029', 'P'),
  (30, 'PEL-030', 'Harianto Wibowo', 'Jl. Veteran No. 29', '0852-3333-3333', 'harianto.wibowo@example.com', '3201010101010030', 'L'),
  (31, 'PEL-031', 'Elin Nuraeni', 'Jl. S. Parman No. 47', '0852-4444-4444', 'elin.nuraeni@example.com', '3201010101010031', 'P'),
  (32, 'PEL-032', 'Joko Susilo', 'Jl. Urip Sumoharjo No. 35', '0812-5555-5551', 'joko.susilo@example.com', '3201010101010032', 'L'),
  (33, 'PEL-033', 'Yanti Setiawati', 'Jl. Basuki Rahmat No. 18', '0812-6666-6661', 'yanti.setiawati@example.com', '3201010101010033', 'P'),
  (34, 'PEL-034', 'Ahmad Fauzi', 'Jl. Brigjen Katamso No. 24', '0812-7777-7771', 'ahmad.fauzi@example.com', '3201010101010034', 'L'),
  (35, 'PEL-035', 'Rina Oktaviani', 'Jl. Kebon Jeruk No. 8', '0812-8888-8881', 'rina.oktaviani@example.com', '3201010101010035', 'P'),
  (36, 'PEL-036', 'Sopian Hidayat', 'Jl. Taman Suropati No. 14', '0813-6666-6666', 'sopian.hidayat@example.com', '3201010101010036', 'L'),
  (37, 'PEL-037', 'Mira Wati', 'Jl. Kuningan No. 27', '0813-7777-7777', 'mira.wati@example.com', '3201010101010037', 'P'),
  (38, 'PEL-038', 'Tejo Purnomo', 'Jl. Cilandak No. 39', '0813-8888-8888', 'tejo.purnomo@example.com', '3201010101010038', 'L'),
  (39, 'PEL-039', 'Ayu Lestari', 'Jl. Cengkareng No. 6', '0856-5555-5555', 'ayu.lestari@example.com', '3201010101010039', 'P'),
  (40, 'PEL-040', 'Iqbal Ramadhan', 'Jl. Bogor No. 52', '0857-5555-5555', 'iqbal.ramadhan@example.com', '3201010101010040', 'L'),
  (41, 'PEL-041', 'Sinta Permata', 'Jl. Jakarta No. 31', '0821-5555-5555', 'sinta.permata@example.com', '3201010101010041', 'P'),
  (42, 'PEL-042', 'Rangga Mahendra', 'Jl. Darmo No. 20', '0822-5555-5555', 'rangga.mahendra@example.com', '3201010101010042', 'L'),
  (43, 'PEL-043', 'Laras Wulandari', 'Jl. Raya Selatan No. 44', '0852-5555-5555', 'laras.wulandari@example.com', '3201010101010043', 'P')
ON DUPLICATE KEY UPDATE kode_pelanggan = VALUES(kode_pelanggan), nama = VALUES(nama), alamat = VALUES(alamat), telepon = VALUES(telepon), email = VALUES(email), no_ktp = VALUES(no_ktp), jenis_kelamin = VALUES(jenis_kelamin);

INSERT INTO motor (id, kode_motor, id_supplier, merk, tipe, warna, tahun, no_mesin, no_rangka, harga_beli, harga_jual, stok, status) VALUES
  (1, 'MOT-001', 1, 'Honda', 'Beat', 'Hitam', 2025, 'MESIN001', 'RANGKA001', 12000000.00, 15000000.00, 12, 'tersedia'),
  (2, 'MOT-002', 2, 'Yamaha', 'NMAX', 'Putih', 2025, 'MESIN002', 'RANGKA002', 20000000.00, 24000000.00, 8, 'tersedia'),
  (3, 'MOT-003', 3, 'Suzuki', 'NEX', 'Merah', 2024, 'MESIN003', 'RANGKA003', 14000000.00, 17000000.00, 5, 'tersedia'),
  (4, 'MOT-004', 4, 'Kawasaki', 'Ninja 250', 'Hijau', 2024, 'MESIN004', 'RANGKA004', 28500000.00, 33500000.00, 6, 'tersedia'),
  (5, 'MOT-005', 5, 'Yamaha', 'Aerox 155', 'Biru', 2025, 'MESIN005', 'RANGKA005', 19500000.00, 23500000.00, 9, 'tersedia'),
  (6, 'MOT-006', 6, 'Honda', 'Vario 160', 'Putih', 2025, 'MESIN006', 'RANGKA006', 20500000.00, 24500000.00, 11, 'tersedia'),
  (7, 'MOT-007', 7, 'Suzuki', 'Satria F150', 'Hitam', 2024, 'MESIN007', 'RANGKA007', 15000000.00, 18000000.00, 7, 'tersedia'),
  (8, 'MOT-008', 8, 'Vespa', 'Primavera 125', 'Kuning', 2025, 'MESIN008', 'RANGKA008', 26000000.00, 31000000.00, 4, 'tersedia'),
  (9, 'MOT-009', 9, 'Kawasaki', 'W175', 'Merah', 2023, 'MESIN009', 'RANGKA009', 22000000.00, 26000000.00, 5, 'tersedia'),
  (10, 'MOT-010', 10, 'Yamaha', 'PCX 160', 'Abu-abu', 2026, 'MESIN010', 'RANGKA010', 23000000.00, 27500000.00, 8, 'tersedia'),
  (11, 'MOT-011', 11, 'Honda', 'PCX 160', 'Hitam', 2025, 'MESIN011', 'RANGKA011', 23500000.00, 28000000.00, 10, 'tersedia'),
  (12, 'MOT-012', 12, 'Suzuki', 'Nex II', 'Biru', 2024, 'MESIN012', 'RANGKA012', 15500000.00, 18500000.00, 13, 'tersedia'),
  (13, 'MOT-013', 13, 'Piaggio', 'Liberty 150', 'Putih', 2025, 'MESIN013', 'RANGKA013', 24500000.00, 29000000.00, 3, 'tersedia'),
  (14, 'MOT-014', 14, 'Kawasaki', 'KLX 150', 'Hijau', 2023, 'MESIN014', 'RANGKA014', 27000000.00, 32000000.00, 4, 'tersedia'),
  (15, 'MOT-015', 15, 'Yamaha', 'NMAX 155', 'Putih', 2026, 'MESIN015', 'RANGKA015', 24000000.00, 28500000.00, 12, 'tersedia'),
  (16, 'MOT-016', 16, 'Honda', 'CBR 150R', 'Merah', 2024, 'MESIN016', 'RANGKA016', 29000000.00, 34500000.00, 5, 'tersedia'),
  (17, 'MOT-017', 17, 'Suzuki', 'GSX-R150', 'Biru', 2025, 'MESIN017', 'RANGKA017', 28000000.00, 33000000.00, 6, 'tersedia'),
  (18, 'MOT-018', 18, 'Vespa', 'Sprint 150', 'Hijau', 2023, 'MESIN018', 'RANGKA018', 25000000.00, 30000000.00, 3, 'tersedia'),
  (19, 'MOT-019', 19, 'Kawasaki', 'Ninja 400', 'Hitam', 2025, 'MESIN019', 'RANGKA019', 52000000.00, 59500000.00, 2, 'tersedia'),
  (20, 'MOT-020', 20, 'Yamaha', 'Aerox 155', 'Merah', 2024, 'MESIN020', 'RANGKA020', 19700000.00, 23700000.00, 9, 'tersedia'),
  (21, 'MOT-021', 21, 'Honda', 'Beat Street', 'Putih', 2025, 'MESIN021', 'RANGKA021', 13500000.00, 16500000.00, 15, 'tersedia'),
  (22, 'MOT-022', 22, 'Suzuki', 'Address 115', 'Putih', 2024, 'MESIN022', 'RANGKA022', 14500000.00, 17500000.00, 14, 'tersedia'),
  (23, 'MOT-023', 23, 'Vespa', 'Primavera Tech', 'Biru', 2026, 'MESIN023', 'RANGKA023', 31000000.00, 36500000.00, 4, 'tersedia'),
  (24, 'MOT-024', 24, 'Kawasaki', 'Ninja ZX-25R', 'Hijau', 2025, 'MESIN024', 'RANGKA024', 78000000.00, 89000000.00, 2, 'tersedia'),
  (25, 'MOT-025', 25, 'Yamaha', 'XMAX 300', 'Abu-abu', 2024, 'MESIN025', 'RANGKA025', 53000000.00, 61000000.00, 3, 'tersedia'),
  (26, 'MOT-026', 26, 'Honda', 'Scoopy', 'Kuning', 2025, 'MESIN026', 'RANGKA026', 16000000.00, 19500000.00, 16, 'tersedia'),
  (27, 'MOT-027', 27, 'Suzuki', 'Skydrive 125', 'Hitam', 2023, 'MESIN027', 'RANGKA027', 15000000.00, 18000000.00, 8, 'tersedia'),
  (28, 'MOT-028', 28, 'Vespa', 'LX 150', 'Putih', 2022, 'MESIN028', 'RANGKA028', 22000000.00, 26500000.00, 3, 'tersedia'),
  (29, 'MOT-029', 29, 'Kawasaki', 'KLX 230', 'Hijau', 2026, 'MESIN029', 'RANGKA029', 33500000.00, 39000000.00, 5, 'tersedia'),
  (30, 'MOT-030', 30, 'Yamaha', 'R15 V4', 'Merah', 2025, 'MESIN030', 'RANGKA030', 31500000.00, 37000000.00, 4, 'tersedia'),
  (31, 'MOT-031', 31, 'Honda', 'ADV 160', 'Abu-abu', 2026, 'MESIN031', 'RANGKA031', 25000000.00, 29500000.00, 10, 'tersedia'),
  (32, 'MOT-032', 32, 'Suzuki', 'Burgman Street', 'Hitam', 2025, 'MESIN032', 'RANGKA032', 24500000.00, 29000000.00, 6, 'tersedia'),
  (33, 'MOT-033', 33, 'Vespa', 'GTS 150', 'Kuning', 2024, 'MESIN033', 'RANGKA033', 38000000.00, 44000000.00, 2, 'tersedia'),
  (34, 'MOT-034', 34, 'Kawasaki', 'Ninja 250R', 'Biru', 2022, 'MESIN034', 'RANGKA034', 26000000.00, 30500000.00, 4, 'tersedia'),
  (35, 'MOT-035', 35, 'Yamaha', 'Fazzio', 'Putih', 2025, 'MESIN035', 'RANGKA035', 18000000.00, 21500000.00, 12, 'tersedia'),
  (36, 'MOT-036', 36, 'Honda', 'Vario 125', 'Merah', 2024, 'MESIN036', 'RANGKA036', 17500000.00, 21000000.00, 13, 'tersedia'),
  (37, 'MOT-037', 37, 'Suzuki', 'Satria FU 150', 'Hitam', 2025, 'MESIN037', 'RANGKA037', 16000000.00, 19500000.00, 9, 'tersedia'),
  (38, 'MOT-038', 38, 'Vespa', 'S 150', 'Merah', 2023, 'MESIN038', 'RANGKA038', 25500000.00, 30000000.00, 3, 'tersedia'),
  (39, 'MOT-039', 39, 'Kawasaki', 'W175 Trail', 'Hijau', 2024, 'MESIN039', 'RANGKA039', 23500000.00, 28000000.00, 5, 'tersedia'),
  (40, 'MOT-040', 40, 'Yamaha', 'Lexi 125', 'Putih', 2025, 'MESIN040', 'RANGKA040', 19000000.00, 23000000.00, 11, 'tersedia'),
  (41, 'MOT-041', 41, 'Honda', 'CB150R StreetFire', 'Merah', 2024, 'MESIN041', 'RANGKA041', 23500000.00, 28000000.00, 7, 'tersedia'),
  (42, 'MOT-042', 42, 'Suzuki', 'Satria F150', 'Kuning', 2026, 'MESIN042', 'RANGKA042', 15700000.00, 19000000.00, 8, 'tersedia'),
  (43, 'MOT-043', 43, 'Vespa', 'Primavera 125', 'Putih', 2026, 'MESIN043', 'RANGKA043', 28500000.00, 33500000.00, 4, 'tersedia')
ON DUPLICATE KEY UPDATE kode_motor = VALUES(kode_motor), id_supplier = VALUES(id_supplier), merk = VALUES(merk), tipe = VALUES(tipe), warna = VALUES(warna), tahun = VALUES(tahun), no_mesin = VALUES(no_mesin), no_rangka = VALUES(no_rangka), harga_beli = VALUES(harga_beli), harga_jual = VALUES(harga_jual), stok = VALUES(stok), status = VALUES(status);

INSERT IGNORE INTO pembelian (id, no_faktur, id_supplier, id_user, tanggal, total, keterangan, status) VALUES
  (101, 'PB-20261101-0001', 1, 1, '2026-11-01', 24000000.00, 'Stok Honda Beat', 'aktif'),
  (102, 'PB-20261102-0001', 2, 1, '2026-11-02', 40000000.00, 'Stok Yamaha NMAX', 'aktif'),
  (103, 'PB-20261103-0001', 3, 1, '2026-11-03', 28000000.00, 'Stok Suzuki NEX', 'aktif'),
  (104, 'PB-20261104-0001', 5, 1, '2026-11-04', 39000000.00, 'Stok Yamaha Aerox', 'aktif');

INSERT IGNORE INTO pembelian_detail (id, id_pembelian, id_motor, qty, harga_beli, subtotal) VALUES
  (101, 101, 1, 2, 12000000.00, 24000000.00),
  (102, 102, 2, 2, 20000000.00, 40000000.00),
  (103, 103, 3, 2, 14000000.00, 28000000.00),
  (104, 104, 5, 2, 19500000.00, 39000000.00);

INSERT IGNORE INTO penjualan (id, no_faktur, id_pelanggan, id_user, tanggal, metode_bayar, dp, tenor_bulan, diskon, pajak, grand_total, status, keterangan) VALUES
  (201, 'PJ-20261105-0001', 1, 1, '2026-11-05', 'kredit', 3000000.00, 6, 0.00, 0.00, 30000000.00, 'cicilan', 'Kredit 6 bulan'),
  (202, 'PJ-20261108-0001', 2, 2, '2026-11-08', 'kredit', 4000000.00, 3, 0.00, 0.00, 24000000.00, 'cicilan', 'Kredit 3 bulan'),
  (203, 'PJ-20261110-0001', 3, 2, '2026-11-10', 'kredit', 2000000.00, 6, 0.00, 0.00, 17000000.00, 'cicilan', 'Kredit 6 bulan'),
  (204, 'PJ-20261112-0001', 4, 2, '2026-11-12', 'tunai', 0.00, NULL, 500000.00, 0.00, 33000000.00, 'lunas', 'Pembayaran tunai'),
  (205, 'PJ-20261115-0001', 5, 2, '2026-11-15', 'tunai', 0.00, NULL, 0.00, 0.00, 23500000.00, 'lunas', 'Pembayaran tunai'),
  (206, 'PJ-20261118-0001', 6, 1, '2026-11-18', 'tunai', 0.00, NULL, 0.00, 0.00, 24500000.00, 'lunas', 'Pembayaran tunai');

INSERT IGNORE INTO penjualan_detail (id, id_penjualan, id_motor, qty, harga_jual, subtotal) VALUES
  (201, 201, 1, 2, 15000000.00, 30000000.00),
  (202, 202, 2, 1, 24000000.00, 24000000.00),
  (203, 203, 3, 1, 17000000.00, 17000000.00),
  (204, 204, 4, 1, 33500000.00, 33500000.00),
  (205, 205, 5, 1, 23500000.00, 23500000.00),
  (206, 206, 6, 1, 24500000.00, 24500000.00);

INSERT IGNORE INTO angsuran (id, id_penjualan, angsuran_ke, tanggal_jatuh_tempo, jumlah, status_bayar, tanggal_bayar) VALUES
  (301, 201, 1, '2026-12-05', 4500000.00, 'lunas', '2026-12-04'),
  (302, 201, 2, '2027-01-05', 4500000.00, 'lunas', '2027-01-05'),
  (303, 201, 3, '2027-02-05', 4500000.00, 'belum', NULL),
  (304, 201, 4, '2027-03-05', 4500000.00, 'belum', NULL),
  (305, 201, 5, '2027-04-05', 4500000.00, 'belum', NULL),
  (306, 201, 6, '2027-05-05', 4500000.00, 'belum', NULL),
  (307, 202, 1, '2026-12-08', 6666667.00, 'lunas', '2026-12-08'),
  (308, 202, 2, '2027-01-08', 6666667.00, 'belum', NULL),
  (309, 202, 3, '2027-02-08', 6666666.00, 'belum', NULL),
  (310, 203, 1, '2026-12-10', 2500000.00, 'lunas', '2026-12-09'),
  (311, 203, 2, '2027-01-10', 2500000.00, 'lunas', '2027-01-10'),
  (312, 203, 3, '2027-02-10', 2500000.00, 'lunas', '2027-02-10'),
  (313, 203, 4, '2027-03-10', 2500000.00, 'belum', NULL),
  (314, 203, 5, '2027-04-10', 2500000.00, 'belum', NULL),
  (315, 203, 6, '2027-05-10', 2500000.00, 'belum', NULL);
