/**
 * =====================================================================
 *  PENYESUAIAN VERSI VERCEL — MASUK LEWAT PORTAL (Aplikasi Musyawarah)
 *  Berkas ini dimuat PALING AKHIR. Melengkapi SSO_Musyawarah.gs:
 *
 *  1. halamanSSOMusyawarah_(e): dipanggil doGet bila ada ?sso=TIKET.
 *     Halaman memanggil masukSSOMusyawarah(tiket). Untuk peran "admin",
 *     kunci "sso:..." (berlaku 8 jam) disimpan di perangkat. Lalu aplikasi
 *     dibuka dalam versi HP / laptop (sesuai ?versi= dari Portal).
 *  2. getHalamanMusyawarah(versi): sama seperti di Code.gs, ditambah
 *     "jembatan" kecil: selama kunci admin masih berlaku, kotak password
 *     (Master Data, Buat Sesi, password musyawarah, Cari Resume) otomatis
 *     diisi kunci itu, jadi admin tidak ditanya password lagi.
 *     Peran "pengguna" tidak mendapat kunci: password tetap ditanya.
 * =====================================================================
 */

var SSO_MUSY_JEMBATAN_ = '<script>(function(){' +
  'var K="",exp=0;try{K=localStorage.getItem("musySSOKunci")||"";exp=+localStorage.getItem("musySSOExp")||0;}catch(e){}' +
  'if(!/^sso:[a-f0-9]{32}$/.test(K)||exp<Date.now())return;' +
  'function aktif(){try{return (+localStorage.getItem("musySSOExp")||0)>Date.now()&&localStorage.getItem("musySSOKunci")===K;}catch(e){return false;}}' +
  // prompt("Masukkan password ...") -> langsung dijawab dengan kunci
  'var asliPrompt=window.prompt;window.prompt=function(m){if(aktif()&&/password/i.test(String(m||"")))return K;return asliPrompt.apply(window,arguments);};' +
  // Kotak password Master Data (modal) dan Cari Resume: isi otomatis saat kotak difokuskan
  'document.addEventListener("focusin",function(ev){var el=ev.target;if(!aktif()||!el||el.type!=="password"||el.value)return;' +
    'if(el.id==="inputPasswordMaster"){el.value=K;var f=el.form;setTimeout(function(){if(f){if(f.requestSubmit)f.requestSubmit();else f.dispatchEvent(new Event("submit",{cancelable:true}));}},0);}' +
    'else if(el.closest&&el.closest(".rs-pw")){el.value=K;var b=el.closest(".rs-pw").querySelector("button");if(b)setTimeout(function(){b.click();},0);}' +
  '},true);' +
  '})();</script>';

function getHalamanMusyawarah(versi) {
  var html = HtmlService.createHtmlOutputFromFile('Index').getContent();
  if (versi === 'hp') {
    var hp = HtmlService.createHtmlOutputFromFile('HP').getContent();
    var j = html.lastIndexOf('</body>');
    html = j === -1 ? html + hp : html.slice(0, j) + hp + html.slice(j);
  }
  var i = html.lastIndexOf('</body>');
  html = i === -1 ? html + SSO_MUSY_JEMBATAN_ : html.slice(0, i) + SSO_MUSY_JEMBATAN_ + html.slice(i);
  return terapkanMerek_(html);
}

function halamanSSOMusyawarah_(e) {
  var p = (e && e.parameter) || {};
  var versi = (p.versi === 'hp' || p.versi === 'laptop') ? p.versi : '';
  var html = '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8">' +
    '<style>html,body{margin:0;height:100%;background:#f3f1ea;font-family:system-ui,-apple-system,Segoe UI,sans-serif}' +
    '.m{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#004225}' +
    '.b{width:34px;height:34px;border:4px solid #e6dcc0;border-top-color:#004225;border-radius:50%;animation:p .8s linear infinite}' +
    '@keyframes p{to{transform:rotate(360deg)}}.t{font-weight:700}.e{color:#9b1c1c;max-width:320px;text-align:center}' +
    '.a{display:inline-block;padding:12px 20px;background:#004225;color:#fff;border-radius:12px;text-decoration:none;font-weight:700}</style></head>' +
    '<body><div class="m"><div class="b"></div><div class="t">Masuk lewat Portal...</div></div><script>(function(){' +
    'var tiket=' + JSON.stringify(String(p.sso || '')) + ',versi=' + JSON.stringify(versi) + ';' +
    'if(!versi){var pv=null;try{pv=localStorage.getItem("versiMusyawarah");}catch(e){}' +
      'var perangkatHp=/Android|iPhone|iPod|Mobile|Opera Mini|IEMobile/i.test(navigator.userAgent)||Math.min(screen.width,screen.height)<600;' +
      'versi=perangkatHp?(pv?pv:"hp"):"laptop";}' +
    // Tiket tidak dibiarkan di alamat browser (tidak ikut tersalin / terbagikan).
    'try{history.replaceState(null,"",location.pathname+"?mode="+versi);}catch(e){}' +
    'function tulis(h){document.open();document.write(h);document.close();}' +
    'function buka(){google.script.run.withSuccessHandler(tulis).withFailureHandler(gagal).getHalamanMusyawarah(versi);}' +
    'function gagal(e){document.querySelector(".m").innerHTML="<div class=\\"t\\">Gagal masuk lewat Portal</div><div class=\\"e\\"></div>' +
      '<a class=\\"a\\" href=\\""+location.pathname+"\\">Buka Aplikasi Musyawarah</a>";document.querySelector(".e").textContent=String(e&&e.message||e);}' +
    'google.script.run.withSuccessHandler(function(r){try{' +
        'if(r&&r.admin){localStorage.setItem("musySSOKunci",r.kunci);localStorage.setItem("musySSOExp",String(Date.now()+8*3600*1000-60000));}' +
        'else{localStorage.removeItem("musySSOKunci");localStorage.removeItem("musySSOExp");}' +
      '}catch(e){}buka();})' +
      // Halaman dimuat ulang (tiket sudah terpakai / lewat 2 menit): buka aplikasi seperti biasa.
      '.withFailureHandler(function(e){if(/sudah dipakai|kedaluwarsa/i.test(String(e&&e.message||e)))buka();else gagal(e);})' +
      '.masukSSOMusyawarah(tiket);' +
    '})();</script></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle(judulAplikasi_())
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
