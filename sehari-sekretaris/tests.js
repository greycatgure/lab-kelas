/* Tests for Sehari Jadi Sekretaris: runs the rules between the ==JAM-ENGINE== markers in Node.
     node sehari-sekretaris/tests.js */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var page = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
var a = page.indexOf("/* ==JAM-ENGINE=="), b = page.indexOf("/* ==END-JAM-ENGINE== */"), E = {}; vm.runInNewContext(page.slice(a, b), E);
var hasil = []; function test(n, f) { try { f(); hasil.push([n]); } catch (e) { hasil.push([n, e.message]); } } function ok(v, w) { if (!v) throw new Error(w); }
var HARI = []; for (var i = 1; i <= 400; i++) HARI.push(E.buatHari(i * 7919));

test("the same day number gives the same day; another gives other numbers", function () {
  ok(JSON.stringify(E.buatHari(5)) === JSON.stringify(E.buatHari(5)), "not the same"); var s = {}; HARI.forEach(function (h) { s[JSON.stringify(h)] = 1; }); ok(Object.keys(s).length === 400, "days repeat");
});
test("bank: five needs, each with its counter; a perfect visit is 100, a careless one is not", function () {
  HARI.forEach(function (h) { var d = h.bank, u = {}; ok(d.perlu.length === 5 && d.perlu.some(function (x) { return x.id === "garansi"; }), "needs"); d.perlu.forEach(function (x) { ok(E.LOKET[x.id] && !/[{}]/.test(x.teks), x.teks); u[x.id] = 1; }); ok(Object.keys(u).length === 5 && d.baru !== d.lama, "twice"); });
  var b = {}; HARI[0].bank.perlu.forEach(function (x) { b[x.id] = 1; }); var baik = E.BERKAS.filter(function (x) { return x.ok; }).map(function (x) { return x.id; }); ok(baik.length === 5, "five papers");
  ok(E.nilaiBank({ beres: b, salah: {}, kirim1: baik, pesan: "telepon" }) === 100, "perfect"); ok(E.nilaiBank({ beres: b, salah: { va: 3 }, kirim1: ["aktalama", "ktplama", "ttdlama", "nib", "mohon"], pesan: "kirim" }) < 50, "careless"); ok(E.nilaiBank({}) === 0, "nothing done");
});
test("room: at the start everybody complains but nobody is locked in", function () {
  var d = HARI[0].ruang, k = E.keluhan(d.awal).map(function (x) { return x.id; }).sort().join(); ok(k === "bising,darurat,laci,silau,tamu", k); ok(E.nilaiRuang(d, d.awal) === 10, "start " + E.nilaiRuang(d, d.awal)); ok(E.hitungJarak(d.awal, d.kali).buntu === 0, "stuck");
  Object.keys(d.awal).forEach(function (id) { ok(E.muat(d.awal, id, d.awal[id]), id + " overlaps"); });
});
test("room: 100 can be reached on many days, also from the start by moving furniture", function () {
  function cari(d, r) { var l = JSON.parse(JSON.stringify(d.awal)), n = E.nilaiRuang(d, l), t = 12; for (var i = 0; i < 9000 && n < 100; i++) { var ids = Object.keys(l), id = ids[Math.floor(r() * ids.length)], p = [Math.floor(r() * 12), Math.floor(r() * 8), Math.floor(r() * (id === "filing" ? 4 : 2))], q = l[id]; if (!E.muat(l, id, p)) continue; l[id] = p; var m = E.nilaiRuang(d, l); if (m >= n || r() < Math.exp((m - n) / t)) n = m; else l[id] = q; t = Math.max(0.4, t * 0.999); } return n; }
  for (var i = 0; i < 12; i++) { var d = HARI[i * 30].ruang, n = 0; for (var c = 0; c < 4 && n < 100; c++) n = Math.max(n, cari(d, E.dadu(i * 10 + c))); ok(n === 100, "day " + i + " best " + n); }
});
test("drawings: one plan is clearly better and has one thing to move; every size can be told from the rule", function () {
  HARI.forEach(function (h, i) { var d = h.gambar, x = d.unggul, y = x === "A" ? "B" : "A", T = Object.keys(E.TITIK), nx = T.filter(function (t) { return !E.lolos(d, x, t); }), ny = T.filter(function (t) { return !E.lolos(d, y, t); });
    ok(nx.length === 1 && nx[0] === d.cacat, i + " good plan fails " + nx); ok(ny.length >= 2, i + " bad plan fails only " + ny); ["bagus", "jelek"].forEach(function (k) { ok(d[k].jalur >= 12 && d[k].jalur <= 28 && d[k].laci >= 6 && d[k].laci <= 20, JSON.stringify(d[k])); });
    var cap = {}; ["A", "B"].forEach(function (p) { T.forEach(function (t) { cap[p + t] = E.lolos(d, p, t) ? "ok" : "no"; }); }); ok(E.nilaiGambar(d, { cap: cap, pilih: x, pindah: E.perluPindah(d) }) === 100, "perfect"); ok(E.nilaiGambar(d, { cap: cap, pilih: y, pindah: "brosur" }) === 64, "wrong plan"); });
});
test("machine: the middle one is always cheapest in five years, pays back within three, and the small one fails in June", function () {
  HARI.forEach(function (h, i) { var d = h.mesin, t = {}; ["luar", "kecil", "sedang", "besar"].forEach(function (k) { t[k] = E.deret(d, k)[60]; }); ok(t.sedang < t.kecil && t.sedang < t.besar && t.sedang < t.luar, i + JSON.stringify(t)); var b = E.balik(d, "sedang"); ok(b >= 10 && b <= 36, i + " pays back in " + b); ok(d.mesin.kecil.muat < d.puncak && d.mesin.sedang.muat > d.puncak, "capacity");
    ok(E.nilaiMesin(d, { pilih: "sedang", bendera: b, bekal: d.masalah }) === 100, "perfect");
    var m = d.mesin.sedang, v = (10 * d.biasa + 2 * d.puncak) / 12, tebak = Math.round(m.harga / (v * d.luar - v * m.lembar - m.rawat)); ok(Math.abs(tebak - b) <= 2, i + ": the sum a student makes is " + tebak + ", the game says " + b); });
});
test("papers: two mistakes, each found by the right pair and by no other; the payment follows from them", function () {
  HARI.forEach(function (h, i) { var d = h.dokumen, f = E.isiKertas(d, "faktur"), temu = {}; ok(d.salah.length === 2 && d.rusak < d.q, "mistakes");
    f.forEach(function (x) { E.ALUR.forEach(function (k) { if (k !== "faktur") E.isiKertas(d, k).forEach(function (y) { var c = E.cocokkan(d, "faktur." + x[0], k + "." + y[0]), c2 = E.cocokkan(d, k + "." + y[0], "faktur." + x[0]); ok(JSON.stringify(c) === JSON.stringify(c2), "order matters"); if (c.temu) { temu[c.temu] = 1; ok(x[2] !== y[2], i + " equal but marked " + x[2]); } }); }); });
    ok(Object.keys(temu).sort().join() === d.salah.slice().sort().join(), i + " found " + Object.keys(temu)); ok(E.harusBayar(d) !== d.fq * d.fp || (d.salah.indexOf("harga") < 0 && d.salah.indexOf("jumlah") < 0), "payment");
    ok(E.nilaiDokumen(d, { runut: true, temu: d.salah, bayar: E.harusBayar(d), lingkar: E.CACAT, ganti: "kontrak" }) === 100, "perfect"); ok(E.nilaiDokumen(d, {}) === 0, "nothing"); });
});
test("the day: doing the five jobs in order without mistakes is on time; being late costs 10", function () {
  var m = E.MULAI; E.URUT.forEach(function (id) { m += E.TUGAS[id].lama; ok(m <= E.TUGAS[id].batas, id + " " + E.jam(m)); }); ok(m < E.PULANG, "home by five");
  ok(E.nilaiAkhir(90, "bank", 720) === 90 && E.nilaiAkhir(90, "bank", 721) === 80 && E.nilaiAkhir(5, "bank", 900) === 0, "late"); ok(E.jam(485) === "08.05", E.jam(485));
});
test("reasons: the sample is complete on every day, a bare claim or a number alone is not, and a wrong choice is not accepted", function () {
  HARI.forEach(function (h, i) { E.URUT.forEach(function (id) {
    var q = E.soalTulis(id, h, {}), c = q.contoh.map(function (x) { return x[0]; }).join(""); ok(E.periksaAlasan(q, c).join() === "true,true,true", i + " " + id + ": " + E.periksaAlasan(q, c) + " " + c); ok(!/undefined|NaN|null|[{}]/.test(c + q.tanya + q.minta), c); ok(["k", "d", "s"].every(function (k) { return q.contoh.some(function (x) { return x[1] === k; }); }), id + " parts");
    ok(E.periksaAlasan(q, "").join() === "false,false,false" && E.periksaAlasan(q, "karena 5").join() === "false,false,false", id + " too short"); ok(!E.periksaAlasan(q, "menurut saya itu yang terbaik untuk kantor ini")[2], id + " no link"); });
    var L = h.mesin.mesin.kecil.nm, G = h.gambar.unggul === "A" ? "B" : "A"; ok(!E.periksaAlasan(E.soalTulis("mesin", h, {}), "Saya memilih " + L + " karena harganya paling murah yaitu 6 juta")[0], "small machine accepted"); ok(!E.periksaAlasan(E.soalTulis("gambar", h, {}), "Rancangan " + G + " lebih baik karena jalurnya 80 cm saja")[0], "wrong plan accepted"); });
  var q = E.soalTulis("bank", HARI[3], {}); ok(E.periksaAlasan(q, "Sebaiknya memakai " + E.LOKET[HARI[3].bank.perlu.filter(function (x) { return x.id !== "garansi"; })[0].id][0] + " sebab lebih mudah dan cepat").join() === "true,false,true", "no data");
});
test("nothing of the exam is in the game, and no campus or class", function () { ok(!/Selaras Karya|Tiga Pilar|Lestari|Rini|Dimas|Polsri|Politeknik|\b\d[A-Z]{2}\b/.test(page), "found"); });

var g = hasil.filter(function (x) { return x[1]; }).length; hasil.forEach(function (x) { console.log((x[1] ? "FAIL  " : "ok    ") + x[0] + (x[1] ? "\n      " + x[1] : "")); });
console.log("\n" + (hasil.length - g) + " of " + hasil.length + " passed"); process.exitCode = g ? 1 : 0;
