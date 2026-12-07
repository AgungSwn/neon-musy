# Panduan Pindah Aplikasi Musyawarah ke Neon + Vercel (Gratis)

Caranya sama seperti waktu memindah Aplikasi Jamaah. Ikuti berurutan. Perkiraan waktu: 30–45 menit.

**Hasil akhirnya:**

- Data (Master, Peserta, Presensi, Identitas, Laporan, Usulan, Sesi, password) pindah dari Google Sheets ke **PostgreSQL di Neon**.
- Aplikasi (versi Laptop, versi HP, link sesi operator, masuk lewat Portal) berjalan di **Vercel**, dengan alamat seperti `https://aplikasi-musyawarah.vercel.app`.
- Tampilan dan cara pakai **sama persis**. Password Master Data dan password tiap musyawarah tetap sama.
- Link sesi operator yang sudah dibagikan di WhatsApp dan link dari Portal **tetap jalan** (lewat pengalihan di Langkah 8).

> Siapkan: akun Neon, GitHub, dan Vercel yang **sama** dengan Aplikasi Jamaah, serta berkas `aplikasi-musyawarah-vercel.zip`.

> ⚠️ **Penting soal mengisi kunci/alamat:** waktu memasang Jamaah, nilai yang **ditempel** sempat membawa spasi atau baris baru tersembunyi sehingga gagal. Untuk semua nilai di Langkah 3–5, **ketik ulang** bila bisa, atau setelah menempel tekan tombol **End** lalu **Backspace** sampai tidak ada spasi di ujung. (Versi ini juga sudah otomatis membuang spasi di ujung, tapi tetap lebih aman.)

---

## Langkah 1. Buat database baru di Neon (akun yang sama)

Musyawarah **harus** punya database sendiri, jangan dicampur dengan Jamaah (impor data mengosongkan database tujuan).

1. Buka **https://console.neon.tech** dan masuk dengan akun yang sama.
2. Klik nama proyek di kiri atas, lalu **New project**.
   - **Project name:** `aplikasi-musyawarah`
   - **Region:** **AWS Asia Pacific (Singapore)** (sama seperti Jamaah).
   - Klik **Create project**.
   (Paket gratis Neon boleh punya beberapa proyek, dan setiap proyek punya jatah gratisnya sendiri.)
3. Klik **Connect**, pastikan **Connection pooling** menyala, lalu salin alamat koneksi:
   `postgresql://neondb_owner:xxxx@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`
   Simpan di Notepad. **Rahasia, jangan dibagikan.**

> Bila Neon menolak membuat proyek baru (batas jumlah proyek), pakai proyek lama `my-first-project`: menu **Databases → New database**, nama `musyawarah`, lalu di **Connect** pilih **Database: musyawarah** sebelum menyalin alamatnya. Pastikan alamatnya berakhiran `/musyawarah?...`, **bukan** `/neondb?...` (itu milik Jamaah).

Tabel dibuat otomatis saat aplikasi pertama kali dibuka.

## Langkah 2. Taruh kode di GitHub

1. Di **https://github.com** klik **+ → New repository**. Nama: `aplikasi-musyawarah`, pilih **Private**, **Create repository**.
2. Ekstrak `aplikasi-musyawarah-vercel.zip` di komputer.
3. Klik **uploading an existing file**, lalu seret **semua isi** folder hasil ekstrak (folder `api`, `lib`, `gas`, `html`, `sql`, `alat`, dan `package.json`, `package-lock.json`, `vercel.json`, `PANDUAN.md`, `README.md`, `.gitignore`).
4. Klik **Commit changes**. Pastikan `package.json` dan `vercel.json` ada di halaman utama repository, bukan di dalam folder.

## Langkah 3. Siapkan 2 kunci

| Nama | Isi |
|---|---|
| `KUNCI_PORTAL` | **Sama persis** dengan `KUNCI_PORTAL` di proyek Vercel Aplikasi Jamaah (atau teks di antara tanda kutip pada `var KUNCI_PORTAL_ = '....';` di `SSO_Portal.gs` proyek Portal). |
| `IMPOR_KUNCI` | Kata acak minimal 16 karakter, mis. `impor-musy-8Hq3pZ7wLx`. Dipakai sekali untuk memindah data. |

Musyawarah tidak punya jadwal otomatis, jadi **tidak perlu** `CRON_SECRET`.

## Langkah 4. Pasang di Vercel

1. Buka **https://vercel.com** (akun yang sama) → **Add New… → Project**.
2. Klik **Import** di sebelah `aplikasi-musyawarah` (bila tidak muncul: **Adjust GitHub App Permissions** dan izinkan repository itu).
3. **Framework Preset:** **Other**.
4. **Environment Variables**, tambahkan 3 baris (ketik namanya, isi nilainya tanpa spasi di ujung):
   - `DATABASE_URL` = alamat koneksi Neon dari Langkah 1
   - `KUNCI_PORTAL` = dari Langkah 3
   - `IMPOR_KUNCI` = dari Langkah 3
5. **Deploy**, tunggu ±1 menit, lalu **Continue to Dashboard**. Catat alamat di **Domains**, mis. `https://aplikasi-musyawarah.vercel.app`.
6. Buka alamat itu. Bila aplikasi Musyawarah tampil (datanya masih kosong/contoh), pemasangan berhasil. **Jangan isi data dulu.**

## Langkah 5. Pindahkan data dari Google Sheets

1. Buka Google Sheets Aplikasi Musyawarah → **Ekstensi → Apps Script** (proyek lama).
2. Klik **+** di samping **File → Skrip**, beri nama `Ekspor_ke_Neon`.
3. Hapus isi bawaannya, tempel seluruh isi `alat/Ekspor_ke_Neon.gs` dari zip.
4. Ubah dua baris di atas:
   - `NEON_ALAMAT` = **alamat Vercel** dari Langkah 4, mis. `'https://aplikasi-musyawarah.vercel.app'`.
     **Bukan** alamat database Neon (`postgresql://...`).
   - `NEON_KUNCI` = isi `IMPOR_KUNCI` dari Langkah 3.
5. **Simpan**, pilih fungsi **eksporKeNeon**, klik **Jalankan**. Bila diminta izin: **Tinjau izin → akun Anda → Lanjutan → Buka (tidak aman) → Izinkan**.
6. Tunggu sampai **Log eksekusi** menulis `SELESAI`. Jumlah baris **"Di Google Sheets"** harus sama dengan **"Tersimpan di Neon"**.

Aman diulang: data di Neon dikosongkan dulu setiap kali dijalankan.

## Langkah 6. Coba aplikasi baru

1. Buka alamat Vercel di laptop dan di HP. Periksa Daftar Peserta, Master Data, Hasil Musyawarah, Cari Resume.
2. Buka **Buat Sesi** (password Master Data yang lama). Link sesi yang tampil sekarang memakai alamat Vercel.
3. Tombol **Versi HP / Versi Laptop** sekarang pindah di alamat Vercel.

## Langkah 7. Portal (sementara tidak perlu diubah)

Portal versi Google yang sekarang hanya menerima alamat `script.google.com`, jadi **biarkan alamat Musyawarah di Portal tetap alamat lama**. Setelah Langkah 8, Portal → alamat lama → otomatis diteruskan ke Vercel, lengkap dengan tiket masuknya.

Setelah Portal versi baru terpasang (paket Portal yang menerima alamat `*.vercel.app`), ganti `URL_MUSYAWARAH` di sheet **Pengaturan** Portal menjadi `https://aplikasi-musyawarah.vercel.app/exec` supaya tidak lewat pengalihan lagi.

## Langkah 8. Alihkan alamat lama (wajib, supaya Portal & link WhatsApp tetap jalan)

1. Di proyek Apps Script lama, buka `Code.gs`, ganti `function doGet(e)` menjadi `function doGetLama(e)`.
2. Tambah berkas skrip baru `Pengalihan`, tempel isi `alat/Pengalihan_Lama.gs`. Isi `ALAMAT_BARU` dengan alamat Vercel **ditambah `/exec`**, mis. `'https://aplikasi-musyawarah.vercel.app/exec'`.
3. **Terapkan → Kelola deployment → ikon pensil → Versi: Versi baru → Terapkan.** Jangan buat deployment baru, supaya alamat lama tidak berubah.
4. Coba: masuk ke Musyawarah dari Portal (HP dan laptop), dan buka satu link sesi lama dari WhatsApp. Keduanya harus terbuka di alamat Vercel.

Semua bagian alamat lama ikut diteruskan: `?sso=…&versi=…` (Portal), `?sesi=…` (operator), `?mode=hp` / `?mode=laptop`.

Google Sheets lama tetap ada sebagai **cadangan**. Jangan diisi lagi.

## Langkah 9. Matikan fitur impor

Vercel → **Settings → Environment Variables**, hapus `IMPOR_KUNCI`, lalu **Deployments → titik tiga pada deployment teratas → Redeploy**.

---

## Mengubah kode di kemudian hari

| Di Apps Script | Di GitHub |
|---|---|
| `Code.gs` | `gas/Code.gs` (ditambah 2 baris di awal `doGet` untuk Portal) |
| `SSO_Portal.gs` | `gas/SSO_Portal.gs` (kunci dari `KUNCI_PORTAL`, **jangan tulis kunci di berkas ini**) |
| `SSO_Musyawarah.gs` | `gas/SSO_Musyawarah.gs` (sama dengan di Apps Script) |
| — (khusus Vercel) | `gas/zz_vercel.gs` (halaman masuk dari Portal + isi password otomatis untuk admin) |
| `Index.html` | `html/Index.html` |
| `HP.html` (berkas versi HP) | `html/HP.html` |

Buka berkas di GitHub → ikon pensil → tempel isi baru → **Commit changes**. Vercel memasang versi baru dalam ±1 menit.
Bila mengganti `Code.gs` dengan versi dari Apps Script, pastikan 2 baris `sso` di awal `doGet` tetap ada.

## Hal yang berbeda dari versi Google

- **Masuk lewat Portal** bekerja seperti `SSO_Musyawarah.gs` Anda: peran **admin** tidak ditanya password Master Data, password musyawarah, maupun password Buat Sesi selama **8 jam** di perangkat itu; peran **pengguna** membuka aplikasi biasa dan password tetap ditanya. Tiket dari Portal dihapus dari alamat browser setelah dipakai.
- Fungsi yang dulu dijalankan dari editor Apps Script tidak bisa dijalankan dari editor lagi.
- Pembukaan pertama setelah lama tidak dipakai bisa lambat 1–2 detik (database Neon "bangun tidur").

## Kuota gratis (pantau sebulan sekali)

- **Neon Free** (per proyek): penyimpanan ±1 GB, 100 CU-jam komputasi per bulan. Lihat Neon → **Usage**.
- **Vercel Hobby**: dipakai bersama Jamaah; jauh di bawah batas untuk pemakaian desa. Lihat Vercel → **Usage**.

## Bila ada masalah

| Gejala | Penyebab & solusi |
|---|---|
| "DATABASE_URL belum diatur" | Isi `DATABASE_URL` di Vercel, lalu Redeploy. |
| Dari Portal: "Tiket masuk tidak sah" | `KUNCI_PORTAL` tidak sama dengan Portal. Ketik ulang, lalu Redeploy. |
| Dari Portal: tetap membuka halaman Google lama | Langkah 8 belum diterapkan sebagai **Versi baru** pada deployment yang sama. |
| Ekspor: "Kunci impor salah" / "Fitur impor mati" | `NEON_KUNCI` harus sama dengan `IMPOR_KUNCI` (min. 16 karakter), lalu Redeploy. |
| Ekspor: error alamat / 404 | `NEON_ALAMAT` harus alamat **Vercel** (`https://….vercel.app`), bukan alamat database. |
| Halaman kosong / error | Vercel → proyek → **Logs**. Kirim tangkapan layarnya ke Claude. |
