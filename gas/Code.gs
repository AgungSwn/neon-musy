function doGet(e) {
  // MASUK LEWAT PORTAL (?sso=TIKET&versi=hp|laptop) — lihat zz_vercel.gs dan SSO_Musyawarah.gs
  if (e && e.parameter && e.parameter.sso && typeof halamanSSOMusyawarah_ === 'function') return halamanSSOMusyawarah_(e);
  // Jika dibuka dari link sesi (?sesi=TOKEN), judul halaman = Nama Musyawarah | Tempat | Waktu.
  // Judul ini yang tampil sebagai label pratinjau link di WhatsApp.
  var judul = typeof judulAplikasi_ === 'function' ? judulAplikasi_() : 'Aplikasi Musyawarah Desa';
  var token = e && e.parameter && e.parameter.sesi;
  if (token) {
    try {
      var sesi = getSesiOperator(token);
      if (sesi && sesi.valid) judul = labelSesi_(sesi);
    } catch (err) {}
  }
  // Versi tampilan:
  //   ?mode=hp      -> versi HP
  //   ?mode=laptop  -> versi laptop
  //   (tanpa mode)  -> otomatis: HP dapat versi HP, laptop dapat versi laptop
  var mode = e && e.parameter && e.parameter.mode;
  var out;
  if (mode === 'hp' || mode === 'laptop') out = HtmlService.createHtmlOutput(getHalamanMusyawarah(mode));
  else out = HtmlService.createHtmlOutput(halamanPemilihVersiMusyawarah_());
  return out.setTitle(judul)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// Isi halaman: versi laptop = Index; versi HP = Index + lapisan tampilan HP (file HP.html).
function getHalamanMusyawarah(versi) {
  var html = HtmlService.createHtmlOutputFromFile('Index').getContent();
  if (versi !== 'hp') return html;
  var hp = HtmlService.createHtmlOutputFromFile('HP').getContent();
  var i = html.lastIndexOf('</body>');
  return i === -1 ? html + hp : html.slice(0, i) + hp + html.slice(i);
}

function getUrlAplikasiMusyawarah() {
  return ScriptApp.getService().getUrl();
}

// Halaman kecil yang memilih versi sesuai perangkat (pilihan terakhir diingat di perangkat itu).
function halamanPemilihVersiMusyawarah_() {
  return '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8">' +
    '<style>html,body{margin:0;height:100%;background:#f3f1ea;font-family:system-ui,-apple-system,Segoe UI,sans-serif}' +
    '.m{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#004225}' +
    '.b{width:34px;height:34px;border:4px solid #e6dcc0;border-top-color:#004225;border-radius:50%;animation:p .8s linear infinite}' +
    '@keyframes p{to{transform:rotate(360deg)}}.t{font-weight:700;letter-spacing:.3px}.e{color:#9b1c1c;max-width:300px;text-align:center}</style></head>' +
    '<body><div class="m"><div class="b"></div><div class="t">Memuat Aplikasi Musyawarah...</div></div><script>' +
    // PC/laptop SELALU versi laptop (model sidebar). Pilihan versi yang diingat hanya berlaku di HP.
    '(function(){var p=null;try{p=localStorage.getItem("versiMusyawarah");}catch(e){}' +
    'var perangkatHp=/Android|iPhone|iPod|Mobile|Opera Mini|IEMobile/i.test(navigator.userAgent)||Math.min(screen.width,screen.height)<600;' +
    'var hp=perangkatHp?(p?p==="hp":true):false;' +
    'function tulis(h){document.open();document.write(h);document.close();}' +
    'function gagal(e){document.querySelector(".m").innerHTML="<div class=\\"t\\">Gagal memuat aplikasi</div><div class=\\"e\\">"+String(e&&e.message||e)+"</div><div>Periksa koneksi, lalu muat ulang halaman.</div>";}' +
    'google.script.run.withSuccessHandler(tulis).withFailureHandler(gagal).getHalamanMusyawarah(hp?"hp":"laptop");})();' +
    '</script></body></html>';
}

// Ambil Master Data dari Sheet bernama "Master"
function getMasterData() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Master");
  if (!sheet) {
    sheet = SpreadsheetApp.getActiveSpreadsheet().insertSheet("Master");
    sheet.appendRow(["Musyawarah", "Dapukan"]);
    sheet.appendRow(["Musyawarah Desa Pleno", "Imam Desa"]);
    sheet.appendRow(["Musyawarah Khusus", "Wakil Imam Desa"]);
    sheet.appendRow(["", "KU Desa"]);
  }
  
  var data = sheet.getDataRange().getValues();
  var musyawarah = [];
  var dapukan = [];
  
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] && data[i][0].toString().trim() !== "" && !musyawarah.includes(data[i][0])) {
      musyawarah.push(data[i][0]);
    }
    if (data[i][1] && data[i][1].toString().trim() !== "" && !dapukan.includes(data[i][1])) {
      dapukan.push(data[i][1]);
    }
  }
  return { musyawarah: musyawarah, dapukan: dapukan };
}

// Tambah Master Data ke Sheet
function simpanMasterData(jenis, nilai) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Master");
  if (!sheet) {
    sheet = SpreadsheetApp.getActiveSpreadsheet().insertSheet("Master");
    sheet.appendRow(["Musyawarah", "Dapukan"]);
  }
  
  if (jenis === 'musyawarah') {
    sheet.appendRow([nilai, ""]);
  } else if (jenis === 'dapukan') {
    sheet.appendRow(["", nilai]);
  }
  return "Berhasil disimpan";
}

// Hapus Master Data dari Sheet
function hapusMasterData(jenis, nilai) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Master");
  if (!sheet) return "Sheet tidak ditemukan";
  
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (jenis === 'musyawarah' && data[i][0].toString().trim() === nilai.trim()) {
      hapusPasswordMusyawarah_(nilai);
      sheet.deleteRow(i + 1);
      return "Berhasil dihapus";
    } else if (jenis === 'dapukan' && data[i][1].toString().trim() === nilai.trim()) {
      sheet.deleteRow(i + 1);
      return "Berhasil dihapus";
    }
  }
  return "Data tidak ditemukan";
}

// Simpan Peserta ke Sheet "Peserta"
function simpanDataPeserta(peserta) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Peserta");
  if (!sheet) {
    sheet = ss.insertSheet("Peserta");
    sheet.appendRow(["Nama", "Kelompok", "Dapukan", "Musyawarah"]);
  }
  sheet.appendRow([peserta.nama, peserta.kelompok, peserta.dapukan, peserta.musyawarah]);
  return "Berhasil disimpan";
}

// Ambil Data Peserta dari Sheet "Peserta"
function getDataPeserta() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Peserta");
  if (!sheet) {
    sheet = ss.insertSheet("Peserta");
    sheet.appendRow(["Nama", "Kelompok", "Dapukan", "Musyawarah"]);
    return [];
  }
  
  var data = sheet.getDataRange().getValues();
  var pesertaList = [];
  for (var i = 1; i < data.length; i++) {
    if (data[i][0]) {
      pesertaList.push({
        nama: data[i][0],
        kelompok: data[i][1],
        dapukan: data[i][2],
        musyawarah: data[i][3]
      });
    }
  }
  return pesertaList;
}

// Hapus Peserta dari Sheet "Peserta"
function hapusDataPeserta(namaPeserta) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Peserta");
  if (!sheet) return "Sheet tidak ditemukan";
  
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0].toString().trim() === namaPeserta.trim()) {
      sheet.deleteRow(i + 1);
      return "Berhasil dihapus";
    }
  }
  return "Data tidak ditemukan";
}

// Simpan identitas per sesi: kunci Nama Musyawarah + Tanggal + Jam.
function simpanIdentitasMusyawarah(data) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Identitas");
  if (!sheet) {
    sheet = ss.insertSheet("Identitas");
    sheet.appendRow(["Nama Musyawarah", "Hari", "Tanggal", "Jam", "Tempat", "Notulis", "Pimpinan", "Pengambil Keputusan"]);
  }
  var tanggalBaru = String(data.tanggal || "").trim();
  if (!tanggalBaru) throw new Error("Tanggal musyawarah wajib diisi.");
  var rows = sheet.getDataRange().getValues();
  var updated = false;
  for (var i = 1; i < rows.length; i++) {
    var namaSama = String(rows[i][0] || "").trim().toLowerCase() === String(data.namaMusyawarah || "").trim().toLowerCase();
    var tglLama = rows[i][2] instanceof Date
      ? Utilities.formatDate(rows[i][2], ss.getSpreadsheetTimeZone(), "yyyy-MM-dd")
      : String(rows[i][2] || "").trim();
    var jamLama = rows[i][3] instanceof Date
      ? Utilities.formatDate(rows[i][3], ss.getSpreadsheetTimeZone(), "HH:mm")
      : String(rows[i][3] || "").trim().slice(0, 5);
    var jamBaru = String(data.jam || "").trim().slice(0, 5);
    if (namaSama && tglLama === tanggalBaru && jamLama === jamBaru) {
      sheet.getRange(i + 1, 1, 1, 8).setValues([[
        data.namaMusyawarah, data.hari, tanggalBaru, jamBaru, data.tempat, data.notulis, data.pimpinan, data.pengambilKeputusan
      ]]);
      updated = true;
      break;
    }
  }
  if (!updated) {
    sheet.appendRow([data.namaMusyawarah, data.hari, tanggalBaru, String(data.jam || "").trim().slice(0, 5), data.tempat, data.notulis, data.pimpinan, data.pengambilKeputusan]);
  }
  return "Identitas musyawarah tanggal " + tanggalBaru + " berhasil disimpan";
}

// Simpan Data Presensi ke Sheet "Presensi"
function simpanDataPresensi(payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Presensi");
  if (!sheet) {
    sheet = ss.insertSheet("Presensi");
    sheet.appendRow(["Nama Musyawarah", "Nama Peserta", "Kelompok", "Dapukan", "Status Kehadiran"]);
  }
  
  payload.presensiList.forEach(function(item) {
    var rows = sheet.getDataRange().getValues();
    var found = false;
    for (var i = 1; i < rows.length; i++) {
      if (rows[i][0] === payload.namaMusyawarah && rows[i][1] === item.nama) {
        sheet.getRange(i + 1, 5).setValue(item.status);
        found = true;
        break;
      }
    }
    if (!found) {
      sheet.appendRow([payload.namaMusyawarah, item.nama, item.kelompok, item.dapukan, item.status]);
    }
  });
  
  return "Presensi berhasil disimpan";
}

// Simpan Data Usulan ke Sheet "Usulan"
function simpanDataUsulan(data) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Usulan");
  if (!sheet) {
    sheet = ss.insertSheet("Usulan");
    sheet.appendRow(["Nama Musyawarah", "Nama Pengusul", "Dapukan", "Laporan / Usulan", "Waktu Simpan"]);
  }
  sheet.appendRow([
    data.namaMusyawarah, 
    data.nama, 
    data.dapukan, 
    data.laporan, 
    new Date()
  ]);
  return "Laporan/Usulan berhasil disimpan ke Google Sheet!";
}

// =====================================================================
// ======== TAMBAHAN BARU: FITUR "HASIL MUSYAWARAH" (kode lama utuh) ====
// =====================================================================

// Pembantu internal: ubah Date dari Sheet menjadi teks (Date tidak bisa dikirim ke browser)
function formatNilaiSheet_(val, pola) {
  if (val instanceof Date && !isNaN(val.getTime())) {
    // Utilities.formatDate wajib menerima pola String yang valid dan tidak kosong.
    var formatAman = (typeof pola === "string" && pola.trim()) ? pola.trim() : "yyyy-MM-dd HH:mm:ss";
    var zonaAman = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone() || "Asia/Jakarta";
    return Utilities.formatDate(val, zonaAman, formatAman);
  }
  return (val === null || val === undefined) ? "" : val.toString();
}

// Simpan Laporan dengan tanggal sesi di kolom F agar tidak tercampur antarpertemuan.
function simpanDataLaporan(data) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Laporan");
  if (!sheet) {
    sheet = ss.insertSheet("Laporan");
    sheet.appendRow(["Nama Musyawarah", "Nama Pelapor", "Dapukan", "Isi Laporan", "Waktu Simpan", "Tanggal Sesi"]);
  } else if (sheet.getLastColumn() < 6) {
    sheet.getRange(1, 6).setValue("Tanggal Sesi");
  }
  var tanggalSesi = String(data.tanggalSesi || "").trim();
  if (!tanggalSesi) throw new Error("Tanggal sesi belum diisi. Simpan identitas musyawarah terlebih dahulu.");
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    // Cegah laporan dobel: laporan yang sama persis dari orang yang sama dalam 2 menit terakhir diabaikan.
    var sama = function(a, b) { return String(a == null ? "" : a).trim() === String(b == null ? "" : b).trim(); };
    var akhir = sheet.getLastRow();
    if (akhir > 1) {
      var mulai = Math.max(2, akhir - 19);
      var terakhir = sheet.getRange(mulai, 1, akhir - mulai + 1, 6).getValues();
      var sekarang = Date.now();
      for (var i = 0; i < terakhir.length; i++) {
        var r = terakhir[i];
        var waktu = r[4] instanceof Date ? r[4].getTime() : 0;
        if (sama(r[0], data.namaMusyawarah) && sama(r[1], data.nama) && sama(r[3], data.laporan) &&
            waktu && sekarang - waktu < 120000) {
          return "Laporan ini sudah tersimpan.";
        }
      }
    }
    if (sheet.getLastColumn() < 7) sheet.getRange(1, 7).setValue("ID");
    sheet.appendRow([data.namaMusyawarah, data.nama, data.dapukan, data.laporan, new Date(), tanggalSesi, idLaporanBaru_()]);
  } finally {
    lock.releaseLock();
  }
  return "Laporan berhasil disimpan ke Google Sheet!";
}

// Simpan / perbarui Usulan + hasil pembahasannya ke Sheet "DataUsulan" (kunci: ID)
function simpanUsulanLengkap(u) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("DataUsulan");
    if (!sheet) {
      sheet = ss.insertSheet("DataUsulan");
      sheet.appendRow(["ID", "Nama Musyawarah", "Judul", "Pengusul", "Dapukan", "Status", "Uraian", "Keputusan", "Deadline", "PIC", "Aksi", "Tanggal Sesi"]);
    }
    if (sheet.getLastColumn() < 12) sheet.getRange(1, 12).setValue("Tanggal Sesi");
    if (sheet.getLastColumn() < 13) sheet.getRange(1, 13).setValue("ID Asal");
    if (sheet.getLastColumn() < 14) sheet.getRange(1, 14).setValue("Tanggal Asal");
    if (sheet.getLastColumn() < 15) sheet.getRange(1, 15).setValue("Evaluasi");
    if (sheet.getLastColumn() < 16) sheet.getRange(1, 16).setValue("Jam Sesi");
    var baris = [
      u.id, u.namaMusyawarah, u.laporan, u.nama, u.dapukan,
      u.status || "", u.uraian || "", u.keputusan || "", u.deadline || "", u.pic || "", u.aksi || "Belum",
      String(u.tanggalSesi || ""), String(u.asalId || ""), String(u.tanggalAsal || ""), String(u.evaluasi || ""), String(u.jamSesi || "")
    ];
    var rows = sheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(u.id)) {
        sheet.getRange(i + 1, 1, 1, baris.length).setValues([baris]);
        return "Usulan diperbarui";
      }
    }
    sheet.appendRow(baris);
    return "Usulan disimpan";
  } finally {
    lock.releaseLock();
  }
}

// Hapus Usulan dari Sheet "DataUsulan"
function hapusUsulanLengkap(id) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("DataUsulan");
    if (!sheet) return "Sheet tidak ditemukan";
    var rows = sheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(id)) {
        sheet.deleteRow(i + 1);
        return "Berhasil dihapus";
      }
    }
    return "Data tidak ditemukan";
  } finally {
    lock.releaseLock();
  }
}

// Ubah pilihan Aksi (Terbahas / Belum / Agenda) pada Sheet "DataUsulan"
function updateAksiUsulan(id, aksi) {
  if (["Terbahas", "Belum", "Agenda"].indexOf(aksi) === -1) return "Aksi tidak valid";
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("DataUsulan");
    if (!sheet) return "Sheet tidak ditemukan";
    var rows = sheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(id)) {
        sheet.getRange(i + 1, 11).setValue(aksi);
        return "Aksi disimpan";
      }
    }
    return "Data tidak ditemukan";
  } finally {
    lock.releaseLock();
  }
}


// Ubah pilihan Status (Terbahas / Belum / Agenda) pada kolom F sheet DataUsulan.
function updateStatusUsulan(id, status) {
  var allowed = ["Terbahas", "Belum", "Agenda"];
  if (allowed.indexOf(status) === -1) throw new Error("Status tidak valid");
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("DataUsulan");
    if (!sheet) throw new Error("Sheet DataUsulan tidak ditemukan");
    var rows = sheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(id)) {
        sheet.getRange(i + 1, 6).setValue(status);
        return "Status disimpan";
      }
    }
    throw new Error("Data usulan tidak ditemukan");
  } finally {
    lock.releaseLock();
  }
}

// Salin hanya usulan yang dipilih sebagai Agenda ke sesi baru.
// Data asal tidak dihapus; salinan baru terhubung melalui kolom ID Asal.
function buatAgendaLanjutanUntukSesi(namaMusyawarah, tanggalTarget, jamTarget) {
  namaMusyawarah = String(namaMusyawarah || "").trim();
  tanggalTarget = String(tanggalTarget || "").trim();
  jamTarget = String(jamTarget || "").trim().slice(0, 5);
  if (!namaMusyawarah || !tanggalTarget) return { jumlah: 0, pesan: "Nama dan tanggal sesi wajib diisi." };
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName("DataUsulan");
    if (!sh || sh.getLastRow() < 2) return { jumlah: 0, pesan: "Tidak ada agenda lanjutan." };
    if (sh.getLastColumn() < 14) {
      sh.getRange(1, 13).setValue("ID Asal");
      sh.getRange(1, 14).setValue("Tanggal Asal");
    }
    var rows = sh.getDataRange().getValues();
    var sudahAda = {};
    for (var i = 1; i < rows.length; i++) {
      var rootId = String(rows[i][12] || rows[i][0] || "");
      var tgl = rows[i][11] instanceof Date
        ? Utilities.formatDate(rows[i][11], ss.getSpreadsheetTimeZone(), "yyyy-MM-dd")
        : String(rows[i][11] || "").trim();
      var jam = String(rows[i][15] || "").trim().slice(0, 5);
      if (!jam && /^\d{13}$/.test(String(rows[i][0] || ""))) jam = Utilities.formatDate(new Date(Number(rows[i][0])), ss.getSpreadsheetTimeZone(), "HH") + ":00";
      if (rootId && tgl) sudahAda[rootId + "|" + tgl + "|" + jam] = true;
    }
    var tambahan = [];
    for (var j = 1; j < rows.length; j++) {
      var nama = String(rows[j][1] || "").trim();
      var status = String(rows[j][5] || "").trim();
      var tanggalAsal = rows[j][11] instanceof Date
        ? Utilities.formatDate(rows[j][11], ss.getSpreadsheetTimeZone(), "yyyy-MM-dd")
        : String(rows[j][11] || "").trim();
      var jamAsal = String(rows[j][15] || "").trim().slice(0, 5);
      if (!jamAsal && /^\d{13}$/.test(String(rows[j][0] || ""))) jamAsal = Utilities.formatDate(new Date(Number(rows[j][0])), ss.getSpreadsheetTimeZone(), "HH") + ":00";
      var urutAsal = tanggalAsal + "T" + (jamAsal || "00:00");
      var urutTarget = tanggalTarget + "T" + (jamTarget || "23:59");
      if (nama.toLowerCase() !== namaMusyawarah.toLowerCase() || status !== "Agenda" || !tanggalAsal || urutAsal >= urutTarget) continue;
      var root = String(rows[j][12] || rows[j][0] || "");
      if (sudahAda[root + "|" + tanggalTarget + "|" + jamTarget]) continue;
      tambahan.push([
        Date.now() + j, namaMusyawarah, rows[j][2], rows[j][3], rows[j][4],
        "Belum Dibahas", "", "", "", "", "Belum", tanggalTarget, root, tanggalAsal, "", jamTarget
      ]);
      sudahAda[root + "|" + tanggalTarget + "|" + jamTarget] = true;
    }
    if (tambahan.length) sh.getRange(sh.getLastRow() + 1, 1, tambahan.length, 16).setValues(tambahan);
    return { jumlah: tambahan.length, pesan: tambahan.length + " agenda lanjutan dimasukkan ke sesi " + tanggalTarget + "." };
  } finally {
    lock.releaseLock();
  }
}

// Simpan evaluasi tindak lanjut pada kolom O.
function updateEvaluasiUsulan(id, evaluasi) {
  var allowed = ["Selesai", "Proses", "Belum"];
  if (allowed.indexOf(evaluasi) === -1) throw new Error("Evaluasi tidak valid");
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("DataUsulan");
  if (!sh) throw new Error("Sheet DataUsulan tidak ditemukan");
  if (sh.getLastColumn() < 15) sh.getRange(1, 15).setValue("Evaluasi");
  var rows = sh.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(id)) { sh.getRange(i + 1, 15).setValue(evaluasi); return "Evaluasi disimpan"; }
  }
  throw new Error("Usulan tidak ditemukan");
}

// Salin satu usulan lama ke sesi aktif; sumber tetap menjadi riwayat. Baris baru ditempatkan paling atas.
function salinUsulanReviewKeSesi(id, tanggalTarget, jamTarget) {
  tanggalTarget = String(tanggalTarget || "").trim().slice(0, 10);
  jamTarget = String(jamTarget || "").trim().slice(0, 5);
  if (!tanggalTarget) throw new Error("Tanggal sesi sekarang belum diisi");
  if (!jamTarget) throw new Error("Jam sesi sekarang belum diisi");
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName("DataUsulan");
    if (!sh) throw new Error("Sheet DataUsulan tidak ditemukan");
    if (sh.getLastColumn() < 15) sh.getRange(1, 15).setValue("Evaluasi");
    if (sh.getLastColumn() < 16) sh.getRange(1, 16).setValue("Jam Sesi");
    if (sh.getLastColumn() < 14) sh.getRange(1, 14).setValue("Tanggal Asal");

    var rows = sh.getDataRange().getValues();
    var sumberIndex = -1;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(id)) { sumberIndex = i; break; }
    }
    if (sumberIndex < 0) throw new Error("Usulan lama tidak ditemukan");
    var sumber = rows[sumberIndex];
    var nama = String(sumber[1] || "").trim();
    var tz = ss.getSpreadsheetTimeZone();
    function tanggalRow(row) {
      var v = row[11];
      if (v instanceof Date) return Utilities.formatDate(v, tz, "yyyy-MM-dd");
      return String(v || "").trim().slice(0, 10);
    }
    function jamRow(row) {
      var rawJam = row[15];
      if (rawJam instanceof Date) return Utilities.formatDate(rawJam, tz, "HH:mm");
      var v = String(rawJam || "").trim().slice(0, 5);
      if (!v && /^\d{13}$/.test(String(row[0] || ""))) {
        var d = new Date(Number(row[0]));
        v = Utilities.formatDate(d, tz, "HH") + ":00";
      }
      return v;
    }
    var tglSumber = tanggalRow(sumber);
    var jamSumber = jamRow(sumber);
    var waktuSumber = tglSumber + "T" + (jamSumber || "00:00");
    var waktuTarget = tanggalTarget + "T" + jamTarget;
    if (tglSumber && waktuSumber >= waktuTarget) throw new Error("Usulan bukan berasal dari sesi sebelumnya");

    // Telusuri rantai salinan sampai ID sumber paling awal.
    var root = String(sumber[12] || sumber[0]);
    // Idempotensi: jika agenda otomatis atau salinan Review sudah ada di sesi tujuan,
    // jangan buat baris kedua. Cek ID Asal langsung maupun root lineage.
    for (var j = 1; j < rows.length; j++) {
      if (j === sumberIndex) continue;
      var row = rows[j];
      if (String(row[1] || "").trim().toLowerCase() !== nama.toLowerCase()) continue;
      if (tanggalRow(row) !== tanggalTarget || jamRow(row) !== jamTarget) continue;
      var rowId = String(row[0] || "");
      var rowAsal = String(row[12] || "");
      var rowRoot = rowAsal || rowId;
      if (rowAsal === String(sumber[0]) || rowRoot === root || rowId === root) {
        sh.getRange(sumberIndex + 1, 15).setValue("Bahas");
        return {jumlah: 0, sudahAda: true, pesan: "Usulan ini sudah ada di sesi sekarang. Tidak dibuat salinan lagi."};
      }
    }

    var newId = Date.now();
    var rowBaru = [newId, sumber[1], sumber[2], sumber[3], sumber[4], "Belum Dibahas", "", "", "", "", "Belum", tanggalTarget, root, tglSumber, "", jamTarget];
    sh.getRange(sumberIndex + 1, 15).setValue("Bahas");
    sh.insertRowAfter(1);
    sh.getRange(2, 1, 1, 16).setValues([rowBaru]);
    return {jumlah: 1, pesan: "Usulan berhasil dimasukkan satu kali sebagai usulan pertama pada sesi ini."};
  } finally {
    lock.releaseLock();
  }
}

// Ambil seluruh Usulan dari Sheet "DataUsulan"
function getDataUsulanLengkap() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("DataUsulan");
  if (!sheet) return [];
  var data = sheet.getDataRange().getValues();
  var hasil = [];
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === "" || data[i][0] === null) continue;
    hasil.push({
      id: Number(data[i][0]),
      namaMusyawarah: formatNilaiSheet_(data[i][1], ""),
      laporan: formatNilaiSheet_(data[i][2], ""),
      nama: formatNilaiSheet_(data[i][3], ""),
      dapukan: formatNilaiSheet_(data[i][4], ""),
      status: formatNilaiSheet_(data[i][5], ""),
      uraian: formatNilaiSheet_(data[i][6], ""),
      keputusan: formatNilaiSheet_(data[i][7], ""),
      deadline: formatNilaiSheet_(data[i][8], "yyyy-MM-dd"),
      pic: formatNilaiSheet_(data[i][9], ""),
      aksi: formatNilaiSheet_(data[i][10], "") || "Belum",
      tanggalSesi: data[i].length >= 12 && data[i][11]
        ? (data[i][11] instanceof Date ? Utilities.formatDate(data[i][11], SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), "yyyy-MM-dd") : String(data[i][11]).trim())
        : "",
      asalId: data[i].length >= 13 ? formatNilaiSheet_(data[i][12], "") : "",
      tanggalAsal: data[i].length >= 14 ? formatNilaiSheet_(data[i][13], "") : "",
      evaluasi: data[i].length >= 15 ? formatNilaiSheet_(data[i][14], "") : "",
      // Ambil Jam Sesi hanya jika memang tersimpan pada kolom P.
      // Untuk data lama tanpa jam, pengelompokan dilakukan dari timestamp ID di browser.
      jamSesi: data[i].length >= 16 && data[i][15]
        ? formatNilaiSheet_(data[i][15], "HH:mm")
        : ""
    });
  }
  return hasil;
}

// Data untuk halaman "Hasil Musyawarah": identitas + laporan + usulan
function getDataHasil() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var tz = ss.getSpreadsheetTimeZone();
  var hasil = { identitas: [], laporan: [], usulan: [], presensi: [] };
  var normNama_ = function(v) {
    return String(v == null ? "" : v).replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
  };
  var normTanggal_ = function(v) {
    if (v instanceof Date && !isNaN(v.getTime())) return Utilities.formatDate(v, tz, "yyyy-MM-dd");
    var s = String(v == null ? "" : v).trim();
    if (!s) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    var m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
    if (m) return m[3] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[1]).slice(-2);
    return s;
  };

  // Identitas setiap sesi.
  var sIdent = ss.getSheetByName("Identitas");
  if (sIdent && sIdent.getLastRow() > 1) {
    var d1 = sIdent.getDataRange().getValues();
    for (var i = 1; i < d1.length; i++) {
      if (!d1[i][0]) continue;
      hasil.identitas.push({
        row: i + 1,
        namaMusyawarah: String(d1[i][0] || "").trim(),
        hari: d1[i][1] instanceof Date ? Utilities.formatDate(d1[i][1], tz, "EEEE") : String(d1[i][1] || ""),
        tanggal: normTanggal_(d1[i][2]),
        jam: d1[i][3] instanceof Date ? Utilities.formatDate(d1[i][3], tz, "HH:mm") : String(d1[i][3] || ""),
        tempat: String(d1[i][4] || ""),
        notulis: String(d1[i][5] || ""),
        pimpinan: String(d1[i][6] || ""),
        pengambilKeputusan: String(d1[i][7] || "")
      });
    }
  }

  // Laporan format baru: kolom F menyimpan tanggal sesi.
  var kunciLaporan = {};
  var sLap = ss.getSheetByName("Laporan");
  if (sLap && sLap.getLastRow() > 1) {
    var d2 = sLap.getDataRange().getValues();
    for (var j = 1; j < d2.length; j++) {
      if (!d2[j][0]) continue;
      var tanggalLap = d2[j].length >= 6 && d2[j][5] ? normTanggal_(d2[j][5]) : "";
      // Kompatibilitas data lama: jika tanggal sesi kosong, gunakan tanggal waktu simpan.
      if (!tanggalLap && d2[j][4]) tanggalLap = normTanggal_(d2[j][4]);
      var itemLap = {
        row: j + 1,
        id: d2[j].length >= 7 && d2[j][6] ? String(d2[j][6]) : "",
        namaMusyawarah: String(d2[j][0] || "").trim(),
        nama: String(d2[j][1] || ""),
        dapukan: String(d2[j][2] || ""),
        laporan: String(d2[j][3] || ""),
        tanggalSesi: tanggalLap
      };
      hasil.laporan.push(itemLap);
      kunciLaporan[normNama_(itemLap.namaMusyawarah) + "|" + normNama_(itemLap.nama) + "|" + normNama_(itemLap.laporan) + "|" + itemLap.tanggalSesi] = true;
    }
  }

  // Kompatibilitas: data laporan/usulan versi lama tersimpan di sheet "Usulan".
  // Jangan duplikasi jika konten yang sama sudah ada di sheet "Laporan".
  var sUsulanLama = ss.getSheetByName("Usulan");
  if (sUsulanLama && sUsulanLama.getLastRow() > 1) {
    var d3 = sUsulanLama.getDataRange().getValues();
    for (var k = 1; k < d3.length; k++) {
      if (!d3[k][0]) continue;
      var tglLama = d3[k][4] ? normTanggal_(d3[k][4]) : "";
      var itemLama = {
        row: k + 1,
        namaMusyawarah: String(d3[k][0] || "").trim(),
        nama: String(d3[k][1] || ""),
        dapukan: String(d3[k][2] || ""),
        laporan: String(d3[k][3] || ""),
        tanggalSesi: tglLama
      };
      var keyLama = normNama_(itemLama.namaMusyawarah) + "|" + normNama_(itemLama.nama) + "|" + normNama_(itemLama.laporan) + "|" + itemLama.tanggalSesi;
      if (!kunciLaporan[keyLama]) {
        hasil.laporan.push(itemLama);
        kunciLaporan[keyLama] = true;
      }
    }
  }

  hasil.usulan = getDataUsulanLengkap();

  // Data peserta hadir untuk ditampilkan pada lembar Hasil Musyawarah.
  // Sheet Presensi menyimpan status per nama musyawarah, peserta, dan tanggal sesi.
  var sPresensi = ss.getSheetByName("Presensi");
  if (sPresensi && sPresensi.getLastRow() > 1) {
    var dPresensi = sPresensi.getDataRange().getValues();
    for (var p = 1; p < dPresensi.length; p++) {
      if (!dPresensi[p][0] || !dPresensi[p][1]) continue;
      hasil.presensi.push({
        namaMusyawarah: String(dPresensi[p][0] || "").trim(),
        nama: String(dPresensi[p][1] || "").trim(),
        kelompok: String(dPresensi[p][2] || "").trim(),
        dapukan: String(dPresensi[p][3] || "").trim(),
        status: String(dPresensi[p][4] || "").trim(),
        tanggalSesi: normTanggal_(dPresensi[p][5])
      });
    }
  }

  return hasil;
}

// ===== EDIT DATA LANGSUNG DARI HALAMAN HASIL MUSYAWARAH =====
// Semua edit bekerja pada SATU sesi (nama musyawarah + tanggal), tidak menyentuh sesi lain.

function idLaporanBaru_() {
  return String(new Date().getTime()) + String(Math.floor(Math.random() * 900) + 100);
}
function teksSel_(v, pola) {
  if (v instanceof Date && !isNaN(v.getTime())) {
    return Utilities.formatDate(v, SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone() || "Asia/Jakarta", pola);
  }
  return String(v == null ? "" : v).trim();
}
function samaTeks_(a, b) {
  return String(a == null ? "" : a).replace(/\s+/g, " ").trim().toLowerCase() ===
         String(b == null ? "" : b).replace(/\s+/g, " ").trim().toLowerCase();
}

// Cari baris identitas sesi: pakai nomor baris bila isinya cocok, kalau tidak cari ulang.
function cariBarisIdentitasEdit_(rows, data) {
  var cocok = function(i) {
    return rows[i] && samaTeks_(rows[i][0], data.namaMusyawarahLama) &&
      (!data.tanggalLama || tanggalPresensi_(rows[i][2]) === String(data.tanggalLama).trim()) &&
      (!data.jamLama || teksSel_(rows[i][3], "HH:mm").slice(0, 5) === String(data.jamLama).trim().slice(0, 5));
  };
  var r = Number(data.row) - 1;
  if (r >= 1 && cocok(r)) return r;
  if (!data.tanggalLama) return -1; // tanpa tanggal lama tidak boleh menebak sesi
  for (var i = 1; i < rows.length; i++) if (cocok(i)) return i;
  return -1;
}

function editIdentitasHasil(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName('Identitas');
    if (!sheet) throw new Error('Sheet Identitas tidak ditemukan');
    var rows = sheet.getDataRange().getValues();
    var i = cariBarisIdentitasEdit_(rows, data);
    if (i < 0) throw new Error('Data identitas sesi ini tidak ditemukan. Muat ulang data lalu coba lagi.');

    var namaLama = String(rows[i][0]).trim();
    var tglLama = tanggalPresensi_(rows[i][2]);
    var jamLama = teksSel_(rows[i][3], "HH:mm").slice(0, 5);
    var namaBaru = String(data.namaMusyawarah || "").trim();
    var tglBaru = String(data.tanggal || "").trim();
    var jamBaru = String(data.jam || "").trim().slice(0, 5);
    if (!namaBaru) throw new Error('Nama Musyawarah tidak boleh kosong.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tglBaru)) throw new Error('Tanggal wajib diisi.');

    sheet.getRange(i + 1, 1, 1, 8).setValues([[
      namaBaru, data.hari, tglBaru, jamBaru, data.tempat, data.notulis, data.pimpinan, data.pengambilKeputusan
    ]]);

    // Nama/tanggal/jam berubah: pindahkan laporan, usulan, dan presensi MILIK SESI INI saja.
    var pindah = 0;
    if (!samaTeks_(namaLama, namaBaru) || tglLama !== tglBaru || jamLama !== jamBaru) {
      // [sheet, kolom nama, kolom tanggal, kolom jam (0 = tidak ada)]
      [['Laporan', 1, 6, 0], ['DataUsulan', 2, 12, 16], ['Presensi', 1, 6, 0]].forEach(function(cfg) {
        var sh = ss.getSheetByName(cfg[0]);
        if (!sh || sh.getLastRow() < 2) return;
        var lebar = Math.max(sh.getLastColumn(), cfg[2], cfg[3]);
        var v = sh.getRange(2, 1, sh.getLastRow() - 1, lebar).getValues();
        for (var k = 0; k < v.length; k++) {
          if (!samaTeks_(v[k][cfg[1] - 1], namaLama)) continue;
          if (tanggalPresensi_(v[k][cfg[2] - 1]) !== tglLama) continue;
          sh.getRange(k + 2, cfg[1]).setValue(namaBaru);
          sh.getRange(k + 2, cfg[2]).setValue(tglBaru);
          if (cfg[3] && jamLama !== jamBaru && teksSel_(v[k][cfg[3] - 1], "HH:mm").slice(0, 5) === jamLama) {
            sh.getRange(k + 2, cfg[3]).setValue(jamBaru);
          }
          pindah++;
        }
      });
    }
    return 'Identitas berhasil diperbarui' + (pindah ? ' (' + pindah + ' data sesi ini ikut disesuaikan)' : '');
  } finally {
    lock.releaseLock();
  }
}

// Cari baris laporan: utamakan ID; data lama tanpa ID dicocokkan lewat nomor baris + isi lama.
function cariBarisLaporan_(sheet, data) {
  var rows = sheet.getDataRange().getValues();
  if (data.id) {
    for (var i = 1; i < rows.length; i++) if (String(rows[i][6] || "") === String(data.id)) return i + 1;
  }
  var r = Number(data.row);
  if (r >= 2 && r <= rows.length && samaTeks_(rows[r - 1][1], data.namaLama) && samaTeks_(rows[r - 1][3], data.laporanLama)) return r;
  for (var j = 1; j < rows.length; j++) {
    if (samaTeks_(rows[j][0], data.namaMusyawarahLama || data.namaMusyawarah) && samaTeks_(rows[j][1], data.namaLama) && samaTeks_(rows[j][3], data.laporanLama)) return j + 1;
  }
  return -1;
}

function editLaporanHasil(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Laporan');
    if (!sheet) throw new Error('Sheet Laporan tidak ditemukan');
    var row = cariBarisLaporan_(sheet, data);
    if (row < 0) throw new Error('Laporan tidak ditemukan (mungkin sudah diubah/dihapus). Muat ulang data.');
    sheet.getRange(row, 1, 1, 4).setValues([[data.namaMusyawarah, data.nama, data.dapukan, data.laporan]]);
    var tgl = String(data.tanggalSesi || "").trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(tgl)) sheet.getRange(row, 6).setValue(tgl);
    if (sheet.getLastColumn() < 7) sheet.getRange(1, 7).setValue("ID");
    if (!String(sheet.getRange(row, 7).getValue() || "")) sheet.getRange(row, 7).setValue(idLaporanBaru_());
    return 'Laporan berhasil diperbarui';
  } finally {
    lock.releaseLock();
  }
}

// Hapus satu sesi musyawarah utuh: identitas + laporan, usulan, dan presensi sesi itu (nama + tanggal sama).
function hapusSesiMusyawarah(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName('Identitas');
    if (!sheet) throw new Error('Sheet Identitas tidak ditemukan');
    var rows = sheet.getDataRange().getValues();
    var i = cariBarisIdentitasEdit_(rows, data);
    if (i < 0) throw new Error('Sesi tidak ditemukan (mungkin sudah dihapus). Muat ulang data.');
    var nama = String(rows[i][0]).trim();
    var tgl = tanggalPresensi_(rows[i][2]);
    var jam = teksSel_(rows[i][3], "HH:mm").slice(0, 5);
    // Ada sesi lain dengan nama & tanggal sama (jam beda)? Laporan/presensi tidak bisa dipisah per jam.
    var kembar = 0;
    for (var r = 1; r < rows.length; r++) {
      if (r !== i && samaTeks_(rows[r][0], nama) && tanggalPresensi_(rows[r][2]) === tgl) kembar++;
    }
    var terhapus = { Laporan: 0, DataUsulan: 0, Presensi: 0 };
    if (tgl) {
      [['Laporan', 1, 6, 0], ['DataUsulan', 2, 12, 16], ['Presensi', 1, 6, 0]].forEach(function(cfg) {
        if (kembar && !cfg[3]) return;
        var sh = ss.getSheetByName(cfg[0]);
        if (!sh || sh.getLastRow() < 2) return;
        var lebar = Math.max(sh.getLastColumn(), cfg[2], cfg[3]);
        var v = sh.getRange(2, 1, sh.getLastRow() - 1, lebar).getValues();
        for (var k = v.length - 1; k >= 0; k--) {
          if (!samaTeks_(v[k][cfg[1] - 1], nama)) continue;
          if (tanggalPresensi_(v[k][cfg[2] - 1]) !== tgl) continue;
          if (kembar && teksSel_(v[k][cfg[3] - 1], "HH:mm").slice(0, 5) !== jam) continue;
          sh.deleteRow(k + 2);
          terhapus[cfg[0]]++;
        }
      });
    }
    sheet.deleteRow(i + 1);
    var pesan = 'Sesi "' + nama + '" ' + (tgl || '') + ' dihapus: ' + terhapus.Laporan + ' laporan, ' +
      terhapus.DataUsulan + ' usulan, ' + terhapus.Presensi + ' presensi.';
    if (kembar) pesan += ' Ada sesi lain bernama sama di tanggal yang sama, jadi laporan & presensi tanggal itu dibiarkan.';
    return pesan;
  } finally {
    lock.releaseLock();
  }
}

function hapusLaporanHasil(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Laporan');
    if (!sheet) throw new Error('Sheet Laporan tidak ditemukan');
    var row = cariBarisLaporan_(sheet, data);
    if (row < 0) throw new Error('Laporan tidak ditemukan (mungkin sudah dihapus). Muat ulang data.');
    sheet.deleteRow(row);
    return 'Laporan dihapus';
  } finally {
    lock.releaseLock();
  }
}

function editUsulanHasil(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('DataUsulan');
    if (!sheet) throw new Error('Sheet DataUsulan tidak ditemukan');
    var rows = sheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(data.id)) {
        sheet.getRange(i + 1, 2, 1, 10).setValues([[
          data.namaMusyawarah, data.laporan, data.nama, data.dapukan,
          data.status || '', data.uraian || '', data.keputusan || '',
          data.deadline || '', data.pic || '', data.aksi || 'Belum'
        ]]);
        var tgl = String(data.tanggalSesi || "").trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(tgl)) sheet.getRange(i + 1, 12).setValue(tgl);
        return 'Hasil/usulan berhasil diperbarui';
      }
    }
    throw new Error('Data usulan tidak ditemukan');
  } finally {
    lock.releaseLock();
  }
}

// =====================================================================
// ======== TAMBAHAN BARU: PRESENSI TERSIMPAN (kode lama utuh) =========
// =====================================================================

// Tanggal sesi presensi sebagai teks yyyy-MM-dd (kosong untuk data lama tanpa tanggal).
function tanggalPresensi_(v) {
  if (v instanceof Date && !isNaN(v.getTime())) {
    return Utilities.formatDate(v, SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone() || "Asia/Jakarta", "yyyy-MM-dd");
  }
  var s = String(v == null ? "" : v).trim();
  var m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (m) return m[3] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[1]).slice(-2);
  return s.slice(0, 10);
}

// Ambil seluruh data presensi dari Sheet "Presensi" (satu baris = satu peserta pada satu sesi)
function getDataPresensi() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Presensi");
  if (!sheet) return [];
  var data = sheet.getDataRange().getValues();
  var hasil = [];
  for (var i = 1; i < data.length; i++) {
    if (!data[i][0]) continue;
    hasil.push({
      namaMusyawarah: String(data[i][0] == null ? "" : data[i][0]),
      nama: String(data[i][1] == null ? "" : data[i][1]),
      kelompok: String(data[i][2] == null ? "" : data[i][2]),
      dapukan: String(data[i][3] == null ? "" : data[i][3]),
      status: String(data[i][4] == null ? "" : data[i][4]),
      tanggalSesi: tanggalPresensi_(data[i][5])
    });
  }
  return hasil;
}

// Simpan presensi satu sesi sekaligus. Kunci: Nama Musyawarah + Nama Peserta + Tanggal Sesi,
// jadi presensi rapat baru TIDAK menimpa presensi rapat sebelumnya.
function simpanPresensiCepat(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("Presensi");
    if (!sheet) {
      sheet = ss.insertSheet("Presensi");
      sheet.appendRow(["Nama Musyawarah", "Nama Peserta", "Kelompok", "Jabatan", "Status Kehadiran", "Tanggal Sesi"]);
    }
    var tz = ss.getSpreadsheetTimeZone() || "Asia/Jakarta";
    var tanggal = tanggalPresensi_(payload.tanggalSesi);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) tanggal = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd");
    var norm = function(x) { return String(x === null || x === undefined ? "" : x).trim().toLowerCase(); };
    var rows = sheet.getDataRange().getValues();
    var indeks = {};
    for (var i = 1; i < rows.length; i++) {
      var tglBaris = tanggalPresensi_(rows[i][5]);
      if (!tglBaris) continue; // data lama tanpa tanggal tidak ditimpa
      indeks[norm(rows[i][0]) + "||" + norm(rows[i][1]) + "||" + tglBaris] = i;
    }
    var barisBaru = [];
    payload.presensiList.forEach(function(item) {
      var kunci = norm(payload.namaMusyawarah) + "||" + norm(item.nama) + "||" + tanggal;
      if (indeks[kunci] === -1) return; // nama ganda dalam satu kiriman
      if (indeks[kunci] !== undefined) {
        var r = indeks[kunci] + 1;
        sheet.getRange(r, 3, 1, 3).setValues([[item.kelompok, item.dapukan, item.status]]);
      } else {
        barisBaru.push([payload.namaMusyawarah, item.nama, item.kelompok, item.dapukan, item.status, tanggal]);
        indeks[kunci] = -1;
      }
    });
    if (barisBaru.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, barisBaru.length, 6).setValues(barisBaru);
    }
    return "Presensi tanggal " + tanggal + " berhasil disimpan";
  } finally {
    lock.releaseLock();
  }
}


// Mengubah satu nilai Master Data tanpa menghapus baris lain pada sheet Master.
function editMasterData(jenis, nilaiLama, nilaiBaru) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Master");
  if (!sheet) throw new Error("Sheet Master tidak ditemukan");
  nilaiLama = String(nilaiLama == null ? "" : nilaiLama).trim();
  nilaiBaru = String(nilaiBaru == null ? "" : nilaiBaru).trim();
  if (!nilaiBaru) throw new Error("Nama baru tidak boleh kosong");
  var kolom = jenis === "musyawarah" ? 1 : (jenis === "dapukan" ? 2 : 0);
  if (!kolom) throw new Error("Jenis Master Data tidak dikenal");
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) throw new Error("Data Master tidak ditemukan");
  var values = sheet.getRange(2, kolom, lastRow - 1, 1).getDisplayValues();
  var rowLama = -1;
  for (var i = 0; i < values.length; i++) {
    var v = String(values[i][0] == null ? "" : values[i][0]).trim();
    if (v.toLowerCase() === nilaiBaru.toLowerCase() && v !== nilaiLama) {
      throw new Error("Nama tersebut sudah ada di Master Data");
    }
    if (v === nilaiLama && rowLama === -1) rowLama = i + 2;
  }
  if (rowLama === -1) throw new Error("Data lama tidak ditemukan: " + nilaiLama);
  sheet.getRange(rowLama, kolom).setValue(nilaiBaru);
  if (jenis === 'musyawarah') {
    var ps = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('PasswordMusyawarah');
    if (ps && ps.getLastRow() >= 2) {
      var pvals = ps.getRange(2, 1, ps.getLastRow() - 1, 1).getDisplayValues();
      for (var p = 0; p < pvals.length; p++) if (String(pvals[p][0]).trim() === String(nilaiLama).trim()) ps.getRange(p + 2, 1).setValue(nilaiBaru);
    }
  }
  return "Berhasil diubah";
}


// ===== PENGATURAN PASSWORD MASTER DATA (disimpan di Google Sheets) =====
// Sheet khusus: PengaturanPasswordMaster, sel B1 menyimpan password saat ini.
function ambilSheetPasswordMaster_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('PengaturanPasswordMaster');
  if (!sheet) {
    sheet = ss.insertSheet('PengaturanPasswordMaster');
    sheet.getRange('A1:B1').setValues([['Password Master Data', '313354']]);
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 220);
    sheet.setColumnWidth(2, 180);
  } else if (!String(sheet.getRange('B1').getDisplayValue() || '').trim()) {
    sheet.getRange('A1').setValue('Password Master Data');
    sheet.getRange('B1').setValue('313354');
  }
  return sheet;
}

function verifikasiPasswordMaster(password) {
  var sheet = ambilSheetPasswordMaster_();
  var tersimpan = String(sheet.getRange('B1').getDisplayValue() || '');
  return String(password == null ? '' : password) === tersimpan;
}

function ubahPasswordMasterDiSheet(passwordLama, passwordBaru) {
  var baru = String(passwordBaru == null ? '' : passwordBaru);
  if (!baru.trim()) throw new Error('Password baru tidak boleh kosong.');
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = ambilSheetPasswordMaster_();
    var lama = String(passwordLama == null ? '' : passwordLama);
    var tersimpan = String(sheet.getRange('B1').getDisplayValue() || '');
    if (lama !== tersimpan) throw new Error('Password saat ini salah.');
    sheet.getRange('A1').setValue('Password Master Data');
    sheet.getRange('B1').setNumberFormat('@');
    sheet.getRange('B1').setValue(baru);
    return 'Password Master Data berhasil disimpan di Google Sheets.';
  } finally {
    lock.releaseLock();
  }
}


// ===== PASSWORD PER NAMA MASTER MUSYAWARAH =====
function ambilSheetPasswordMusyawarah_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('PasswordMusyawarah');
  if (!sh) {
    sh = ss.insertSheet('PasswordMusyawarah');
    sh.getRange(1, 1, 1, 2).setValues([['Nama Musyawarah', 'Password']]);
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 280);
    sh.setColumnWidth(2, 180);
  }
  return sh;
}

function simpanPasswordMusyawarah(nama, passwordBaru) {
  nama = String(nama || '').trim();
  passwordBaru = String(passwordBaru == null ? '' : passwordBaru);
  if (!nama) throw new Error('Nama musyawarah wajib diisi.');
  if (!passwordBaru.trim()) throw new Error('Password tidak boleh kosong.');
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var sh = ambilSheetPasswordMusyawarah_();
    var last = sh.getLastRow();
    if (last >= 2) {
      var vals = sh.getRange(2, 1, last - 1, 2).getDisplayValues();
      for (var i = 0; i < vals.length; i++) {
        if (String(vals[i][0]).trim() === nama) {
          sh.getRange(i + 2, 2).setValue("'" + passwordBaru);
          return 'Password untuk ' + nama + ' berhasil disimpan.';
        }
      }
    }
    var barisBaru = Math.max(sh.getLastRow() + 1, 2);
    sh.getRange(barisBaru, 1).setValue(nama);
    sh.getRange(barisBaru, 2).setValue("'" + passwordBaru);
    return 'Password untuk ' + nama + ' berhasil disimpan.';
  } finally { lock.releaseLock(); }
}

function verifikasiPasswordMusyawarah(nama, password) {
  nama = String(nama || '').trim();
  password = String(password == null ? '' : password);
  var sh = ambilSheetPasswordMusyawarah_();
  var last = sh.getLastRow();
  if (last < 2) return false;
  var vals = sh.getRange(2, 1, last - 1, 2).getDisplayValues();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0]).trim() === nama) return String(vals[i][1]) === password;
  }
  // Belum ada password untuk nama ini: akses ditolak sampai password diatur.
  return false;
}

function hapusPasswordMusyawarah_(nama) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('PasswordMusyawarah');
  if (!sh || sh.getLastRow() < 2) return;
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues();
  for (var i = vals.length - 1; i >= 0; i--) if (String(vals[i][0]).trim() === String(nama).trim()) sh.deleteRow(i + 2);
}


// =====================================================================
// ===== SESI MUSYAWARAH DIBUAT ADMIN + LINK UNTUK OPERATOR ============
// =====================================================================
// Sheet "Sesi": Token | Nama Musyawarah | Hari | Tanggal | Jam | Tempat | Status | Dibuat
// Link operator = URL Web App + "?sesi=TOKEN"

function ambilSheetSesi_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Sesi');
  if (!sh) {
    sh = ss.insertSheet('Sesi');
    sh.getRange(1, 1, 1, 8).setValues([['Token', 'Nama Musyawarah', 'Hari', 'Tanggal', 'Jam', 'Tempat', 'Status', 'Dibuat']]);
    sh.setFrozenRows(1);
    sh.getRange('A:G').setNumberFormat('@'); // simpan sebagai teks agar tanggal/jam tidak berubah format
  }
  return sh;
}

function cekAdminSesi_(passwordAdmin) {
  if (!verifikasiPasswordMaster(passwordAdmin)) throw new Error('Password admin (Master Data) salah.');
}

function teksSelSesi_(v, pola) {
  if (v instanceof Date && !isNaN(v.getTime())) {
    return Utilities.formatDate(v, SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), pola);
  }
  return String(v == null ? '' : v).trim();
}

function urlAplikasiSesi_() {
  try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; }
}

function barisSesiKeObjek_(r, url) {
  var token = String(r[0] || '').trim();
  return {
    token: token,
    namaMusyawarah: String(r[1] || '').trim(),
    hari: teksSelSesi_(r[2], 'EEEE'),
    tanggal: teksSelSesi_(r[3], 'yyyy-MM-dd').slice(0, 10),
    jam: teksSelSesi_(r[4], 'HH:mm').slice(0, 5),
    tempat: String(r[5] || '').trim(),
    status: String(r[6] || 'Aktif').trim() || 'Aktif',
    dibuat: teksSelSesi_(r[7], 'yyyy-MM-dd HH:mm'),
    link: url ? url + '?sesi=' + encodeURIComponent(token) : ''
  };
}

// Cari baris Identitas yang cocok dengan nama + tanggal + jam (indeks baris data, -1 jika tidak ada).
function cariBarisIdentitasSesi_(rows, nama, tanggal, jam) {
  var tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  for (var i = 1; i < rows.length; i++) {
    var namaSama = String(rows[i][0] || '').trim().toLowerCase() === String(nama || '').trim().toLowerCase();
    var tgl = rows[i][2] instanceof Date ? Utilities.formatDate(rows[i][2], tz, 'yyyy-MM-dd') : String(rows[i][2] || '').trim();
    var jm = rows[i][3] instanceof Date ? Utilities.formatDate(rows[i][3], tz, 'HH:mm') : String(rows[i][3] || '').trim().slice(0, 5);
    if (namaSama && tgl === tanggal && jm === jam) return i;
  }
  return -1;
}

// Pastikan sesi muncul di Identitas (Notulis/Pimpinan/Pengambil Keputusan nanti diisi operator).
function siapkanIdentitasSesi_(s) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Identitas');
  if (!sheet) {
    sheet = ss.insertSheet('Identitas');
    sheet.appendRow(['Nama Musyawarah', 'Hari', 'Tanggal', 'Jam', 'Tempat', 'Notulis', 'Pimpinan', 'Pengambil Keputusan']);
  }
  var rows = sheet.getDataRange().getValues();
  var idx = cariBarisIdentitasSesi_(rows, s.namaMusyawarah, s.tanggal, s.jam);
  if (idx >= 0) {
    // Sudah ada: perbarui hari & tempat saja, isian operator tidak ditimpa.
    sheet.getRange(idx + 1, 2).setValue(s.hari);
    sheet.getRange(idx + 1, 5).setValue(s.tempat);
  } else {
    sheet.appendRow([s.namaMusyawarah, s.hari, s.tanggal, s.jam, s.tempat, '', '', '']);
  }
}

// ADMIN: buat sesi baru (atau aktifkan kembali sesi yang sama) dan kembalikan link operator.
function buatSesiMusyawarah(data, passwordAdmin) {
  cekAdminSesi_(passwordAdmin);
  var s = {
    namaMusyawarah: String(data && data.namaMusyawarah || '').trim(),
    tanggal: String(data && data.tanggal || '').trim().slice(0, 10),
    jam: String(data && data.jam || '').trim().slice(0, 5),
    hari: String(data && data.hari || '').trim(),
    tempat: String(data && data.tempat || '').trim()
  };
  if (!s.namaMusyawarah) throw new Error('Nama musyawarah wajib dipilih.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.tanggal)) throw new Error('Tanggal sesi wajib diisi.');
  if (!/^\d{2}:\d{2}$/.test(s.jam)) throw new Error('Jam sesi wajib diisi.');
  var master = getMasterData().musyawarah.map(function(x) { return String(x).trim().toLowerCase(); });
  if (master.indexOf(s.namaMusyawarah.toLowerCase()) === -1) throw new Error('Nama musyawarah tidak ada di Master Data.');

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sh = ambilSheetSesi_();
    var url = urlAplikasiSesi_();
    var rows = sh.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      var o = barisSesiKeObjek_(rows[i], url);
      if (o.namaMusyawarah.toLowerCase() === s.namaMusyawarah.toLowerCase() && o.tanggal === s.tanggal && o.jam === s.jam) {
        sh.getRange(i + 1, 3).setValue(s.hari);
        sh.getRange(i + 1, 6, 1, 2).setValues([[s.tempat, 'Aktif']]);
        siapkanIdentitasSesi_(s);
        o.hari = s.hari; o.tempat = s.tempat; o.status = 'Aktif';
        return { sesi: o, pesan: 'Sesi ini sudah pernah dibuat. Link lama tetap dipakai dan sesi diaktifkan.' };
      }
    }
    var token = Utilities.getUuid().replace(/-/g, '');
    var dibuat = Utilities.formatDate(new Date(), SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm');
    var barisBaru = sh.getLastRow() + 1;
    sh.getRange(barisBaru, 1, 1, 8).setNumberFormat('@');
    sh.getRange(barisBaru, 1, 1, 8).setValues([[token, s.namaMusyawarah, s.hari, s.tanggal, s.jam, s.tempat, 'Aktif', dibuat]]);
    siapkanIdentitasSesi_(s);
    return { sesi: barisSesiKeObjek_([token, s.namaMusyawarah, s.hari, s.tanggal, s.jam, s.tempat, 'Aktif', dibuat], url), pesan: 'Sesi berhasil dibuat.' };
  } finally {
    lock.releaseLock();
  }
}

// ADMIN: daftar semua sesi, terbaru di atas.
function getDaftarSesi(passwordAdmin) {
  cekAdminSesi_(passwordAdmin);
  var sh = ambilSheetSesi_();
  var url = urlAplikasiSesi_();
  var rows = sh.getDataRange().getValues();
  var list = [];
  for (var i = 1; i < rows.length; i++) {
    if (!String(rows[i][0] || '').trim()) continue;
    list.push(barisSesiKeObjek_(rows[i], url));
  }
  list.sort(function(a, b) {
    var ka = a.tanggal + 'T' + a.jam, kb = b.tanggal + 'T' + b.jam;
    return ka < kb ? 1 : (ka > kb ? -1 : 0);
  });
  return { url: url, list: list };
}

// ADMIN: tutup / aktifkan kembali sesi. Sesi "Ditutup" membuat link operator tidak bisa dibuka.
function ubahStatusSesi(token, status, passwordAdmin) {
  cekAdminSesi_(passwordAdmin);
  if (['Aktif', 'Ditutup'].indexOf(status) === -1) throw new Error('Status sesi tidak valid.');
  var sh = ambilSheetSesi_();
  var rows = sh.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim() === String(token || '').trim()) {
      sh.getRange(i + 1, 7).setValue(status);
      return status === 'Aktif' ? 'Sesi diaktifkan kembali.' : 'Sesi ditutup. Link operator tidak bisa dipakai lagi.';
    }
  }
  throw new Error('Sesi tidak ditemukan.');
}

// ADMIN: hapus sesi dari daftar. Data musyawarah (presensi, laporan, usulan, identitas) TIDAK ikut terhapus.
function hapusSesi(token, passwordAdmin) {
  cekAdminSesi_(passwordAdmin);
  var sh = ambilSheetSesi_();
  var rows = sh.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim() === String(token || '').trim()) {
      sh.deleteRow(i + 1);
      return 'Sesi dihapus dari daftar. Data musyawarah tetap tersimpan.';
    }
  }
  throw new Error('Sesi tidak ditemukan.');
}

// OPERATOR: buka sesi dari token di link (tanpa password).
function getSesiOperator(token) {
  token = String(token || '').trim();
  if (!token) return { valid: false, pesan: 'Link sesi tidak lengkap.' };
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Sesi');
  if (!sh) return { valid: false, pesan: 'Link sesi tidak ditemukan.' };
  var rows = sh.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim() !== token) continue;
    var s = barisSesiKeObjek_(rows[i], '');
    if (s.status !== 'Aktif') return { valid: false, pesan: 'Sesi "' + s.namaMusyawarah + '" sudah ditutup oleh admin.' };
    s.valid = true;
    s.identitas = null;
    var sIdent = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Identitas');
    if (sIdent && sIdent.getLastRow() > 1) {
      var d = sIdent.getDataRange().getValues();
      var idx = cariBarisIdentitasSesi_(d, s.namaMusyawarah, s.tanggal, s.jam);
      if (idx >= 0) {
        s.identitas = {
          tempat: String(d[idx][4] || ''),
          notulis: String(d[idx][5] || ''),
          pimpinan: String(d[idx][6] || ''),
          pengambilKeputusan: String(d[idx][7] || '')
        };
      }
    }
    return s;
  }
  return { valid: false, pesan: 'Link sesi tidak ditemukan atau sudah dihapus admin.' };
}


// Label sesi: "Nama Musyawarah | Tempat | Kamis, 12 November 2026 pukul 19:30"
function labelSesi_(s) {
  var bulan = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  var hari = ['Ahad','Senin','Selasa','Rabu','Kamis',"Jum'at",'Sabtu'];
  var waktu = s.tanggal || '';
  var p = String(s.tanggal || '').split('-');
  if (p.length === 3) {
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    waktu = hari[d.getDay()] + ', ' + Number(p[2]) + ' ' + bulan[Number(p[1]) - 1] + ' ' + p[0];
  }
  if (s.jam) waktu += ' pukul ' + s.jam;
  return [s.namaMusyawarah, s.tempat, waktu].filter(function(x) { return String(x || '').trim(); }).join(' | ');
}


// =====================================================================
// HURUF RAPI: isian yang diketik HURUF BESAR SEMUA disimpan & ditampilkan sebagai huruf kalimat.
// Tulisan yang sudah campuran besar-kecil tidak diubah. Nama/PIC tidak disentuh.
// =====================================================================
// Ubah tulisan yang SEMUANYA HURUF BESAR menjadi huruf kalimat. Tulisan campuran tidak diubah.
function rapikanHuruf_(teks) {
  var s = String(teks == null ? '' : teks);
  var huruf = s.replace(/[^A-Za-z]/g, ''), besar = s.replace(/[^A-Z]/g, '');
  if (huruf.length < 4 || besar.length / huruf.length < 0.8) return s;
  var SINGKATAN = ['KU','PPG','PNKB','ASAD','PIC','RT','RW','TPQ','TPA','PJ','KK','KTP','HP','WA','PDF','UMKM','BPJS','LDII','PAUD','TK','SD','SMP','SMA','SMK','RS','KB','SK','MC','CB','UB','MT','LPJ','RAB','PLN','PDAM','BUMDES','OSIS','IT','ID','DKM','HUT','DLL','DST','NB','QS','HR','SAW','SWT','AS','RA','PB'];
  var NAMA = ['Allah','Rasulullah','Ramadhan','Ramadan','Idul','Fitri','Adha','Syawal','Muharram','Rajab','Syaban','Dzulhijjah','Quran',"Qur'an",'Al-Quran',"Al-Qur'an",'Hadist','Hadits','Jum\'at','Jumat',
    'Ahad','Minggu','Senin','Selasa','Rabu','Kamis','Sabtu','Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember',
    'Candi','Badut','Dinoyo','Gasek','Landungsari','Sukun','Malang','Wagir','Indonesia'];
  var SAPAAN = /^(p|bp|bpk|pak|bu|ibu|ust|ustadz|ustadzah|h|hj|sdr|sdri|mbak|mas|kak|dr|ir)\.?$/i;
  var BIASA = /^(dan|yang|di|ke|dari|untuk|dengan|akan|sudah|belum|agar|supaya|sebagai|bahwa|ini|itu|karena|pada|oleh|atau|juga|sebagai|selaku|minta|mohon|harap|segera|sudah)$/i;
  var petaS = {}; SINGKATAN.forEach(function (x) { petaS[x.toLowerCase()] = x; });
  var petaN = {}; NAMA.forEach(function (x) { petaN[x.toLowerCase()] = x; });
  function kapital(w) { return w.charAt(0).toUpperCase() + w.slice(1); }
  s = s.toLowerCase();
  // per kata: singkatan & nama tetap
  var sisaNama = 0;
  s = s.replace(/[A-Za-zÀ-ɏ'’\-]+\.?/g, function (w) {
    var titik = /\.$/.test(w) ? '.' : '', inti = titik ? w.slice(0, -1) : w, k = inti.toLowerCase();
    if (petaS[k]) { sisaNama = 0; return petaS[k] + titik; }
    if (SAPAAN.test(inti)) { sisaNama = 2; return kapital(inti) + titik; }
    if (sisaNama > 0) {
      if (BIASA.test(inti)) { sisaNama = 0; return w; }
      sisaNama--; if (titik) sisaNama = 0;
      return kapital(inti) + titik;
    }
    if (petaN[k]) return petaN[k] + titik;
    return w;
  });
  // huruf pertama tiap kalimat / baris
  s = s.replace(/(^|[.!?]\s+|\n\s*|^\s*[-•*\d]+[.)]?\s+)([a-zÀ-ɏ])/g, function (m, a, b) { return a + b.toUpperCase(); });
  s = s.replace(/(\n\s*[-•*\d]+[.)]?\s+)([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); });
  return s;
}

(function () {
  var g = this;
  function rapikanField(o, f) { if (o) f.forEach(function (k) { if (o[k] != null && o[k] !== '') o[k] = rapikanHuruf_(o[k]); }); return o; }
  function bungkus(nama, fn) { var asli = g[nama]; if (typeof asli === 'function') g[nama] = fn(asli); }
  // saat simpan
  bungkus('simpanDataLaporan', function (a) { return function (d) { return a(rapikanField(d, ['laporan'])); }; });
  bungkus('simpanDataUsulan', function (a) { return function (d) { return a(rapikanField(d, ['laporan'])); }; });
  bungkus('simpanUsulanLengkap', function (a) { return function (u) { return a(rapikanField(u, ['laporan', 'uraian', 'keputusan'])); }; });
  bungkus('editLaporanHasil', function (a) { return function (d) { return a(rapikanField(d, ['laporan'])); }; });
  bungkus('editUsulanHasil', function (a) { return function (d) { return a(rapikanField(d, ['laporan', 'uraian', 'keputusan'])); }; });
  // saat ditampilkan (data lama di sheet tidak diubah)
  bungkus('getDataUsulanLengkap', function (a) { return function () { return (a() || []).map(function (u) { return rapikanField(u, ['laporan', 'uraian', 'keputusan']); }); }; });
  bungkus('getDataHasil', function (a) { return function () { var h = a() || {}; (h.laporan || []).forEach(function (l) { rapikanField(l, ['laporan']); }); return h; }; });
})();

// =====================================================================
// ===== SESI TERBUKA (bisa dilanjutkan dari perangkat mana pun) =======
// =====================================================================
// Sheet "SesiTerbuka": Nama Musyawarah | Tanggal | Jam | Dibuka | Diperbarui
// Satu sesi terbuka per nama musyawarah. Hilang saat tombol "Tutup Sesi" ditekan.

function ambilSheetSesiTerbuka_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('SesiTerbuka');
  if (!sh) {
    sh = ss.insertSheet('SesiTerbuka');
    sh.getRange(1, 1, 1, 5).setValues([['Nama Musyawarah', 'Tanggal', 'Jam', 'Dibuka', 'Diperbarui']]);
    sh.setFrozenRows(1);
    sh.getRange('A:E').setNumberFormat('@'); // simpan sebagai teks agar tanggal/jam tidak berubah format
  }
  return sh;
}

function waktuSekarangSesi_() {
  return Utilities.formatDate(new Date(), SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm');
}

// Buka atau perbarui sesi terbuka untuk satu nama musyawarah.
function bukaSesiTerbuka(data) {
  var nama = String(data && data.namaMusyawarah || '').trim();
  var tanggal = String(data && data.tanggal || '').trim().slice(0, 10);
  var jam = String(data && data.jam || '').trim().slice(0, 5);
  if (!nama) throw new Error('Nama musyawarah wajib diisi.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) throw new Error('Tanggal sesi tidak valid.');
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = ambilSheetSesiTerbuka_();
    var rows = sh.getDataRange().getValues();
    var kini = waktuSekarangSesi_();
    for (var i = 1; i < rows.length; i++) {
      if (samaTeks_(rows[i][0], nama)) {
        sh.getRange(i + 1, 1, 1, 5).setValues([[nama, tanggal, jam, teksSelSesi_(rows[i][3], 'yyyy-MM-dd HH:mm') || kini, kini]]);
        return { namaMusyawarah: nama, tanggal: tanggal, jam: jam };
      }
    }
    sh.appendRow([nama, tanggal, jam, kini, kini]);
    return { namaMusyawarah: nama, tanggal: tanggal, jam: jam };
  } finally { lock.releaseLock(); }
}

// Daftar sesi terbuka beserta identitas yang sudah tersimpan (bila ada).
function getSesiTerbuka() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('SesiTerbuka');
  if (!sh || sh.getLastRow() < 2) return [];
  var rows = sh.getDataRange().getValues();
  var sIdent = ss.getSheetByName('Identitas');
  var ident = sIdent && sIdent.getLastRow() > 1 ? sIdent.getDataRange().getValues() : [];
  var hasil = [];
  for (var i = 1; i < rows.length; i++) {
    var s = {
      namaMusyawarah: String(rows[i][0] || '').trim(),
      tanggal: teksSelSesi_(rows[i][1], 'yyyy-MM-dd').slice(0, 10),
      jam: teksSelSesi_(rows[i][2], 'HH:mm').slice(0, 5),
      diperbarui: teksSelSesi_(rows[i][4], 'yyyy-MM-dd HH:mm'),
      identitas: null
    };
    if (!s.namaMusyawarah || !s.tanggal) continue;
    var idx = ident.length ? cariBarisIdentitasSesi_(ident, s.namaMusyawarah, s.tanggal, s.jam) : -1;
    if (idx >= 0) {
      s.identitas = {
        tempat: String(ident[idx][4] || ''),
        notulis: String(ident[idx][5] || ''),
        pimpinan: String(ident[idx][6] || ''),
        pengambilKeputusan: String(ident[idx][7] || '')
      };
    }
    hasil.push(s);
  }
  return hasil;
}

// Tutup sesi terbuka (data musyawarah yang sudah tersimpan tidak disentuh).
function tutupSesiTerbuka(namaMusyawarah) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('SesiTerbuka');
    if (!sh || sh.getLastRow() < 2) return 'Tidak ada sesi terbuka.';
    var rows = sh.getDataRange().getValues();
    for (var i = rows.length - 1; i >= 1; i--) {
      if (samaTeks_(rows[i][0], namaMusyawarah)) sh.deleteRow(i + 1);
    }
    return 'Sesi ditutup.';
  } finally { lock.releaseLock(); }
}
