/* Tests for Detektif Deploy: runs the rules between the ==DEPLOY-ENGINE== markers in Node.
     node detektif-deploy/tests.js */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var page = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
var from = page.indexOf("/* ==DEPLOY-ENGINE=="), to = page.indexOf("/* ==END-DEPLOY-ENGINE== */");
var E = {}; vm.runInNewContext(page.slice(from, to), E);
var results = [];
function test(n, f) { try { f(); results.push({ n: n, ok: true }); } catch (e) { results.push({ n: n, ok: false, r: e.message }); } }
function ok(v, w) { if (!v) throw new Error(w); }
function main(k, langkah) { var st = E.mulaiKasus(k); langkah.forEach(function (x) { if (x[0] === "p") E.periksa(st, x[1]); else if (x[0] === "a") ok(E.aksi(st, x[1]), "action " + x[1]); else E.cekSitus(st, x[1]); }); return st; }

test("engine block found, five cases", function () { ok(from > 0 && to > from, "markers"); ok(E.KASUS.length === 5, "cases"); });

test("every case has a clean winning path that scores 110 within its target", function () {
  var jalan = { 0: [["p", "robot"], ["p", "hosting"], ["a", "cadangan"], ["c", "penyamaran"]], 1: [["p", "hosting"], ["a", "commit"], ["c", "penyamaran"]], 2: [["p", "server"], ["a", "purge"], ["c", "penyamaran"]], 3: [["p", "netlify"], ["a", "tiga"], ["a", "kirim"], ["c", "penyamaran"]], 4: [["p", "netlify"], ["a", "ganti"], ["c", "penyamaran"]] };
  E.KASUS.forEach(function (K, i) { var st = main(i, jalan[i]); var r = E.lapor(st); ok(r.benar, K.id + " not solved"); ok(st.menit <= K.target, K.id + " over target " + st.menit); ok(r.nilai.total === 110, K.id + " score " + r.nilai.total); ok(E.bintang(r.nilai.total) === 3, "stars"); });
});

test("a case starts unsolved, and a false report costs 25 and keeps the case open", function () {
  E.KASUS.forEach(function (K, i) { ok(!K.beres(K.awal()), K.id + " solved at start"); });
  var st = E.mulaiKasus(0), r = E.lapor(st); ok(!r.benar && st.denda === 25 && !st.selesai, "false report");
  E.aksi(st, "cadangan"); r = E.lapor(st); ok(r.benar && r.nilai.total === 75, "after fix " + r.nilai.total);
});

test("case 1: retrying the upload twice gets the robot blocked; deleting everything breaks the site until restored", function () {
  var st = main(0, [["a", "rerun"], ["a", "push"]]);
  ok(st.s.sabar === 0 && st.s.blokirSampai > st.menit, "blocked");
  var r = E.aksi(st, "rerun"); ok(/menolak/.test(r.teks), "blocked message");
  st = main(0, [["a", "hapus"]]); ok(st.s.kosong && /404/.test(E.KASUS[0].tampil(st.s).isi), "empty site");
  E.aksi(st, "cadangan"); ok(!E.KASUS[0].beres(st.s), "one file is not enough");
  E.aksi(st, "pulih"); E.aksi(st, "cadangan"); ok(E.KASUS[0].beres(st.s), "restored and fixed");
  ok(E.KASUS[0].aksi.filter(function (a) { return a.id === "pulih"; })[0].syarat(E.KASUS[0].awal()) === false, "restore hidden at start");
});

test("case 2: the raw link serves the old copy for the first minutes, and pushing again restarts the wait", function () {
  var st = E.mulaiKasus(1); E.aksi(st, "ulang"); ok(!st.s.isiBaru, "too early");
  E.periksa(st, "raw"); E.aksi(st, "ulang"); ok(st.s.isiBaru, "after expiry at minute " + st.menit);
  st = E.mulaiKasus(1); E.aksi(st, "pushlagi"); E.aksi(st, "ulang"); ok(!st.s.isiBaru, "push restarts cache");
  ok(E.periksa(E.mulaiKasus(1), "raw").masalah, "raw shows problem early");
});

test("case 3: own phone can lie, incognito does not; only incognito counts as checked", function () {
  var st = main(2, [["a", "purge"]]);
  ok(E.cekSitus(st, "hp").judul === "Versi lama" && !st.dicek, "phone still old");
  ok(E.cekSitus(st, "penyamaran").judul === "Versi baru" && st.dicek, "incognito new");
  st = main(2, [["a", "reload"]]); ok(E.cekSitus(st, "hp").judul === "Versi lama" && !E.KASUS[2].beres(st.s), "reload alone not enough");
});

test("case 4: resubmitting the sitemap fails until all three files are back", function () {
  var st = E.mulaiKasus(3); E.aksi(st, "kirim"); ok(!st.s.gsc && st.denda === 3, "early submit");
  E.aksi(st, "tiga"); ok(!E.KASUS[3].beres(st.s), "files alone not enough"); E.aksi(st, "kirim"); ok(E.KASUS[3].beres(st.s), "solved");
});

test("a change after checking resets the check bonus; time over target costs 2 per minute", function () {
  var st = main(4, [["c", "penyamaran"], ["a", "domain"], ["a", "ganti"]]); ok(!st.dicek, "bonus reset");
  var r = E.lapor(st); ok(r.nilai.telat === (st.menit - 8) * 2 && r.nilai.total === 100 - 15 - r.nilai.telat, JSON.stringify(r.nilai));
});

test("every inspect returns text and a log for both states", function () {
  E.KASUS.forEach(function (K) { var s = K.awal(); K.simpul.forEach(function (n) { var r = n.periksa(s, 0); ok(r.teks && r.log != null && typeof r.masalah === "boolean", K.id + "/" + n.id); }); });
});

test("page rules: canonical, Indonesian, no outside scripts, export/import, copy text, no em dashes", function () {
  ok(/<link rel="canonical" href="https:\/\/bertliussaza\.me\/lab\/detektif-deploy\/">/.test(page), "canonical");
  ok(/<html lang="id">/.test(page), "lang");
  ok(!/<script[^>]+src=(?!"\.\.\/(?:progres\/progres|lab-kit\/kit|lab-kit\/tema)\.js")/.test(page) && !/<link[^>]+stylesheet/.test(page), "outside files");
  ["Export jawaban", "Import jawaban", "Salin laporan", "localStorage"].forEach(function (w) { ok(page.indexOf(w) > 0, w); });
  ok(page.indexOf("\u2014") < 0 && page.indexOf("\u2013") < 0, "dash");
});

var bad = results.filter(function (r) { return !r.ok; });
results.forEach(function (r) { console.log((r.ok ? "ok   " : "FAIL ") + r.n + (r.ok ? "" : "\n     " + r.r)); });
console.log("\n" + (results.length - bad.length) + " of " + results.length + " passed");
process.exit(bad.length ? 1 : 0);
