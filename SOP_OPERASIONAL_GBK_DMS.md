# STANDAR OPERASIONAL PROSEDUR (SOP)
## GALERI BUNG KARNO — DIGITAL MANAGEMENT SYSTEM (GBK-DMS)
**Lokasi:** Jl. Nusantara Raya, RT.020/RW.006, Desa Bumi Jawa, Kec. Batanghari Nuban, Kab. Lampung Timur, Lampung 34372  
**Domain Publik:** https://galeribungkarno.my.id  

---

### 1. Kredensial & Keamanan Akun
- Akses panel admin melalui `https://galeribungkarno.my.id/pages/login.html`.
- Setiap administrator wajib mengganti kata sandi awal melalui menu **Manajemen Pengguna** (`users.html`).
- Jangan membagikan token sesi atau berkas `.env` ke pihak luar.

### 2. Alur Keanggotaan & Pencetakan KTA (ISO ID-1: 85,6 mm x 54 mm)
1. Buka menu **Pendaftaran Anggota** (`member-register.html`), lengkapi identitas, dan unggah pas foto 3x4.
2. Buka menu **Kartu Anggota Digital** (`member-card.html`), pilih nama anggota, lalu klik **Generate Kartu Anggota**.
3. Unduh sisi depan dan belakang kartu dalam format **PDF**, **PNG (300 DPI)**, atau **JPG Siap Cetak**.
4. Keaslian kartu dapat dipindai publik melalui `https://galeribungkarno.my.id/pages/verify.html`.

### 3. Alur Pos Absensi 24 Jam & Pemindai QR
1. Buka menu **Pos Absensi 24 Jam** (`admin-attendance.html`).
2. Klik **Aktifkan Kamera Scan** (otomatis menggunakan kamera belakang) dan arahkan QR Code KTA ke bingkai pemindai, atau ketik Nomor Registrasi secara manual.
3. Scan pertama mencatat **Jam Masuk** (`Sedang Hadir`); scan kedua mencatat **Jam Pulang** (`Selesai Tugas`).
4. Ekspor rekap harian melalui tombol **Export CSV** atau **Cetak Rekap PDF**.

### 4. Pemeliharaan Layanan Server & Backup Database
- **Layanan Windows Task Scheduler:** `GBK_DMS_Node_Server` (Port lokal `3000`, diteruskan via Cloudflare Tunnel).
- **Backup Berkala:** Jalankan menu **Sistem & Pengaturan -> Backup Database** untuk mengunduh snapshot JSON seluruh tabel MySQL, atau simpan salinan `.sql` pada folder `C:\Projects\galeri-bung-karno\backups`.
