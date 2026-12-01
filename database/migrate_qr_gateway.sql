USE db_penjualan_motor;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pembayaran_qr' AND COLUMN_NAME = 'sumber'),
  'SELECT 1',
  "ALTER TABLE pembayaran_qr ADD COLUMN sumber ENUM('lokal','midtrans') NOT NULL DEFAULT 'lokal' AFTER modul"
));
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pembayaran_qr' AND COLUMN_NAME = 'gateway_transaction_id'),
  'SELECT 1',
  'ALTER TABLE pembayaran_qr ADD COLUMN gateway_transaction_id VARCHAR(100) NULL AFTER sumber'
));
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pembayaran_qr' AND COLUMN_NAME = 'gateway_status'),
  'SELECT 1',
  'ALTER TABLE pembayaran_qr ADD COLUMN gateway_status VARCHAR(30) NULL AFTER gateway_transaction_id'
));
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

ALTER TABLE pembayaran_qr
  MODIFY COLUMN status ENUM('menunggu','lunas','gagal','kedaluwarsa','batal') NOT NULL DEFAULT 'menunggu';

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pembayaran_qr' AND INDEX_NAME = 'idx_qr_gateway_ref'),
  'SELECT 1',
  'CREATE UNIQUE INDEX idx_qr_gateway_ref ON pembayaran_qr (gateway_transaction_id)'
));
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
