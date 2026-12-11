/**
 * =====================================================================
 *  MEREK PER PEMASANGAN
 *  Satu kode dipakai beberapa pemasangan (mis. Desa Candi Badut dan
 *  DPD LDII Kota Malang). Nama, judul, daftar kelompok/tempat, dan format
 *  cetak bawaan diatur lewat Environment Variables di Vercel:
 *
 *    MEREK_NAMA      nama besar di sidebar / kepala HP   (mis. DPD LDII KOTA MALANG)
 *    MEREK_SUB       teks kecil di bawah nama            (mis. Musyawarah Daerah)
 *    MEREK_WILAYAH   teks kaki sidebar                   (mis. DPD LDII Kota Malang)
 *    MEREK_KOP       kop lembar hasil musyawarah         (mis. DPD LDII KOTA MALANG)
 *    MEREK_JUDUL     judul tab browser                   (mis. Aplikasi Musyawarah DPD LDII Kota Malang)
 *    MEREK_KELOMPOK  pilihan kelompok, dipisah koma      (mis. PC Blimbing,PC Klojen)
 *    MEREK_TEMPAT    pilihan tempat, dipisah koma        (boleh kosong: tinggal "Custom")
 *    CETAK_DEFAULT   hp | a4 — format bawaan tombol Preview / Cetak
 *    MEREK_LOGO      alamat gambar logo di folder public (mis. /merek/ldii.png);
 *                    ikon aplikasi memakai berkas -192, -512, -maskable-192/512, -apple, -32 di sebelahnya
 *
 *  Bila MEREK_NAMA tidak diisi, tampilan bawaan (Candi Badut) dipakai apa adanya.
 * =====================================================================
 */
function merek_() {
  var env = (typeof __ENV__ !== 'undefined' && __ENV__) || {};
  return {
    aktif: !!env.MEREK_NAMA,
    nama: env.MEREK_NAMA || '',
    sub: env.MEREK_SUB || '',
    wilayah: env.MEREK_WILAYAH || '',
    kop: env.MEREK_KOP || '',
    judul: env.MEREK_JUDUL || '',
    kelompok: env.MEREK_KELOMPOK,
    tempat: env.MEREK_TEMPAT,
    cetak: String(env.CETAK_DEFAULT || '').toLowerCase() === 'hp' ? 'hp' : 'a4',
    logo: env.MEREK_LOGO || ''
  };
}

function judulAplikasi_() {
  var m = merek_();
  return (m.aktif && m.judul) ? m.judul : 'Aplikasi Musyawarah Desa';
}

function escMerek_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function opsiMerek_(daftar) {
  return String(daftar || '').split(',').map(function(x) { return x.trim(); }).filter(String)
    .map(function(x) { return '<option value="' + escMerek_(x) + '">' + escMerek_(x) + '</option>'; }).join('\n');
}

function terapkanMerek_(html) {
  var m = merek_();
  var sisip = '<script>window.CETAK_DEFAULT=' + JSON.stringify(m.cetak) + ';</script>';
  if (m.aktif) {
    var ganti = function(dari, ke) { html = html.split(dari).join(ke); };
    if (m.judul) ganti('<title>Aplikasi Musyawarah Desa</title>', '<title>' + escMerek_(m.judul) + '</title>');
    ganti('<div class="brand-nama">Candi Badut</div>', '<div class="brand-nama">' + escMerek_(m.nama) + '</div>');
    ganti('<div class="nm">Candi Badut</div>', '<div class="nm">' + escMerek_(m.nama) + '</div>');
    if (m.sub) {
      ganti('<div class="brand-sub">Musyawarah Desa</div>', '<div class="brand-sub">' + escMerek_(m.sub) + '</div>');
      ganti('<div class="sb">Musyawarah Desa</div>', '<div class="sb">' + escMerek_(m.sub) + '</div>');
      ganti('me-2"></i>Musyawarah Desa</span>', 'me-2"></i>' + escMerek_(m.sub) + '</span>');
    }
    if (m.logo) {
      var img = '<img class="logo-merek" src="' + escMerek_(m.logo) + '" alt="">';
      ganti('<div class="brand-emblem"><i class="fas fa-mosque"></i></div>', '<div class="brand-emblem">' + img + '</div>');
      ganti('<div class="lambang"><i class="fas fa-mosque"></i></div>', '<div class="lambang">' + img + '</div>');
      // Logo dua kali lebih besar dari lambang bawaan, tepat di tengah lingkaran.
      sisip += '<style>' +
        // Latar putih di dalam lingkaran: logo bergambar latar putih tampil bersih tanpa tepi bergerigi.
        '.sidebar-brand .brand-emblem{width:128px;height:128px;display:flex;align-items:center;justify-content:center;padding:0;background:#fff;overflow:hidden}' +
        '.brand-emblem .logo-merek{display:block;width:88%;height:88%;object-fit:contain;margin:0}' +
        'body #hpKepala .lambang{width:84px;height:84px;flex:0 0 84px;padding:0;background:#fff;overflow:hidden}' +
        'body #hpKepala .lambang .logo-merek{display:block;width:88%;height:88%;object-fit:contain;margin:0}' +
        '</style>';
    }
    if (m.wilayah) ganti('<small>Desa Candi Badut</small>', '<small>' + escMerek_(m.wilayah) + '</small>');
    if (m.kop) ganti('<span class="lm-cap">DESA CANDI BADUT</span>', '<span class="lm-cap">' + escMerek_(m.kop) + '</span>');
    if (m.kelompok !== undefined) {
      html = html.replace(/(<option value="" disabled selected>-- Pilih Kelompok --<\/option>)\s*<option value="Candi Badut">Candi Badut<\/option>\s*<option value="Gasek">Gasek<\/option>\s*<option value="Dinoyo">Dinoyo<\/option>\s*<option value="Landungsari">Landungsari<\/option>/g,
        function(_, awal) { return awal + '\n' + opsiMerek_(m.kelompok); });
    }
    if (m.tempat !== undefined) {
      html = html.replace(/<option value="Masjid Candi Badut">Masjid Candi Badut<\/option>\s*<option value="Masjid Dinoyo">Masjid Dinoyo<\/option>\s*<option value="Masjid Gasek">Masjid Gasek<\/option>\s*<option value="Masjid Landungsari">Masjid Landungsari<\/option>/g,
        function() { return opsiMerek_(m.tempat); });
    }
  }
  var i = html.indexOf('</head>');
  return i === -1 ? sisip + html : html.slice(0, i) + sisip + html.slice(i);
}
