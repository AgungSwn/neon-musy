'use strict';
// Sinkron ketikan antar perangkat (Laporan & Pembahasan) — ringan, tanpa memuat mesin GAS.
// POST /api/langsung
//   {a:'tarik', r:ruang, s:seqTerakhir, p:perangkat, o:label}  -> {ok, d:[{k,v,p,o,s,u}], s, hadir:[label]}
//   {a:'kirim', r:ruang, p, o, d:[{k, v}]}                      -> {ok, s}
const { db } = require('../lib/db');
const { bacaBody, kirimJson } = require('../lib/http');

const teks = (v, n) => String(v == null ? '' : v).slice(0, n);

module.exports = async (req, res) => {
  if (req.method !== 'POST') return kirimJson(res, 405, { ok: false, e: 'Gunakan POST.' });
  let b;
  try { b = JSON.parse(await bacaBody(req, 3e5) || '{}'); } catch (e) { return kirimJson(res, 400, { ok: false, e: 'Permintaan tidak valid.' }); }
  const ruang = teks(b.r, 300).trim();
  const p = teks(b.p, 40), o = teks(b.o, 60);
  if (!ruang || !p) return kirimJson(res, 400, { ok: false, e: 'Ruang/perangkat kosong.' });
  try {
    const k = await db();
    if (b.a === 'kirim') {
      const daftar = (Array.isArray(b.d) ? b.d : []).slice(0, 20);
      let s = 0;
      for (const x of daftar) {
        const kunci = teks(x.k, 120);
        if (!kunci || kunci[0] === '@') continue;
        const nilai = x.v === null || x.v === undefined ? null : teks(x.v, 100000);
        const r = await k.query(
          `INSERT INTO langsung (ruang, kunci, nilai, perangkat, oleh, seq, diubah)
           VALUES ($1, $2, $3, $4, $5, nextval('seq_langsung'), now())
           ON CONFLICT (ruang, kunci) DO UPDATE SET nilai = EXCLUDED.nilai, perangkat = EXCLUDED.perangkat,
             oleh = EXCLUDED.oleh, seq = EXCLUDED.seq, diubah = now()
           RETURNING seq`, [ruang, kunci, nilai, p, o]);
        s = r.rows[0].seq;
      }
      return kirimJson(res, 200, { ok: true, s });
    }
    if (b.a === 'tarik') {
      const sejak = Math.max(0, Number(b.s) || 0);
      await k.query(
        `INSERT INTO langsung (ruang, kunci, nilai, perangkat, oleh, seq, diubah) VALUES ($1, $2, NULL, $3, $4, 0, now())
         ON CONFLICT (ruang, kunci) DO UPDATE SET oleh = EXCLUDED.oleh, diubah = now()`, [ruang, '@' + p, p, o]);
      const r = await k.query(
        `SELECT kunci AS k, nilai AS v, perangkat AS p, oleh AS o, seq AS s,
                (extract(epoch FROM now() - diubah) * 1000)::bigint AS u
         FROM langsung WHERE ruang = $1 AND seq > $2 AND diubah > now() - interval '18 hours'
         ORDER BY seq LIMIT 500`, [ruang, sejak]);
      const h = await k.query(
        `SELECT perangkat, oleh FROM langsung WHERE ruang = $1 AND kunci LIKE '@%' AND diubah > now() - interval '12 seconds'`, [ruang]);
      if (Math.random() < 0.01) await k.query(`DELETE FROM langsung WHERE diubah < now() - interval '3 days'`);
      const s = r.rows.length ? r.rows[r.rows.length - 1].s : sejak;
      return kirimJson(res, 200, { ok: true, d: r.rows, s, hadir: h.rows.map((x) => ({ p: x.perangkat, o: x.oleh })) });
    }
    return kirimJson(res, 400, { ok: false, e: 'Aksi tidak dikenal.' });
  } catch (e) {
    console.error('[langsung]', e);
    return kirimJson(res, 200, { ok: false, e: e.message || String(e) });
  }
};
