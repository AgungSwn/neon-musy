/**
 * =====================================================================
 *  PENGALIHAN DARI APPS SCRIPT LAMA KE ALAMAT BARU (Vercel)
 *  Aplikasi Musyawarah Desa
 *
 *  Pasang di proyek Apps Script LAMA setelah data dipindah, supaya:
 *   - Portal (yang sekarang masih memakai alamat script.google.com) tetap bisa
 *     membuka Musyawarah: tiket masuk (?sso=...&versi=...) diteruskan utuh;
 *   - link sesi operator lama (?sesi=TOKEN, sudah tersebar di WhatsApp),
 *     link ?mode=hp / ?mode=laptop, dan bookmark lama tetap jalan;
 *   - tidak ada lagi yang mengisi data di Google Sheets lama.
 *
 *  Langkah:
 *   1. Di Code.gs lama, ganti nama  function doGet(e)  menjadi  function doGetLama(e)
 *   2. Tambahkan berkas ini, isi ALAMAT_BARU (alamat Vercel + /exec).
 *   3. Terapkan > Kelola deployment > ikon pensil > Versi: Versi baru > Terapkan.
 *      (JANGAN buat deployment baru, supaya alamat lama tetap sama.)
 * =====================================================================
 */
var ALAMAT_BARU = 'https://GANTI-DENGAN-ALAMAT-APLIKASI.vercel.app/exec';

function doGet(e) {
  var dasar = String(ALAMAT_BARU).trim();
  var q = e && e.queryString ? '?' + e.queryString : '';   // semua parameter ikut: sso, versi, sesi, mode, ...
  var url = dasar + q;
  var aman = url.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return HtmlService.createHtmlOutput(
    '<div style="font-family:system-ui,sans-serif;text-align:center;padding:40px 16px;color:#004225">' +
    '<h2>Aplikasi Musyawarah sudah pindah alamat</h2>' +
    '<p>Sedang membuka alamat baru... Bila tidak terbuka, tekan tombol di bawah, lalu simpan sebagai bookmark.</p>' +
    '<p><a href="' + aman + '" target="_top" style="display:inline-block;padding:14px 22px;background:#004225;color:#fff;border-radius:12px;text-decoration:none;font-weight:700">Buka Aplikasi Musyawarah</a></p>' +
    '</div><script>try{window.top.location.replace(' + JSON.stringify(url) + ');}catch(e){}</script>'
  ).setTitle('Aplikasi Musyawarah pindah alamat')
   .addMetaTag('viewport', 'width=device-width, initial-scale=1')
   .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
