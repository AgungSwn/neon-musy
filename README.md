# Aplikasi Musyawarah Desa — versi Vercel + Neon (PostgreSQL)

Kode Apps Script lama (folder `gas/` dan `html/`) dijalankan apa adanya di Vercel.
Layanan Google (SpreadsheetApp, PropertiesService, CacheService, LockService,
Utilities, HtmlService, ContentService, ScriptApp, DriveApp) digantikan oleh
`lib/emulator.js`, dengan data tersimpan di PostgreSQL (Neon).

**Cara pasang: baca [PANDUAN.md](PANDUAN.md).**

## Struktur

| Folder / berkas | Isi |
|---|---|
| `gas/` | Kode server Apps Script (`Code.gs`, `SSO_Portal.gs`, `SSO_Musyawarah.gs`) + `zz_vercel.gs` |
| `html/` | Halaman `Index` (laptop) dan `HP` (lapisan versi HP) — tidak diubah |
| `api/exec.js` | Alamat utama `/` dan `/exec` (doGet / doPost) |
| `api/rpc.js` | Pengganti `google.script.run` |
| `api/berkas.js` | Berkas `/berkas/ID` (cadangan, belum dipakai Musyawarah) |
| `api/impor.js` | Menerima data dari Google Sheets (aktif hanya bila `IMPOR_KUNCI` diisi) |
| `lib/` | Mesin, emulator layanan Google, koneksi database, shim browser |
| `sql/skema.sql` | Skema tabel (dibuat otomatis) |
| `alat/` | Skrip ekspor dari Sheets, skrip pengalihan alamat lama, server & uji lokal |

## Penyimpanan

Setiap sheet lama = satu baris di tabel `lembar`; setiap baris sheet = satu baris di tabel
`baris` (kolom `nilai` berisi JSON). Script Properties → tabel `properti`, CacheService →
`cache_kv`, berkas Drive → `berkas`. Contoh melihat data di Neon SQL Editor:

```sql
SELECT * FROM v_lembar;
SELECT * FROM v_isi WHERE lembar = 'DataUsulan' ORDER BY baris DESC LIMIT 20;
```

## Keamanan penulisan

Fungsi yang hanya membaca dijalankan langsung. Fungsi yang menulis dijalankan ulang di dalam
transaksi PostgreSQL dengan `pg_advisory_xact_lock`, jadi penulisan berjalan satu per satu dan
tidak saling menimpa (lebih aman daripada Sheets).

## Environment Variables

| Nama | Wajib | Keterangan |
|---|---|---|
| `DATABASE_URL` | ya | Alamat koneksi Neon (pakai yang *pooled*) |
| `KUNCI_PORTAL` | ya | Kunci SSO, sama dengan Portal |
| `IMPOR_KUNCI` | sementara | Menyalakan `/api/impor`; hapus setelah impor |
| `ALAMAT_APLIKASI` | tidak | Paksa alamat dasar (mis. bila memakai domain sendiri) |
| `ZONA_WAKTU` | tidak | Bawaan `Asia/Jakarta` |

## Coba di komputer sendiri

```bash
npm install
DATABASE_URL=postgres://user:pass@localhost:5432/musyawarah KUNCI_PORTAL=uji npm run dev
# terminal lain:
KUNCI_PORTAL=uji npm run uji   # pakai database kosong khusus uji
```

## Perubahan dari kode Apps Script

- `gas/Code.gs`: hanya ditambah 2 baris di awal `doGet` untuk masuk lewat Portal (`?sso=`).
- `gas/SSO_Musyawarah.gs`: asli dari Apps Script (admin = kunci `sso:` 8 jam).
- `gas/zz_vercel.gs`: halaman `?sso=` (memanggil `masukSSOMusyawarah`, menyimpan kunci di perangkat) dan
  `getHalamanMusyawarah` + jembatan yang otomatis menjawab kotak password dengan kunci admin.
- `gas/SSO_Portal.gs`: kunci dibaca dari `KUNCI_PORTAL`.
- `getUrlAplikasiMusyawarah()` dan link sesi otomatis memakai alamat Vercel (`…/exec`).
