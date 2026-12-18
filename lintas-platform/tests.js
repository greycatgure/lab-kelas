// Pemeriksaan Studio Lintas. Jalankan: node lintas-platform/tests.js
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
var a = html.indexOf("/* ==LINTAS-ENGINE== */"), b = html.indexOf("/* ==/LINTAS-ENGINE== */");
assert(a > 0 && b > a, "penanda mesin tidak ditemukan");
var c = {}; vm.createContext(c);
vm.runInContext(html.slice(a, b) + ";this.E={TIM:TIM,TAHAP:TAHAP,BULAN:BULAN,LUP:LUP,LARANGAN:LARANGAN,minBuka:minBuka,petaTerbaik:petaTerbaik,simUtas:simUtas,jamTerbaik:jamTerbaik,mingguDua:mingguDua,putusan:putusan,tokenJalan:tokenJalan,cekJalan:cekJalan,nilaiJalan:nilaiJalan,peluang:peluang,cekHook:cekHook,kataById:kataById};", c);
var E = c.E, ok = 0;
function cek(nama, fn) { fn(); ok++; }

cek("halaman", function () {
  assert(/<link rel="canonical" href="https:\/\/bertliussaza\.me\/lab\/lintas-platform\/">/.test(html), "canonical");
  assert(!/<script[^>]+src=/i.test(html), "tidak boleh ada script luar");
  assert(/<html lang="id">/.test(html), "lang id");
  assert(/name="viewport"/.test(html), "viewport");
});
cek("enam tahap, tiga bulan", function () { assert.strictEqual(E.TAHAP.length, 6); assert.strictEqual(E.BULAN.length, 3); });
cek("lima tim", function () {
  assert.strictEqual(E.TIM.map(function (t) { return t.id; }).sort().join(), "bakso,fotokrong,holly,lavojoy,songket");
});
E.TIM.forEach(function (t) {
  cek(t.id + ": bedah kasus bisa diselesaikan dengan kaca pembesar yang ada", function () {
    assert(t.bedah.hip[t.bedah.benar], "dugaan benar ada");
    var m = E.minBuka(t); assert(m <= E.LUP, "minBuka " + m + " > " + E.LUP);
  });
  cek(t.id + ": peta pilar punya jawaban terbaik", function () {
    var best = E.petaTerbaik(t); assert(best.total > 0 && best.klaster.length === 4);
    best.klaster.concat(best.pilar).forEach(function (id) { assert(E.kataById(t, id), id); });
  });
  cek(t.id + ": contoh hook lolos semua cek", function () {
    [t.utas.hook].forEach(function (h) {
      var r = E.cekHook(h); assert.strictEqual(r.skor, 100, h); r.cek.forEach(function (x) { assert(x.ok, h + " -> " + x.teks); });
    });
  });
  cek(t.id + ": post utas yang benar bebas kata terlarang", function () {
    ["masalah", "isi", "bukti", "tanya"].forEach(function (k) { if (t.utas[k]) assert(!E.LARANGAN.test(t.utas[k]), k); });
  });
  cek(t.id + ": putusan minggu kedua sesuai keadaan tim", function () {
    var jam = E.jamTerbaik(t), a1 = E.simUtas(t, { hook: 80, urutan: 100, jam: jam, balas: 2, cta: true, buruk: false, seed: 5 });
    var m = E.mingguDua(t, a1, jam, "cta"), p = E.putusan(t, m.angka, m.efek);
    if (t.ganggu) assert.strictEqual(p, "belum", "ada kejadian luar");
    assert(["berhasil", "tidak", "belum"].indexOf(p) >= 0);
  });
  cek(t.id + ": peta jalan contoh lolos lima aturan", function () {
    var letak = { khusus: 0, pilar: 0, k1: 1, utas: 1, k2: 2, ukur: 2 };
    E.cekJalan(t, letak).forEach(function (x) { assert(x.ok, x.teks); });
    assert.strictEqual(E.tokenJalan(t).length, 6);
    assert(E.nilaiJalan(t, letak, t.kpi.klik, t.kpi.ikut, 0) > 50);
  });
});
cek("peluang turun saat target naik", function () { assert(E.peluang(100, 100) > E.peluang(150, 100)); });
console.log("Studio Lintas: " + ok + " pemeriksaan lolos.");
