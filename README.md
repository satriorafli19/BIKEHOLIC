# BIKEHOLIC — Sistem Informasi Penjualan Sepeda Motor

Aplikasi web untuk mengelola penjualan sepeda motor yang dibuat sebagai tugas mata kuliah Pemweb 2. Sistem mencakup data master, transaksi pembelian dan penjualan, angsuran, laporan, serta pengelolaan hak akses berbasis peran (RBAC) yang dinamis.

## 1. Ketentuan Tugas dan Pemenuhan

| Ketentuan | Pemenuhan |
| --- | --- |
| 1. Pilih topik dari list | Topik: Sistem Informasi Penjualan Sepeda Motor |
| 2. Boleh pakai tugas akhir web + Lembar Persetujuan Judul | Tidak berlaku (bukan tugas akhir) |
| 3. Minimal 3 CRUD pada 3 fitur | 8 fitur CRUD penuh: motor, pelanggan, supplier, user, role, permission, pembelian, penjualan/angsuran, serta pembayaran QR |
| 4. Minimal 3 role | admin, kasir, manager (dapat ditambah lewat UI) |
| 5. Pengelolaan RBAC | Model RBAC dinamis: tabel roles/permissions/role_permissions/user_roles/audit_logs + UI kelola role, permission, matriks hak akses, assignment role ke user + middleware permission |

## 2. Teknologi yang Digunakan

| Komponen | Teknologi |
| --- | --- |
| Runtime | Node.js 24 |
| Framework HTTP | Express 4 |
| Template engine | EJS |
| Frontend | Bootstrap 5 |
| Database | TiDB (MySQL-compatible) melalui `mysql2/promise` dengan SQL eksplisit, tanpa ORM |
| Autentikasi | `express-session` dan `bcryptjs` |
| Konfigurasi | File `.env` |
| Upload gambar | `multer` |
| Pembayaran | `qrcode` untuk QR lokal; Midtrans QRIS langsung + Snap untuk semua metode (VA, e-wallet, QRIS, gerai, kartu) |
| Quality check | ESLint |
| Script dev | `nodemon` |

## 3. Struktur Folder

```text
APLIKASI PEMWEB 2/
|-- database/
|   |-- schema.sql
|   |-- migrate_qr.sql
|   |-- migrate_qr_gateway.sql
|   `-- seed.sql
|-- docs/
|   |-- 01-analisis-kebutuhan.md
|   |-- 02-use-case.md
|   |-- 03-activity-flowchart.md
|   |-- 04-class-sequence.md
|   |-- 05-erdi-kamus-data.md
|   |-- 06-rancangan-antarmuka.md
|   `-- 07-rancangan-database.md
|-- src/
|   |-- config/
|   |   |-- database.js
|   |   `-- env.js
|   |-- middlewares/
|   |   |-- auth.js
|   |   |-- permission.js
|   |   `-- error.js
|   |-- models/
|   |-- controllers/
|   |-- routes/
|   |-- services/
|   |-- views/
|   |   |-- partials/
|   |   `-- subfolder per modul
|   |-- public/
|   |   |-- css/
|   |   |-- js/
|   |   `-- uploads/
|   |-- app.js
|   `-- server.js
|-- .env.example
|-- .gitignore
|-- eslint.config.js
|-- package.json
`-- README.md
```

## 4. Langkah Instalasi

1. Pastikan Node.js 24 dan akses ke cluster TiDB sudah tersedia (TiDB Cloud Starter, TiDB Cloud Dedicated, atau TiDB lokal).
2. Install dependensi:

   ```bash
   npm install
   ```

3. Salin file `.env.example` menjadi `.env`:

   ```bash
   cp .env.example .env
   ```

   Di Windows, salin manual dengan File Explorer atau gunakan:

   ```cmd
   copy .env.example .env
   ```

4. Isi variabel sesuai lingkungan lokal:

   ```text
   PORT=3000
   DB_HOST=gateway01.<region>.prod.aws.tidbcloud.com
   DB_PORT=4000
   DB_USER=<prefix>.root
   DB_PASSWORD=
   DB_NAME=db_penjualan_motor
   DB_SSL=true
   DB_SSL_CA=
    SESSION_SECRET=ganti-dengan-kunci-rahasia-yang-panjang-dan-unik
    QR_MODE=midtrans
    MIDTRANS_CLIENT_KEY=
    MIDTRANS_SERVER_KEY=
    MIDTRANS_MERCHANT_ID=
    MIDTRANS_SIGNATURE_SECRET_KEY=
    MIDTRANS_IS_PRODUCTION=false
    PUBLIC_BASE_URL=http://localhost:3000
    MIDTRANS_ENABLED_PAYMENTS=
    ```

    `QR_MODE=lokal` memakai QR simulasi dan konfirmasi manual. Set `QR_MODE=midtrans` serta isi kredensial Midtrans untuk **QRIS langsung + Snap (semua metode)**. Gunakan kredensial **Sandbox** saat development: Server Key berawalan `SB-Mid-server-`; awalan `Mid-server-` adalah Production. **Client Key** aman ditaruh di frontend (dipakai Snap.js), sedangkan **Server Key** dan **Signature Secret Key** hanya boleh di server. Sejak 28 Oktober 2026, notifikasi diverifikasi dengan `MIDTRANS_SIGNATURE_SECRET_KEY` memakai rumus `SHA512(order_id + status_code + gross_amount + Signature Secret Key)`, bukan lagi Server Key; aplikasi tetap menerima Server Key sebagai fallback. Set `MIDTRANS_IS_PRODUCTION=true` hanya bila memakai kredensial production. `MIDTRANS_ENABLED_PAYMENTS` boleh dikosongkan agar Snap mengikuti kanal yang aktif di **Settings → Snap Preferences**; isi daftar dipisah koma (mis. `qris,gopay,bca_va,bni_va,bri_va,echannel,alfamart,credit_card`) untuk memaksa metode tertentu. `PUBLIC_BASE_URL` dipakai untuk callback Snap dan boleh diisi URL tunnel saat lokal. Daftarkan URL publik `POST /pembayaran/webhook/qris` (alias `POST /pembayaran/webhook/midtrans`) di **Settings → Configuration → Payment Notification URL** agar status lunas diperbarui otomatis; untuk localhost gunakan tunnel HTTPS (`ngrok http 3000` atau `cloudflared tunnel --url http://localhost:3000`).

5. Siapkan struktur dan data demo database:

   ```bash
   npm run db:setup
   ```

     Perintah ini menjalankan `database/schema.sql`, `database/migrate_qr.sql`, `database/migrate_qr_gateway.sql`, lalu `database/seed.sql` secara berurutan menggunakan koneksi dari `.env`, dan aman dijalankan berulang kali. Data demo yang diisi: 43 supplier, 43 pelanggan, 43 motor, 4 pembelian, 6 penjualan, dan 15 angsuran. Tabel `pembayaran_qr` awalnya kosong dan diisi saat user membuat QR.

    Alternatif manual melalui SQL editor TiDB Cloud atau MySQL CLI: buat database `db_penjualan_motor`, import `database/schema.sql`, `database/migrate_qr.sql`, `database/migrate_qr_gateway.sql`, terakhir `database/seed.sql`. Untuk endpoint publik TiDB Cloud, koneksi wajib memakai TLS (`DB_SSL=true`); pada TiDB Cloud Starter CA tidak perlu diisi, sedangkan pada TiDB Cloud Dedicated isi `DB_SSL_CA` dengan file CA dari console.

6. Jalankan aplikasi dalam mode pengembangan:

   ```bash
   npm run dev
   ```

7. Buka alamat berikut di browser:

   ```text
   http://localhost:3000
   ```

8. Untuk mode produksi lokal, gunakan `npm start`. Untuk pemeriksaan kode, jalankan `npm run lint`.

## 5. Akun Demo

Seluruh password sudah di-hash bcrypt di `database/seed.sql`.

| Username | Password | Role | Hak Utama |
| --- | --- | --- | --- |
| admin | admin123 | admin | Seluruh 42 permission |
| kasir | kasir123 | kasir | Penjualan, angsuran, pelanggan, lihat motor dan pembelian, buat/konfirmasi QR, dashboard |
| manager | manager123 | manager | Melihat seluruh data, pembayaran QR, dan laporan serta ekspor CSV |

## 6. Daftar Fitur

| Modul | Fitur |
| --- | --- |
| Autentikasi | Login, logout, dashboard sesuai hak akses |
| Motor | Tambah, lihat, ubah, hapus motor; stok dan status motor |
| Pelanggan | Tambah, lihat, ubah, hapus pelanggan |
| Supplier | Tambah, lihat, ubah, hapus supplier |
| User | Tambah, lihat, ubah, hapus user; penugasan role lewat `/users/:id/roles` |
| Role | Tambah, lihat, ubah, hapus role; pengaturan hak lewat `/roles/:id/permissions` |
| Permission | Tambah, lihat, hapus permission; kode format `modul.aksi` |
| RBAC | Matriks hak akses, assignment role, audit log, middleware permission per request |
| Pembelian | Tambah, lihat, ubah, batalkan pembelian; penambahan stok transaksional; status bayar dan tombol Bayar QR |
| Penjualan | Tambah, lihat, ubah, batalkan penjualan; pengecekan dan pengurangan stok; metode bayar `qr` |
| Pembayaran QR | Buat pembayaran untuk pembelian/penjualan: QR lokal (simulasi), QRIS Midtrans langsung (scan DANA/m-banking), atau Snap Midtrans dengan semua metode (BCA/BNI/BRI/Mandiri/Permata VA, GoPay, ShopeePay, QRIS, Alfamart/Indomaret, kartu kredit). Lihat daftar & detail, konfirmasi manual QR lokal, cek status, dan terima status lunas otomatis lewat webhook Midtrans |
| Angsuran | Tambah, lihat, ubah, hapus angsuran; tandai lunas lewat `/angsuran/:id/paid` |
| Laporan | Laporan penjualan, stok, dan angsuran dengan filter periode serta ekspor CSV |

Aturan transaksi: `pembelian` menambah `motor.stok`, `penjualan` mengurangi `motor.stok` setelah pengecekan, pembatalan mengembalikan stok, dan seluruh proses dibungkus `START TRANSACTION`, `COMMIT`, dan `ROLLBACK`. Transaksi yang sudah lunas via QR tidak dapat diubah atau dibatalkan.

Nomor faktur mengikuti format `PB-YYYYMMDD-XXXX` untuk pembelian, `PJ-YYYYMMDD-XXXX` untuk penjualan, dan `QR-YYYYMMDD-XXXX` untuk pembayaran QR. Nominal selalu dihitung server-side dari `pembelian.total` atau `penjualan.grand_total`. QR lokal memakai payload `PAY|no_qr|nominal|token|expired_at`, aktif 30 menit, dan hanya dapat dikonfirmasi sekali dengan 8 karakter pertama token (token penuh juga diterima). QRIS Midtrans memakai gambar QR dari Midtrans, status lunas/gagal diperbarui oleh webhook `POST /pembayaran/webhook/qris` yang diverifikasi dengan SHA-512, dan tombol "Cek Status QRIS" tersedia sebagai fallback sinkronisasi. QR menunggu lama dibatalkan saat QR baru dibuat, dan status transaksi dikembalikan ke `status_sebelumnya` saat QR lokal dibatalkan, kedaluwarsa, atau transaksi diubah. Pembersihan QR lokal kedaluwarsa dilakukan saat halaman pembelian, penjualan, atau detail QR dibuka.

## 7. Daftar Permission

Berikut 42 permission yang tersedia.

| Modul | Permission |
| --- | --- |
| dashboard | `dashboard.view` |
| user | `user.view`, `user.create`, `user.update`, `user.delete`, `user.assign_role` |
| role | `role.view`, `role.create`, `role.update`, `role.delete` |
| permission | `permission.view`, `permission.create`, `permission.delete` |
| motor | `motor.view`, `motor.create`, `motor.update`, `motor.delete` |
| pelanggan | `pelanggan.view`, `pelanggan.create`, `pelanggan.update`, `pelanggan.delete` |
| supplier | `supplier.view`, `supplier.create`, `supplier.update`, `supplier.delete` |
| pembelian | `pembelian.view`, `pembelian.create`, `pembelian.update`, `pembelian.delete` |
| penjualan | `penjualan.view`, `penjualan.create`, `penjualan.update`, `penjualan.delete` |
| angsuran | `angsuran.view`, `angsuran.create`, `angsuran.update`, `angsuran.delete` |
| pembayaran | `pembayaran.view`, `pembayaran.create`, `pembayaran.confirm` |
| laporan | `laporan.view`, `laporan.export` |

Pembagian awal:

- Admin: seluruh 42 permission.
- Kasir: 18 permission, yaitu `dashboard.view`, `motor.view`, `pembelian.view`, seluruh `pelanggan.*`, seluruh `penjualan.*`, seluruh `angsuran.*`, dan seluruh `pembayaran.*`.
- Manager: 13 permission, yaitu `dashboard.view`, seluruh permission berakhiran `.view` (termasuk `pembayaran.view`), dan `laporan.export`.

Alur otorisasi: session diverifikasi oleh middleware auth, lalu middleware `permission('kode')` memuat izin user langsung dari database pada setiap request. Tanpa izin, permintaan ditolak dengan HTTP 403. Sidebar dan tombol aksi juga difilter berdasarkan permission yang sama.

## 8. Dokumentasi Tambahan

| Dokumen | Isi |
| --- | --- |
| [01 Analisis Kebutuhan](docs/01-analisis-kebutuhan.md) | Latar belakang, tujuan, ruang lingkup, aktor, kebutuhan fungsional dan non-fungsional |
| [02 Use Case](docs/02-use-case.md) | Diagram dan spesifikasi use case |
| [03 Aktivitas dan Flowchart](docs/03-activity-flowchart.md) | Alur login, transaksi, otorisasi, RBAC, dan pengecekan stok |
| [04 Class dan Sequence](docs/04-class-sequence.md) | Class diagram dan sequence diagram utama |
| [05 ERD dan Kamus Data](docs/05-erdi-kamus-data.md) | ERD 15 tabel, kamus data, normalisasi |
| [06 Rancangan Antarmuka](docs/06-rancangan-antarmuka.md) | Menu, wireframe, field form, aturan tombol |
| [07 Rancangan Database](docs/07-rancangan-database.md) | DDL, foreign key, indeks, transaksi, seed |

## 9. Catatan Pengembangan

1. Proyek ini adalah tugas Pemweb 2, bukan tugas akhir, sehingga tidak memakai Lembar Persetujuan Judul.
2. Tabel `users` tidak memiliki kolom `role`; relasi user-role disimpan di `user_roles`.
3. Kode permission bersifat tetap agar dapat dipakai langsung oleh middleware. Karena daftar 42 permission tidak memuat `permission.update`, pengelolaan permission dibatasi pada tambah, lihat, dan hapus.
4. Setiap perubahan pada RBAC dicatat ke `audit_logs` dan langsung berlaku tanpa mengubah kode atau login ulang.
5. Role baru dapat dibuat melalui antarmuka, kemudian diberi permission melalui matriks dan ditugaskan ke user.
6. Ganti `SESSION_SECRET` di `.env` dengan nilai unik sebelum dipakai di luar lingkungan lokal.
7. Gambar motor disimpan di `src/public/uploads`.
8. Perubahan kode sebaiknya diikuti dengan `npm run lint` sebelum dijalankan.
9. Tampilan memakai palet hitam, biru, dan ungu dengan kartu kaca, sidebar gelap, serta dukungan layar kecil melalui tombol menu pada navbar.
10. QR lokal adalah simulasi tanpa gateway: aktif 30 menit, dikonfirmasi manual dengan kode konfirmasi, dan status transaksi pulih otomatis bila QR batal atau kedaluwarsa. QRIS Midtrans memakai gateway sungguhan dan tidak memakai konfirmasi manual. Snap Midtrans menampilkan semua metode pembayaran dalam popup (VA, e-wallet, QRIS, gerai, kartu) dan diverifikasi lewat webhook yang sama.
11. Untuk database yang sudah ada, `npm run db:setup` menjalankan `database/migrate_qr.sql`, `database/migrate_qr_gateway.sql`, dan `database/migrate_pembayaran_metode.sql` sehingga tabel QR, kolom status pembayaran, kolom gateway, kolom metode/Snap, perubahan enum, index, dan permission QR ditambahkan tanpa menghapus data.
12. Sandbox Midtrans hanya untuk uji alur webhook; untuk menerima pembayaran DANA sungguhan, gunakan kredensial Midtrans production dengan QRIS aktif dan daftarkan webhook publik HTTPS. Karena akun baru memakai Signature Secret Key yang berbeda dari Server Key, isi `MIDTRANS_SIGNATURE_SECRET_KEY` agar verifikasi notifikasi tidak ditolak.
