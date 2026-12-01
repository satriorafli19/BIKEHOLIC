# 06 - Rancangan Antarmuka

## 1. Prinsip Umum

1. Antarmuka menggunakan Bootstrap 5 dan EJS dengan partial untuk header, sidebar, footer, dan notifikasi flash.
2. Setiap menu dan tombol aksi ditampilkan hanya bila user memiliki kode permission yang bersesuaian.
3. Daftar izin dimuat dari database pada setiap request, sehingga perubahan matriks hak akses langsung memengaruhi tampilan.
4. Filter laporan memakai rentang tanggal `periode_awal` dan `periode_akhir`.
5. Notifikasi keberhasilan dan kegagalan ditampilkan di bagian atas konten.

## 2. Struktur Menu Bertingkat

```text
Sistem Informasi Penjualan Sepeda Motor
|
+-- Dashboard                              dashboard.view
|
+-- Data Master
|   +-- Motor                              motor.view
|   |   +-- Tambah Motor                   motor.create
|   |   +-- Ubah Motor                     motor.update
|   |   +-- Hapus Motor                    motor.delete
|   +-- Pelanggan                          pelanggan.view
|   |   +-- Tambah Pelanggan               pelanggan.create
|   |   +-- Ubah Pelanggan                 pelanggan.update
|   |   +-- Hapus Pelanggan                pelanggan.delete
|   +-- Supplier                           supplier.view
|   |   +-- Tambah Supplier                supplier.create
|   |   +-- Ubah Supplier                  supplier.update
|   |   +-- Hapus Supplier                 supplier.delete
|
+-- Transaksi
|   +-- Pembelian                          pembelian.view
|   |   +-- Tambah Pembelian               pembelian.create
|   |   +-- Ubah Pembelian                 pembelian.update
|   |   +-- Batalkan Pembelian             pembelian.delete
|   +-- Penjualan                          penjualan.view
|   |   +-- Tambah Penjualan               penjualan.create
|   |   +-- Ubah Penjualan                 penjualan.update
|   |   +-- Batalkan Penjualan             penjualan.delete
|   +-- Angsuran                           angsuran.view
|       +-- Tambah Angsuran                angsuran.create
|       +-- Ubah Angsuran                  angsuran.update
|       +-- Hapus Angsuran                 angsuran.delete
|       +-- Tandai Lunas                   angsuran.update
|   +-- Pembayaran QR                      pembayaran.view
|       +-- Buat QR                        pembayaran.create
|       +-- Konfirmasi / Batal QR          pembayaran.confirm
|
+-- RBAC
|   +-- User                               user.view
|   |   +-- Tambah User                    user.create
|   |   +-- Ubah User                      user.update
|   |   +-- Hapus User                     user.delete
|   |   +-- Tetapkan Role                  user.assign_role
|   +-- Role                               role.view
|   |   +-- Tambah Role                    role.create
|   |   +-- Ubah Role                      role.update
|   |   +-- Hapus Role                     role.delete
|   |   +-- Atur Hak Akses Role            role.update
|   +-- Permission                         permission.view
|   |   +-- Tambah Permission              permission.create
|   |   +-- Hapus Permission               permission.delete
|   +-- Matriks Hak Akses                  role.view dan role.update
|
+-- Laporan                                laporan.view
|   +-- Laporan Penjualan                  laporan.view
|   +-- Laporan Stok                       laporan.view
|   +-- Laporan Angsuran                   laporan.view
|   +-- Ekspor CSV                         laporan.export
|
+-- Profil dan Logout                      session aktif
```

Catatan: perubahan RBAC dicatat ke `audit_logs`, tetapi tidak disediakan menu tersendiri karena daftar 42 permission tidak memuat kode `audit_logs.view`.

## 3. Wireframe

### 3.1 Halaman Login

```text
+---------------------------------------------------------------+
|                 SISTEM INFORMASI PENJUALAN                    |
|                       SEPEDA MOTOR                            |
+---------------------------------------------------------------+
|                                                               |
|   +-------------------------------------------------------+   |
|   |                   Form Login                          |   |
|   |                                                       |   |
|   |   Username  [____________________________]             |   |
|   |                                                       |   |
|   |   Password  [____________________________]             |   |
|   |                                                       |   |
|   |   [ Masuk ]                                            |   |
|   |                                                       |   |
|   +-------------------------------------------------------+   |
|                                                               |
+---------------------------------------------------------------+
```

### 3.2 Dashboard

```text
+---------------------------------------------------------------+
| Header: Judul aplikasi | Nama user | Role aktif | Logout      |
+---------------+-----------------------------------------------+
| Sidebar       | Dashboard                                     |
|               |-----------------------------------------------|
| Dashboard     | +-----------+ +-----------+ +-----------+      |
| Data Master   | | Total     | | Total     | | Stok      |      |
|  Motor        | | Motor     | | Penjualan | | Tersedia  |      |
|  Pelanggan    | |   120     | |   45      | |   78      |      |
|  Supplier     | +-----------+ +-----------+ +-----------+      |
| Transaksi     |                                               |
|  Pembelian    | +-------------------------------------------+  |
|  Penjualan    | | Ringkasan sesuai permission user          |  |
|  Angsuran     | | (disembunyikan bila tidak berhak)         |  |
|  Pembayaran QR| | Daftar QR, sumber, status, dan aksi sesuai mode |  |
| RBAC          | +-------------------------------------------+  |
|  User         |                                               |
|  Role         |                                               |
|  Permission   |                                               |
|  Matriks      |                                               |
| Laporan       |                                               |
+---------------+-----------------------------------------------+
```

### 3.3 Daftar Motor

```text
+-------------------------------------------------------------------------+
| Data Motor                     [ Cari ] [ Tambah Motor ]                 |
+-------------------------------------------------------------------------+
| Kode | Merk | Tipe | Warna | Tahun | No. Mesin | Stok | Harga | Aksi    |
+-------------------------------------------------------------------------+
| M-01 | Honda| Beat | Hitam | 2025  | 1234567   |  12  | ...   | Ubah    |
|      |      |      |       |       |           |      |       | Hapus   |
| M-02 | Yamaha| NMAX| Putih | 2025  | 7654321   |   0  | ...   | Ubah    |
|      |      |      |       |       |           |      |       | Hapus   |
+-------------------------------------------------------------------------+
| Halaman: 1  2  3                                                        |
+-------------------------------------------------------------------------+
```

Tombol `Tambah Motor`, `Ubah`, dan `Hapus` hanya tampil bila user memiliki `motor.create`, `motor.update`, dan `motor.delete`.

### 3.4 Form Penjualan

```text
+-------------------------------------------------------------------------+
| Form Penjualan                                         No: PJ-20251124-0001 |
+-------------------------------------------------------------------------+
| Pelanggan      [ Pilih pelanggan                v ]                     |
| Tanggal        [ 2025-11-24 ]                                           |
| Metode Bayar   ( ) Tunai   ( ) Kredit   ( ) QR                          |
| DP             [ 0.00 ]        Tenor Bulan [ 12 ]                       |
| Diskon         [ 0.00 ]        Pajak       [ 0.00 ]                     |
| Keterangan     [________________________________________]               |
+-------------------------------------------------------------------------+
| Detail Penjualan                            [ Pilih Motor ]             |
+-------------------------------------------------------------------------+
| Motor           | Qty | Harga Jual | Subtotal | Aksi                   |
+-------------------------------------------------------------------------+
| M-01 Honda Beat |  1  | 18000000   | 18000000 | Hapus Baris            |
+-------------------------------------------------------------------------+
| Subtotal    : 18.000.000                                                |
| Diskon      : 0                                                        |
| Pajak       : 0                                                        |
| Grand Total : 18.000.000                                                |
+-------------------------------------------------------------------------+
| [ Simpan Penjualan ]                            [ Batal ]              |
+-------------------------------------------------------------------------+
```

### 3.4a Detail Pembayaran QR

```text
+-------------------------------------------------------------------------+
| Detail Pembayaran QR                                       [ Kembali ]   |
+-------------------------------------------------------------------------+
| +----------------------+  +-------------------------------------------+ |
| |      [ QR CODE ]     |  | No. QR       : QR-20261130-0001            | |
| | QR lokal: PAY|...    |  | No. Faktur   : PB-20261130-0001            | |
| | QRIS: gambar Midtrans|  | Sumber       : lokal / midtrans            | |
| |                      |  | Jenis        : pembelian                   | |
| |  [ status badge ]    |  | Nominal      : Rp24.000.000                | |
| +----------------------+  | Gateway      : midtrans-... / -             | |
|                           | Status gateway: settlement / -             | |
|                           | Kedaluwarsa  : 2026-11-30 15:30:00 (29:59)  | |
|                           | QR lokal: kode 8 karakter + [ Konfirmasi ]  | |
|                           | QR lokal: [ Batalkan QR ]                  | |
|                           | QRIS: [ Cek Status QRIS ]                  | |
|                           +-------------------------------------------+ |
+-------------------------------------------------------------------------+
```

QR lokal aktif 30 menit dan konfirmasi wajib mengisi 8 karakter pertama token (token penuh juga diterima). QRIS menampilkan gambar QR dari Midtrans, menyembunyikan input konfirmasi manual, dan menyediakan tombol Cek Status QRIS sebagai fallback. Tombol aksi hanya tampil bila user memiliki `pembayaran.confirm` dan status masih `menunggu`.

### 3.5 Matriks Permission

```text
+-------------------------------------------------------------------------+
| Matriks Hak Akses Role                                                  |
+-------------------------------------------------------------------------+
| Role: [ admin v ]                      [ Simpan Perubahan ]             |
+-------------------------------------------------------------------------+
| Modul      | Aksi       | Kode Permission       | Hak Akses            |
+-------------------------------------------------------------------------+
| dashboard  | view       | dashboard.view        | [x]                  |
| user       | view       | user.view             | [x]                  |
| user       | create     | user.create           | [x]                  |
| user       | update     | user.update           | [x]                  |
| user       | delete     | user.delete           | [x]                  |
| user       | assign_role| user.assign_role      | [x]                  |
| role       | view       | role.view             | [x]                  |
| role       | create     | role.create           | [x]                  |
| ...        | ...        | ...                   | [ ]                  |
+-------------------------------------------------------------------------+
| Keterangan: perubahan langsung berlaku pada request berikutnya          |
+-------------------------------------------------------------------------+
```

## 4. Daftar Field Form Utama

| Form | Field | Tipe Input | Wajib | Keterangan |
| --- | --- | --- | --- | --- |
| Login | username | teks | Ya | Harus terdaftar |
| Login | password | password | Ya | Diverifikasi dengan bcryptjs |
| Motor | kode_motor | teks | Ya | Unik |
| Motor | id_supplier | select | Ya | Dari tabel supplier |
| Motor | merk, tipe, warna | teks | Ya untuk merk dan tipe | Warna opsional |
| Motor | tahun | angka | Ya | Tahun pembuatan |
| Motor | no_mesin, no_rangka | teks | Ya | Keduanya unik |
| Motor | harga_beli, harga_jual | angka | Ya | Format mata uang |
| Motor | stok | angka | Ya | Diperbarui otomatis oleh transaksi |
| Motor | gambar | file | Tidak | Disimpan di `src/public/uploads` |
| Motor | status | select | Ya | `tersedia` atau `terjual` |
| Pelanggan | kode_pelanggan | teks | Ya | Unik |
| Pelanggan | nama, alamat, telepon, email | teks | Ya untuk nama | Lainnya opsional |
| Pelanggan | no_ktp | teks | Tidak | Nomor KTP |
| Pelanggan | jenis_kelamin | select | Tidak | `L` atau `P` |
| Supplier | kode_supplier | teks | Ya | Unik |
| Supplier | nama, alamat, telepon, email | teks | Ya untuk nama | Lainnya opsional |
| User | username | teks | Ya | Unik |
| User | password | password | Ya saat tambah | Di-hash dengan bcryptjs |
| User | nama, email | teks | Ya untuk nama | Email opsional |
| User | status | select | Ya | `aktif` atau `nonaktif` |
| Role | kode | teks | Ya | Unik |
| Role | nama, deskripsi | teks | Ya untuk nama | Deskripsi opsional |
| Permission | kode | teks | Ya | Format `modul.aksi`, unik |
| Permission | nama, modul, deskripsi | teks | Ya kecuali deskripsi | Modul dipakai untuk grouping matriks |
| Pembelian | no_faktur | teks | Ya | Otomatis `PB-YYYYMMDD-XXXX` |
| Pembelian | id_supplier, id_user | select | Ya | Diambil dari session untuk user |
| Pembelian | tanggal | tanggal | Ya | Tanggal transaksi |
| Pembelian | detail motor, qty, harga_beli | tabel | Ya | Minimal satu baris |
| Pembelian | keterangan | teksarea | Tidak | Catatan tambahan |
| Penjualan | no_faktur | teks | Ya | Otomatis `PJ-YYYYMMDD-XXXX` |
| Penjualan | id_pelanggan, id_user | select | Ya | Diambil dari session untuk user |
| Penjualan | tanggal | tanggal | Ya | Tanggal transaksi |
| Penjualan | metode_bayar | radio | Ya | `tunai`, `kredit`, atau `qr` |
| Penjualan | dp, tenor_bulan | angka | Ya bila kredit | Diperlukan untuk kredit |
| Penjualan | diskon, pajak | angka | Ya | Diisi 0 bila tidak ada |
| Penjualan | detail motor, qty, harga_jual | tabel | Ya | Minimal satu baris, dicek stoknya |
| Penjualan | keterangan | teksarea | Tidak | Catatan tambahan |
| Angsuran | id_penjualan | select | Ya | Penjualan dengan metode kredit |
| Angsuran | angsuran_ke | angka | Ya | Unik per penjualan |
| Angsuran | tanggal_jatuh_tempo | tanggal | Ya | Tanggal jatuh tempo |
| Angsuran | jumlah | angka | Ya | Nominal angsuran |
| Angsuran | status_bayar, tanggal_bayar | select dan tanggal | Ya untuk status | `belum` atau `lunas` |
| Pembayaran QR | modul, id_transaksi | hidden | Ya | Berasal dari tombol Bayar QR pada baris transaksi |
| Pembayaran QR | no_qr, nominal, batas waktu | teks | Tidak | Dihasilkan server-side, bukan input user |
| Pembayaran QR | sumber | teks | Tidak | Berasal dari konfigurasi `QR_MODE` |
| Pembayaran QR | kode_konfirmasi | teks | Ya untuk QR lokal | 8 karakter pertama token pada halaman detail QR |
| Assignment role | user_id | select | Ya | Dari `/users/:id/roles` |
| Assignment role | role_id | checkbox | Tidak | Bisa lebih dari satu |
| Matriks permission | role_id | select | Ya | Dari `/roles/:id/permissions` |
| Matriks permission | permission_id | checkbox | Tidak | Sesuai daftar 42 permission |
| Filter laporan | periode_awal, periode_akhir | tanggal | Tidak | Kosong berarti seluruh data |

## 5. Aturan Tampilan Tombol Sesuai Izin

| Permission | Elemen yang Ditampilkan |
| --- | --- |
| `dashboard.view` | Menu Dashboard dan kartu ringkasan |
| `motor.view` | Menu Motor dan tombol Cari |
| `motor.create` | Tombol Tambah Motor |
| `motor.update` | Tombol Ubah pada tiap baris motor |
| `motor.delete` | Tombol Hapus pada tiap baris motor |
| `pelanggan.view`, `pelanggan.create`, `pelanggan.update`, `pelanggan.delete` | Menu Pelanggan dan tombol aksi terkait |
| `supplier.view`, `supplier.create`, `supplier.update`, `supplier.delete` | Menu Supplier dan tombol aksi terkait |
| `pembelian.view`, `pembelian.create`, `pembelian.update` | Menu Pembelian, tombol Tambah, dan tombol Ubah |
| `pembelian.delete` | Tombol Batalkan Pembelian |
| `penjualan.view`, `penjualan.create`, `penjualan.update` | Menu Penjualan, tombol Tambah, dan tombol Ubah |
| `penjualan.delete` | Tombol Batalkan Penjualan |
| `angsuran.view`, `angsuran.create` | Menu Angsuran dan tombol Tambah |
| `angsuran.update` | Tombol Ubah dan tombol Tandai Lunas |
| `angsuran.delete` | Tombol Hapus Angsuran |
| `pembayaran.view` | Menu Pembayaran QR, daftar QR, dan tombol Lihat QR |
| `pembayaran.create` | Tombol Bayar QR/Buat QR |
| `pembayaran.confirm` | Tombol Konfirmasi/Batalkan QR lokal dan Cek Status QRIS |
| `user.view`, `user.create`, `user.update`, `user.delete` | Menu User dan tombol aksi terkait |
| `user.assign_role` | Tombol Tetapkan Role pada tiap user |
| `role.view`, `role.create`, `role.update`, `role.delete` | Menu Role dan tombol aksi terkait |
| `role.update` | Tombol Simpan pada matriks hak akses |
| `permission.view`, `permission.create`, `permission.delete` | Menu Permission, tombol Tambah, dan tombol Hapus |
| `laporan.view` | Menu Laporan dan tiga halaman laporan |
| `laporan.export` | Tombol Ekspor CSV pada halaman laporan |

Aturan tambahan:

1. Bila pengguna langsung mengakses URL tanpa izin, middleware tetap menolak dengan HTTP 403 meskipun tombol disembunyikan.
2. Sidebar tidak menampilkan grup kosong, misalnya grup Transaksi disembunyikan bila tidak ada satu pun izin di dalamnya.
3. Kasir tidak melihat menu User, Role, Permission, Supplier, dan Laporan; kasir melihat menu Pembelian (lihat) dan Pembayaran QR.
4. Manager melihat seluruh menu bertanda `view` dan tombol Ekspor CSV, tetapi tidak melihat tombol tambah, ubah, hapus, atau batalkan.
5. Admin melihat seluruh menu dan seluruh tombol aksi.
