# 01 - Analisis Kebutuhan

## 1. Latar Belakang

Sistem Informasi Penjualan Sepeda Motor dibangun sebagai tugas mata kuliah Pemweb 2. Sistem ini menyatukan pengelolaan data master (motor, pelanggan, supplier, user), transaksi pembelian dan penjualan, pencicilan (angsuran), laporan, serta pengelolaan hak akses berbasis peran (RBAC) dalam satu aplikasi web.

Pengelolaan hak akses menjadi bagian utama karena aplikasi melibatkan tiga peran dengan tanggung jawab berbeda: admin, kasir, dan manager. Model RBAC yang digunakan bersifat dinamis, artinya role, permission, matriks hak akses, dan penugasan role ke user dikelola melalui antarmuka, bukan ditanamkan secara statis di kode.

Stok motor harus selalu konsisten dengan transaksi. Setiap pembelian menambah stok, setiap penjualan mengurangi stok setelah dilakukan pengecekan ketersediaan, dan pembatalan transaksi mengembalikan stok. Seluruh perubahan terkait stok dibungkus dalam transaksi database `START TRANSACTION`, `COMMIT`, dan `ROLLBACK`.

## 2. Tujuan

1. Menyediakan sistem web untuk mengelola data motor, pelanggan, supplier, dan user melalui operasi CRUD.
2. Mencatat transaksi pembelian dari supplier dan penjualan ke pelanggan secara lengkap beserta detailnya.
3. Mengelola angsuran penjualan kredit, termasuk tanggal jatuh tempo dan status pembayaran.
4. Menyediakan laporan penjualan, stok, dan angsuran dengan filter periode serta ekspor CSV.
5. Mengimplementasikan RBAC dinamis yang dapat diubah melalui antarmuka dan langsung berlaku tanpa mengubah kode.
6. Mencatat setiap perubahan RBAC ke dalam `audit_logs` sebagai jejak aktivitas.
7. Menjaga konsistensi stok motor melalui logika transaksional.

## 3. Ruang Lingkup

| Area | Termasuk | Tidak Termasuk |
| --- | --- | --- |
| Data master | Motor, pelanggan, supplier, user | Data karyawan, data cabang, data gudang |
| Transaksi | Pembelian, penjualan, pembatalan, angsuran, pembayaran QR lokal dan QRIS Midtrans untuk pembelian dan penjualan | Gateway selain Midtrans QRIS, invoice PDF, notifikasi SMS |
| Hak akses | Role, permission, matriks role-permission, assignment user-role, audit log | OAuth, SSO, login dengan Google |
| Laporan | Penjualan, stok, angsuran, filter periode, ekspor CSV | Grafik interaktif, ekspor Excel, dashboard analitik prediktif |
| Sistem | Login, session, dashboard, middleware permission | Registrasi publik, lupa password, reset password lewat email |

## 4. Ketentuan Tugas dan Pemenuhan

| Ketentuan | Pemenuhan |
| --- | --- |
| 1. Pilih topik dari list | Topik: Sistem Informasi Penjualan Sepeda Motor |
| 2. Boleh pakai tugas akhir web + Lembar Persetujuan Judul | Tidak berlaku (bukan tugas akhir) |
| 3. Minimal 3 CRUD pada 3 fitur | 8 fitur CRUD penuh: motor, pelanggan, supplier, user, role, permission, pembelian, penjualan/angsuran |
| 4. Minimal 3 role | admin, kasir, manager (dapat ditambah lewat UI) |
| 5. Pengelolaan RBAC | Model RBAC dinamis: tabel roles/permissions/role_permissions/user_roles/audit_logs + UI kelola role, permission, matriks hak akses, assignment role ke user + middleware permission |

## 5. Aktor

| Aktor | Deskripsi | Hak Awal |
| --- | --- | --- |
| Admin | Pengelola utama sistem. Mengelola seluruh data master, transaksi, laporan, dan RBAC. | Seluruh 42 permission |
| Kasir | Pengguna yang melayani penjualan, angsuran, dan pembayaran QR serta melihat data motor, pelanggan, dan pembelian. | 18 permission |
| Manager | Pengawas yang melihat seluruh data, pembayaran QR, dan laporan serta mengekspor CSV, tanpa mengubah data. | 13 permission |

Aktor dapat ditambah dengan membuat role baru melalui antarmuka kelola role.

## 6. Kebutuhan Fungsional

| Kode | Kebutuhan | Aktor | Keterangan |
| --- | --- | --- | --- |
| F-01 | Login menggunakan username dan password | Admin, Kasir, Manager | Password diverifikasi dengan bcryptjs, session dibuat setelah berhasil |
| F-02 | Logout dan mengakhiri session | Admin, Kasir, Manager | Session dihancurkan, pengguna kembali ke halaman login |
| F-03 | Menampilkan dashboard sesuai hak akses | Admin, Kasir, Manager | Memerlukan `dashboard.view` |
| F-04 | Mengelola data motor (tambah, lihat, ubah, hapus) | Admin | `motor.view`, `motor.create`, `motor.update`, `motor.delete` |
| F-05 | Mengelola data pelanggan (tambah, lihat, ubah, hapus) | Admin, Kasir | `pelanggan.*` |
| F-06 | Mengelola data supplier (tambah, lihat, ubah, hapus) | Admin | `supplier.*` |
| F-07 | Mengelola data user (tambah, lihat, ubah, hapus) | Admin | `user.*` |
| F-08 | Menetapkan role kepada user | Admin | `user.assign_role`, ditulis ke `user_roles` |
| F-09 | Mengelola role (tambah, lihat, ubah, hapus) | Admin | `role.*` |
| F-10 | Mengelola permission (lihat, tambah, hapus) | Admin | `permission.view`, `permission.create`, `permission.delete` |
| F-11 | Mengatur matriks hak akses role | Admin | Menyimpan relasi `role_permissions`, dicatat ke `audit_logs` |
| F-12 | Membuat, melihat, mengubah, membatalkan pembelian | Admin | `pembelian.*`, stok bertambah saat aktif |
| F-13 | Membuat, melihat, mengubah, membatalkan penjualan | Admin, Kasir | `penjualan.*`, stok berkurang setelah pengecekan |
| F-14 | Mengelola angsuran (lihat, tambah, ubah, hapus) | Admin, Kasir | `angsuran.*` |
| F-15 | Menandai angsuran lunas | Admin, Kasir | `angsuran.update`, mengisi `tanggal_bayar` |
| F-16 | Memfilter sidebar dan tombol aksi sesuai permission | Semua aktor | Izin dibaca dari database pada setiap request |
| F-17 | Mencatat perubahan RBAC ke audit log | Admin | `audit_logs` berisi actor, aksi, entity, entity_id, detail |
| F-18 | Menampilkan laporan penjualan dengan filter periode | Admin, Manager | `laporan.view` |
| F-19 | Menampilkan laporan stok dengan filter periode | Admin, Manager | `laporan.view` |
| F-20 | Menampilkan laporan angsuran dengan filter periode | Admin, Manager | `laporan.view` |
| F-21 | Mengekspor laporan ke CSV | Admin, Manager | `laporan.export` |
| F-22 | Menjaga konsistensi stok secara transaksional | Sistem | `START TRANSACTION`/`COMMIT`/`ROLLBACK` |
| F-23 | Membuat nomor faktur otomatis | Sistem | `PB-YYYYMMDD-XXXX` dan `PJ-YYYYMMDD-XXXX` |
| F-24 | Menolak akses tanpa izin dengan HTTP 403 | Sistem | Middleware `permission('kode')` |
| F-25 | Membuat QR lokal atau QRIS Midtrans untuk pembelian dan penjualan | Admin, Kasir | `pembayaran.create`, nominal dihitung server-side, QR lokal memakai payload dengan token dan batas waktu |
| F-26 | Mengonfirmasi atau membatalkan QR lokal | Admin, Kasir | `pembayaran.confirm`, sekali konfirmasi dengan kode 8 karakter, QR kedaluwarsa ditolak |
| F-27 | Menerima notifikasi status QRIS Midtrans | Sistem | `POST /pembayaran/webhook/qris`, verifikasi signature SHA-512, idempoten |
| F-28 | Menyinkronkan status QRIS secara manual | Admin, Kasir | `pembayaran.confirm`, endpoint status Midtrans sebagai fallback webhook |

## 7. Kebutuhan Non-Fungsional

| Kode | Kebutuhan | Keterangan |
| --- | --- | --- |
| NF-01 | Node.js 24 sebagai runtime | Sesuai spesifikasi tugas |
| NF-02 | Express 4 sebagai framework HTTP | Routing dan middleware |
| NF-03 | EJS sebagai template engine | View dengan partial dan subfolder per modul |
| NF-04 | Bootstrap 5 untuk tampilan | Antarmuka responsif |
| NF-05 | TiDB (MySQL-compatible) via `mysql2/promise` dengan SQL eksplisit | Tanpa ORM |
| NF-06 | `express-session` untuk manajemen session | Session menyimpan identitas user |
| NF-07 | `bcryptjs` untuk hashing password | Password tidak disimpan plaintext |
| NF-08 | Konfigurasi lewat file `.env` | Nilai contoh ada di `.env.example` |
| NF-09 | ESLint sebagai static analyzer | Perintah `npm run lint` |
| NF-10 | Pengecekan izin langsung dari database setiap request | Pencabutan izin langsung berlaku |
| NF-11 | Akses ditolak dengan status 403 bila izin tidak ada | Middleware permission |
| NF-12 | Semua perubahan stok bersifat atomik | Transaksi database |
| NF-13 | Data unik dijaga di level database | `username`, `kode_*`, `no_mesin`, `no_rangka`, `no_faktur` |
| NF-14 | Hak akses minimal | Role hanya menerima permission yang diperlukan |

## 8. Batasan dan Asumsi

1. Tugas ini merupakan tugas mata kuliah Pemweb 2, bukan tugas akhir, sehingga tidak memakai Lembar Persetujuan Judul.
2. Tiga role yang disiapkan saat seed adalah admin, kasir, dan manager; role lain dapat dibuat lewat UI.
3. Akun demo adalah `admin`/`admin123`, `kasir`/`kasir123`, dan `manager`/`manager123`; password sudah di-hash bcrypt di `seed.sql`.
4. Kode permission berformat `modul.aksi` dan bersifat tetap agar middleware dapat merujuknya langsung. Karena daftar 42 permission tidak memuat `permission.update`, perubahan pada permission dibatasi pada pembuatan dan penghapusan.
5. Nominal pembayaran selalu diambil server-side dari `pembelian.total` atau `penjualan.grand_total`, bukan dari input pengguna.
6. QR lokal adalah simulasi: aktif 30 menit, dapat dibuat ulang, tidak dapat dikonfirmasi dua kali, dan memakai kode 8 karakter pertama token.
7. QRIS Midtrans memakai gateway sungguhan; status lunas/gagal diperbarui dari webhook atau sinkronisasi status dan tidak memakai konfirmasi manual.
8. Sandbox Midtrans hanya untuk uji alur; pembayaran DANA sungguhan memerlukan kredensial production, QRIS aktif, dan webhook HTTPS publik.
9. `users` tidak memiliki kolom `role`; hubungan user-role disimpan di `user_roles`.
10. Status motor `terjual` ditetapkan saat `stok` mencapai 0.
11. Pembatalan transaksi hanya mengembalikan stok bila transaksi sebelumnya masih aktif.
12. Database TiDB sudah tersedia dan dapat diakses sebelum aplikasi dijalankan.
13. `SESSION_SECRET` pada `.env` harus diganti dengan nilai unik untuk pemakaian selain lokal.
14. Upload gambar motor disimpan di `src/public/uploads`.
