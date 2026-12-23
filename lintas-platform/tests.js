/* Tests for Studio Lintas. Runs the game's rules (the block between the
   ==LINTAS-ENGINE== markers in index.html) in Node, without a page.

     node lintas-platform/tests.js     one line per test; exit code 1 if any fails */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var page = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
var from = page.indexOf("/* ==LINTAS-ENGINE=="), to = page.indexOf("/* ==END-LINTAS-ENGINE== */");
var E = {};
vm.runInNewContext(page.slice(from, to), E);

var results = [];
function test(name, fn) { try { fn(); results.push({ name: name, ok: true }); } catch (e) { results.push({ name: name, ok: false, reason: e && e.message ? e.message : String(e) }); } }
function ok(v, what) { if (!v) throw new Error(what); }
var TEAMS = ["lavojoy", "bakso", "holly", "songket", "fotokrong"];

function idealTulis(tim) {
  var T = E.TIM[tim], s = { pembuka: "jawab", subjudul: "tanya", klaim: {}, cek: {}, afPos: "tengah", ungkap: true, sponsored: true, taut: true };
  T.klaim.forEach(function (c) { s.klaim[c.id] = c.risiko === "bahaya" ? "buang" : "masuk"; if (c.risiko === "cek") s.cek[c.id] = true; });
  return s;
}
function burukTulis(tim) {
  var T = E.TIM[tim], s = { pembuka: "basa", subjudul: "nyata", klaim: {}, cek: {}, afPos: "atas", ungkap: false, sponsored: false, taut: false, jawaban: "Di era digital semuanya dijamin terbaik." };
  T.klaim.forEach(function (c) { s.klaim[c.id] = "masuk"; });
  return s;
}
function jawabanBaik(tim, frasa) { return "Menurut catatan tim, " + frasa + " dibahas di artikel ini dengan 3 contoh nyata dan sumber yang bisa dicek pembaca sebelum memutuskan."; }

test("engine: the block between the markers is found and defines the rules", function () {
  ok(from > 0 && to > from, "markers not found");
  ["acak", "nilaiBedah", "tersingkir", "nilaiPeta", "petaTerbaik", "poinPeta", "cekJawaban", "nilaiTulisan", "cekHook", "simUtas", "poinUtas", "dasbor", "mingguKedua", "terlemah", "kebenaran", "poinAnalitik", "proyeksi", "poinRencana", "nilaiAkhir"].forEach(function (f) { ok(typeof E[f] === "function", f + " missing"); });
  ok(JSON.stringify(Object.keys(E.TIM).sort()) === JSON.stringify(TEAMS.slice().sort()), "teams");
});

test("every team has complete data: 4 hypotheses, 6 evidence cards, 9 keywords, 4 claims, one best challenge answer", function () {
  TEAMS.forEach(function (t) {
    var T = E.TIM[t];
    ok(T.bedah.hip.length === 4 && T.bedah.kartu.length === 6, t + ": bedah size");
    ok(T.bedah.hip.some(function (h) { return h.id === T.bedah.benar; }), t + ": true cause missing");
    ok(T.kata.length === 9, t + ": 9 keywords");
    var ids = T.kata.map(function (k) { return k.id; });
    ok(ids.filter(function (x, i) { return ids.indexOf(x) === i; }).length === 9, t + ": duplicate keyword id");
    ok(T.kata.some(function (k) { return k.luas; }), t + ": no broad keyword for a pillar");
    ok(T.klaim.length === 4 && ["aman", "cek", "bahaya"].every(function (r) { return T.klaim.some(function (c) { return c.risiko === r; }); }), t + ": claim risks");
    ok(["pagi", "siang", "malam", "larut"].every(function (k) { return T.jam[k] > 0; }), t + ": posting hours");
    ok(T.tantangan.opsi.filter(function (o) { return o.poin === 10; }).length === 1, t + ": challenge best answer");
  });
});

test("audit: no evidence card rules out the true cause, and three cards are enough to rule out every wrong one", function () {
  TEAMS.forEach(function (t) {
    var B = E.TIM[t].bedah, ids = B.kartu.map(function (k) { return k.id; }), found = false;
    B.kartu.forEach(function (k) { ok(k.buang.indexOf(B.benar) < 0, t + ": " + k.id + " rules out the true cause"); });
    for (var a = 0; a < 6; a++) for (var b = a + 1; b < 6; b++) for (var c = b + 1; c < 6; c++) {
      var g = E.tersingkir(t, [ids[a], ids[b], ids[c]]);
      if (B.hip.filter(function (h) { return h.id !== B.benar; }).every(function (h) { return g[h.id]; })) found = true;
    }
    ok(found, t + ": not solvable with 3 cards");
    ok(E.nilaiBedah(t, ids.slice(0, 3), B.benar).poin >= 6, t + ": correct answer scores");
    ok(E.nilaiBedah(t, [], "h2").poin === 2, t + ": wrong answer scores 2");
  });
});

test("pillar map: the best map scores 20 and avoids every trap; traps cost points", function () {
  TEAMS.forEach(function (t) {
    var best = E.petaTerbaik(t), r = E.poinPeta(t, best.pilar, best.klaster);
    ok(r.poin === 20, t + ": best map scores " + r.poin);
    ok(E.TIM[t].kata.filter(function (k) { return k.id === best.pilar; })[0].luas, t + ": best pillar is not broad");
    ok(!r.catatan.some(function (c) { return /^(kanibal|bentrok|sepi|luar|pilar-sempit|berat)/.test(c); }), t + ": best map has a trap: " + r.catatan.join());
  });
  // A narrow pillar or a near-zero keyword is clearly worse.
  var f = E.poinPeta("fotokrong", "b", ["c", "d", "e", "f"]); ok(f.poin <= 12, "fotokrong: dead keyword as pillar scores " + f.poin);
  var h = E.poinPeta("holly", "a", ["b", "c", "d", "h"]); ok(h.poin <= 10 && h.catatan.filter(function (c) { return /^bentrok/.test(c); }).length === 4, "holly: existing articles as clusters scores " + h.poin);
  var l = E.poinPeta("lavojoy", "a", ["b", "c", "d", "e"]); ok(l.catatan.indexOf("kanibal:c") >= 0, "lavojoy: two origin keywords should cannibalise");
});

test("answer checks: a direct, factual answer passes; filler and hype fail", function () {
  var g = E.cekJawaban("Lavojoy adalah merek perawatan rambut dan badan yang dijual di 4 toko daring, dengan varian untuk rambut rontok dan ketombe menurut deskripsi resminya.", "lavojoy");
  ok(g.keyword && g.panjang && g.fakta && g.jujur && g.langsung, "good answer fails: " + JSON.stringify(g));
  var b = E.cekJawaban("Di era digital ini semua orang pasti suka.", "lavojoy");
  ok(!b.keyword && !b.panjang && !b.jujur && !b.langsung, "bad answer passes");
});

test("writing desk: ideal choices beat poor ones by a wide margin for every team", function () {
  TEAMS.forEach(function (t) {
    var best = E.petaTerbaik(t), frasa = E.TIM[t].kata.filter(function (k) { return k.id === best.pilar; })[0].frasa;
    var s = idealTulis(t); s.jawaban = jawabanBaik(t, frasa);
    var a = E.nilaiTulisan(t, s, best), z = E.nilaiTulisan(t, burukTulis(t), best);
    ok(a.poin >= 17, t + ": ideal writing scores " + a.poin);
    ok(z.poin <= 9, t + ": poor writing scores " + z.poin);
    ok(a.percaya > 0 && z.percaya <= -40, t + ": trust effects " + a.percaya + "/" + z.percaya);
    ok(a.ai >= 60, t + ": ideal answer should be quotable by AI");
  });
});

test("Threads: same seed gives the same result; a good thread beats a weak one over 200 seeds", function () {
  TEAMS.forEach(function (t) {
    var good = { slot: ["hook", "poin", "bukti", "afiliasi", "cta"], hook: "Kenapa 3 dari 5 orang salah pilih " + E.TIM[t].nama.split(" ")[0] + "? Ini yang kami temukan.", ungkap: true, jam: Object.keys(E.TIM[t].jam).sort(function (a, b) { return E.TIM[t].jam[b] - E.TIM[t].jam[a]; })[0], frasa: "" };
    var weak = { slot: ["hook", "cta", "afiliasi", "afiliasi", "poin"], hook: "HALO GUYS DIJAMIN WAJIB BACA", ungkap: false, jam: Object.keys(E.TIM[t].jam).sort(function (a, b) { return E.TIM[t].jam[a] - E.TIM[t].jam[b]; })[0], frasa: "" };
    ok(JSON.stringify(E.simUtas(t, good, 70, 1.2, 99)) === JSON.stringify(E.simUtas(t, good, 70, 1.2, 99)), t + ": not deterministic");
    var win = 0;
    for (var s = 1; s <= 200; s++) if (E.simUtas(t, good, 70, 1.2, s).views > E.simUtas(t, weak, 50, 0.85, s).views) win++;
    ok(win >= 190, t + ": good thread wins only " + win + "/200");
    ok(E.poinUtas(t, E.simUtas(t, good, 70, 1.2, 7)) >= 12, t + ": good thread points");
    ok(E.poinUtas(t, E.simUtas(t, weak, 50, 0.85, 7)) <= 6, t + ": weak thread points");
    var r = E.simUtas(t, good, 70, 1.2, 3);
    ok(Math.abs(r.er - (r.suka + r.balas + r.repost + r.kutip) / r.views * 100) < 0.06, t + ": shown ER matches its formula");
  });
});

test("dashboard: CTR shown matches clicks over impressions; confounds make an honest claim 'belum'", function () {
  TEAMS.forEach(function (t) {
    var best = E.petaTerbaik(t), frasa = E.TIM[t].kata.filter(function (k) { return k.id === best.pilar; })[0].frasa;
    var s = idealTulis(t); s.jawaban = jawabanBaik(t, frasa);
    var w = E.nilaiTulisan(t, s, best);
    for (var seed = 1; seed <= 300; seed++) {
      var u = E.simUtas(t, { slot: ["hook", "poin", "bukti", "afiliasi", "cta"], hook: "Berapa harga yang wajar untuk " + frasa + "?", ungkap: true, jam: "malam", frasa: frasa }, 70, w.konv, seed);
      var d = E.dasbor(t, best, w, u, seed);
      ok(Math.abs(d.google.ctr - d.google.klik / d.google.tay * 100) < 0.06, t + ": CTR does not match its formula");
      var lemah = E.terlemah(d), fix = { ctr: "f1", er: "f2", konv: "f3" }[lemah];
      var post = E.mingguKedua(t, d, fix, seed).data, kb = E.kebenaran(t, lemah, d, post), benar = kb.v;
      var kanal = { ctr: "google", er: "utas", konv: "afiliasi" }[lemah], T = E.TIM[t];
      ok(Math.abs(post.google.ctr - post.google.klik / post.google.tay * 100) < 0.06, t + ": week-2 CTR does not match its formula");
      ok(Math.abs(post.af.konv - post.af.pesanan / post.af.klik * 100) < 0.06, t + ": week-2 conversion does not match its formula");
      if (T.ganggu && T.ganggu.kena.indexOf(kanal) >= 0) ok(benar === "belum" && kb.sebab === "ganggu", t + ": a confounded week was judged " + benar);
      else ok(benar === "berhasil" || kb.sebab === "kecil", t + " seed " + seed + ": the right fix on a clean week with enough data was judged " + benar + "/" + kb.sebab);
      ok(E.poinAnalitik(d.utas.er, d.google.ctr, d, fix, lemah, benar, benar) === 15, t + ": a perfect dashboard stage is 15");
    }
  });
});

test("roadmap: probabilities fall as targets rise, and the seasonal team is rewarded for using its season", function () {
  var dasar = { trafik: 20, er: 4, pesanan: 3 }, plan = [["artikel", "utas", "afiliasi"], ["artikel", "update", "afiliasi"], ["artikel", "utas", "kolab"]];
  var lo = E.proyeksi("bakso", dasar, plan, { trafik: 20, er: 4, pesanan: 3 }, 70, 5, 400);
  var hi = E.proyeksi("bakso", dasar, plan, { trafik: 60, er: 8, pesanan: 12 }, 70, 5, 400);
  ["trafik", "er", "pesanan"].forEach(function (k) { ok(lo.p[k] >= 0 && lo.p[k] <= 1 && hi.p[k] <= lo.p[k], k + ": not monotonic"); });
  var tidak = [["utas", "utas", "utas"], ["utas", "utas", "utas"], ["afiliasi", "afiliasi", "afiliasi"]];
  ok(E.poinRencana("holly", plan, lo) > E.poinRencana("holly", tidak, lo), "holly: using Lebaran season should score higher");
});

test("full play: good play earns an A or B for every team, careless play earns D", function () {
  TEAMS.forEach(function (t) {
    var T = E.TIM[t], best = E.petaTerbaik(t), frasa = T.kata.filter(function (k) { return k.id === best.pilar; })[0].frasa;
    var ids = T.bedah.kartu.map(function (k) { return k.id; });
    var s = idealTulis(t); s.jawaban = jawabanBaik(t, frasa);
    var w = E.nilaiTulisan(t, s, best), trust = Math.min(100, 70 + w.percaya);
    var u = E.simUtas(t, { slot: ["hook", "poin", "bukti", "afiliasi", "cta"], hook: "Berapa harga yang wajar untuk " + frasa + "?", ungkap: true, jam: "malam", frasa: frasa }, trust, w.konv, 11);
    var d = E.dasbor(t, best, w, u, 11), lemah = E.terlemah(d), fix = { ctr: "f1", er: "f2", konv: "f3" }[lemah], post = E.mingguKedua(t, d, fix, 12).data;
    var benar = E.kebenaran(t, lemah, d, post).v;
    var good = { bedah: E.nilaiBedah(t, ids.slice(0, 3), T.bedah.benar).poin, pilar: 20, tulis: w.poin, utas: E.poinUtas(t, u), analitik: E.poinAnalitik(d.utas.er, d.google.ctr, d, fix, lemah, benar, benar), rencana: 8, tantangan: 10 };
    var g = E.nilaiAkhir(good, trust);
    ok(g.huruf === "A" || g.huruf === "B", t + ": good play gets " + g.akhir);
    var bad = { bedah: 2, pilar: 6, tulis: E.nilaiTulisan(t, burukTulis(t), best).poin, utas: 4, analitik: 1, rencana: 2, tantangan: 0 };
    ok(E.nilaiAkhir(bad, 10).huruf === "D", t + ": careless play is not a D");
  });
});

test("dashboard variety: across play styles each team meets more than one weakest indicator, all three appear, and most weeks have enough data", function () {
  var semua = {};
  TEAMS.forEach(function (t) {
    var best = E.petaTerbaik(t), frasa = E.TIM[t].kata.filter(function (k) { return k.id === best.pilar; })[0].frasa, L = {}, kecil = 0, n = 0;
    [["jawab", "tanya", "tengah"], ["cerita", "nyata", "bawah"], ["jawab", "nyata", "atas"]].forEach(function (gaya) {
      var s = idealTulis(t); s.pembuka = gaya[0]; s.subjudul = gaya[1]; s.afPos = gaya[2]; s.jawaban = jawabanBaik(t, frasa);
      var w = E.nilaiTulisan(t, s, best);
      for (var seed = 1; seed <= 100; seed++) {
        var u = E.simUtas(t, { slot: ["hook", "poin", "bukti", "afiliasi", "cta"], hook: "Berapa harga yang wajar untuk " + frasa + "?", ungkap: true, jam: "malam", frasa: frasa }, 70, w.konv, seed);
        var d = E.dasbor(t, best, w, u, seed), l = E.terlemah(d); L[l] = 1; semua[l] = 1; n++;
        var fix = { ctr: "f1", er: "f2", konv: "f3" }[l];
        if (E.kebenaran(t, l, d, E.mingguKedua(t, d, fix, seed).data).sebab === "kecil") kecil++;
      }
    });
    // Bakso is meant to hit conversion: its affiliate product is not the shop's own bakso.
    if (t === "bakso") ok(L.konv, "bakso: conversion should be its weak spot");
    else ok(Object.keys(L).length >= 2, t + ": always the same weakest indicator " + Object.keys(L));
    // Songket is a small niche shop: tiny samples are part of its lesson, but not every week.
    ok(kecil / n <= (t === "songket" ? 0.85 : 0.5), t + ": too many weeks with too little data (" + kecil + "/" + n + ")");
  });
  ok(Object.keys(semua).length === 3, "not every indicator is ever the weakest: " + Object.keys(semua));
});

test("page: canonical, Indonesian, no outside scripts, and Export/Import jawaban in the menu", function () {
  ok(/<link rel="canonical" href="https:\/\/bertliussaza\.me\/lab\/lintas-platform\/">/.test(page), "canonical");
  ok(/<html lang="id">/.test(page), "lang id");
  ok(!/<script[^>]+src=(?!"\.\.\/(?:progres\/progres|lab-kit\/kit|lab-kit\/tema)\.js")/i.test(page), "outside script");
  ok(page.indexOf("Export jawaban") > 0 && page.indexOf("Import jawaban") > 0 && page.indexOf("Copy semua teks") > 0, "export/import");
});

var failed = results.filter(function (r) { return !r.ok; });
results.forEach(function (r) { console.log((r.ok ? "ok   " : "FAIL ") + r.name + (r.ok ? "" : "\n     " + r.reason)); });
console.log("\n" + (results.length - failed.length) + " of " + results.length + " passed");
process.exit(failed.length ? 1 : 0);
