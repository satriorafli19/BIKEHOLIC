# 04 - Class Diagram dan Sequence Diagram

## 1. Class Diagram

Class diagram berikut memisahkan lapisan boundary (antarmuka), control (controller dan middleware), serta entity (model dan tabel database). Class `Role`, `Permission`, `RolePermission`, `UserRole`, dan `AuditLog` merupakan representasi RBAC.

```mermaid
classDiagram
    direction LR

    class LoginView {
        <<boundary>>
        +showForm()
        +showError(pesan)
    }

    class DashboardView {
        <<boundary>>
        +render(ringkasan, menu)
    }

    class MotorView {
        <<boundary>>
        +renderDaftar(motor, izin)
        +renderForm(motor)
    }

    class PenjualanView {
        <<boundary>>
        +renderForm(pelanggan, motor)
        +renderDetail(penjualan)
    }

    class RolePermissionView {
        <<boundary>>
        +renderMatriks(role, permissions, izin)
    }

    class AuthController {
        <<control>>
        +login(username, password)
        +logout()
    }

    class PermissionMiddleware {
        <<control>>
        +authenticate(req, res, next)
        +permission(kode)
    }

    class DashboardController {
        <<control>>
        +index(req, res)
    }

    class MotorController {
        <<control>>
        +index(req, res)
        +create(req, res)
        +update(req, res)
        +delete(req, res)
    }

    class PenjualanController {
        <<control>>
        +index(req, res)
        +create(req, res)
        +cancel(req, res)
    }

    class RbacController {
        <<control>>
        +kelolaRole(req, res)
        +aturPermission(req, res)
        +assignRole(req, res)
    }

    class Database {
        <<control>>
        +query(sql, params)
        +beginTransaction()
        +commit()
        +rollback()
    }

    class User {
        <<entity>>
        +int id
        +string username
        +string password_hash
        +string nama
        +string email
        +string status
        +datetime created_at
        +datetime updated_at
    }

    class Role {
        <<entity>>
        +int id
        +string kode
        +string nama
        +string deskripsi
    }

    class Permission {
        <<entity>>
        +int id
        +string kode
        +string nama
        +string modul
        +string deskripsi
    }

    class RolePermission {
        <<entity>>
        +int role_id
        +int permission_id
    }

    class UserRole {
        <<entity>>
        +int user_id
        +int role_id
    }

    class AuditLog {
        <<entity>>
        +int id
        +int actor_id
        +string aksi
        +string entity
        +int entity_id
        +string detail
        +datetime created_at
    }

    class Supplier {
        <<entity>>
        +int id
        +string kode_supplier
        +string nama
        +string alamat
        +string telepon
        +string email
    }

    class Pelanggan {
        <<entity>>
        +int id
        +string kode_pelanggan
        +string nama
        +string alamat
        +string telepon
        +string email
        +string no_ktp
        +string jenis_kelamin
    }

    class Motor {
        <<entity>>
        +int id
        +string kode_motor
        +int id_supplier
        +string merk
        +string tipe
        +string warna
        +int tahun
        +string no_mesin
        +string no_rangka
        +decimal harga_beli
        +decimal harga_jual
        +int stok
        +string gambar
        +string status
        +tambahStok(qty)
        +kurangiStok(qty)
    }

    class Pembelian {
        <<entity>>
        +int id
        +string no_faktur
        +int id_supplier
        +int id_user
        +date tanggal
        +decimal total
        +string keterangan
        +string status
        +hitungTotal()
        +batalkan()
    }

    class PembelianDetail {
        <<entity>>
        +int id
        +int id_pembelian
        +int id_motor
        +int qty
        +decimal harga_beli
        +decimal subtotal
    }

    class Penjualan {
        <<entity>>
        +int id
        +string no_faktur
        +int id_pelanggan
        +int id_user
        +date tanggal
        +string metode_bayar
        +decimal dp
        +int tenor_bulan
        +decimal diskon
        +decimal pajak
        +decimal grand_total
        +string status
        +string keterangan
        +hitungGrandTotal()
        +batalkan()
    }

    class PenjualanDetail {
        <<entity>>
        +int id
        +int id_penjualan
        +int id_motor
        +int qty
        +decimal harga_jual
        +decimal subtotal
    }

    class Angsuran {
        <<entity>>
        +int id
        +int id_penjualan
        +int angsuran_ke
        +date tanggal_jatuh_tempo
        +decimal jumlah
        +string status_bayar
        +date tanggal_bayar
        +tandaiLunas()
    }

    class PembayaranQR {
        <<entity>>
        +int id
        +string no_faktur
        +string modul
        +enum sumber
        +string gateway_transaction_id
        +string gateway_status
        +int id_transaksi
        +decimal jumlah
        +string token
        +string payload
        +string status
        +string status_sebelumnya
        +datetime expired_at
        +datetime paid_at
        +int id_user_konfirmasi
        +bayar()
        +konfirmasiLokal()
        +terimaStatusGateway()
        +kedaluwarsa()
    }

    class Laporan {
        <<entity>>
        +string periode_awal
        +string periode_akhir
        +generatePenjualan()
        +generateStok()
        +generateAngsuran()
        +exportCsv()
    }

    LoginView --> AuthController
    DashboardView --> DashboardController
    MotorView --> MotorController
    PenjualanView --> PenjualanController
    RolePermissionView --> RbacController

    AuthController --> User
    AuthController --> Database
    PermissionMiddleware --> User
    PermissionMiddleware --> Role
    PermissionMiddleware --> Permission
    PermissionMiddleware --> Database
    DashboardController --> Laporan
    MotorController --> Motor
    PenjualanController --> Penjualan
    PenjualanController --> Motor
    PenjualanController --> Database
    RbacController --> Role
    RbacController --> Permission
    RbacController --> AuditLog
    RbacController --> Database

    User "1" --> "*" UserRole
    Role "1" --> "*" UserRole
    Role "1" --> "*" RolePermission
    Permission "1" --> "*" RolePermission
    User "1" --> "*" AuditLog
    User "1" --> "*" Pembelian
    User "1" --> "*" Penjualan
    Supplier "1" --> "*" Motor
    Supplier "1" --> "*" Pembelian
    Pelanggan "1" --> "*" Penjualan
    Pembelian "1" --> "*" PembelianDetail
    Motor "1" --> "*" PembelianDetail
    Motor "1" --> "*" PenjualanDetail
    Penjualan "1" --> "*" PenjualanDetail
    Penjualan "1" --> "*" Angsuran
    Pembelian "1" --> "*" PembayaranQR
    Penjualan "1" --> "*" PembayaranQR
    User "1" --> "*" PembayaranQR : mengonfirmasi
```

Catatan: tabel `users` tidak memiliki atribut `role`. Relasi user-role sepenuhnya diwakili oleh class `UserRole`.

## 2. Sequence Diagram Login dan Otorisasi

```mermaid
sequenceDiagram
    participant U as Pengguna
    participant LV as LoginView
    participant AC as AuthController
    participant UM as UserModel
    participant DB as TiDB
    participant PM as PermissionMiddleware
    participant DC as DashboardController

    U->>LV: GET /login
    LV-->>U: Form login
    U->>AC: POST /login
    AC->>UM: findByUsername(username)
    UM->>DB: SELECT * FROM users WHERE username = ?
    DB-->>UM: Baris user atau kosong
    UM-->>AC: Data user
    AC->>AC: bcryptjs.compare(password, password_hash)

    alt Password cocok dan status aktif
        AC->>AC: Buat session berisi id user
        AC-->>U: Redirect ke /
        U->>PM: GET /
        PM->>PM: Cek session aktif
        PM->>DB: SELECT kode permission via user_roles dan role_permissions
        DB-->>PM: Daftar kode permission
        alt Memiliki dashboard.view
            PM->>DC: next()
            DC-->>U: Dashboard dengan sidebar terfilter
        else Tidak memiliki dashboard.view
            PM-->>U: HTTP 403
        end
    else Password salah atau user nonaktif
        AC-->>U: Pesan login gagal
    end
```

## 3. Sequence Diagram Penjualan

```mermaid
sequenceDiagram
    participant K as Kasir
    participant SV as PenjualanView
    participant SC as PenjualanController
    participant PM as PermissionMiddleware
    participant MM as MotorModel
    participant PL as PenjualanModel
    participant DB as TiDB

    K->>SV: Buka form penjualan
    SV-->>K: Form dengan daftar pelanggan dan motor
    K->>SC: POST /penjualan
    SC->>PM: permission penjualan.create
    PM->>DB: Muat izin dari database
    DB-->>PM: Daftar kode permission

    alt Izin tersedia
        PM-->>SC: Lolos
        SC->>DB: START TRANSACTION
        SC->>DB: SELECT stok FROM motor WHERE id = ?
        DB-->>SC: Nilai stok

        alt Stok cukup
            SC->>PL: Simpan penjualan dengan no_faktur PJ-YYYYMMDD-XXXX
            PL->>DB: INSERT penjualan
            SC->>PL: Simpan penjualan_detail
            PL->>DB: INSERT penjualan_detail
            SC->>MM: Kurangi stok sebesar qty
            MM->>DB: UPDATE motor SET stok, status
            SC->>DB: Hitung dan simpan angsuran bila kredit
            SC->>DB: COMMIT
            SC-->>K: Redirect ke daftar penjualan
        else Stok tidak cukup
            SC->>DB: ROLLBACK
            SC-->>K: Pesan stok tidak cukup
        end
    else Izin tidak tersedia
        PM-->>K: HTTP 403
    end
```

## 4. Sequence Diagram Kelola Hak Akses Role

```mermaid
sequenceDiagram
    participant A as Admin
    participant RV as RolePermissionView
    participant RC as RbacController
    participant PM as PermissionMiddleware
    participant RM as RbacModel
    participant AM as AuditModel
    participant DB as TiDB

    A->>RV: GET /roles/:id/permissions
    RV->>RC: Minta matriks role
    RC->>PM: permission role.update
    PM->>DB: Muat izin dari database
    DB-->>PM: Daftar kode permission
    PM-->>RC: Lolos
    RC->>RM: Ambil role dan seluruh permission
    RM->>DB: SELECT roles, permissions, role_permissions
    DB-->>RM: Data matriks
    RM-->>RC: Data matriks
    RC-->>RV: Matriks permission per modul
    RV-->>A: Tampilkan checkbox hak akses

    A->>RC: POST /roles/:id/permissions
    RC->>PM: permission role.update
    PM-->>RC: Lolos
    RC->>DB: START TRANSACTION
    RC->>RM: Selaraskan role_permissions
    RM->>DB: DELETE dan INSERT baris role_permissions
    RC->>AM: Catat perubahan RBAC
    AM->>DB: INSERT audit_logs
    RC->>DB: COMMIT
    RC-->>A: Redirect dengan pesan berhasil
```

Perubahan hak akses langsung berlaku karena middleware membaca izin user dari database pada setiap request berikutnya.

## 5. Sequence Diagram Pembayaran QR

```mermaid
sequenceDiagram
    participant K as Admin/Kasir
    participant PV as PembayaranView
    participant PC as PembayaranController
    participant PM as PermissionMiddleware
    participant QR as PembayaranModel
    participant MT as MidtransService
    participant MG as Midtrans Gateway
    participant DB as TiDB

    K->>PV: Pilih transaksi dan klik Bayar QR
    PV->>PC: POST /pembayaran/qr
    PC->>PM: permission pembayaran.create
    PM-->>PC: Lolos
    PC->>QR: createQrPayment(modul, id_transaksi, sumber)
    QR->>DB: START TRANSACTION
    QR->>DB: SELECT transaksi FOR UPDATE
    QR->>DB: Batalkan QR menunggu sebelumnya dan pulihkan status transaksi
    QR->>DB: INSERT pembayaran_qr dengan sumber
    alt sumber = midtrans
        QR->>MT: createQrisCharge(no_faktur, jumlah)
        MT->>MG: POST /v2/charge
        MG-->>MT: transaction_id dan transaction_status
        MT-->>QR: transactionId
        QR->>DB: UPDATE gateway_transaction_id dan gateway_status
    else sumber = lokal
        QR->>QR: Buat token, payload, dan batas waktu 30 menit
    end
    QR->>DB: Set status transaksi = menunggu
    QR->>DB: COMMIT
    PC-->>K: Redirect ke halaman QR

    alt QR lokal
        K->>PV: Isi kode konfirmasi dan klik Konfirmasi Pembayaran
        PV->>PC: POST /pembayaran/:id/confirm
        PC->>QR: confirmQrPayment(id, id_user, kode_konfirmasi)
        QR->>DB: START TRANSACTION
        QR->>DB: SELECT pembayaran_qr dan transaksi FOR UPDATE
        QR->>QR: Cek kode, status, batas waktu, dan nominal
        QR->>DB: UPDATE pembayaran_qr lunas dan transaksi lunas
        QR->>DB: COMMIT
    else QRIS Midtrans
        MG->>PC: POST /pembayaran/webhook/qris
        PC->>QR: applyQrisNotification(body)
        QR->>MT: verifyNotification(body)
        MT-->>QR: Signature valid
        QR->>DB: START TRANSACTION
        QR->>DB: SELECT QR by gateway_transaction_id/order_id FOR UPDATE
        QR->>QR: Cek nominal dan status gateway
        QR->>DB: UPDATE pembayaran_qr lunas/gagal dan transaksi mengikuti
        QR->>DB: COMMIT
        PC-->>MG: HTTP 200
    end
    PC-->>K: Redirect dengan pesan berhasil
```
