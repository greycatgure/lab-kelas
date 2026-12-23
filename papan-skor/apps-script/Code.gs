/* Papan Skor — one score board for the solo labs (first user: Ruang Mesin).

   Every finished attempt is kept as one row in the tab "Skor", so the lecturer
   sees all attempts, including each student's first. The board shows each
   student's best score, by name only: NPM never leaves the Sheet.

   Set-up (once): paste this file into the Apps Script project of a Google
   Sheet, run setup(), then Deploy > New deployment > Web app, execute as Me,
   access Anyone. Put the /exec address in the lab's SKOR_URL.

   The rules are in Papan (pure JavaScript, no Google services), so
   papan-skor/tests.js can run them in Node. */

var Papan = (function () {
  var KOLOM = ["waktu", "lab", "nama", "npm", "skor", "predikat", "sp", "tahun", "kode", "rincian", "ke"];
  var LAB = { ruangmesin: "Ruang Mesin" };
  function txt(v) { return String(v == null ? "" : v).trim(); }
  function kunci(r) { return txt(r.lab) + "|" + txt(r.npm).replace(/\s+/g, "").toLowerCase(); }
  function tolak(m) { var e = new Error(m); e.refused = true; throw e; }
  function bulat(v) { var n = Number(v); return isFinite(n) ? Math.round(n) : NaN; }

  /* One finished attempt. The same year (kode) of the same student is kept once. */
  function kirim(db, p, env) {
    var lab = txt(p.lab), nama = txt(p.nama).replace(/\s+/g, " "), npm = txt(p.npm).replace(/\s+/g, ""), skor = bulat(p.skor), kode = txt(p.kode);
    if (!LAB[lab]) tolak("Lab tidak dikenal.");
    if (nama.length < 2 || nama.length > 40) tolak("Isi nama (2 sampai 40 huruf) di awal permainan.");
    if (!/^[A-Za-z0-9.-]{3,20}$/.test(npm)) tolak("Isi NPM di awal permainan supaya skormu tercatat.");
    if (!(skor >= 0 && skor <= 100)) tolak("Skor tidak sah.");
    if (!kode) tolak("Kode tahun tidak ada.");
    var rincian = p.rincian && typeof p.rincian === "object" ? p.rincian : {}, jumlah = 0;
    Object.keys(rincian).forEach(function (k) { jumlah += bulat(rincian[k]) || 0; });
    if (Object.keys(rincian).length && jumlah < skor) tolak("Skor tidak cocok dengan rinciannya.");
    var rows = db.get(), k = kunci({ lab: lab, npm: npm });
    var milik = rows.filter(function (r) { return kunci(r) === k; });
    if (milik.some(function (r) { return txt(r.kode) === kode; })) return { tersimpan: false, papan: papan(db, { lab: lab, npm: npm }) };
    rows.push({ waktu: env.now, lab: lab, nama: nama, npm: npm, skor: skor, predikat: txt(p.predikat).slice(0, 40), sp: bulat(p.sp) || 0,
      tahun: bulat(p.tahun) || 1, kode: kode, rincian: JSON.stringify(rincian), ke: milik.length + 1 });
    db.put(rows);
    return { tersimpan: true, papan: papan(db, { lab: lab, npm: npm }) };
  }

  /* The board: each student's best score, highest first; a tie goes to whoever reached it first. */
  function papan(db, p) {
    var lab = txt(p.lab), npm = txt(p.npm).replace(/\s+/g, "").toLowerCase(), n = Math.max(1, Math.min(50, bulat(p.n) || 20));
    if (!LAB[lab]) tolak("Lab tidak dikenal.");
    var terbaik = {}, kali = {};
    db.get().forEach(function (r) {
      if (txt(r.lab) !== lab) return;
      var k = kunci(r), s = bulat(r.skor);
      kali[k] = (kali[k] || 0) + 1;
      var t = terbaik[k];
      if (!t || s > t.skor || (s === t.skor && txt(r.waktu) < txt(t.waktu))) terbaik[k] = { nama: txt(r.nama), skor: s, predikat: txt(r.predikat), waktu: txt(r.waktu), k: k };
    });
    var semua = Object.keys(terbaik).map(function (k) { return terbaik[k]; })
      .sort(function (a, b) { return b.skor - a.skor || (a.waktu < b.waktu ? -1 : a.waktu > b.waktu ? 1 : 0); });
    var saya = null;
    var daftar = semua.map(function (x, i) {
      var o = { no: i + 1, nama: x.nama, skor: x.skor, predikat: x.predikat, kali: kali[x.k] };
      if (npm && x.k === lab + "|" + npm) { o.saya = true; saya = o; }
      return o;
    });
    return { lab: LAB[lab], pemain: semua.length, atas: daftar.slice(0, n), saya: saya };
  }

  var AKSI = { kirim: kirim, papan: papan };
  function handle(db, aksi, p, env) {
    var f = AKSI[aksi]; if (!f) tolak("Permintaan tidak dikenal.");
    return f(db, p || {}, env || {});
  }
  return { KOLOM: KOLOM, LAB: LAB, handle: handle, menulis: { kirim: true } };
})();

/* ---- Google Sheet ------------------------------------------------------- */
function sheetDb() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Skor"), rows = null;
  if (!sheet) throw new Error("Tab Skor belum ada. Jalankan setup() dulu.");
  return {
    get: function () {
      if (rows) return JSON.parse(JSON.stringify(rows));
      var v = sheet.getDataRange().getValues(); rows = [];
      for (var i = 1; i < v.length; i++) {
        var r = {}, ada = false;
        for (var c = 0; c < Papan.KOLOM.length; c++) { var x = v[i][c]; if (x !== "" && x != null) ada = true; r[Papan.KOLOM[c]] = x instanceof Date ? x.toISOString() : x; }
        if (ada) rows.push(r);
      }
      return JSON.parse(JSON.stringify(rows));
    },
    put: function (baru) {
      var lama = rows ? rows.length : 0; rows = JSON.parse(JSON.stringify(baru));
      var tambah = rows.slice(lama);
      if (tambah.length) sheet.getRange(lama + 2, 1, tambah.length, Papan.KOLOM.length)
        .setValues(tambah.map(function (r) { return Papan.KOLOM.map(function (k) { return r[k] == null ? "" : r[k]; }); }));
    }
  };
}
function setup() {
  var book = SpreadsheetApp.getActiveSpreadsheet(), sheet = book.getSheetByName("Skor") || book.insertSheet("Skor");
  sheet.getRange(1, 1, 1, Papan.KOLOM.length).setValues([Papan.KOLOM]).setFontWeight("bold");
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, sheet.getMaxRows(), Papan.KOLOM.length).setNumberFormat("@");
  Logger.log("Tab Skor siap. Kolom: " + Papan.KOLOM.join(", "));
}
function doGet() { return json({ ok: true, data: { name: "Papan Skor", alive: true } }); }
function doPost(e) {
  var body = {};
  try { body = JSON.parse(e.postData.contents); } catch (x) { return json({ ok: false, error: "Permintaan tidak bisa dibaca." }); }
  var lock = Papan.menulis[body.action] ? LockService.getScriptLock() : null;
  try {
    if (lock) lock.waitLock(20000);
    var hasil = Papan.handle(sheetDb(), body.action, body.params, { now: new Date().toISOString() });
    SpreadsheetApp.flush();   // write before the lock is let go, or two scores sent together land on the same row
    return json({ ok: true, data: hasil });
  } catch (x) {
    return json({ ok: false, refused: !!x.refused, error: x.refused ? x.message : "Server bermasalah. Coba lagi sebentar." });
  } finally { if (lock) lock.releaseLock(); }
}
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
