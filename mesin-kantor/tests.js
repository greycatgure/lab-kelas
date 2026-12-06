/* Tests for Ruang Mesin. Runs the game's rules (the block between the
   ==MESIN-ENGINE== markers in index.html) in Node, without a page.

     node mesin-kantor/tests.js     one line per test; exit code 1 if any fails */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var page = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
var from = page.indexOf("/* ==MESIN-ENGINE=="), to = page.indexOf("/* ==END-MESIN-ENGINE== */");
var E = {};
vm.runInNewContext(page.slice(from, to), E);

var results = [];
function test(name, fn) { try { fn(); results.push({ name: name, ok: true }); } catch (e) { results.push({ name: name, ok: false, reason: e && e.message ? e.message : String(e) }); } }
function ok(v, what) { if (!v) throw new Error(what); }

// What each case should teach: the option that wins for each variant.
var HARAP = {
  fotokopi: { ramai: "b", jarang: "j" }, penjilid: { musiman: "m", ramai: "o" }, rapat: { jarang: "s", ramai: "m" },
  absensi: { ramai: "l", kecil: "j" }, penghancur: { ramai: "k", jarang: "j" }, pemindai: { proyek: "s", ramai: "a" },
  laptop: { tetap: "k" }, hitunguang: { ramai: "d", jarang: "t" }
};

test("engine: the block between the markers is found and defines the rules", function () {
  ok(from > 0 && to > from, "markers not found");
  ["nilaiBaris", "buatTahun", "akibat", "risikoUtama", "biayaTotal", "harusGanti", "cekTulisan"].forEach(function (f) { ok(typeof E[f] === "function", f + " missing"); });
});

test("every case and variant: over 2,000 random years, the intended option is the single best one", function () {
  Object.keys(E.KASUS).forEach(function (id) { ok(HARAP[id], "no expected answers for " + id); });
  for (var s = 1; s <= 2000; s++) {
    var R = E.acak(s * 7919);
    Object.keys(E.KASUS).forEach(function (id) {
      E.KASUS[id].varian.forEach(function (v) {
        var n = E.nilaiBaris(E.buatKasus(id, R, v));
        ok(n.terbaik === HARAP[id][v], id + "/" + v + " seed " + s + ": best is " + n.terbaik);
        ok(n.baris.filter(function (x) { return x.poin === 8; }).length === 1, id + "/" + v + ": more than one option with 8 points");
      });
    });
  }
});

test("a year: six different requests, every group of machines, one communication machine, quarters in order", function () {
  for (var s = 1; s <= 3000; s++) {
    var y = E.buatTahun(s), ids = y.kasus.map(function (c) { return c.id; });
    ok(ids.filter(function (k, i) { return ids.indexOf(k) === i; }).length === 6, "seed " + s + ": a request twice");
    ["komunikasi", "olah", "ganda", "arsip"].forEach(function (g) { ok(y.kasus.some(function (c) { return c.kelompok === g; }), "seed " + s + ": no " + g); });
    ok(y.kasus.map(function (c) { return c.tw; }).join() === "1,1,2,2,3,4", "seed " + s + ": quarters");
    ok(y.rawat.length === 3 && y.anggaran > 0, "seed " + s + ": upkeep or budget");
  }
});

test("the same seed makes the same year", function () {
  ok(JSON.stringify(E.buatTahun(12345)) === JSON.stringify(E.buatTahun(12345)), "two different years");
});

test("the best options fit the budget; the budget is not free money", function () {
  for (var s = 1; s <= 500; s++) {
    var y = E.buatTahun(s), best = 0, mahal = 0;
    y.kasus.forEach(function (c) {
      var n = E.nilaiBaris(c), b = E.cariNilai(n, n.terbaik).tahunIni;
      best += b;
      mahal += Math.max.apply(null, n.baris.map(function (x) { return x.tahunIni; }));
    });
    ok(best < y.anggaran, "seed " + s + ": the best year does not fit");
    ok(mahal > y.anggaran, "seed " + s + ": even the dearest choices fit, so the budget never bites");
  }
});

test("total cost: price + years x (per unit x volume + per month x months)", function () {
  var c = E.buatKasus("fotokopi", E.acak(1), "ramai"), b = E.cariBaris(c, "b"), v = E.jumlah(c.vol);
  ok(E.biayaTotal(b, c) === 22000000 + 3 * (80 * v + 150000 * 12), "copier total");
  var p = E.buatKasus("pemindai", E.acak(1), "proyek"), s = E.cariBaris(p, "s");
  ok(p.tahun === 1 && E.biayaTotal(s, p) === 3 * 2500000 + 10 * E.jumlah(p.vol), "project rent counts only the months with work");
});

test("an option that cannot serve the peak scores 0, and brings work to a stop", function () {
  var c = E.buatKasus("fotokopi", E.acak(3), "ramai"), n = E.nilaiBaris(c);
  ok(E.cariNilai(n, "a").kurang && E.cariNilai(n, "a").poin === 0, "small copier is not short of capacity");
  ok(E.akibat(c, "a", "biaya").some(function (e) { return e.kel <= -20; }), "no stoppage");
});

test("risks: documents in memory need the data risk; a missed one is a warning letter", function () {
  var c = E.buatKasus("fotokopi", E.acak(3), "ramai");
  ok(E.risikoUtama(E.cariBaris(c, "b")) === "data", "copier risk");
  ok(E.akibat(c, "b", "biaya").some(function (e) { return e.sp; }), "no letter when the data risk is missed");
  ok(!E.akibat(c, "b", "data").some(function (e) { return e.sp; }), "a letter although the data risk was handled");
  var j = E.buatKasus("penjilid", E.acak(3), "musiman");
  ok(E.risikoUtama(E.cariBaris(j, "o")) === "mahir" && E.risikoUtama(E.cariBaris(j, "i")) === "mahir", "a machine that needs training");
  ok(E.risikoUtama(E.cariBaris(j, "j")) === "puncak", "outside service");
});

test("history card: replace when repairs exceed half a new machine or the machine stopped over 15 days", function () {
  for (var s = 1; s <= 200; s++) { var r = E.buatRiwayat(E.acak(s)); ok(E.harusGanti(r) === r.ganti, "seed " + s); }
});

test("the written recommendation: what the reader looks for, never its content", function () {
  var kosong = E.cekTulisan("", ["fotokopi"]);
  ok(kosong.length === 5 && kosong.every(function (x) { return !x.ok; }), "an empty text passes something");
  var teks = new Array(30).join("Prioritas pertama fotokopi baru Rp22.000.000 karena risiko rusak. ");
  ok(E.cekTulisan(teks, ["fotokopi"]).every(function (x) { return x.ok; }), "a full text fails something");
});

test("the page: one line for the kit, guarded calls, Export and Import, no answer handed to the kit", function () {
  ok(page.indexOf('<script src="../lab-kit/kit.js"></script>') > 0, "kit line");
  ok(/if \(window\.LabKit\) \{ LabKit\.pasang\(PANDUAN\);/.test(page), "kit set up unguarded");
  ok(!/LabKit\.\w+\([^)]*(jawaban|kunci)\s*:/.test(page), "the kit is given an answer");
  ok(/id: "ruangmesin", nama: "Ruang Mesin"/.test(page), "block of words");
  ok(page.indexOf("Copy semua teks") > 0 && page.indexOf("Export jawaban") > 0 && page.indexOf("Import jawaban") > 0, "export and import");
});

var failed = results.filter(function (r) { return !r.ok; }).length;
results.forEach(function (r) { console.log((r.ok ? "ok    " : "FAIL  ") + r.name + (r.ok ? "" : "\n      " + r.reason)); });
console.log("\n" + (results.length - failed) + " passed, " + failed + " failed");
process.exitCode = failed ? 1 : 0;
