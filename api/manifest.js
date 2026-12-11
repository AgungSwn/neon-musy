'use strict';
// Manifest PWA dengan nama sesuai merek (dipakai bila MEREK_NAMA diisi; lihat gas/merek.gs).
const fs = require('fs');
const path = require('path');

module.exports = (req, res) => {
  const m = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'manifest.webmanifest'), 'utf8'));
  const nama = String(process.env.MEREK_NAMA || '').trim();
  if (nama) {
    m.name = String(process.env.MEREK_JUDUL || ('Aplikasi Musyawarah ' + nama)).trim();
    m.description = 'Musyawarah dan notulen ' + String(process.env.MEREK_WILAYAH || nama).trim();
  }
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.end(JSON.stringify(m, null, 2));
};
