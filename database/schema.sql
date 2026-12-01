CREATE DATABASE IF NOT EXISTS db_penjualan_motor
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE db_penjualan_motor;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(100) NULL,
  status ENUM('aktif','nonaktif') NOT NULL DEFAULT 'aktif',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode VARCHAR(50) NOT NULL UNIQUE,
  nama VARCHAR(100) NOT NULL,
  deskripsi TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS permissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode VARCHAR(80) NOT NULL UNIQUE,
  nama VARCHAR(100) NOT NULL,
  modul VARCHAR(50) NOT NULL,
  deskripsi TEXT NULL,
  INDEX idx_permissions_modul (modul)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id INT NOT NULL,
  permission_id INT NOT NULL,
  PRIMARY KEY (role_id, permission_id),
  CONSTRAINT fk_rp_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_rp_permission FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_roles (
  user_id INT NOT NULL,
  role_id INT NOT NULL,
  PRIMARY KEY (user_id, role_id),
  CONSTRAINT fk_ur_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ur_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS audit_logs (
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

CREATE TABLE IF NOT EXISTS settings (
  nama VARCHAR(100) NOT NULL PRIMARY KEY,
  nilai TEXT NULL,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS supplier (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode_supplier VARCHAR(30) NOT NULL UNIQUE,
  nama VARCHAR(100) NOT NULL,
  alamat TEXT NULL,
  telepon VARCHAR(20) NULL,
  email VARCHAR(100) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pelanggan (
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

CREATE TABLE IF NOT EXISTS motor (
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

CREATE TABLE IF NOT EXISTS pembelian (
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

CREATE TABLE IF NOT EXISTS pembelian_detail (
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

CREATE TABLE IF NOT EXISTS penjualan (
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

CREATE TABLE IF NOT EXISTS penjualan_detail (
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

CREATE TABLE IF NOT EXISTS angsuran (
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

CREATE TABLE IF NOT EXISTS pembayaran_qr (
  id INT AUTO_INCREMENT PRIMARY KEY,
  no_faktur VARCHAR(30) NOT NULL UNIQUE,
  modul ENUM('pembelian','penjualan') NOT NULL,
  id_transaksi INT NOT NULL,
  jumlah DECIMAL(14,2) NOT NULL,
  token VARCHAR(64) NOT NULL UNIQUE,
  payload TEXT NOT NULL,
  status ENUM('menunggu','lunas','kedaluwarsa','batal') NOT NULL DEFAULT 'menunggu',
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
