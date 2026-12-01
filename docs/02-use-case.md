# 02 - Use Case

## 1. Diagram Use Case

Diagram berikut memetakan tiga aktor ke kelompok use case, dengan cluster RBAC dan cluster transaksi sebagai bagian dari sistem.

```mermaid
flowchart LR
    Admin(["Admin"])
    Kasir(["Kasir"])
    Manager(["Manager"])

    subgraph Sistem["Sistem Informasi Penjualan Sepeda Motor"]
        direction TB

        subgraph Autentikasi["Autentikasi"]
            UC01(["Login"])
            UC02(["Logout"])
            UC03(["Lihat Dashboard"])
        end

        subgraph DataMaster["Data Master"]
            UC04(["Kelola Motor"])
            UC05(["Kelola Pelanggan"])
            UC06(["Kelola Supplier"])
            UC07(["Kelola User"])
        end

        subgraph RBAC["RBAC"]
            UC08(["Kelola RBAC"])
            UC09(["Kelola Role"])
            UC10(["Kelola Permission"])
            UC11(["Atur Hak Akses Role"])
            UC12(["Tetapkan Role ke User"])
            UC13(["Lihat Audit Log RBAC"])
        end

        subgraph Transaksi["Transaksi"]
            UC14(["Kelola Pembelian"])
            UC15(["Batalkan Pembelian"])
            UC16(["Kelola Penjualan"])
            UC17(["Batalkan Penjualan"])
            UC18(["Kelola Angsuran"])
            UC19(["Tandai Angsuran Lunas"])
            UC20(["Cek Ketersediaan Stok"])
            UC23(["Buat QR Lokal/QRIS"])
            UC24(["Konfirmasi QR Lokal"])
            UC25(["Terima Status QRIS"])
            UC26(["Cek Status QRIS Manual"])
        end

        subgraph LaporanModul["Laporan"]
            UC21(["Lihat Laporan"])
            UC22(["Ekspor CSV"])
        end
    end

    Admin --> UC01
    Admin --> UC02
    Admin --> UC03
    Admin --> UC04
    Admin --> UC05
    Admin --> UC06
    Admin --> UC07
    Admin --> UC08
    Admin --> UC14
    Admin --> UC15
    Admin --> UC16
    Admin --> UC17
    Admin --> UC18
    Admin --> UC19
    Admin --> UC21
    Admin --> UC22

    Kasir --> UC01
    Kasir --> UC02
    Kasir --> UC03
    Kasir --> UC04
    Kasir --> UC05
    Kasir --> UC16
    Kasir --> UC17
    Kasir --> UC18
    Kasir --> UC19

    Manager --> UC01
    Manager --> UC02
    Manager --> UC03
    Manager --> UC04
    Manager --> UC05
    Manager --> UC06
    Manager --> UC07
    Manager --> UC14
    Manager --> UC16
    Manager --> UC18
    Manager --> UC21
    Manager --> UC22

    UC08 -.->|include| UC09
    UC08 -.->|include| UC10
    UC08 -.->|include| UC11
    UC08 -.->|include| UC12
    UC08 -.->|include| UC13
    UC11 -.->|include| UC13
    UC14 -.->|include| UC20
    UC16 -.->|include| UC20
    UC21 -.->|extend| UC22
```

Keterangan hubungan:

- `include`: use case induk selalu memanggil use case anak.
- `extend`: use case anak hanya dijalankan bila pengguna memilih ekspor.

## 2. Daftar Aktor

| Aktor | Kegiatan Utama |
| --- | --- |
| Admin | Mengelola seluruh data master, transaksi, laporan, dan RBAC |
| Kasir | Melayani penjualan, angsuran, serta melihat motor dan pelanggan |
| Manager | Memantau data dan laporan serta mengekspor CSV |

## 3. Spesifikasi Use Case

### UC-01 Login

| Field | Isi |
| --- | --- |
| Aktor | Admin, Kasir, Manager |
| Precondition | User terdaftar dan berstatus `aktif` |
| Alur normal | 1. Aktor membuka `/login`. 2. Aktor mengisi username dan password. 3. Sistem mencari user di tabel `users`. 4. Sistem memverifikasi password dengan bcryptjs. 5. Sistem membuat session dan mengarahkan ke `/`. |
| Alternatif | 3a. Username tidak ditemukan: sistem menampilkan pesan gagal. 4a. Password salah: sistem menampilkan pesan gagal. 2b. User berstatus `nonaktif`: sistem menolak login. |
| Postcondition | Session aktif berisi id user dan pengguna masuk ke dashboard. |

### UC-02 Logout

| Field | Isi |
| --- | --- |
| Aktor | Admin, Kasir, Manager |
| Precondition | Session aktif |
| Alur normal | 1. Aktor memilih Logout. 2. Sistem menghancurkan session. 3. Sistem mengarahkan ke `/login`. |
| Alternatif | 1a. Session sudah habis: sistem langsung mengarahkan ke `/login`. |
| Postcondition | Session tidak aktif dan halaman terproteksi tidak dapat diakses. |

### UC-03 Lihat Dashboard

| Field | Isi |
| --- | --- |
| Aktor | Admin, Kasir, Manager |
| Precondition | Session aktif dan memiliki `dashboard.view` |
| Alur normal | 1. Aktor mengakses `/`. 2. Middleware auth dan permission memeriksa izin. 3. Sistem menampilkan ringkasan sesuai izin. |
| Alternatif | 2a. Tanpa session: sistem mengarahkan ke `/login`. 2b. Tanpa izin: sistem menampilkan HTTP 403. |
| Postcondition | Dashboard tampil dengan menu yang sudah difilter. |

### UC-04 Kelola Motor

| Field | Isi |
| --- | --- |
| Aktor | Admin, Kasir (khusus lihat) |
| Precondition | Izin `motor.view` untuk melihat; `motor.create`, `motor.update`, `motor.delete` untuk mengubah |
| Alur normal | 1. Aktor membuka `/motor`. 2. Sistem menampilkan daftar motor. 3. Aktor memilih tambah, ubah, atau hapus. 4. Sistem memvalidasi `kode_motor`, `no_mesin`, dan `no_rangka` unik. 5. Sistem menyimpan perubahan. |
| Alternatif | 4a. Kode atau nomor sudah dipakai: sistem menolak dan menampilkan pesan validasi. 5a. Izin tidak cukup: tombol aksi tidak tampil atau permintaan ditolak dengan 403. |
| Postcondition | Data motor diperbarui dan stok tetap konsisten. |

### UC-05 Kelola Pelanggan

| Field | Isi |
| --- | --- |
| Aktor | Admin, Kasir |
| Precondition | Izin `pelanggan.*` sesuai aksi |
| Alur normal | 1. Aktor membuka `/pelanggan`. 2. Aktor mengisi atau mengubah data pelanggan. 3. Sistem memvalidasi `kode_pelanggan` unik dan `jenis_kelamin` bernilai L atau P. 4. Sistem menyimpan data. |
| Alternatif | 3a. `kode_pelanggan` duplikat: sistem menolak. 3b. Format jenis kelamin salah: sistem menolak. |
| Postcondition | Data pelanggan tersimpan dan dapat dipilih saat penjualan. |

### UC-06 Kelola Supplier

| Field | Isi |
| --- | --- |
| Aktor | Admin |
| Precondition | Izin `supplier.*` sesuai aksi |
| Alur normal | 1. Aktor membuka `/supplier`. 2. Aktor menambah, mengubah, atau menghapus supplier. 3. Sistem memvalidasi `kode_supplier` unik. 4. Sistem menyimpan data. |
| Alternatif | 3a. Kode duplikat: sistem menolak. 4a. Supplier masih dipakai motor atau pembelian: sistem menolak penghapusan. |
| Postcondition | Data supplier tersimpan dan dapat dipakai pada pembelian. |

### UC-07 Kelola User

| Field | Isi |
| --- | --- |
| Aktor | Admin |
| Precondition | Izin `user.*` sesuai aksi |
| Alur normal | 1. Aktor membuka `/users`. 2. Aktor menambah atau mengubah user. 3. Sistem memvalidasi `username` unik dan melakukan hash password dengan bcryptjs. 4. Sistem menyimpan data. |
| Alternatif | 3a. Username duplikat: sistem menolak. 3b. Izin `user.delete` tidak ada: tombol hapus tidak tampil. |
| Postcondition | Data user tersimpan; `users` tetap tidak memiliki kolom `role`. |

### UC-08 Kelola RBAC

| Field | Isi |
| --- | --- |
| Aktor | Admin |
| Precondition | Izin `role.view`, `permission.view`, dan `user.assign_role` |
| Alur normal | 1. Aktor membuka halaman kelola RBAC. 2. Sistem menampilkan role, permission, matriks hak akses, dan assignment role. 3. Aktor mengubah salah satu elemen. 4. Sistem menyimpan ke tabel terkait. 5. Sistem menulis `audit_logs`. |
| Alternatif | 4a. Role atau permission sudah dihapus pengguna lain: sistem menampilkan pesan konflik. 5a. Penulisan audit gagal: transaksi dibatalkan. |
| Postcondition | Konfigurasi RBAC berubah dan tercatat di audit log. |

### UC-09 Kelola Role

| Field | Isi |
| --- | --- |
| Aktor | Admin |
| Precondition | Izin `role.view`, `role.create`, `role.update`, `role.delete` |
| Alur normal | 1. Aktor membuka `/roles`. 2. Aktor mengisi `kode`, `nama`, dan `deskripsi`. 3. Sistem memvalidasi `kode` unik. 4. Sistem menyimpan perubahan dan mencatat audit. |
| Alternatif | 3a. Kode duplikat: sistem menolak. 4a. Role default sedang dipakai user: sistem tetap mengizinkan perubahan nama tetapi menghapus role hanya bila tidak ada `user_roles`. |
| Postcondition | Role tersedia untuk diberikan kepada user. |

### UC-10 Kelola Permission

| Field | Isi |
| --- | --- |
| Aktor | Admin |
| Precondition | Izin `permission.view`, `permission.create`, `permission.delete` |
| Alur normal | 1. Aktor membuka `/permissions`. 2. Aktor menambah permission baru dengan kode `modul.aksi`. 3. Sistem memvalidasi kode unik. 4. Sistem menyimpan data dan mencatat audit. |
| Alternatif | 3a. Kode duplikat: sistem menolak. 3b. Akses hapus digunakan pada permission yang dipakai role: sistem menghapus relasi `role_permissions` terkait dalam satu transaksi. |
| Postcondition | Permission baru dapat dicentang pada matriks hak akses. |

### UC-11 Atur Hak Akses Role

| Field | Isi |
| --- | --- |
| Aktor | Admin |
| Precondition | Role dan permission tersedia; izin kelola RBAC dimiliki |
| Alur normal | 1. Aktor membuka `/roles/:id/permissions`. 2. Sistem menampilkan matriks permission berdasarkan `modul`. 3. Aktor mencentang atau menghapus centangan. 4. Sistem menyelaraskan isi `role_permissions`. 5. Sistem menulis `audit_logs` dengan detail daftar perubahan. |
| Alternatif | 4a. Tidak ada perubahan: sistem tidak menulis audit. 4b. Role tidak ditemukan: sistem menampilkan 404. |
| Postcondition | Izin role berubah dan langsung berlaku pada request berikutnya karena dibaca dari database. |

### UC-12 Tetapkan Role ke User

| Field | Isi |
| --- | --- |
| Aktor | Admin |
| Precondition | Izin `user.assign_role`; user dan role aktif |
| Alur normal | 1. Aktor membuka `/users/:id/roles`. 2. Sistem menampilkan role yang dimiliki user. 3. Aktor memilih atau membatalkan role. 4. Sistem menyelaraskan `user_roles` dan menulis audit. |
| Alternatif | 4a. User tidak ditemukan: sistem menampilkan 404. 4b. Semua role dibatalkan: user masih login tetapi hanya memiliki izin dasar yang tersedia. |
| Postcondition | Hak akses user berubah tanpa mengubah tabel `users`. |

### UC-13 Kelola Pembelian

| Field | Isi |
| --- | --- |
| Aktor | Admin |
| Precondition | Izin `pembelian.*`; supplier dan motor tersedia |
| Alur normal | 1. Aktor membuka `/pembelian`. 2. Aktor membuat pembelian dengan nomor faktur `PB-YYYYMMDD-XXXX`. 3. Aktor memilih supplier, motor, qty, dan harga beli. 4. Sistem menghitung total dalam transaksi dan menambah `motor.stok`. 5. Sistem melakukan `COMMIT`. |
| Alternatif | 4a. Stok tidak bertambah atau data detail gagal: sistem melakukan `ROLLBACK`. 4b. Izin tidak cukup: akses ditolak 403. |
| Postcondition | Pembelian aktif, `pembelian_detail` terbentuk, stok motor bertambah. |

### UC-14 Batalkan Pembelian

| Field | Isi |
| --- | --- |
| Aktor | Admin |
| Precondition | Izin `pembelian.delete`; status pembelian masih `aktif` |
| Alur normal | 1. Aktor membuka `/pembelian` dan memilih pembelian. 2. Aktor menekan Batalkan pada `/pembelian/:id/cancel`. 3. Sistem mengubah status menjadi `batal` dan mengurangi stok sebesar qty pada detail. 4. Sistem melakukan `COMMIT`. |
| Alternatif | 3a. Status sudah `batal`: sistem menolak pembatalan ulang. 3b. Stok tidak mencukupi untuk dikurangi: sistem melakukan `ROLLBACK`. 3c. Pembelian sudah lunas via QR: sistem menolak pembatalan. |
| Postcondition | Status pembelian `batal` dan stok kembali ke nilai semula. |

### UC-15 Kelola Penjualan

| Field | Isi |
| --- | --- |
| Aktor | Admin, Kasir |
| Precondition | Izin `penjualan.*`; pelanggan dan motor tersedia |
| Alur normal | 1. Aktor membuka `/penjualan`. 2. Aktor membuat penjualan dengan nomor faktur `PJ-YYYYMMDD-XXXX`. 3. Aktor memilih pelanggan, motor, qty, harga jual, metode bayar, dp, tenor, diskon, dan pajak. 4. Sistem mengecek stok cukup, menghitung `grand_total`, mengurangi stok, dan menyetel status motor menjadi `terjual` saat stok 0. 5. Sistem melakukan `COMMIT`. |
| Alternatif | 4a. Stok tidak cukup: sistem menolak transaksi dan melakukan `ROLLBACK`. 4b. Metode bayar `kredit` tanpa tenor: sistem menolak. |
| Postcondition | Penjualan tersimpan, `penjualan_detail` terbentuk, stok berkurang. |

### UC-16 Batalkan Penjualan

| Field | Isi |
| --- | --- |
| Aktor | Admin, Kasir |
| Precondition | Izin `penjualan.delete`; status penjualan bukan `batal` |
| Alur normal | 1. Aktor memilih penjualan. 2. Aktor menekan Batalkan pada `/penjualan/:id/cancel`. 3. Sistem mengembalikan stok motor sesuai qtyDetail, mengubah status menjadi `batal`, dan melakukan `COMMIT`. |
| Alternatif | 3a. Status sudah `batal`: sistem menolak. 3b. Angsuran sudah lunas: sistem tetap membatalkan transaksi dan mencatat keterangan pembatalan. 3c. Penjualan sudah lunas via QR: sistem menolak pembatalan. |
| Postcondition | Stok kembali dan status penjualan `batal`. |

### UC-17 Kelola Angsuran

| Field | Isi |
| --- | --- |
| Aktor | Admin, Kasir |
| Precondition | Izin `angsuran.*`; penjualan dengan metode `kredit` tersedia |
| Alur normal | 1. Aktor membuka `/angsuran`. 2. Aktor membuat angsuran dengan `angsuran_ke`, tanggal jatuh tempo, dan jumlah. 3. Sistem memvalidasi pasangan `(id_penjualan, angsuran_ke)` unik. 4. Sistem menyimpan data. |
| Alternatif | 3a. Nomor angsuran duplikat: sistem menolak. 4a. Izin tidak cukup: akses ditolak 403. |
| Postcondition | Jadwal angsuran tersimpan dan tampil pada laporan angsuran. |

### UC-18 Tandai Angsuran Lunas

| Field | Isi |
| --- | --- |
| Aktor | Admin, Kasir |
| Precondition | Izin `angsuran.update`; status bayar `belum` |
| Alur normal | 1. Aktor membuka `/angsuran` dan memilih angsuran. 2. Aktor menekan Tandai Lunas pada `/angsuran/:id/paid`. 3. Sistem mengisi `tanggal_bayar`, mengubah status menjadi `lunas`, dan menyimpan. |
| Alternatif | 3a. Status sudah `lunas`: sistem menolak perubahan ulang. |
| Postcondition | Angsuran berstatus `lunas` dan laporan angsuran diperbarui. |

### UC-19 Lihat Laporan dan Ekspor CSV

| Field | Isi |
| --- | --- |
| Aktor | Admin, Manager |
| Precondition | Izin `laporan.view`; untuk ekspor diperlukan `laporan.export` |
| Alur normal | 1. Aktor membuka `/laporan/penjualan`, `/laporan/stok`, atau `/laporan/angsuran`. 2. Aktor memilih periode. 3. Sistem menampilkan data sesuai filter. 4. Aktor memilih Ekspor CSV. 5. Sistem mengirim berkas CSV. |
| Alternatif | 2a. Periode kosong: sistem menampilkan seluruh data. 4a. Tanpa `laporan.export`: tombol ekspor tidak tampil dan permintaan ditolak 403. |
| Postcondition | Data laporan tampil atau berkas CSV terunduh. |

### UC-23 Buat QR Pembayaran

| Field | Isi |
| --- | --- |
| Aktor | Admin, Kasir |
| Precondition | Izin `pembayaran.create`; transaksi pembelian aktif belum lunas atau penjualan berstatus `menunggu` |
| Alur normal | 1. Aktor membuka `/pembelian` atau `/penjualan` dan memilih transaksi. 2. Aktor menekan Bayar QR/Buat QR. 3. Sistem memuat nominal dari database dan membuat no. QR `QR-YYYYMMDD-XXXX`. 4a. Mode `lokal`: sistem membuat token, payload `PAY\|no_qr\|nominal\|token\|expired_at`, dan QR lokal. 4b. Mode `midtrans`: sistem menyimpan `sumber = midtrans`, memanggil `POST /v2/charge`, menyimpan ID transaksi, dan mengambil gambar QRIS. 5. Sistem menyetel status transaksi menjadi `menunggu` dan melakukan `COMMIT`. |
| Alternatif | 3a. Transaksi sudah lunas atau dibatalkan: sistem menolak. 3b. QR sebelumnya masih menunggu: sistem membatalkannya, mengembalikan status transaksi, lalu membuat yang baru. 4c. Kredensial Midtrans belum ada saat mode `midtrans`: sistem menolak. |
| Postcondition | QR lokal aktif 30 menit atau QRIS aktif sesuai Midtrans; transaksi berstatus `menunggu`; tombol Lihat QR pada daftar transaksi membuka detail QR terbaru. |

### UC-24 Konfirmasi Pembayaran QR Lokal

| Field | Isi |
| --- | --- |
| Aktor | Admin, Kasir |
| Precondition | Izin `pembayaran.confirm`; QR lokal berstatus `menunggu` dan belum kedaluwarsa |
| Alur normal | 1. Aktor membuka `/pembayaran` atau halaman detail QR. 2. Aktor memastikan nominal diterima, memasukkan kode konfirmasi 8 karakter dari token QR, lalu menekan Konfirmasi Pembayaran. 3. Sistem mengunci baris QR dan transaksi, memverifikasi kode, nominal, serta batas waktu, mengubah status QR menjadi `lunas`, mengisi `tanggal_bayar`, dan melakukan `COMMIT`. |
| Alternatif | 3a. QR sudah dikonfirmasi: sistem menolak. 3b. QR kedaluwarsa: sistem menolak dan status transaksi dikembalikan. 3c. Nominal transaksi berubah: sistem menolak dan menyarankan membuat QR baru. 3d. Kode konfirmasi kosong atau tidak cocok: sistem menolak tanpa mengubah status. 3e. QR berasal dari Midtrans: sistem menolak dan mengarahkan ke webhook/sinkronisasi. |
| Postcondition | Pembelian `status_bayar = lunas` atau penjualan `status = lunas`, QR lokal tercatat lunas sekali. |

### UC-25 Terima Status QRIS Midtrans

| Field | Isi |
| --- | --- |
| Aktor | Midtrans |
| Precondition | Webhook `POST /pembayaran/webhook/qris` terdaftar dan kredensial Midtrans tersedia |
| Alur normal | 1. Midtrans mengirim notifikasi berisi `order_id`, `status_code`, `gross_amount`, dan `signature_key`. 2. Sistem memverifikasi signature SHA-512. 3. Sistem mencari QR berdasarkan ID transaksi atau no. QR, memverifikasi nominal, mengunci baris QR, lalu menyimpan status gateway. 4. Status `settlement`/`capture`/`success` menandai QR dan transaksi lunas; status `expire`/`cancel`/`deny`/`failure` mengembalikan transaksi ke `status_sebelumnya`. 5. Sistem melakukan `COMMIT` dan membalas HTTP 200. |
| Alternatif | 2a. Signature tidak valid: sistem membalas HTTP 401. 3a. QR tidak ditemukan atau bukan Midtrans: sistem menolak. 4a. Status masih `pending`: sistem menyimpan status gateway tanpa mengubah status QR. 4b. Notifikasi duplikat: sistem tidak mengubah status dua kali. |
| Postcondition | Status QR dan transaksi sesuai status gateway Midtrans, dengan perubahan idempoten. |

### UC-26 Cek Status QRIS Manual

| Field | Isi |
| --- | --- |
| Aktor | Admin, Kasir |
| Precondition | Izin `pembayaran.confirm`; QR berstatus `menunggu` dengan ID transaksi Midtrans |
| Alur normal | 1. Aktor membuka detail QR dan menekan Cek Status QRIS. 2. Sistem memanggil `GET /v2/{transaction_id}/status`. 3. Sistem memproses hasilnya seperti UC-25 dan mengarahkan kembali ke detail QR dengan pesan hasil. |
| Alternatif | 2a. Midtrans gagal dihubungi: sistem menampilkan pesan galat tanpa mengubah status. |
| Postcondition | Status QR disinkronkan dengan Midtrans bila ada perubahan. |
