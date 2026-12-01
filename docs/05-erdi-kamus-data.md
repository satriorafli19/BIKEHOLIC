# 05 - ERD dan Kamus Data

## 1. Entity Relationship Diagram

Diagram berikut menampilkan 15 tabel beserta kardinalitas relasinya.

```mermaid
erDiagram
    users ||--o{ user_roles : "memiliki"
    roles ||--o{ user_roles : "diberikan"
    roles ||--o{ role_permissions : "memiliki"
    permissions ||--o{ role_permissions : "diberikan"
    users ||--o{ audit_logs : "melakukan"
    users ||--o{ pembelian : "mencatat"
    users ||--o{ penjualan : "melayani"
    supplier ||--o{ motor : "memasok"
    supplier ||--o{ pembelian : "menerima"
    pelanggan ||--o{ penjualan : "membeli"
    pembelian ||--o{ pembelian_detail : "memiliki"
    motor ||--o{ pembelian_detail : "muncul di"
    penjualan ||--o{ penjualan_detail : "memiliki"
    motor ||--o{ penjualan_detail : "muncul di"
    penjualan ||--o{ angsuran : "dibayar dengan"
    users ||--o{ pembayaran_qr : "mengonfirmasi"
    pembelian ||--o{ pembayaran_qr : "dibayar dengan"
    penjualan ||--o{ pembayaran_qr : "dibayar dengan"

    users {
        int id PK
        string username UK
        string password_hash
        string nama
        string email
        string status
        datetime created_at
        datetime updated_at
    }

    roles {
        int id PK
        string kode UK
        string nama
        string deskripsi
        datetime created_at
        datetime updated_at
    }

    permissions {
        int id PK
        string kode UK
        string nama
        string modul
        string deskripsi
    }

    role_permissions {
        int role_id PK, FK
        int permission_id PK, FK
    }

    user_roles {
        int user_id PK, FK
        int role_id PK, FK
    }

    audit_logs {
        int id PK
        int actor_id FK
        string aksi
        string entity
        int entity_id
        string detail
        datetime created_at
    }

    supplier {
        int id PK
        string kode_supplier UK
        string nama
        string alamat
        string telepon
        string email
        datetime created_at
        datetime updated_at
    }

    pelanggan {
        int id PK
        string kode_pelanggan UK
        string nama
        string alamat
        string telepon
        string email
        string no_ktp
        string jenis_kelamin
        datetime created_at
        datetime updated_at
    }

    motor {
        int id PK
        string kode_motor UK
        int id_supplier FK
        string merk
        string tipe
        string warna
        int tahun
        string no_mesin UK
        string no_rangka UK
        decimal harga_beli
        decimal harga_jual
        int stok
        string gambar
        string status
        datetime created_at
        datetime updated_at
    }

    pembelian {
        int id PK
        string no_faktur UK
        int id_supplier FK
        int id_user FK
        date tanggal
        decimal total
        string keterangan
        string status
        string status_bayar
        date tanggal_bayar
        datetime created_at
    }

    pembelian_detail {
        int id PK
        int id_pembelian FK
        int id_motor FK
        int qty
        decimal harga_beli
        decimal subtotal
    }

    penjualan {
        int id PK
        string no_faktur UK
        int id_pelanggan FK
        int id_user FK
        date tanggal
        string metode_bayar
        decimal dp
        int tenor_bulan
        decimal diskon
        decimal pajak
        decimal grand_total
        string status
        date tanggal_bayar
        string keterangan
        datetime created_at
    }

    penjualan_detail {
        int id PK
        int id_penjualan FK
        int id_motor FK
        int qty
        decimal harga_jual
        decimal subtotal
    }

    angsuran {
        int id PK
        int id_penjualan FK
        int angsuran_ke
        date tanggal_jatuh_tempo
        decimal jumlah
        string status_bayar
        date tanggal_bayar
        datetime created_at
    }

    pembayaran_qr {
        int id PK
        string no_faktur UK
        string modul
        int id_transaksi
        decimal jumlah
        string token UK
        string payload
        string status
        string status_sebelumnya
        int id_user_konfirmasi FK
        datetime expired_at
        datetime paid_at
        datetime created_at
    }
```

Ringkasan kardinalitas:

| Relasi | Kardinalitas | Keterangan |
| --- | --- | --- |
| supplier - motor | 1:N | Satu supplier memasok banyak motor |
| supplier - pembelian | 1:N | Satu supplier menerima banyak pembelian |
| user - pembelian | 1:N | Satu user mencatat banyak pembelian |
| user - penjualan | 1:N | Satu user melayani banyak penjualan |
| pelanggan - penjualan | 1:N | Satu pelanggan melakukan banyak penjualan |
| pembelian - pembelian_detail | 1:N | Satu pembelian memiliki banyak detail |
| motor - pembelian_detail | 1:N | Satu motor muncul di banyak detail pembelian |
| penjualan - penjualan_detail | 1:N | Satu penjualan memiliki banyak detail |
| motor - penjualan_detail | 1:N | Satu motor muncul di banyak detail penjualan |
| penjualan - angsuran | 1:N | Satu penjualan memiliki banyak angsuran |
| pembelian - pembayaran_qr | 1:N | Satu pembelian memiliki banyak riwayat QR |
| penjualan - pembayaran_qr | 1:N | Satu penjualan memiliki banyak riwayat QR |
| user - pembayaran_qr | 1:N | Satu user dapat mengonfirmasi banyak QR |
| user - role | N:M | Melalui `user_roles` |
| role - permission | N:M | Melalui `role_permissions` |
| user - audit_logs | 1:N | Satu user dapat melakukan banyak aksi tercatat |

## 2. Kamus Data

### 2.1 Tabel `users`

| Field | Tipe | Keterangan | PK/FK | Nullable |
| --- | --- | --- | --- | --- |
| id | INT AUTO_INCREMENT | Identitas user | PK | Tidak |
| username | VARCHAR(50) | Nama login, unik | UNIQUE | Tidak |
| password_hash | VARCHAR(255) | Hash bcrypt password | - | Tidak |
| nama | VARCHAR(100) | Nama lengkap user | - | Tidak |
| email | VARCHAR(100) | Alamat email user | - | Ya |
| status | ENUM('aktif','nonaktif') | Status akun | - | Tidak |
| created_at | DATETIME | Waktu pembuatan data | - | Tidak |
| updated_at | DATETIME | Waktu pembaruan terakhir | - | Ya |

Tabel `users` sengaja tidak memiliki kolom `role`.

### 2.2 Tabel `roles`

| Field | Tipe | Keterangan | PK/FK | Nullable |
| --- | --- | --- | --- | --- |
| id | INT AUTO_INCREMENT | Identitas role | PK | Tidak |
| kode | VARCHAR(50) | Kode role, unik, contoh `admin` | UNIQUE | Tidak |
| nama | VARCHAR(100) | Nama tampilan role | - | Tidak |
| deskripsi | TEXT | Penjelasan role | - | Ya |
| created_at | DATETIME | Waktu pembuatan data | - | Tidak |
| updated_at | DATETIME | Waktu pembaruan terakhir | - | Ya |

### 2.3 Tabel `permissions`

| Field | Tipe | Keterangan | PK/FK | Nullable |
| --- | --- | --- | --- | --- |
| id | INT AUTO_INCREMENT | Identitas permission | PK | Tidak |
| kode | VARCHAR(80) | Kode berformat `modul.aksi`, unik | UNIQUE | Tidak |
| nama | VARCHAR(100) | Nama tampilan permission | - | Tidak |
| modul | VARCHAR(50) | Pengelompokan, contoh `motor`, `laporan` | - | Tidak |
| deskripsi | TEXT | Penjelasan permission | - | Ya |

### 2.4 Tabel `role_permissions`

| Field | Tipe | Keterangan | PK/FK | Nullable |
| --- | --- | --- | --- | --- |
| role_id | INT | Role penerima izin | PK, FK ke `roles.id` | Tidak |
| permission_id | INT | Izin yang diberikan | PK, FK ke `permissions.id` | Tidak |

Kunci primer gabungan `(role_id, permission_id)` mencegah izin ganda.

### 2.5 Tabel `user_roles`

| Field | Tipe | Keterangan | PK/FK | Nullable |
| --- | --- | --- | --- | --- |
| user_id | INT | User yang diberi role | PK, FK ke `users.id` | Tidak |
| role_id | INT | Role yang diberikan | PK, FK ke `roles.id` | Tidak |

Kunci primer gabungan `(user_id, role_id)` mencegah role ganda pada satu user.

### 2.6 Tabel `audit_logs`

| Field | Tipe | Keterangan | PK/FK | Nullable |
| --- | --- | --- | --- | --- |
| id | INT AUTO_INCREMENT | Identitas log | PK | Tidak |
| actor_id | INT | User yang melakukan aksi | FK ke `users.id` | Tidak |
| aksi | VARCHAR(50) | Jenis aksi, contoh `role.permission.update` | - | Tidak |
| entity | VARCHAR(50) | Entitas yang diubah, contoh `role_permissions` | - | Tidak |
| entity_id | INT | Identitas entitas terkait | - | Ya |
| detail | TEXT | Rincian perubahan | - | Ya |
| created_at | DATETIME | Waktu pencatatan | - | Tidak |

### 2.7 Tabel `supplier`

| Field | Tipe | Keterangan | PK/FK | Nullable |
| --- | --- | --- | --- | --- |
| id | INT AUTO_INCREMENT | Identitas supplier | PK | Tidak |
| kode_supplier | VARCHAR(30) | Kode supplier, unik | UNIQUE | Tidak |
| nama | VARCHAR(100) | Nama supplier | - | Tidak |
| alamat | TEXT | Alamat supplier | - | Ya |
| telepon | VARCHAR(20) | Nomor telepon | - | Ya |
| email | VARCHAR(100) | Alamat email | - | Ya |
| created_at | DATETIME | Waktu pembuatan data | - | Tidak |
| updated_at | DATETIME | Waktu pembaruan terakhir | - | Ya |

### 2.8 Tabel `pelanggan`

| Field | Tipe | Keterangan | PK/FK | Nullable |
| --- | --- | --- | --- | --- |
| id | INT AUTO_INCREMENT | Identitas pelanggan | PK | Tidak |
| kode_pelanggan | VARCHAR(30) | Kode pelanggan, unik | UNIQUE | Tidak |
| nama | VARCHAR(100) | Nama pelanggan | - | Tidak |
| alamat | TEXT | Alamat pelanggan | - | Ya |
| telepon | VARCHAR(20) | Nomor telepon | - | Ya |
| email | VARCHAR(100) | Alamat email | - | Ya |
| no_ktp | VARCHAR(30) | Nomor KTP | - | Ya |
| jenis_kelamin | ENUM('L','P') | Jenis kelamin | - | Ya |
| created_at | DATETIME | Waktu pembuatan data | - | Tidak |
| updated_at | DATETIME | Waktu pembaruan terakhir | - | Ya |

### 2.9 Tabel `motor`

| Field | Tipe | Keterangan | PK/FK | Nullable |
| --- | --- | --- | --- | --- |
| id | INT AUTO_INCREMENT | Identitas motor | PK | Tidak |
| kode_motor | VARCHAR(30) | Kode motor, unik | UNIQUE | Tidak |
| id_supplier | INT | Supplier pemasok | FK ke `supplier.id` | Tidak |
| merk | VARCHAR(50) | Merk motor | - | Tidak |
| tipe | VARCHAR(50) | Tipe atau model motor | - | Tidak |
| warna | VARCHAR(30) | Warna motor | - | Ya |
| tahun | INT | Tahun pembuatan | - | Tidak |
| no_mesin | VARCHAR(50) | Nomor mesin, unik | UNIQUE | Tidak |
| no_rangka | VARCHAR(50) | Nomor rangka, unik | UNIQUE | Tidak |
| harga_beli | DECIMAL(12,2) | Harga beli per unit | - | Tidak |
| harga_jual | DECIMAL(12,2) | Harga jual per unit | - | Tidak |
| stok | INT | Jumlah stok tersedia | - | Tidak |
| gambar | VARCHAR(255) | Path gambar di `src/public/uploads` | - | Ya |
| status | ENUM('tersedia','terjual') | Status motor | - | Tidak |
| created_at | DATETIME | Waktu pembuatan data | - | Tidak |
| updated_at | DATETIME | Waktu pembaruan terakhir | - | Ya |

### 2.10 Tabel `pembelian`

| Field | Tipe | Keterangan | PK/FK | Nullable |
| --- | --- | --- | --- | --- |
| id | INT AUTO_INCREMENT | Identitas pembelian | PK | Tidak |
| no_faktur | VARCHAR(30) | Nomor faktur `PB-YYYYMMDD-XXXX`, unik | UNIQUE | Tidak |
| id_supplier | INT | Supplier yang menerima pembelian | FK ke `supplier.id` | Tidak |
| id_user | INT | User yang mencatat | FK ke `users.id` | Tidak |
| tanggal | DATE | Tanggal pembelian | - | Tidak |
| total | DECIMAL(14,2) | Total seluruh detail | - | Tidak |
| keterangan | TEXT | Catatan tambahan | - | Ya |
| status | ENUM('aktif','batal') | Status transaksi | - | Tidak |
| status_bayar | ENUM('belum','menunggu','lunas') | Status pembayaran | - | Tidak |
| tanggal_bayar | DATE | Tanggal pembayaran aktual | - | Ya |
| created_at | DATETIME | Waktu pembuatan data | - | Tidak |

### 2.11 Tabel `pembelian_detail`

| Field | Tipe | Keterangan | PK/FK | Nullable |
| --- | --- | --- | --- | --- |
| id | INT AUTO_INCREMENT | Identitas detail pembelian | PK | Tidak |
| id_pembelian | INT | Pembelian induk | FK ke `pembelian.id` | Tidak |
| id_motor | INT | Motor yang dibeli | FK ke `motor.id` | Tidak |
| qty | INT | Jumlah unit | - | Tidak |
| harga_beli | DECIMAL(12,2) | Harga beli saat transaksi | - | Tidak |
| subtotal | DECIMAL(14,2) | `qty * harga_beli` | - | Tidak |

### 2.12 Tabel `penjualan`

| Field | Tipe | Keterangan | PK/FK | Nullable |
| --- | --- | --- | --- | --- |
| id | INT AUTO_INCREMENT | Identitas penjualan | PK | Tidak |
| no_faktur | VARCHAR(30) | Nomor faktur `PJ-YYYYMMDD-XXXX`, unik | UNIQUE | Tidak |
| id_pelanggan | INT | Pelanggan pembeli | FK ke `pelanggan.id` | Tidak |
| id_user | INT | User yang melayani | FK ke `users.id` | Tidak |
| tanggal | DATE | Tanggal penjualan | - | Tidak |
| metode_bayar | ENUM('tunai','kredit','qr') | Metode pembayaran | - | Tidak |
| dp | DECIMAL(14,2) | Uang muka | - | Ya |
| tenor_bulan | INT | Lama cicilan dalam bulan | - | Ya |
| diskon | DECIMAL(14,2) | Nilai diskon | - | Tidak |
| pajak | DECIMAL(14,2) | Nilai pajak | - | Tidak |
| grand_total | DECIMAL(14,2) | Total setelah diskon dan pajak | - | Tidak |
| status | ENUM('lunas','menunggu','cicilan','selesai','batal') | Status transaksi | - | Tidak |
| tanggal_bayar | DATE | Tanggal pembayaran aktual | - | Ya |
| keterangan | TEXT | Catatan tambahan | - | Ya |
| created_at | DATETIME | Waktu pembuatan data | - | Tidak |

### 2.13 Tabel `penjualan_detail`

| Field | Tipe | Keterangan | PK/FK | Nullable |
| --- | --- | --- | --- | --- |
| id | INT AUTO_INCREMENT | Identitas detail penjualan | PK | Tidak |
| id_penjualan | INT | Penjualan induk | FK ke `penjualan.id` | Tidak |
| id_motor | INT | Motor yang dijual | FK ke `motor.id` | Tidak |
| qty | INT | Jumlah unit | - | Tidak |
| harga_jual | DECIMAL(12,2) | Harga jual saat transaksi | - | Tidak |
| subtotal | DECIMAL(14,2) | `qty * harga_jual` | - | Tidak |

### 2.14 Tabel `angsuran`

| Field | Tipe | Keterangan | PK/FK | Nullable |
| --- | --- | --- | --- | --- |
| id | INT AUTO_INCREMENT | Identitas angsuran | PK | Tidak |
| id_penjualan | INT | Penjualan yang dicicil | FK ke `penjualan.id` | Tidak |
| angsuran_ke | INT | Urutan angsuran | UNIQUE gabungan dengan `id_penjualan` | Tidak |
| tanggal_jatuh_tempo | DATE | Tanggal jatuh tempo | - | Tidak |
| jumlah | DECIMAL(14,2) | Nominal angsuran | - | Tidak |
| status_bayar | ENUM('belum','lunas') | Status pembayaran | - | Tidak |
| tanggal_bayar | DATE | Tanggal pembayaran aktual | - | Ya |
| created_at | DATETIME | Waktu pembuatan data | - | Tidak |

### 2.15 Tabel `pembayaran_qr`

| Field | Tipe | Keterangan | PK/FK | Nullable |
| --- | --- | --- | --- | --- |
| id | INT AUTO_INCREMENT | Identitas pembayaran QR | PK | Tidak |
| no_faktur | VARCHAR(30) | Nomor QR `QR-YYYYMMDD-XXXX`, unik | UNIQUE | Tidak |
| modul | ENUM('pembelian','penjualan') | Jenis transaksi yang dibayar | - | Tidak |
| sumber | ENUM('lokal','midtrans') | Sumber QR: simulasi lokal atau QRIS Midtrans | - | Tidak |
| gateway_transaction_id | VARCHAR(100) | Id transaksi Midtrans untuk QRIS | UNIQUE | Ya |
| gateway_status | VARCHAR(30) | Status terakhir dari Midtrans, misalnya `pending` atau `settlement` | - | Ya |
| id_transaksi | INT | Id pembelian atau penjualan sesuai `modul` | - | Tidak |
| jumlah | DECIMAL(14,2) | Nominal pembayaran | - | Tidak |
| token | VARCHAR(64) | Token unik untuk konfirmasi QR lokal | UNIQUE | Tidak |
| payload | TEXT | `PAY\|no_qr\|nominal\|token\|expired_at` untuk QR lokal | - | Tidak |
| status | ENUM('menunggu','lunas','gagal','kedaluwarsa','batal') | Status QR | - | Tidak |
| status_sebelumnya | ENUM('belum','menunggu','lunas') | Status transaksi sebelum QR dibuat | - | Tidak |
| id_user_konfirmasi | INT | User yang mengonfirmasi pembayaran QR lokal | FK ke `users.id` | Ya |
| expired_at | DATETIME | Batas waktu QR lokal aktif | - | Tidak |
| paid_at | DATETIME | Waktu pembayaran dikonfirmasi/diterima | - | Ya |
| created_at | DATETIME | Waktu pembuatan QR | - | Tidak |

`gateway_transaction_id` unik mencegah dua baris QR memproses satu notifikasi Midtrans yang sama. Nilai `token` dan `payload` tetap disimpan untuk QR lokal, sedangkan QRIS mengandalkan gambar QR dari endpoint Midtrans.

## 3. Pembahasan Normalisasi

### 3.1 First Normal Form (1NF)

- Setiap kolom berisi satu nilai atomik. Alamat pelanggan tidak digabung dengan telepon, dan `no_mesin` serta `no_rangka` disimpan terpisah.
- Tidak ada grup berulang dalam satu baris. Detail transaksi tidak ditaruh sebagai daftar di kolom `pembelian` atau `penjualan`, melainkan dipisah ke `pembelian_detail` dan `penjualan_detail`.
- Angsuran dibuat satu baris per angsuran dengan kombinasi unik `(id_penjualan, angsuran_ke)`.

### 3.2 Second Normal Form (2NF)

- Seluruh tabel sudah memenuhi 1NF.
- Atribut non-kunci bergantung penuh pada kunci primer. Misalnya `subtotal`, `qty`, dan `harga_beli` bergantung pada `id` dari `pembelian_detail`, bukan pada sebagian kunci gabungan.
- Relasi many-to-many dipecah menjadi `user_roles` dan `role_permissions` dengan kunci primer gabungan sehingga tidak ada atribut yang hanya bergantung pada salah satu kunci.

### 3.3 Third Normal Form (3NF)

- Tidak ada ketergantungan transitif. Data supplier tidak duplikat di tabel `motor`; `motor` hanya menyimpan `id_supplier` sebagai foreign key.
- Data user tidak duplikat di `pembelian` dan `penjualan`; keduanya hanya menyimpan `id_user`.
- Nama role dan nama permission tidak disalin ke tabel relasi; `user_roles` dan `role_permissions` hanya menyimpan kunci asing.

### 3.4 Catatan Denormalisasi Terkendali

Kolom `harga_beli` di `pembelian_detail` dan `harga_jual` di `penjualan_detail` sengaja disalin dari `motor` pada saat transaksi. Hal ini bukan pelanggaran 3NF karena nilai tersebut merupakan harga historis yang menjadi fakta transaksi, bukan atribut turunan dari motor saat ini. Perubahan harga motor di masa depan tidak boleh mengubah faktur lama.

`grand_total`, `total`, dan `subtotal` disimpan sebagai hasil perhitungan untuk keperluan laporan dan audit. Nilainya dihitung ulang oleh aplikasi sebelum disimpan di dalam transaksi database.
