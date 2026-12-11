'use strict';
// Tag agar halaman bisa dipasang sebagai aplikasi (PWA): manifest, ikon, warna, service worker.
// Berkasnya ada di folder public/ (manifest.webmanifest, sw.js, offline.html, ikon/).
const WARNA = '#059669';
const NAMA = "Musyawarah";
const ALAMAT_MANIFEST = String(process.env.MEREK_NAMA || '').trim() ? '/api/manifest' : '/manifest.webmanifest';
// Logo merek (mis. /merek/ldii.png): ikon memakai berkas -32 / -apple / -512 di folder yang sama.
const LOGO = String(process.env.MEREK_LOGO || '').trim().replace(/\.png$/i, '');
// Ikon besar (192 px) dipakai Chrome untuk pintasan di halaman Tab Baru; tanpa itu yang muncul hanya huruf.
const IKON_KECIL = LOGO ? '<link rel="icon" type="image/png" sizes="192x192" href="' + LOGO + '-192.png">' +
    '<link rel="icon" type="image/png" sizes="32x32" href="' + LOGO + '-32.png">'
  : '<link rel="icon" type="image/png" sizes="192x192" href="/ikon/ikon-192.png">' +
    '<link rel="icon" type="image/svg+xml" href="/ikon/ikon.svg"><link rel="icon" type="image/png" sizes="32x32" href="/favicon.png">';
const IKON_APPLE = LOGO ? LOGO + '-apple.png' : '/ikon/apple-touch-icon.png';
// Pratinjau link (WhatsApp dll.) butuh alamat gambar lengkap.
const ALAMAT_PUBLIK = String(process.env.ALAMAT_APLIKASI || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : '')).trim().replace(/\/+$/, '');
const IKON_OG = LOGO ? ALAMAT_PUBLIK + LOGO + '-512.png' : 'https://aplikasi-musyawarah.vercel.app/ikon/ikon-512.png';
const tagPwa = '<link rel="manifest" href="' + ALAMAT_MANIFEST + '">' + IKON_KECIL +
  '<link rel="apple-touch-icon" href="' + IKON_APPLE + '">' +
  '<meta name="theme-color" content="' + WARNA + '"><meta name="mobile-web-app-capable" content="yes">' +
  '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="' + NAMA + '">' +
  '<meta name="apple-mobile-web-app-status-bar-style" content="default">' +
  // Gambar pratinjau link di WhatsApp (judul tetap diambil dari <title>, jadi link sesi tetap memakai nama acara)
  '<meta property="og:type" content="website"><meta property="og:image" content="' + IKON_OG + '">' +
  '<meta property="og:image:type" content="image/png"><meta property="og:image:width" content="512"><meta property="og:image:height" content="512">' +
  '<script>if("serviceWorker"in navigator&&window.top===window.self)window.addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){});});</script>';
module.exports = { tagPwa };
