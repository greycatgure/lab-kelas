/* Tests for Misi Terindeks: runs the rules between the ==TERINDEKS-ENGINE== markers in Node.
     node misi-terindeks/tests.js */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var page = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
var from = page.indexOf("/* ==TERINDEKS-ENGINE=="), to = page.indexOf("/* ==END-TERINDEKS-ENGINE== */");
var E = {}; vm.runInNewContext(page.slice(from, to), E);
var results = [];
function test(n, f) { try { f(); results.push({ n: n, ok: true }); } catch (e) { results.push({ n: n, ok: false, r: e.message }); } }
function ok(v, w) { if (!v) throw new Error(w); }

var SAMPLE = '<!doctype html>\n<html lang="id">\n<head>\n<meta charset="utf-8">\n<title>Kedai Senja</title>\n<style>h1{color:red}</style>\n</head>\n<body>\n<h1 class="hero"><span>Welcome</span> Kopi Nikmat</h1>\n<img src="logo.png" alt="">\n<img src="data:image/png;base64,AAAA">\n<img alt=\'Kopi\' src="kopi.jpg">\n<script>var t = `<img src="${x}" alt="Menu ${n}">`; var h = "<h1>bukan</h1><title>bukan</title>";</script>\n</body>\n</html>';

test("engine block found", function () { ok(from > 0 && to > from, "markers"); ["analisis", "terapkan", "bersihURL", "urlNetlifyOK", "cekJudul", "cekH1", "cekAlt", "robotsTxt", "sitemapXML", "skor"].forEach(function (f) { ok(typeof E[f] === "function", f); }); });

test("analysis reads title, H1, and the three real images, ignoring tags inside <script>", function () {
  var a = E.analisis(SAMPLE);
  ok(a.judul === "Kedai Senja", "title " + a.judul);
  ok(a.h1.length === 1 && a.h1[0] === "Welcome Kopi Nikmat", "h1 " + JSON.stringify(a.h1));
  ok(a.img.length === 3, "imgs " + a.img.length);
  ok(a.img[0].alt === "" && a.img[1].alt === null && a.img[2].alt === "Kopi", "alts");
  ok(!a.kanonik && !a.noindex, "flags");
  ok(E.analisis('<meta name="robots" content="noindex">').noindex, "noindex");
});

test("applying fixes changes only what was asked and leaves scripts untouched", function () {
  var out = E.terapkan(SAMPLE, { judul: "Kopi Susu Palembang | Kedai Senja", h1: "Kopi Susu & Teh di Palembang", alt: { 0: "Logo Kedai Senja", 1: "Segelas kopi susu", 2: "Kopi \"tubruk\" hitam" }, url: "https://kedai-senja.netlify.app" });
  var a = E.analisis(out);
  ok(a.judul === "Kopi Susu Palembang | Kedai Senja", "title " + a.judul);
  ok(a.h1[0] === "Kopi Susu & Teh di Palembang" && out.indexOf('<h1 class="hero">') > 0, "h1 keeps attributes");
  ok(a.img[0].alt === "Logo Kedai Senja" && a.img[1].alt === "Segelas kopi susu" && a.img[2].alt === "Kopi &quot;tubruk&quot; hitam", "alts " + JSON.stringify(a.img.map(function (g) { return g.alt; })));
  ok(a.kanonik && out.indexOf('<link rel="canonical" href="https://kedai-senja.netlify.app/">') > 0, "canonical");
  ok(out.indexOf('var t = `<img src="${x}" alt="Menu ${n}">`; var h = "<h1>bukan</h1><title>bukan</title>";') > 0, "script changed");
  ok(E.terapkan(out, { url: "https://kedai-senja.netlify.app" }).split("canonical").length === 2, "canonical added twice");
});

test("files without <title> or <head> still get a title and canonical", function () {
  var out = E.terapkan("<html><body><h1>Hai</h1></body></html>", { judul: "Judul Baru Yang Cukup Panjang", url: "https://a.netlify.app" });
  var a = E.analisis(out); ok(a.judul === "Judul Baru Yang Cukup Panjang" && a.kanonik, out);
});

test("Netlify address is cleaned and checked", function () {
  ok(E.bersihURL("kedai-senja.netlify.app/") === "https://kedai-senja.netlify.app", "1");
  ok(E.bersihURL("http://kedai-senja.netlify.app/index.html") === "https://kedai-senja.netlify.app", "2");
  ok(E.urlNetlifyOK("https://moonlit-sawine-d12395.netlify.app") && !E.urlNetlifyOK("https://kedai.com") && !E.urlNetlifyOK("https://"), "3");
});

test("title, H1 and alt checks", function () {
  var j = E.cekJudul("Kopi Susu Palembang | Kedai Senja", "kopi susu palembang"); ok(j.kata && j.panjang && j.jujur, JSON.stringify(j));
  ok(!E.cekJudul("Kedai Senja", "kopi susu palembang").kata, "missing keyword");
  ok(!E.cekJudul("Kopi Susu Terbaik di Palembang | Kedai", "kopi susu palembang").jujur, "hype");
  ok(E.cekH1("Kopi Susu Gula Aren", "kopi susu palembang").kata, "h1 without city ok");
  ok(!E.cekH1("Kelezatan Nyata", "kopi susu palembang").kata, "slogan h1");
  ok(E.cekAlt("Segelas kopi susu di meja kayu") && !E.cekAlt("IMG_2034.jpg") && !E.cekAlt("gambar 1") && !E.cekAlt("") && !E.cekAlt("Roti ${m.n}"), "alt");
});

test("robots.txt and sitemap.xml are valid for the given address", function () {
  var r = E.robotsTxt("https://a.netlify.app", true);
  ok(/^User-agent: \*\nAllow: \//.test(r) && r.indexOf("User-agent: GPTBot") > 0 && /Sitemap: https:\/\/a\.netlify\.app\/sitemap\.xml/.test(r), r);
  ok(E.robotsTxt("https://a.netlify.app", false).indexOf("GPTBot") < 0, "no block");
  var x = E.sitemapXML("https://a.netlify.app", "2026-12-23");
  ok(/^<\?xml version="1.0" encoding="UTF-8"\?>/.test(x) && x.indexOf("<loc>https://a.netlify.app/</loc>") > 0, x);
});

test("score adds up to 100", function () {
  var all = {}; Object.keys(E.BOBOT).forEach(function (k) { all[k] = true; });
  ok(E.skor(all) === 100 && E.skor({}) === 0, "score");
});

test("page rules: canonical, Indonesian, no outside scripts, copy and export/import, no em dashes", function () {
  ok(page.indexOf('<link rel="canonical" href="https://bertliussaza.me/lab/misi-terindeks/">') > 0, "canonical");
  ok(/<html lang="id">/.test(page) && !/<script[^>]+src=/i.test(page), "lang/scripts");
  ["Export jawaban", "Import jawaban", "Salin teks"].forEach(function (t) { ok(page.indexOf(t) > 0, t); });
  ok(page.indexOf("\u2014") < 0, "em dash");
  ok(page.indexOf("Roti Berkah") < 0 && page.indexOf("Bunda") < 0, "old example still in page");
});

var failed = results.filter(function (r) { return !r.ok; });
results.forEach(function (r) { console.log((r.ok ? "ok   " : "FAIL ") + r.n + (r.ok ? "" : "\n     " + r.r)); });
console.log("\n" + (results.length - failed.length) + " of " + results.length + " passed");
process.exit(failed.length ? 1 : 0);
