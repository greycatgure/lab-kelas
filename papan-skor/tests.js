/* Tests for Papan Skor, the score board of the solo labs. Runs the rules in
   apps-script/Code.gs (the Papan block) in Node against a list in memory.

     node papan-skor/tests.js     one line per test; exit code 1 if any fails */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var src = fs.readFileSync(path.join(__dirname, "apps-script", "Code.gs"), "utf8");
var ctx = {}; vm.runInNewContext(src + "\nthis.Papan = Papan;", ctx);
var P = ctx.Papan;

var results = [];
function test(name, fn) { try { fn(); results.push({ name: name, ok: true }); } catch (e) { results.push({ name: name, ok: false, reason: e && e.message ? e.message : String(e) }); } }
function ok(v, what) { if (!v) throw new Error(what); }
function refused(fn, what) { var r = false; try { fn(); } catch (e) { r = !!e.refused; } ok(r, what + " was not refused"); }

var rows = [], db = { get: function () { return JSON.parse(JSON.stringify(rows)); }, put: function (r) { rows = JSON.parse(JSON.stringify(r)); } };
var clock = Date.parse("2026-12-07T01:00:00Z");
function H(a, p) { clock += 60000; return P.handle(db, a, p, { now: new Date(clock).toISOString() }); }
function kirim(nama, npm, skor, kode, extra) {
  var p = { lab: "ruangmesin", nama: nama, npm: npm, skor: skor, predikat: "B", sp: 0, tahun: 1, kode: kode, rincian: { a: skor } };
  for (var k in extra || {}) p[k] = extra[k];
  return H("kirim", p);
}

test("refuses an unknown lab, a missing name or NPM, a score outside 0 to 100, a score above its parts", function () {
  refused(function () { kirim("Rina", "0612301", 80, "1", { lab: "lain" }); }, "an unknown lab");
  refused(function () { kirim("R", "0612301", 80, "1"); }, "a one-letter name");
  refused(function () { kirim("Rina", "", 80, "1"); }, "no NPM");
  refused(function () { kirim("Rina", "0612301", 101, "1"); }, "a score of 101");
  refused(function () { kirim("Rina", "0612301", 90, "1", { rincian: { a: 40, b: 20 } }); }, "90 from parts that add up to 60");
  refused(function () { H("hapus", {}); }, "an unknown action");
  ok(rows.length === 0, "something was saved");
});

test("every attempt is kept, the same year only once; the board shows each student's best", function () {
  kirim("Rina Sari", "0612301", 62, "111");
  kirim("Rina Sari", "0612301", 62, "111");
  kirim("Rina Sari", "0612301", 88, "222");
  kirim("Budi", "0612302", 75, "333");
  kirim("Rina Sari", "0612301", 70, "444");
  ok(rows.length === 4, "rows " + rows.length);
  ok(rows.filter(function (r) { return r.npm === "0612301"; }).map(function (r) { return r.ke; }).join() === "1,2,3", "attempt numbers");
  var b = H("papan", { lab: "ruangmesin", npm: "0612301" });
  ok(b.pemain === 2 && b.atas[0].nama === "Rina Sari" && b.atas[0].skor === 88 && b.atas[0].kali === 3, "Rina first with 88 over 3 attempts");
  ok(b.atas[1].nama === "Budi" && b.atas[1].no === 2, "Budi second");
  ok(b.saya && b.saya.no === 1 && b.atas[0].saya, "the asking student is marked");
});

test("the board never gives out an NPM", function () {
  var b = H("papan", { lab: "ruangmesin" });
  ok(JSON.stringify(b).indexOf("06123") < 0, "an NPM in the board");
});

test("a tie goes to whoever reached the score first", function () {
  kirim("Citra", "0612303", 88, "555");
  var b = H("papan", { lab: "ruangmesin" });
  ok(b.atas[0].nama === "Rina Sari" && b.atas[1].nama === "Citra", "order " + b.atas.map(function (x) { return x.nama; }).join());
});

test("the same NPM with spaces or another case is the same student", function () {
  kirim("Budi Santoso", " 0612302 ", 91, "666");
  var b = H("papan", { lab: "ruangmesin" });
  ok(b.pemain === 3 && b.atas[0].skor === 91 && b.atas[0].nama === "Budi Santoso", "Budi counted twice or not updated");
});

test("the board is cut to n, but the asking student still sees their place", function () {
  for (var i = 0; i < 30; i++) kirim("Pemain " + i, "07" + (10000 + i), 95, "x" + i);
  var b = H("papan", { lab: "ruangmesin", npm: "0612301", n: 10 });
  ok(b.atas.length === 10 && b.saya && b.saya.no > 10, "own place " + (b.saya && b.saya.no));
});

test("Ruang Mesin sends to this board: same lab id, the score's parts, and no NPM shown on its board", function () {
  var page = fs.readFileSync(path.join(__dirname, "..", "mesin-kantor", "index.html"), "utf8");
  ok(/var SKOR_URL = "[^"]*";/.test(page), "no SKOR_URL in Ruang Mesin");
  ok(/var LAB_ID = "ruangmesin";/.test(page) && /aksi\("kirim"/.test(page) && /aksi\("papan"/.test(page), "Ruang Mesin does not send or read the board");
  ok(!/npm\s*\+|\.npm\)/.test(page.slice(page.indexOf("function papanHTML"), page.indexOf("function papanHTML") + 1500)), "the board view shows an NPM");
});

var failed = results.filter(function (r) { return !r.ok; }).length;
results.forEach(function (r) { console.log((r.ok ? "ok    " : "FAIL  ") + r.name + (r.ok ? "" : "\n      " + r.reason)); });
console.log("\n" + (results.length - failed) + " passed, " + failed + " failed");
process.exitCode = failed ? 1 : 0;
