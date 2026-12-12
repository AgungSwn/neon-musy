-- Skema database Aplikasi Musyawarah (PostgreSQL / Neon).
SELECT pg_advisory_xact_lock(7170);
-- Tidak perlu dijalankan manual: aplikasi membuatnya otomatis saat pertama kali dipakai.
-- Setiap "lembar" (sheet) lama disimpan sebagai baris-baris JSON, sehingga kode lama tetap berjalan.

CREATE SEQUENCE IF NOT EXISTS seq_ubah;

CREATE TABLE IF NOT EXISTS lembar (
  nama            text PRIMARY KEY,               -- nama sheet, mis. 'DataUsulan', 'Presensi'
  urutan          int    NOT NULL DEFAULT 0,      -- urutan tab
  meta            jsonb  NOT NULL DEFAULT '{}',   -- kolom berformat teks, dll.
  versi           bigint NOT NULL DEFAULT 0,      -- naik setiap ada perubahan
  versi_struktur  bigint NOT NULL DEFAULT 0       -- naik bila baris dihapus/disisipkan
);

CREATE TABLE IF NOT EXISTS baris (
  lembar  text   NOT NULL REFERENCES lembar(nama) ON DELETE CASCADE ON UPDATE CASCADE,
  nomor   int    NOT NULL,                       -- nomor baris seperti di Sheets (1 = judul kolom)
  nilai   jsonb  NOT NULL,                       -- isi sel: ["Nama", "Kelompok", {"d":"2026-01-01T..."} ...]
  seq     bigint NOT NULL,
  PRIMARY KEY (lembar, nomor)
);
CREATE INDEX IF NOT EXISTS baris_seq ON baris (lembar, seq);

CREATE TABLE IF NOT EXISTS properti (           -- pengganti Script Properties
  kunci  text PRIMARY KEY,
  nilai  text NOT NULL
);

CREATE TABLE IF NOT EXISTS cache_kv (           -- pengganti CacheService
  kunci        text PRIMARY KEY,
  nilai        text NOT NULL,
  kedaluwarsa  timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS berkas (             -- pengganti Google Drive (foto, rapor, cetak)
  id      text PRIMARY KEY,
  folder  text NOT NULL,
  nama    text NOT NULL,
  tipe    text NOT NULL,
  isi     bytea NOT NULL,
  dibuat  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS berkas_folder_nama ON berkas (folder, nama);

-- Tampilan bantu untuk dilihat di Neon SQL Editor, mis.:
--   SELECT * FROM v_lembar;
--   SELECT * FROM v_isi WHERE lembar = 'DataUsulan' ORDER BY baris DESC LIMIT 20;
CREATE OR REPLACE VIEW v_lembar AS
  SELECT l.urutan, l.nama, count(b.nomor)::int AS jumlah_baris
  FROM lembar l LEFT JOIN baris b ON b.lembar = l.nama GROUP BY l.urutan, l.nama ORDER BY l.urutan;
CREATE OR REPLACE VIEW v_isi AS
  SELECT lembar, nomor AS baris, nilai AS isi FROM baris;

-- Draf ketikan yang tampil langsung (realtime) di perangkat lain: Laporan & Pembahasan.
CREATE SEQUENCE IF NOT EXISTS seq_langsung;
CREATE TABLE IF NOT EXISTS langsung (
  ruang      text NOT NULL,                      -- nama musyawarah | tanggal sesi
  kunci      text NOT NULL,                      -- mis. 'lap:teks', 'pb:12:uraian', '@<perangkat>' (kehadiran)
  nilai      text,                               -- NULL = draf sudah disimpan / tidak ada
  perangkat  text NOT NULL DEFAULT '',
  oleh       text NOT NULL DEFAULT '',
  seq        bigint NOT NULL DEFAULT 0,
  diubah     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (ruang, kunci)
);
CREATE INDEX IF NOT EXISTS langsung_seq ON langsung (ruang, seq);
