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
 *    MEREK_ISTILAH   ganti istilah di tampilan, mis. Dapukan=Struktur;Kelompok=Tingkatan
 *                    (hanya label/judul/tombol/pesan — isi data tidak diubah)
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
    logo: env.MEREK_LOGO || '',
    istilah: env.MEREK_ISTILAH || ''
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
  var sisip = '<script>window.CETAK_DEFAULT=' + JSON.stringify(m.cetak) + ';' +
    // Urutan tingkatan = urutan MEREK_KELOMPOK (peserta diurutkan per tingkatan).
    (m.aktif && m.kelompok ? 'window.URUTAN_KELOMPOK=' + JSON.stringify(String(m.kelompok).split(',').map(function(x) { return x.trim(); }).filter(String)) + ';' : '') +
    '</script>';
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
      // Logo berbentuk lencana bulat: mengisi penuh lingkaran (menggantikan lingkaran bawaan).
      sisip += '<style>' +
        '.sidebar-brand .brand-emblem{width:128px;height:128px;display:flex;align-items:center;justify-content:center;padding:0;background:none;border:0;overflow:hidden}' +
        '.brand-emblem .logo-merek{display:block;width:100%;height:100%;object-fit:cover;border-radius:50%;margin:0}' +
        'body #hpKepala .lambang{width:84px;height:84px;flex:0 0 84px;padding:0;background:none;border:0;overflow:hidden}' +
        'body #hpKepala .lambang .logo-merek{display:block;width:100%;height:100%;object-fit:cover;border-radius:50%;margin:0}' +
        '</style>';
    }
    if (m.istilah) {
      var pasangan = String(m.istilah).split(';').map(function(x) { return x.split('='); })
        .filter(function(x) { return x.length === 2 && x[0].trim() && x[1].trim(); })
        .map(function(x) { return [x[0].trim(), x[1].trim()]; });
      if (pasangan.length) sisip += '<script>(' + gantiIstilahKlien_.toString() + ')(' + JSON.stringify(pasangan) + ');</script>';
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

// Dijalankan di browser: ganti istilah pada label, judul, tombol, placeholder, dan pesan.
function gantiIstilahKlien_(pasangan) {
  var aturan = [];
  pasangan.forEach(function(p) {
    var a = p[0], b = p[1];
    var varian = [[a, b], [a.toLowerCase(), b.toLowerCase()], [a.toUpperCase(), b.toUpperCase()]];
    varian.forEach(function(v) { aturan.push([new RegExp('\\b' + v[0] + '(s?)\\b', 'g'), v[1]]); });
  });
  function ganti(t) {
    var s = String(t == null ? '' : t);
    aturan.forEach(function(r) { s = s.replace(r[0], r[1]); });
    return s;
  }
  var TAG = /^(LABEL|TH|H1|H2|H3|H4|H5|H6|BUTTON|LEGEND|SMALL|STRONG|B)$/;
  function bolehDiganti(el) {
    for (var n = el, i = 0; n && i < 4; n = n.parentElement, i++) {
      if (n.nodeType !== 1) continue;
      if (/^(TD|TEXTAREA|SCRIPT|STYLE)$/.test(n.tagName) || (n.classList && (n.classList.contains('lembar-hasil') || n.classList.contains('lm-isi')))) return false;
      if (TAG.test(n.tagName) || (n.classList && (n.classList.contains('form-label') || n.classList.contains('item')))) return true;
      if (n.tagName === 'OPTION') return /^\s*--/.test(n.textContent);
    }
    return false;
  }
  function proses(akar) {
    if (!akar || !akar.querySelectorAll) return;
    var w = document.createTreeWalker(akar, NodeFilter.SHOW_TEXT, null), node, daftar = [];
    while ((node = w.nextNode())) daftar.push(node);
    daftar.forEach(function(t) {
      if (!t.parentElement || !bolehDiganti(t.parentElement)) return;
      var baru = ganti(t.nodeValue); if (baru !== t.nodeValue) t.nodeValue = baru;
    });
    akar.querySelectorAll('[placeholder],[aria-label],[title]').forEach(function(el) {
      ['placeholder', 'aria-label', 'title'].forEach(function(a) {
        var v = el.getAttribute(a); if (v) { var b = ganti(v); if (b !== v) el.setAttribute(a, b); }
      });
    });
  }
  ['alert', 'confirm', 'prompt'].forEach(function(f) {
    var asli = window[f];
    window[f] = function(pesan) { var arg = Array.prototype.slice.call(arguments); arg[0] = ganti(pesan); return asli.apply(window, arg); };
  });
  var antre = false;
  function jalan() { antre = false; proses(document.body); }
  function mulai() {
    jalan();
    new MutationObserver(function() { if (!antre) { antre = true; setTimeout(jalan, 30); } })
      .observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai); else mulai();
}
