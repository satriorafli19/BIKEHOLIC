USE db_penjualan_motor;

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

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pembelian' AND COLUMN_NAME = 'status_bayar'),
  'SELECT 1',
  "ALTER TABLE pembelian ADD COLUMN status_bayar ENUM('belum','menunggu','lunas') NOT NULL DEFAULT 'belum' AFTER status"
));
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pembelian' AND COLUMN_NAME = 'tanggal_bayar'),
  'SELECT 1',
  'ALTER TABLE pembelian ADD COLUMN tanggal_bayar DATE NULL AFTER status_bayar'
));
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

ALTER TABLE pembelian
  MODIFY COLUMN status_bayar ENUM('belum','menunggu','lunas') NOT NULL DEFAULT 'belum';

ALTER TABLE penjualan
  MODIFY COLUMN metode_bayar ENUM('tunai','kredit','qr') NOT NULL,
  MODIFY COLUMN status ENUM('lunas','menunggu','cicilan','selesai','batal') NOT NULL DEFAULT 'lunas';

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'penjualan' AND COLUMN_NAME = 'tanggal_bayar'),
  'SELECT 1',
  'ALTER TABLE penjualan ADD COLUMN tanggal_bayar DATE NULL AFTER grand_total'
));
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pembayaran_qr' AND COLUMN_NAME = 'status_sebelumnya'),
  'SELECT 1',
  "ALTER TABLE pembayaran_qr ADD COLUMN status_sebelumnya ENUM('belum','menunggu','lunas') NOT NULL DEFAULT 'belum' AFTER status"
));
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pembayaran_qr' AND COLUMN_NAME = 'id_user_konfirmasi'),
  'SELECT 1',
  'ALTER TABLE pembayaran_qr ADD COLUMN id_user_konfirmasi INT NULL AFTER status_sebelumnya, ADD CONSTRAINT fk_qr_user FOREIGN KEY (id_user_konfirmasi) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE'
));
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

INSERT INTO permissions (kode, nama, modul) VALUES
  ('pembayaran.view', 'Lihat pembayaran QR', 'pembayaran'),
  ('pembayaran.create', 'Buat QR pembayaran', 'pembayaran'),
  ('pembayaran.confirm', 'Konfirmasi pembayaran QR', 'pembayaran')
ON DUPLICATE KEY UPDATE nama = VALUES(nama), modul = VALUES(modul);

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r
JOIN permissions p ON p.kode IN ('pembayaran.view', 'pembayaran.create', 'pembayaran.confirm')
WHERE r.kode IN ('admin', 'kasir');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r
JOIN permissions p ON p.kode = 'pembayaran.view'
WHERE r.kode = 'manager';
