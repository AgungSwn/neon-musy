'use strict';
// /favicon.ico: ikon situs (logo merek bila MEREK_LOGO diisi), dipakai peramban & pintasan Tab Baru.
const fs = require('fs');
const path = require('path');

module.exports = (req, res) => {
  const logo = String(process.env.MEREK_LOGO || '').trim().replace(/\.png$/i, '');
  const rel = logo ? logo + '-192.png' : '/ikon/ikon-192.png';
  const file = path.join(__dirname, '..', 'public', rel.replace(/^\/+/, ''));
  try {
    const isi = fs.readFileSync(file);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.end(isi);
  } catch (e) {
    res.statusCode = 404; res.end();
  }
};
