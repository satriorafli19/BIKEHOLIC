# 07 - Rancangan Database

## 1. KONFIGURASI DATABASE

| Item | Nilai |
| --- | --- |
| Nama database | `db_penjualan_motor` |
| Engine | InnoDB |
| Charset | `utf8mb4` |
| Collation | `utf8mb4_unicode_ci` |
| Akses | TiDB (MySQL-compatible) melalui `mysql2/promise` dengan SQL eksplisit, tanpa ORM |
| File DDL | `database/schema.sql` |
| File seed | `database/seed.sql` |

Nilai koneksi diambil dari `.env`: `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_USER=root`, `DB_PASSWORD=` (kosong), dan `DB_NAME=db_penjualan_motor`.

## 2. DDL Lengkap 15 Tabel

```sql
CREATE DATABASE IF NOT EXISTS db_penjualan_motor
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE db_penjualan_motor;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(100) NULL,
  status ENUM('aktif','nonaktif') NOT NULL DEFAULT 'aktif',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode VARCHAR(50) NOT NULL UNIQUE,
  nama VARCHAR(100) NOT NULL,
  deskripsi TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE permissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode VARCHAR(80) NOT NULL UNIQUE,
  nama VARCHAR(100) NOT NULL,
  modul VARCHAR(50) NOT NULL,
  deskripsi TEXT NULL,
  INDEX idx_permissions_modul (modul)
) ENGINE=InnoDB;

CREATE TABLE role_permissions (
  role_id INT NOT NULL,
  permission_id INT NOT NULL,
  PRIMARY KEY (role_id, permission_id),
  CONSTRAINT fk_rp_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_rp_permission FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE user_roles (
  user_id INT NOT NULL,
  role_id INT NOT NULL,
  PRIMARY KEY (user_id, role_id),
  CONSTRAINT fk_ur_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ur_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  actor_id INT NOT NULL,
  aksi VARCHAR(50) NOT NULL,
  entity VARCHAR(50) NOT NULL,
  entity_id INT NULL,
  detail TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_audit_actor (actor_id),
  INDEX idx_audit_created (created_at)
) ENGINE=InnoDB;

CREATE TABLE supplier (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode_supplier VARCHAR(30) NOT NULL UNIQUE,
  nama VARCHAR(100) NOT NULL,
  alamat TEXT NULL,
  telepon VARCHAR(20) NULL,
  email VARCHAR(100) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE pelanggan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode_pelanggan VARCHAR(30) NOT NULL UNIQUE,
  nama VARCHAR(100) NOT NULL,
  alamat TEXT NULL,
  telepon VARCHAR(20) NULL,
  email VARCHAR(100) NULL,
  no_ktp VARCHAR(30) NULL,
  jenis_kelamin ENUM('L','P') NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE motor (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode_motor VARCHAR(30) NOT NULL UNIQUE,
  id_supplier INT NOT NULL,
  merk VARCHAR(50) NOT NULL,
  tipe VARCHAR(50) NOT NULL,
  warna VARCHAR(30) NULL,
  tahun INT NOT NULL,
  no_mesin VARCHAR(50) NOT NULL UNIQUE,
  no_rangka VARCHAR(50) NOT NULL UNIQUE,
  harga_beli DECIMAL(12,2) NOT NULL,
  harga_jual DECIMAL(12,2) NOT NULL,
  stok INT NOT NULL DEFAULT 0,
  gambar VARCHAR(255) NULL,
  status ENUM('tersedia','terjual') NOT NULL DEFAULT 'tersedia',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_motor_supplier FOREIGN KEY (id_supplier) REFERENCES supplier(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_motor_supplier (id_supplier),
  INDEX idx_motor_status (status)
) ENGINE=InnoDB;

CREATE TABLE pembelian (
  id INT AUTO_INCREMENT PRIMARY KEY,
  no_faktur VARCHAR(30) NOT NULL UNIQUE,
  id_supplier INT NOT NULL,
  id_user INT NOT NULL,
  tanggal DATE NOT NULL,
  total DECIMAL(14,2) NOT NULL DEFAULT 0,
  keterangan TEXT NULL,
  status ENUM('aktif','batal') NOT NULL DEFAULT 'aktif',
  status_bayar ENUM('belum','menunggu','lunas') NOT NULL DEFAULT 'belum',
  tanggal_bayar DATE NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pembelian_supplier FOREIGN KEY (id_supplier) REFERENCES supplier(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_pembelian_user FOREIGN KEY (id_user) REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_pembelian_supplier (id_supplier),
  INDEX idx_pembelian_user (id_user),
  INDEX idx_pembelian_tanggal (tanggal)
) ENGINE=InnoDB;

CREATE TABLE pembelian_detail (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_pembelian INT NOT NULL,
  id_motor INT NOT NULL,
  qty INT NOT NULL,
  harga_beli DECIMAL(12,2) NOT NULL,
  subtotal DECIMAL(14,2) NOT NULL,
  CONSTRAINT fk_pd_pembelian FOREIGN KEY (id_pembelian) REFERENCES pembelian(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pd_motor FOREIGN KEY (id_motor) REFERENCES motor(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_pd_pembelian (id_pembelian),
  INDEX idx_pd_motor (id_motor)
) ENGINE=InnoDB;

CREATE TABLE penjualan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  no_faktur VARCHAR(30) NOT NULL UNIQUE,
  id_pelanggan INT NOT NULL,
  id_user INT NOT NULL,
  tanggal DATE NOT NULL,
  metode_bayar ENUM('tunai','kredit','qr') NOT NULL,
  dp DECIMAL(14,2) NULL DEFAULT 0,
  tenor_bulan INT NULL,
  diskon DECIMAL(14,2) NOT NULL DEFAULT 0,
  pajak DECIMAL(14,2) NOT NULL DEFAULT 0,
  grand_total DECIMAL(14,2) NOT NULL DEFAULT 0,
  status ENUM('lunas','menunggu','cicilan','selesai','batal') NOT NULL DEFAULT 'lunas',
  tanggal_bayar DATE NULL,
  keterangan TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_penjualan_pelanggan FOREIGN KEY (id_pelanggan) REFERENCES pelanggan(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_penjualan_user FOREIGN KEY (id_user) REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_penjualan_pelanggan (id_pelanggan),
  INDEX idx_penjualan_user (id_user),
  INDEX idx_penjualan_tanggal (tanggal)
) ENGINE=InnoDB;

CREATE TABLE penjualan_detail (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_penjualan INT NOT NULL,
  id_motor INT NOT NULL,
  qty INT NOT NULL,
  harga_jual DECIMAL(12,2) NOT NULL,
  subtotal DECIMAL(14,2) NOT NULL,
  CONSTRAINT fk_psd_penjualan FOREIGN KEY (id_penjualan) REFERENCES penjualan(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_psd_motor FOREIGN KEY (id_motor) REFERENCES motor(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_psd_penjualan (id_penjualan),
  INDEX idx_psd_motor (id_motor)
) ENGINE=InnoDB;

CREATE TABLE angsuran (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_penjualan INT NOT NULL,
  angsuran_ke INT NOT NULL,
  tanggal_jatuh_tempo DATE NOT NULL,
  jumlah DECIMAL(14,2) NOT NULL,
  status_bayar ENUM('belum','lunas') NOT NULL DEFAULT 'belum',
  tanggal_bayar DATE NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_angsuran_penjualan FOREIGN KEY (id_penjualan) REFERENCES penjualan(id) ON DELETE CASCADE ON UPDATE CASCADE,
  UNIQUE KEY uq_angsuran (id_penjualan, angsuran_ke),
  INDEX idx_angsuran_jatuh_tempo (tanggal_jatuh_tempo)
) ENGINE=InnoDB;

CREATE TABLE pembayaran_qr (
  id INT AUTO_INCREMENT PRIMARY KEY,
  no_faktur VARCHAR(30) NOT NULL UNIQUE,
  modul ENUM('pembelian','penjualan') NOT NULL,
  sumber ENUM('lokal','midtrans') NOT NULL DEFAULT 'lokal',
  gateway_transaction_id VARCHAR(100) NULL UNIQUE,
  gateway_status VARCHAR(30) NULL,
  id_transaksi INT NOT NULL,
  jumlah DECIMAL(14,2) NOT NULL,
  token VARCHAR(64) NOT NULL UNIQUE,
  payload TEXT NOT NULL,
  status ENUM('menunggu','lunas','gagal','kedaluwarsa','batal') NOT NULL DEFAULT 'menunggu',
  status_sebelumnya ENUM('belum','menunggu','lunas') NOT NULL DEFAULT 'belum',
  id_user_konfirmasi INT NULL,
  expired_at DATETIME NOT NULL,
  paid_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_qr_user FOREIGN KEY (id_user_konfirmasi) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX idx_qr_modul_transaksi (modul, id_transaksi),
  INDEX idx_qr_status (status),
  INDEX idx_qr_expired (expired_at)
) ENGINE=InnoDB;
```

## 3. Daftar Foreign Key

| Nama Constraint | Tabel Anak | Kolom | Tabel Induk | On Delete | On Update |
| --- | --- | --- | --- | --- | --- |
| `fk_rp_role` | `role_permissions` | `role_id` | `roles.id` | CASCADE | CASCADE |
| `fk_rp_permission` | `role_permissions` | `permission_id` | `permissions.id` | CASCADE | CASCADE |
| `fk_ur_user` | `user_roles` | `user_id` | `users.id` | CASCADE | CASCADE |
| `fk_ur_role` | `user_roles` | `role_id` | `roles.id` | CASCADE | CASCADE |
| `fk_audit_actor` | `audit_logs` | `actor_id` | `users.id` | RESTRICT | CASCADE |
| `fk_motor_supplier` | `motor` | `id_supplier` | `supplier.id` | RESTRICT | CASCADE |
| `fk_pembelian_supplier` | `pembelian` | `id_supplier` | `supplier.id` | RESTRICT | CASCADE |
| `fk_pembelian_user` | `pembelian` | `id_user` | `users.id` | RESTRICT | CASCADE |
| `fk_pd_pembelian` | `pembelian_detail` | `id_pembelian` | `pembelian.id` | CASCADE | CASCADE |
| `fk_pd_motor` | `pembelian_detail` | `id_motor` | `motor.id` | RESTRICT | CASCADE |
| `fk_penjualan_pelanggan` | `penjualan` | `id_pelanggan` | `pelanggan.id` | RESTRICT | CASCADE |
| `fk_penjualan_user` | `penjualan` | `id_user` | `users.id` | RESTRICT | CASCADE |
| `fk_psd_penjualan` | `penjualan_detail` | `id_penjualan` | `penjualan.id` | CASCADE | CASCADE |
| `fk_psd_motor` | `penjualan_detail` | `id_motor` | `motor.id` | RESTRICT | CASCADE |
| `fk_angsuran_penjualan` | `angsuran` | `id_penjualan` | `penjualan.id` | CASCADE | CASCADE |
| `fk_qr_user` | `pembayaran_qr` | `id_user_konfirmasi` | `users.id` | SET NULL | CASCADE |

## 4. Daftar Indeks dan Kunci Unik

### 4.1 Kunci Unik

| Tabel | Kunci | Tujuan |
| --- | --- | --- |
| `users` | `username` | Login tidak duplikat |
| `roles` | `kode` | Kode role unik |
| `permissions` | `kode` | Kode permission unik |
| `supplier` | `kode_supplier` | Kode supplier unik |
| `pelanggan` | `kode_pelanggan` | Kode pelanggan unik |
| `motor` | `kode_motor`, `no_mesin`, `no_rangka` | Identitas motor unik |
| `pembelian` | `no_faktur` | Nomor faktur pembelian unik |
| `penjualan` | `no_faktur` | Nomor faktur penjualan unik |
| `role_permissions` | `(role_id, permission_id)` | Izin role tidak ganda |
| `user_roles` | `(user_id, role_id)` | Role user tidak ganda |
| `angsuran` | `(id_penjualan, angsuran_ke)` | Urutan angsuran tidak ganda |
| `pembayaran_qr` | `no_faktur` | Nomor QR unik |
| `pembayaran_qr` | `token` | Token QR lokal unik dan sekali pakai |
| `pembayaran_qr` | `gateway_transaction_id` | Id transaksi Midtrans unik per QRIS |

### 4.2 Indeks Tambahan

| Indeks | Tabel | Kolom | Tujuan |
| --- | --- | --- | --- |
| `idx_permissions_modul` | `permissions` | `modul` | Mengelompokkan matriks permission |
| `idx_audit_actor` | `audit_logs` | `actor_id` | Mencari audit per user |
| `idx_audit_created` | `audit_logs` | `created_at` | Mengurutkan audit berdasarkan waktu |
| `idx_motor_supplier` | `motor` | `id_supplier` | Join supplier dan motor |
| `idx_motor_status` | `motor` | `status` | Filter stok tersedia atau terjual |
| `idx_pembelian_supplier` | `pembelian` | `id_supplier` | Filter pembelian per supplier |
| `idx_pembelian_user` | `pembelian` | `id_user` | Filter pembelian per user |
| `idx_pembelian_tanggal` | `pembelian` | `tanggal` | Filter periode laporan |
| `idx_pd_pembelian` | `pembelian_detail` | `id_pembelian` | Mengambil detail pembelian |
| `idx_pd_motor` | `pembelian_detail` | `id_motor` | Mengambil riwayat pembelian motor |
| `idx_penjualan_pelanggan` | `penjualan` | `id_pelanggan` | Filter penjualan per pelanggan |
| `idx_penjualan_user` | `penjualan` | `id_user` | Filter penjualan per kasir |
| `idx_penjualan_tanggal` | `penjualan` | `tanggal` | Filter periode laporan |
| `idx_psd_penjualan` | `penjualan_detail` | `id_penjualan` | Mengambil detail penjualan |
| `idx_psd_motor` | `penjualan_detail` | `id_motor` | Mengambil riwayat penjualan motor |
| `idx_angsuran_jatuh_tempo` | `angsuran` | `tanggal_jatuh_tempo` | Filter jatuh tempo laporan |
| `idx_qr_modul_transaksi` | `pembayaran_qr` | `(modul, id_transaksi)` | Mencari QR milik satu transaksi |
| `idx_qr_status` | `pembayaran_qr` | `status` | Filter QR menunggu/lunas |
| `idx_qr_expired` | `pembayaran_qr` | `expired_at` | Menandai QR lokal kedaluwarsa |
| `idx_qr_gateway_ref` | `pembayaran_qr` | `gateway_transaction_id` | Mencari QR dari notifikasi Midtrans |

## 5. Aturan Penomoran Faktur

| Jenis | Format | Contoh |
| --- | --- | --- |
| Pembelian | `PB-YYYYMMDD-XXXX` | `PB-20251124-0001` |
| Penjualan | `PJ-YYYYMMDD-XXXX` | `PJ-20251124-0001` |
| QR Pembayaran | `QR-YYYYMMDD-XXXX` | `QR-20251124-0001` |

Keterangan:

1. `YYYYMMDD` diambil dari tanggal transaksi.
2. `XXXX` adalah nomor urut empat digit per hari, dimulai dari `0001`.
3. Nomor dibuat sebelum penyimpanan dan dibuat di dalam transaksi yang sama dengan transaksi pembelian atau penjualan.
4. Kunci unik pada `no_faktur` menjadi pengaman akhir bila terjadi duplikasi.
5. Untuk penjualan, nomor faktur dibuat sekali dan dipakai kembali bila transaksi dibatalkan lalu dibuat ulang hanya sebagai transaksi baru.
6. QR memakai tanggal hari ini dan dibuat di dalam transaksi yang sama dengan perubahan status transaksi.
7. `database/migrate_qr.sql` dan `database/migrate_qr_gateway.sql` dijalankan oleh `npm run db:setup` setelah `schema.sql` untuk menyesuaikan enum, kolom QR, kolom gateway, dan indeks pada database yang sudah ada.

## 6. Logika Stok dan Transaksi

### 6.1 Pembelian

```sql
START TRANSACTION;
INSERT INTO pembelian (no_faktur, id_supplier, id_user, tanggal, total, keterangan, status)
VALUES (?, ?, ?, ?, ?, ?, 'aktif');
INSERT INTO pembelian_detail (id_pembelian, id_motor, qty, harga_beli, subtotal)
VALUES (?, ?, ?, ?, ?);
UPDATE motor SET stok = stok + ?, status = 'tersedia' WHERE id = ?;
COMMIT;
```

### 6.2 Penjualan

```sql
START TRANSACTION;
SELECT stok FROM motor WHERE id = ? FOR UPDATE;
INSERT INTO penjualan (no_faktur, id_pelanggan, id_user, tanggal, metode_bayar, dp, tenor_bulan, diskon, pajak, grand_total, status, keterangan)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
INSERT INTO penjualan_detail (id_penjualan, id_motor, qty, harga_jual, subtotal)
VALUES (?, ?, ?, ?, ?);
UPDATE motor
   SET stok = stok - ?,
       status = CASE WHEN stok - ? = 0 THEN 'terjual' ELSE 'tersedia' END
 WHERE id = ?;
COMMIT;
```

Sebelum `INSERT`, aplikasi memastikan `stok >= qty`. Bila tidak cukup, aplikasi menjalankan `ROLLBACK` dan menampilkan pesan validasi.

### 6.3 Pembatalan Pembelian

```sql
START TRANSACTION;
SELECT status FROM pembelian WHERE id = ? FOR UPDATE;
UPDATE pembelian SET status = 'batal' WHERE id = ? AND status = 'aktif';
UPDATE motor SET stok = stok - ? WHERE id = ?;
COMMIT;
```

### 6.4 Pembatalan Penjualan

```sql
START TRANSACTION;
SELECT status FROM penjualan WHERE id = ? FOR UPDATE;
UPDATE penjualan SET status = 'batal' WHERE id = ? AND status <> 'batal';
UPDATE motor SET stok = stok + ?, status = 'tersedia' WHERE id = ?;
COMMIT;
```

### 6.5 Pembayaran QR

```sql
START TRANSACTION;
SELECT * FROM pembelian WHERE id = ? FOR UPDATE; -- atau penjualan
UPDATE pembayaran_qr SET status = 'batal'
 WHERE sumber = 'lokal' AND modul = ? AND id_transaksi = ? AND status = 'menunggu';
INSERT INTO pembayaran_qr
  (no_faktur, modul, sumber, id_transaksi, jumlah, token, payload, status, status_sebelumnya, expired_at)
VALUES (?, ?, ?, ?, ?, ?, ?, 'menunggu', ?, DATE_ADD(NOW(), INTERVAL 30 MINUTE));
-- Untuk sumber = midtrans, setelah INSERT:
-- POST /v2/charge lalu UPDATE pembayaran_qr
--    SET gateway_transaction_id = ?, gateway_status = ? WHERE id = ?;
UPDATE pembelian SET status_bayar = 'menunggu' WHERE id = ?;
COMMIT;

START TRANSACTION; -- konfirmasi QR lokal
SELECT * FROM pembayaran_qr WHERE id = ? FOR UPDATE;
SELECT * FROM pembelian WHERE id = ? FOR UPDATE;
UPDATE pembayaran_qr
   SET status = 'lunas', paid_at = NOW(), id_user_konfirmasi = ?
 WHERE id = ? AND sumber = 'lokal' AND status = 'menunggu' AND expired_at > NOW();
UPDATE pembelian SET status_bayar = 'lunas', tanggal_bayar = ? WHERE id = ?;
COMMIT;

START TRANSACTION; -- webhook/sinkronisasi QRIS Midtrans
SELECT * FROM pembayaran_qr
 WHERE gateway_transaction_id = ? OR no_faktur = ?
 ORDER BY id DESC LIMIT 1 FOR UPDATE;
UPDATE pembayaran_qr
   SET status = 'lunas', paid_at = COALESCE(paid_at, NOW()), gateway_status = ?
 WHERE id = ? AND status <> 'lunas';
UPDATE pembelian SET status_bayar = 'lunas', tanggal_bayar = ? WHERE id = ?;
COMMIT;
```

Setiap blok di atas diganti dengan `ROLLBACK` bila ada pernyataan yang gagal. Notifikasi Midtrans diverifikasi dengan SHA-512 dan diproses idempoten; status gagal mengembalikan transaksi ke `status_sebelumnya`. Status motor menjadi `terjual` hanya saat stok mencapai 0 pada penjualan. Pembatalan transaksi lunas via QR ditolak.

## 7. Daftar Seed Data

Data berikut dimuat dari `database/seed.sql` setelah `database/schema.sql` dan `database/migrate_qr.sql`.

### 7.1 User

| username | password | nama | status | Hash di seed |
| --- | --- | --- | --- | --- |
| admin | admin123 | Administrator | aktif | Sudah di-hash bcrypt |
| kasir | kasir123 | Kasir Utama | aktif | Sudah di-hash bcrypt |
| manager | manager123 | Manager Cabang | aktif | Sudah di-hash bcrypt |

### 7.2 Role Default

| kode | nama | Jumlah Permission |
| --- | --- | --- |
| admin | Administrator | 42 |
| kasir | Kasir | 18 |
| manager | Manager | 13 |

### 7.3 Seluruh 42 Permission

| No | Kode | No | Kode |
| --- | --- | --- | --- |
| 1 | `dashboard.view` | 22 | `pembelian.view` |
| 2 | `user.view` | 23 | `pembelian.create` |
| 3 | `user.create` | 24 | `pembelian.update` |
| 4 | `user.update` | 25 | `pembelian.delete` |
| 5 | `user.delete` | 26 | `penjualan.view` |
| 6 | `user.assign_role` | 27 | `penjualan.create` |
| 7 | `role.view` | 28 | `penjualan.update` |
| 8 | `role.create` | 29 | `penjualan.delete` |
| 9 | `role.update` | 30 | `angsuran.view` |
| 10 | `role.delete` | 31 | `angsuran.create` |
| 11 | `permission.view` | 32 | `angsuran.update` |
| 12 | `permission.create` | 33 | `angsuran.delete` |
| 13 | `permission.delete` | 34 | `pembayaran.view` |
| 14 | `motor.view` | 35 | `pembayaran.create` |
| 15 | `motor.create` | 36 | `pembayaran.confirm` |
| 16 | `motor.update` | 37 | `laporan.view` |
| 17 | `motor.delete` | 38 | `laporan.export` |
| 18 | `pelanggan.view` | 39 | `supplier.view` |
| 19 | `pelanggan.create` | 40 | `supplier.create` |
| 20 | `pelanggan.update` | 41 | `supplier.update` |
| 21 | `pelanggan.delete` | 42 | `supplier.delete` |

Urutan di atas bukan urutan wajib; yang penting seluruh 42 kode tersedia di tabel `permissions`. Modul `pembayaran` menambahkan `pembayaran.view`, `pembayaran.create`, dan `pembayaran.confirm` di samping 39 kode sebelumnya.

### 7.4 Pembagian Permission per Role

| Role | Daftar Permission |
| --- | --- |
| admin | Seluruh 42 permission pada tabel di atas |
| kasir | `dashboard.view`, `motor.view`, `pembelian.view`, `pelanggan.view`, `pelanggan.create`, `pelanggan.update`, `pelanggan.delete`, `penjualan.view`, `penjualan.create`, `penjualan.update`, `penjualan.delete`, `angsuran.view`, `angsuran.create`, `angsuran.update`, `angsuran.delete`, `pembayaran.view`, `pembayaran.create`, `pembayaran.confirm` |
| manager | `dashboard.view`, `user.view`, `role.view`, `permission.view`, `motor.view`, `pelanggan.view`, `supplier.view`, `pembelian.view`, `penjualan.view`, `angsuran.view`, `pembayaran.view`, `laporan.view`, `laporan.export` |

### 7.5 Assignment Role Awal

| User | Role |
| --- | --- |
| admin | admin |
| kasir | kasir |
| manager | manager |

### 7.6 Data Master Demo

| Tabel | Data Demo |
| --- | --- |
| supplier | `SUP-001` Honda Abadi, `SUP-002` Yamaha Jaya, `SUP-003` Suzuki Sejahtera |
| pelanggan | `PEL-001` Andi Saputra, `PEL-002` Budi Santoso, `PEL-003` Siti Rahma |
| motor | `MOT-001` Honda Beat warna hitam tahun 2025 stok 12, `MOT-002` Yamaha NMAX warna putih tahun 2025 stok 8, `MOT-003` Suzuki NEX warna merah tahun 2024 stok 5 |

Data transaksi demo dapat ditambahkan sesuai kebutuhan, dengan nomor faktur mengikuti aturan pada bagian 5.
