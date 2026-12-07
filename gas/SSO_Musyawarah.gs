/**
 * MASUK LEWAT PORTAL (Aplikasi Musyawarah)
 * Butuh file SSO_Portal.gs (kunci sama dengan Portal; di Vercel diambil dari KUNCI_PORTAL).
 * Halaman masuk (?sso=) dan pengisian otomatis password ada di zz_vercel.gs.
 *   - peran "admin"    -> password Master Data, password musyawarah, dan password admin
 *                         tidak ditanya lagi selama 8 jam
 *   - peran "pengguna" -> aplikasi terbuka biasa (password tetap ditanya)
 */
var SSO_MUSY_DETIK_ = 8 * 3600;
function masukSSOMusyawarah(tiket) {
  var d = _ssoPeriksa_(tiket, 'musyawarah');
  if (d.r !== 'admin') return { admin: false, nama: d.n || d.u };
  var kunci = Utilities.getUuid().replace(/-/g, '');
  CacheService.getScriptCache().put('musySSO_' + kunci, d.u, SSO_MUSY_DETIK_);
  return { admin: true, kunci: 'sso:' + kunci, nama: d.n || d.u };
}
function _ssoMusySah_(pw) {
  var s = String(pw == null ? '' : pw);
  if (!/^sso:[a-f0-9]{32}$/.test(s)) return false;
  return !!CacheService.getScriptCache().get('musySSO_' + s.slice(4));
}
// Password "sso:..." dari portal diterima oleh semua pemeriksa password aplikasi ini.
(function () {
  var g = this;
  if (typeof g.verifikasiPasswordMaster === 'function') {
    var asliM = g.verifikasiPasswordMaster;
    g.verifikasiPasswordMaster = function (pw) { return _ssoMusySah_(pw) ? true : asliM(pw); };
  }
  if (typeof g.verifikasiPasswordMusyawarah === 'function') {
    var asliN = g.verifikasiPasswordMusyawarah;
    g.verifikasiPasswordMusyawarah = function (nama, pw) { return _ssoMusySah_(pw) ? true : asliN(nama, pw); };
  }
  if (typeof g.cekAdminSesi_ === 'function') {
    var asliA = g.cekAdminSesi_;
    g.cekAdminSesi_ = function (pw) { if (_ssoMusySah_(pw)) return; return asliA(pw); };
  }
})();
