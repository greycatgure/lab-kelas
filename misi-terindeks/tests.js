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
var IDEAL = "User-agent: *\nDisallow: /draf/\nDisallow: /tugas/\n\nUser-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: Google-Extended\nDisallow: /\n\nSitemap: " + E.SITUS + "/sitemap.xml";

test("engine block found", function () { ok(from > 0 && to > from, "markers"); ["parseRobots", "boleh", "cekKeinginan", "rayap", "nilaiPeta", "nilaiGSC", "nilaiSEO", "peringkat", "poinSEO", "nilaiAkhir", "sitemapXML", "robotsUntuk"].forEach(function (f) { ok(typeof E[f] === "function", f); }); });

test("robots.txt follows Google's rules: most specific group, longest match, Allow wins ties", function () {
  var r = E.parseRobots("User-agent: *\nDisallow: /\n\nUser-agent: Googlebot\nDisallow: /menu");
  ok(E.boleh(r, "Googlebot", "/") === true, "Googlebot ignores * group");
  ok(E.boleh(r, "Googlebot", "/menu.html") === false, "Googlebot blocked from /menu prefix");
  ok(E.boleh(r, "GPTBot", "/") === false, "others follow *");
  var r2 = E.parseRobots("User-agent: *\nDisallow: /draf/\nAllow: /draf/publik.html");
  ok(E.boleh(r2, "x", "/draf/publik.html") && !E.boleh(r2, "x", "/draf/a.html"), "longest match");
  var r3 = E.parseRobots("User-agent: *\nDisallow: /a\nAllow: /a");
  ok(E.boleh(r3, "x", "/a"), "Allow wins tie");
  var r4 = E.parseRobots("User-agent: *\nDisallow:");
  ok(E.boleh(r4, "x", "/anything"), "empty Disallow allows");
  var r5 = E.parseRobots("User-agent: GPTBot\nUser-agent: ClaudeBot\nDisallow: /");
  ok(!E.boleh(r5, "ClaudeBot", "/") && E.boleh(r5, "Googlebot", "/"), "stacked user-agents form one group");
  var r6 = E.parseRobots("User-agent: *\nDisallow: /*.html$");
  ok(!E.boleh(r6, "x", "/a.html") && E.boleh(r6, "x", "/a.html?x=1"), "wildcard and $");
});

test("starting robots.txt fails Bunda's wishes; the ideal file meets all four", function () {
  ok(E.cekKeinginan(E.ROBOTS_AWAL).jumlah <= 1, "start too good");
  var k = E.cekKeinginan(IDEAL); ok(k.jumlah === 4, JSON.stringify(k));
  ok(E.nilaiRobots(IDEAL, 1).poin === 25, "ideal first try = 25");
  ok(E.nilaiRobots(IDEAL, 4).poin < 25, "more tries cost points");
  ok(!E.cekKeinginan("User-agent: *\nDisallow: /draf/\nDisallow: /tugas/\nSitemap: " + E.SITUS + "/sitemap.xml").latih, "training bots must be blocked");
  ok(!E.cekKeinginan(IDEAL.replace("sitemap.xml", "sitemap.html")).peta, "sitemap.html is not the sitemap");
  // Trap: Googlebot group without private rules
  ok(!E.cekKeinginan(IDEAL + "\n\nUser-agent: Googlebot\nAllow: /").pribadi, "Googlebot own group leaks private folders");
  // Every wrong cell in the matrix is reported against expectations
  var m = E.matriks(IDEAL); for (var b = 0; b < m.length; b++) for (var p = 0; p < m[b].length; p++) ok(m[b][p] === E.harap(b, p), "ideal matrix mismatch " + b + "," + p);
});

test("crawl: without sitemap the orphan page is never found; with the right sitemap all pages are read by day 3", function () {
  var none = E.rayap([], [], 5, 3);
  ok(!none.dibaca["/pesan-snack-box.html"], "orphan found without help");
  var good = E.PENTING.slice(), sim = E.rayap(good, ["t1", "t2", "t3"], 5, 3);
  ok(sim.selesai && sim.selesai <= 3, "all by day 3, got " + sim.selesai);
  ok(E.nilaiPeta(good, ["t1", "t2", "t3"]).poin === 25, "perfect sitemap = 25, got " + E.nilaiPeta(good, ["t1", "t2", "t3"]).poin);
  var all = E.HAL.map(function (h) { return h.p; }), bad = E.nilaiPeta(all, []);
  ok(bad.poin <= 12 && bad.salah === 4, "junk sitemap scores " + bad.poin);
  ok(E.nilaiPeta([], []).poin <= 6, "empty sitemap scores " + E.nilaiPeta([], []).poin);
  var blocked = E.rayap(good, ["t1"], 5, 3, function (p) { return p !== "/roti-sobek.html"; });
  ok(!blocked.dibaca["/roti-sobek.html"], "robots block respected");
});

test("sitemap.xml output is valid-looking XML with one url per page", function () {
  var x = E.sitemapXML("https://a.netlify.app", ["/", "/menu.html"], "2026-12-23");
  ok(/^<\?xml version="1.0" encoding="UTF-8"\?>/.test(x) && (x.match(/<url>/g) || []).length === 2 && x.indexOf("<loc>https://a.netlify.app/menu.html</loc>") > 0, "xml");
});

test("Search Console: correct path scores 25, careless path scores low", function () {
  var aksi = {}; E.GSC.masalah.forEach(function (m) { aksi[m.p] = m.benar; });
  var best = E.nilaiGSC({ properti: "https", cara: "meta", peta: "a", aksi: aksi, minta: ["/tentang.html", "/pesan-snack-box.html"], salahLangkah: 0 });
  ok(best.poin === 25, "best " + best.poin);
  var worst = E.nilaiGSC({ properti: "https", cara: "file", peta: "a", aksi: {}, minta: ["/test.html", "/index.html"], salahLangkah: 5 });
  ok(worst.poin <= 6, "worst " + worst.poin);
  ok(E.GSC.properti.filter(function (o) { return o.benar; }).length === 1 && E.GSC.peta.filter(function (o) { return o.benar; }).length === 1, "one right property and sitemap answer");
});

var GOOD = { judul: "Roti Sobek Palembang | Roti Berkah Bunda", h1: "Roti Sobek Isi Coklat dan Keju", pembuka: "Roti Berkah Bunda menjual roti sobek isi coklat dan keju seharga Rp25.000 per loyang di Jl. Kancil Putih, Palembang. Toko buka setiap hari pukul 07.00 sampai 20.00, dan roti sobek bisa dipesan lewat WhatsApp 0812-0000-0000 untuk acara keluarga.", alt: "Roti sobek coklat keju Roti Berkah Bunda dalam loyang", skema: { nama: 1, alamat: 1, jam: 1, telepon: 1, harga: 1 } };
var START = { judul: "Roti Sobek | Home", h1: "Selamat Datang", pembuka: "Di era digital saat ini, roti menjadi makanan favorit semua orang. Kami menjual roti yang paling enak.", alt: "IMG_2034.jpg", skema: {} };
var CHAIN = { googleBolehMenu: true, menuTerbaca: true, aiBoleh: true, pesanTerindeks: true };

test("SEO: a good page reaches the top 3 for product+city, #1 for brand, gets cited by AI; generic keyword stays far", function () {
  var s = E.nilaiSEO(GOOD); ok(s.mutu === 20, "mutu " + s.mutu + JSON.stringify(s.b));
  var pr = E.peringkat(s, CHAIN); ok(pr.merek === 1 && pr.produk <= 3 && pr.umum >= 40 && pr.ai, JSON.stringify(pr));
  ok(E.poinSEO(s, pr) === 25, "points " + E.poinSEO(s, pr));
  var s0 = E.nilaiSEO(START), p0 = E.peringkat(s0, CHAIN); ok(p0.produk > 10 && !p0.ai && E.poinSEO(s0, p0) <= 6, JSON.stringify(p0));
});

test("chain: blocked AI bots mean no AI citation; blocked or unread page means not ranking at all", function () {
  var s = E.nilaiSEO(GOOD);
  ok(!E.peringkat(s, { googleBolehMenu: true, menuTerbaca: true, aiBoleh: false }).ai, "AI cited while blocked");
  var p = E.peringkat(s, { googleBolehMenu: false, menuTerbaca: true, aiBoleh: true }); ok(p.merek === null && !p.ai, "ranked while blocked");
  ok(E.peringkat(s, { googleBolehMenu: true, menuTerbaca: false, aiBoleh: true }).produk === null, "ranked while unread");
});

test("starter kit: robots for a team URL, http becomes https, training block optional", function () {
  ok(E.bersihURL("namatim.netlify.app/") === "https://namatim.netlify.app", "url");
  ok(E.bersihURL("http://x.netlify.app") === "https://x.netlify.app", "https");
  var r = E.parseRobots(E.robotsUntuk("https://x.netlify.app", true));
  ok(E.boleh(r, "Googlebot", "/") && E.boleh(r, "OAI-SearchBot", "/") && !E.boleh(r, "GPTBot", "/"), "kit robots");
  ok(E.boleh(E.parseRobots(E.robotsUntuk("https://x.netlify.app", false)), "GPTBot", "/"), "no block");
});

test("final grade: 100 is an A, everything at minimum is a D", function () {
  ok(E.nilaiAkhir({ robots: 25, peta: 25, gsc: 25, seo: 25 }).huruf === "A", "A"); ok(E.nilaiAkhir({}).huruf === "D", "D");
});

test("page rules: canonical, Indonesian, no outside scripts, export/import and copy text", function () {
  ok(page.indexOf('<link rel="canonical" href="https://bertliussaza.me/lab/misi-terindeks/">') > 0, "canonical");
  ok(/<html lang="id">/.test(page), "lang"); ok(!/<script[^>]+src=/i.test(page), "outside script");
  ["Export jawaban", "Import jawaban", "Copy semua teks"].forEach(function (t) { ok(page.indexOf(t) > 0, t); });
});

var failed = results.filter(function (r) { return !r.ok; });
results.forEach(function (r) { console.log((r.ok ? "ok   " : "FAIL ") + r.n + (r.ok ? "" : "\n     " + r.r)); });
console.log("\n" + (results.length - failed.length) + " of " + results.length + " passed");
process.exit(failed.length ? 1 : 0);
