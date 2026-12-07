// Uji cepat semua jalur utama terhadap server lokal (node alat/server-lokal.js).
// Pakai database KOSONG khusus uji (data uji ditulis ke database).
const crypto = require('crypto');
const BASE = process.env.BASE || 'http://localhost:3000';
const KUNCI = process.env.KUNCI_PORTAL || 'kunci-uji-coba';
let gagal = 0;
async function rpc(f, ...a) {
  const r = await fetch(BASE + '/api/rpc', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ f, a }) });
  const j = await r.json();
  if (!j.ok) throw new Error(f + ': ' + j.e);
  return j.v;
}
function cek(nama, kondisi, info) { console.log((kondisi ? 'OK   ' : 'GAGAL') + ' ' + nama + (info !== undefined ? '  ' + JSON.stringify(info).slice(0, 160) : '')); if (!kondisi) gagal++; }
function tiket(app, d, kunci) {
  const b64 = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const isi = JSON.stringify({ a: app, u: d.u, n: d.n || '', r: d.r || '', x: d.x || '', exp: Date.now() + 120000, k: crypto.randomUUID() });
  const badan = b64(isi);
  return badan + '.' + b64(crypto.createHmac('sha256', kunci || KUNCI).update(badan).digest());
}
const ambil = async (p) => { const r = await fetch(BASE + p); return { s: r.status, t: await r.text() }; };
(async () => {
  let h = await ambil('/');
  cek('halaman pemilih versi', h.s === 200 && h.t.includes('__vercel') && h.t.includes('getHalamanMusyawarah'));
  h = await ambil('/exec?mode=laptop');
  cek('halaman laptop', h.s === 200 && h.t.length > 150000 && !h.t.includes('id="hpKepala"'));
  h = await ambil('/exec?mode=hp');
  cek('halaman HP', h.s === 200 && h.t.includes('versi-hp'));
  const hal = await rpc('getHalamanMusyawarah', 'hp');
  cek('getHalamanMusyawarah (rpc)', hal.length > 150000 && hal.includes('versi-hp'));
  const url = await rpc('getUrlAplikasiMusyawarah');
  cek('getUrlAplikasiMusyawarah = alamat baru', url === BASE + '/exec', url);

  const m0 = await rpc('getMasterData');
  cek('master data bawaan', m0.musyawarah.length === 2, m0);
  await rpc('simpanMasterData', 'musyawarah', 'Musyawarah Uji');
  await rpc('simpanMasterData', 'dapukan', 'Sekretaris');
  const m = await rpc('getMasterData');
  cek('tambah master', m.musyawarah.includes('Musyawarah Uji') && m.dapukan.includes('Sekretaris'), m);
  cek('password master bawaan', (await rpc('verifikasiPasswordMaster', '313354')) === true);
  cek('password master salah ditolak', (await rpc('verifikasiPasswordMaster', 'salah')) === false);

  // 10 penulisan bersamaan tidak boleh saling timpa
  await Promise.all(Array.from({ length: 10 }, (_, i) => rpc('simpanDataPeserta', { nama: 'Peserta ' + i, kelompok: 'Kel ' + (i % 3), dapukan: 'Sekretaris', musyawarah: 'Musyawarah Uji' })));
  const ps = await rpc('getDataPeserta');
  cek('10 peserta disimpan bersamaan', ps.length === 10, ps.length);
  await rpc('hapusDataPeserta', 'Peserta 9');
  cek('hapus peserta', (await rpc('getDataPeserta')).length === 9);

  const sesi = await rpc('buatSesiMusyawarah', { namaMusyawarah: 'Musyawarah Uji', tanggal: '2026-12-10', jam: '19:30', hari: 'Kamis', tempat: 'Masjid Besar' }, '313354');
  cek('buat sesi + link operator', sesi.sesi && sesi.sesi.link.startsWith(BASE + '/exec?sesi='), sesi.sesi && sesi.sesi.link);
  const op = await rpc('getSesiOperator', sesi.sesi.token);
  cek('buka sesi operator', op.valid && op.tempat === 'Masjid Besar', op);
  h = await ambil('/exec?sesi=' + sesi.sesi.token);
  cek('judul link sesi (pratinjau WhatsApp)', /<title>Musyawarah Uji \| Masjid Besar \| Kamis, 10 Desember 2026 pukul 19:30<\/title>/.test(h.t));
  try { await rpc('getDaftarSesi', 'salah'); cek('password admin sesi salah ditolak', false); } catch (e) { cek('password admin sesi salah ditolak', /salah/.test(e.message)); }
  const ds = await rpc('getDaftarSesi', '313354');
  cek('daftar sesi', ds.list.length === 1 && ds.url === BASE + '/exec', ds.url);

  await rpc('simpanIdentitasMusyawarah', { namaMusyawarah: 'Musyawarah Uji', hari: 'Kamis', tanggal: '2026-12-10', jam: '19:30', tempat: 'Masjid Besar', notulis: 'Peserta 1', pimpinan: 'Peserta 2', pengambilKeputusan: 'Peserta 3' });
  await rpc('simpanPresensiCepat', { namaMusyawarah: 'Musyawarah Uji', presensiList: [{ nama: 'Peserta 0', kelompok: 'Kel 0', dapukan: 'Sekretaris', status: 'Hadir' }, { nama: 'Peserta 1', kelompok: 'Kel 1', dapukan: 'Sekretaris', status: 'Izin' }] });
  await rpc('simpanPresensiCepat', { namaMusyawarah: 'Musyawarah Uji', presensiList: [{ nama: 'Peserta 1', kelompok: 'Kel 1', dapukan: 'Sekretaris', status: 'Hadir' }] });
  const pr = await rpc('getDataPresensi');
  cek('presensi (ubah status, tanpa dobel)', JSON.stringify(pr).split('Peserta 1').length === 2 && !JSON.stringify(pr).includes('Izin'), pr);
  await rpc('simpanDataLaporan', { namaMusyawarah: 'Musyawarah Uji', nama: 'Peserta 0', dapukan: 'Sekretaris', laporan: 'LAPORAN KEGIATAN BULAN INI', tanggalSesi: '2026-12-10' });
  await rpc('simpanUsulanLengkap', { id: '1765000000000', namaMusyawarah: 'Musyawarah Uji', laporan: 'Perbaikan atap', nama: 'Peserta 0', dapukan: 'Sekretaris', status: 'Disetujui', keputusan: 'Dikerjakan bulan depan', tanggalSesi: '2026-12-10', jamSesi: '19:30' });
  const us = await rpc('getDataUsulanLengkap');
  cek('usulan', us.length === 1 && us[0].keputusan === 'Dikerjakan bulan depan', us[0]);
  const hasil = await rpc('getDataHasil');
  cek('hasil musyawarah (huruf rapi)', JSON.stringify(hasil).includes('Laporan kegiatan bulan ini') && JSON.stringify(hasil).includes('Masjid Besar'), hasil);

  // Masuk lewat Portal
  h = await ambil('/exec?sso=' + encodeURIComponent(tiket('musyawarah', { u: 'pak.rt', r: 'admin' })) + '&versi=hp');
  cek('halaman masuk SSO', h.s === 200 && h.t.includes('masukSSOMusyawarah') && h.t.includes('replaceState'));
  cek('jembatan password ada di halaman', hal.includes('musySSOKunci'));
  const tA = tiket('musyawarah', { u: 'pak.rt', n: 'Pak RT', r: 'admin' });
  const sA = await rpc('masukSSOMusyawarah', tA);
  cek('SSO admin -> kunci 8 jam', sA.admin === true && /^sso:[a-f0-9]{32}$/.test(sA.kunci), sA);
  cek('kunci admin membuka Master Data', (await rpc('verifikasiPasswordMaster', sA.kunci)) === true);
  cek('kunci admin membuka password musyawarah', (await rpc('verifikasiPasswordMusyawarah', 'Musyawarah Uji', sA.kunci)) === true);
  cek('kunci admin membuka Buat Sesi', (await rpc('getDaftarSesi', sA.kunci)).list.length === 1);
  cek('kunci palsu ditolak', (await rpc('verifikasiPasswordMaster', 'sso:' + '0'.repeat(32))) === false);
  try { await rpc('getDaftarSesi', 'sso:' + '0'.repeat(32)); cek('kunci palsu ditolak di Buat Sesi', false); } catch (e) { cek('kunci palsu ditolak di Buat Sesi', /salah/.test(e.message)); }
  try { await rpc('masukSSOMusyawarah', tA); cek('tiket sekali pakai', false); } catch (e) { cek('tiket sekali pakai', /sudah dipakai/.test(e.message)); }
  const sP = await rpc('masukSSOMusyawarah', tiket('musyawarah', { u: 'x', r: 'pengguna' }));
  cek('SSO pengguna -> tanpa kunci', sP.admin === false && !sP.kunci, sP);
  try { await rpc('masukSSOMusyawarah', tiket('musyawarah', { u: 'x', r: 'admin' }, 'kunci-palsu')); cek('tiket palsu ditolak', false); } catch (e) { cek('tiket palsu ditolak', /tidak sah/.test(e.message)); }
  try { await rpc('masukSSOMusyawarah', tiket('jamaah', { u: 'x', r: 'admin' })); cek('tiket aplikasi lain ditolak', false); } catch (e) { cek('tiket aplikasi lain ditolak', /bukan untuk/.test(e.message)); }

  const r = await fetch(BASE + '/api/impor', { method: 'POST', body: '{}' });
  cek('impor mati tanpa IMPOR_KUNCI / kunci salah', r.status === 403 || r.status === 401);
  console.log(gagal ? '\n' + gagal + ' uji GAGAL' : '\nSemua uji lulus');
  process.exit(gagal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

