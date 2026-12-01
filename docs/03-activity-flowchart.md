# 03 - Diagram Aktivitas dan Flowchart

Dokumen ini berisi diagram aktivitas untuk proses utama serta flowchart pengambilan keputusan. Seluruh diagram menggunakan sintaks Mermaid `flowchart`.

## 1. Aktivitas Login

```mermaid
flowchart TD
    A([Pengguna membuka /login]) --> B[Input username dan password]
    B --> C[Submit form login]
    C --> D{User ditemukan di tabel users?}
    D -- Tidak --> E[Tampilkan pesan: username atau password salah]
    D -- Ya --> F{status user = aktif?}
    F -- Tidak --> G[Tampilkan pesan: akun nonaktif]
    F -- Ya --> H[Verifikasi password dengan bcryptjs]
    H --> I{Cocok?}
    I -- Tidak --> E
    I -- Ya --> J[Buat session berisi id user]
    J --> K[Arahkan ke dashboard /]
    E --> B
    G --> A
```

## 2. Aktivitas Penjualan

```mermaid
flowchart TD
    A([Kasir membuka /penjualan]) --> B{Memiliki penjualan.create?}
    B -- Tidak --> C[Respons 403]
    B -- Ya --> D[Form penjualan: pelanggan, motor, qty, metode bayar]
    D --> E[Generate no_faktur PJ-YYYYMMDD-XXXX]
    E --> F[Mulai START TRANSACTION]
    F --> G[Hitung subtotal, diskon, pajak, grand_total]
    G --> H{Stok motor cukup?}
    H -- Tidak --> I[ROLLBACK dan pesan stok tidak cukup]
    H -- Ya --> J[Simpan penjualan dan penjualan_detail]
    J --> K[Kurangi motor.stok sebesar qty]
    K --> L{Stok setelah dikurangi = 0?}
    L -- Ya --> M[Set motor.status = terjual]
    L -- Tidak --> N[Pertahankan motor.status = tersedia]
    M --> O{Metode bayar = kredit?}
    N --> O
    O -- Ya --> P[Buat jadwal angsuran sesuai tenor_bulan]
    O -- Tidak --> Q[Set status lunas untuk tunai]
    P --> R[COMMIT]
    Q --> R
    R --> S([Transaksi penjualan berhasil])
    I --> D
```

## 3. Aktivitas Pembelian

```mermaid
flowchart TD
    A([Admin membuka /pembelian]) --> B{Memiliki pembelian.create?}
    B -- Tidak --> C[Respons 403]
    B -- Ya --> D[Form pembelian: supplier, motor, qty, harga_beli]
    D --> E[Generate no_faktur PB-YYYYMMDD-XXXX]
    E --> F[Mulai START TRANSACTION]
    F --> G[Simpan pembelian dan pembelian_detail]
    G --> H[Hitung total = jumlah subtotal]
    H --> I[Tambah motor.stok sebesar qty]
    I --> J[Set motor.status = tersedia bila sebelumnya terjual]
    J --> K[COMMIT]
    K --> L([Transaksi pembelian berhasil])
```

## 3a. Aktivitas Pembayaran QR

```mermaid
flowchart TD
    A([Admin/Kasir pilih transaksi]) --> B{Izin pembayaran.create?}
    B -- Tidak --> C[Respons 403]
    B -- Ya --> D{Transaksi aktif dan belum lunas?}
    D -- Tidak --> E[Tolak: transaksi lunas/batal]
    D -- Ya --> F[Ambil nominal dari total/grand_total]
    F --> G{Mode QR?}
    G -- lokal --> H[Generate no. QR, token, payload, batas 30 menit]
    G -- midtrans --> I[INSERT sumber midtrans lalu POST /v2/charge]
    H --> J[Set status transaksi = menunggu]
    I --> J
    J --> K[Tampilkan QR lokal atau QRIS]
    K --> L{Mode QR?}
    L -- lokal --> M{Nominal diterima, kode konfirmasi diisi, dan izin confirm?}
    M -- Tidak --> N[Tunggu / QR lokal kedaluwarsa / dibatalkan]
    M -- Ya --> O[SELECT ... FOR UPDATE QR dan transaksi]
    O --> P{QR menunggu, belum kedaluwarsa, nominal sama, kode cocok?}
    P -- Tidak --> Q[Tolak konfirmasi]
    P -- Ya --> R[QR = lunas, isi tanggal_bayar, transaksi = lunas]
    L -- midtrans --> S[Webhook/status Midtrans]
    S --> T{Signature SHA-512 valid dan status final?}
    T -- Tidak --> U[Abaikan atau simpan status gateway]
    T -- Ya --> V[Cari QR by transaction_id/order_id dan kunci baris]
    V --> W[QR = lunas/gagal, isi gateway_status, transaksi mengikuti]
    R --> X([COMMIT])
    W --> X
    N --> Y[Status transaksi kembali ke belum/menunggu]
```

Aturan QR: nominal tidak pernah diambil dari form; QR lokal memakai token unik dengan kode konfirmasi 8 karakter pertama dan hanya sekali dikonfirmasi; QRIS Midtrans diverifikasi dengan SHA-512 dan idempoten; QR lama dibatalkan otomatis saat QR baru dibuat; status transaksi dikembalikan saat QR lokal batal/kedaluwarsa atau QRIS gagal; QR lokal kedaluwarsa dibersihkan saat halaman pembelian, penjualan, atau detail QR dibuka.

## 4. Aktivitas Otorisasi Permission

```mermaid
flowchart TD
    A([Request masuk]) --> B{Memiliki session aktif?}
    B -- Tidak --> C[Arahkan ke /login]
    B -- Ya --> D[Middleware auth memuat id user dari session]
    D --> E[Middleware permission memuat izin user dari database]
    E --> F{Memiliki kode permission yang dibutuhkan?}
    F -- Tidak --> G[Respons HTTP 403]
    F -- Ya --> H[Controller menjalankan aksi]
    H --> I[Render view dengan filter sidebar dan tombol]
    I --> J([Respons dikirim])
```

Izin dimuat langsung dari tabel `user_roles`, `role_permissions`, dan `permissions` pada setiap request. Dengan demikian, pencabutan izin melalui matriks hak akses langsung berlaku tanpa harus login ulang.

## 5. Aktivitas Kelola RBAC

```mermaid
flowchart TD
    A([Admin membuka kelola RBAC]) --> B{Memiliki izin RBAC?}
    B -- Tidak --> C[Respons 403]
    B -- Ya --> D[Pilih objek: role, permission, matriks, atau assignment]
    D --> E{Jenis perubahan?}
    E -- Role --> F[Simpan ke tabel roles]
    E -- Permission --> G[Simpan ke tabel permissions]
    E -- Matriks --> H[Selaraskan baris role_permissions]
    E -- Assignment --> I[Selaraskan baris user_roles]
    F --> J[Mulai START TRANSACTION]
    G --> J
    H --> J
    I --> J
    J --> K[Tulis audit_logs: actor, aksi, entity, entity_id, detail]
    K --> L{Proses berhasil?}
    L -- Ya --> M[COMMIT]
    L -- Tidak --> N[ROLLBACK]
    M --> O([Perubahan RBAC aktif pada request berikutnya])
    N --> P([Tampilkan pesan gagal])
```

## 6. Flowchart Pengecekan Stok

```mermaid
flowchart TD
    A([Detail transaksi dengan id_motor dan qty]) --> B{jenis transaksi?}
    B -- Pembelian --> C[Tambah stok: stok = stok + qty]
    C --> D{status motor = terjual?}
    D -- Ya --> E[Set status motor = tersedia]
    D -- Tidak --> F[Pertahankan status motor]
    B -- Penjualan --> G{Ambil stok saat ini dari tabel motor}
    G --> H{stok lebih besar atau sama dengan qty?}
    H -- Tidak --> I[Tolak transaksi dan ROLLBACK]
    H -- Ya --> J[Kurangi stok: stok = stok - qty]
    J --> K{stok = 0?}
    K -- Ya --> L[Set status motor = terjual]
    K -- Tidak --> M[Pertahankan status motor = tersedia]
    B -- Pembatalan --> N{transaksi aktif?}
    N -- Tidak --> O[Tolak pembatalan ulang]
    N -- Ya --> P{Kembalikan stok}
    P --> Q[Pembelian batal: stok = stok - qty]
    P --> R[Penjualan batal: stok = stok + qty dan status motor = tersedia]
    E --> S([COMMIT])
    F --> S
    L --> S
    M --> S
    Q --> S
    R --> S
```

Aturan pengecekan stok:

1. Pembelian menambah `stok` sesuai `qty` pada `pembelian_detail`.
2. Penjualan hanya diproses bila `stok` mencukupi, lalu mengurangi `stok` sesuai `qty` pada `penjualan_detail`.
3. Status motor menjadi `terjual` tepat saat `stok` bernilai 0.
4. Pembatalan pembelian mengurangi kembali stok; pembatalan penjualan mengembalikan stok dan menyetel status motor menjadi `tersedia`.
5. Seluruh langkah berada di dalam satu transaksi database dengan `START TRANSACTION`, `COMMIT`, dan `ROLLBACK`.
