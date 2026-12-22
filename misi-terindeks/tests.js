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
function pilih(fn) { var p = {}; E.BOT.forEach(function (b) { p[b.id] = fn(b); }); return p; }

test("engine block found", function () { ok(from > 0 && to > from, "markers"); ["parseRobots", "boleh", "robotsDariPilihan", "cekPintu", "namaTersimpan", "sitemapXML", "cekSitemap", "cekProperti", "nilaiSEO", "peringkat", "poinSEO", "poinMisi", "nilaiAkhir", "robotsUntuk", "bersihURL"].forEach(function (f) { ok(typeof E[f] === "function", f); }); });

test("robots.txt follows Google's rules", function () {
  var r = E.parseRobots("User-agent: *\nDisallow: /\n\nUser-agent: Googlebot\nDisallow: /menu");
  ok(E.boleh(r, "Googlebot", "/") && !E.boleh(r, "Googlebot", "/menu.html") && !E.boleh(r, "GPTBot", "/"), "groups");
  ok(E.boleh(E.parseRobots("User-agent: *\nDisallow: /a\nAllow: /a"), "x", "/a"), "Allow wins tie");
  ok(E.boleh(E.parseRobots("User-agent: *\nDisallow:"), "x", "/"), "empty Disallow");
  var r5 = E.parseRobots("User-agent: GPTBot\nUser-agent: ClaudeBot\nDisallow: /"); ok(!E.boleh(r5, "ClaudeBot", "/") && E.boleh(r5, "Googlebot", "/"), "stacked agents");
});

test("door choices: the starting state (all refused) fails, Bunda's wish passes, each mistake is caught", function () {
  ok(!E.cekPintu(E.robotsDariPilihan(pilih(function () { return false; }), false)).semua, "start passes");
  var benar = pilih(function (b) { return b.jenis === "cari"; });
  ok(E.cekPintu(E.robotsDariPilihan(benar, true)).semua, "right answer fails");
  ok(!E.cekPintu(E.robotsDariPilihan(benar, false)).peta, "missing sitemap not caught");
  ok(!E.cekPintu(E.robotsDariPilihan(pilih(function () { return true; }), true)).latih, "training bots allowed not caught");
  var g = Object.assign({}, benar); g.Googlebot = false; ok(!E.cekPintu(E.robotsDariPilihan(g, true)).cari, "Googlebot refused not caught");
  var r = E.parseRobots(E.robotsDariPilihan(benar, true)); ok(E.boleh(r, "Bingbot", "/"), "unknown bots allowed by *");
});

test("Notepad trap: text type adds .txt; All files keeps the name", function () {
  ok(E.namaTersimpan("sitemap.xml", "txt") === "sitemap.xml.txt", "xml as txt");
  ok(E.namaTersimpan("robots.txt", "txt") === "robots.txt", "robots stays");
  ok(E.namaTersimpan("sitemap.xml", "semua") === "sitemap.xml", "all files");
  ok(E.namaTersimpan("", "txt") === "Tanpa judul.txt", "empty name");
});

test("sitemap: only the https address without index.html is right", function () {
  E.ALAMAT_PETA.forEach(function (a) { ok(E.cekSitemap(E.sitemapXML([a.v], "2026-12-23")).benar === a.benar, a.v); });
  ok(!E.cekSitemap("").ada, "empty");
  ok(/^<\?xml version="1.0" encoding="UTF-8"\?>/.test(E.sitemapXML([E.SITUS + "/"], "2026-12-23")), "xml header");
});

test("Search Console property: only URL prefix with the exact https address", function () {
  var H = E.SITUS.replace("https://", "");
  ok(!E.cekProperti("domain", H).ok, "domain");
  ok(!E.cekProperti("url", "http://" + H + "/").ok, "http");
  ok(!E.cekProperti("url", H).ok, "no scheme");
  ok(!E.cekProperti("url", "https://www." + H + "/").ok, "www");
  ok(E.cekProperti("url", E.SITUS + "/").ok && E.cekProperti("url", E.SITUS.toUpperCase().replace("HTTPS", "https")).ok, "right");
});

var GOOD = { judul: "Roti Lembut Palembang Rp5.000 | Roti Berkah Bunda", h1: "Roti Lembut Palembang, Rp5.000 per Buah", pembuka: "Roti Berkah Bunda menjual roti lembut Classic Bread seharga Rp5.000 per buah, tanpa pengawet dan dipanggang tiap pagi. Toko utama ada di Sukajaya, Palembang. Pesan lewat WhatsApp, gratis ongkir se-Kota Palembang untuk belanja Rp100.000.", alt: "Roti Classic Bread dengan taburan keju dan meses coklat" };
var START = { judul: "Roti Berkah Bunda", h1: "Kelembutan & Kelezatan Nyata", pembuka: "Roti lembut tanpa bahan pengawet, dipanggang segar setiap hari. Rasanya setara merek ternama, harganya tetap bersahabat.", alt: "" };
var CHAIN = { googleBoleh: true, terindeks: true, aiBoleh: true };

test("SEO: hype like \"setara merek ternama\" is caught", function () { ok(!E.cekPembuka("Roti lembut di Palembang, rasanya setara merek ternama.").jujur, "hype"); });

test("SEO: good page wins brand and product+city and gets cited; template page does not; generic stays far", function () {
  var s = E.nilaiSEO(GOOD); ok(s.mutu === 15, "mutu " + s.mutu);
  var pr = E.peringkat(s, CHAIN); ok(pr.merek === 1 && pr.produk <= 3 && pr.umum >= 40 && pr.ai, JSON.stringify(pr));
  ok(E.poinSEO(s, pr) === 20, "points " + E.poinSEO(s, pr));
  var s0 = E.nilaiSEO(START), p0 = E.peringkat(s0, CHAIN); ok(p0.produk > 10 && !p0.ai && E.poinSEO(s0, p0) <= 6, JSON.stringify(p0));
});

test("chain: blocked Googlebot or no Search Console means no ranking; blocked AI search bots mean no citation", function () {
  var s = E.nilaiSEO(GOOD);
  ok(E.peringkat(s, { googleBoleh: false, terindeks: true, aiBoleh: true }).merek === null, "blocked");
  ok(E.peringkat(s, { googleBoleh: true, terindeks: false, aiBoleh: true }).sebab === "indeks", "not indexed");
  ok(!E.peringkat(s, { googleBoleh: true, terindeks: true, aiBoleh: false }).ai, "AI blocked");
});

test("scores: 20 per mission, mistakes and hints cost 2 each, floor 6; 100 is an A", function () {
  ok(E.poinMisi(0, 0) === 20 && E.poinMisi(2, 1) === 14 && E.poinMisi(20, 0) === 6, "mission");
  ok(E.nilaiAkhir({ m1: 20, m2: 20, m3: 20, m4: 20, m5: 20, m6: 20 }).total === 100 && E.nilaiAkhir({ m1: 20, m2: 20, m3: 20, m4: 20, m5: 20, m6: 20 }).huruf === "A" && E.nilaiAkhir({}).huruf === "D", "grade");
});

test("starter kit for a team site", function () {
  ok(E.bersihURL("namatim.netlify.app/") === "https://namatim.netlify.app" && E.bersihURL("http://x.netlify.app") === "https://x.netlify.app", "url");
  var r = E.parseRobots(E.robotsUntuk("https://x.netlify.app", true));
  ok(E.boleh(r, "Googlebot", "/") && E.boleh(r, "OAI-SearchBot", "/") && !E.boleh(r, "GPTBot", "/") && r.sitemap[0] === "https://x.netlify.app/sitemap.xml", "kit");
});

test("page rules: canonical, Indonesian, no outside scripts, export/import, copy text, no em dashes in player text", function () {
  ok(page.indexOf('<link rel="canonical" href="https://bertliussaza.me/lab/misi-terindeks/">') > 0, "canonical");
  ok(/<html lang="id">/.test(page) && !/<script[^>]+src=/i.test(page), "lang/scripts");
  ["Export jawaban", "Import jawaban", "Copy semua teks", "Petunjuk"].forEach(function (t) { ok(page.indexOf(t) > 0, t); });
  ok(page.indexOf("\u2014") < 0, "em dash found");
});

var failed = results.filter(function (r) { return !r.ok; });
results.forEach(function (r) { console.log((r.ok ? "ok   " : "FAIL ") + r.n + (r.ok ? "" : "\n     " + r.r)); });
console.log("\n" + (results.length - failed.length) + " of " + results.length + " passed");
process.exit(failed.length ? 1 : 0);
