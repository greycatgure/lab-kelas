/* Tests for Progres Lab: the readers, the one line in every game, and no secrets.
     node progres/tests.js
   The server itself was tested by hand against MariaDB (23 Dec 2026). */
"use strict";
var fs = require("fs"), path = require("path"), P = require("./progres.js"), akar = path.join(__dirname, "..");
var hasil = [];
function test(n, f) { try { f(); hasil.push([n]); } catch (e) { hasil.push([n, e.message]); } }
function ok(v, w) { if (!v) throw new Error(w); }
function sama(a, b, w) { a = JSON.stringify(a); b = JSON.stringify(b); if (a !== b) throw new Error((w || "") + ": " + a + " is not " + b); }
function teks(f) { return fs.readFileSync(path.join(akar, f), "utf8"); }
function r(lab, s) { return P.ringkasan(lab, JSON.stringify(s)); }
var LAB = Object.keys(P.BACA), BARIS = '<script src="../progres/progres.js"';
// Pages that keep nothing to record: a reading page, and the kit's made-up example.
var TANPA = ["website-ke-google", "lab-kit", "kantor", "papan-skor", "progres"];

test("every game folder loads Progres Lab once, by the one line just before </body>", function () {
  fs.readdirSync(akar).filter(function (d) { return d[0] !== "." && fs.existsSync(path.join(akar, d, "index.html")) && TANPA.indexOf(d) < 0; }).forEach(function (d) {
    var h = teks(d + "/index.html"); sama(h.split(BARIS).length - 1, 1, d);
    ok(/<script src="\.\.\/progres\/progres\.js"[^>]*><\/script>\s*<\/body>/.test(h.slice(-400)), d + ": not just before </body>");
    ok(P.BACA[d] || /progres\.js" data-kunci="[^"]+"/.test(h), d + ": no reader and no data-kunci");
  });
});
test("each reader looks at the key its game really saves under", function () {
  LAB.forEach(function (l) { var k = P.BACA[l].kunci; ok(teks(l + "/index.html").indexOf('"' + k + '"') > 0, l + " does not use " + k); });
});
test("nothing played, or a save that cannot be read, gives nothing", function () {
  LAB.forEach(function (l) { [null, "", "{", "{}", "[]", "5", "null"].forEach(function (m) { sama(P.ringkasan(l, m), null, l + " " + m); }); });
});
test("mission labs: counted like the office counts them; weights are those on the page", function () {
  var M = require("../kantor/map.js");
  ["copywriting-seo", "perancangan-web", "perancangan-web-lanjutan", "kesekretariatan", "kewirausahaan"].forEach(function (l) {
    var h = teks(l + "/index.html"), a = { "copywriting-seo": "m", "perancangan-web": "r", "perancangan-web-lanjutan": "k", "kesekretariatan": "t", "kewirausahaan": "w" }[l];
    var s = { v: 1, m: {} }; s.m[a + 1] = { score: 80, attempts: 1 }; s.m[a + 2] = { score: 50, attempts: 2 }; s.m[a + 3] = { hint: 1 };
    var x = r(l, s), k = M.progress(l + "/", JSON.stringify(s)); sama([x.status, x.selesai, x.total], [k.state, k.done, k.total], l);
    var b = (h.match(new RegExp('^  id: "' + a + '\\d+", .*?bobot: (\\d+)', "gm")) || []).map(function (t) { return +/bobot: (\d+)/.exec(t)[1]; });
    if (b.length) { sama(b.reduce(function (p, q) { return p + q; }), 100, l + " weights"); sama(x.skor, Math.round(80 * b[0] / 100 + 50 * b[1] / 100), l + " weighted"); }
  });
});
test("the other labs the office reads give the same count", function () {
  var M = require("../kantor/map.js"), S = {
    "analitik-prepost": { v: 1, step: 3, nama: "A" }, "pemasaran-digital": { versi: 1, mitraId: "x", skor: {}, misiKe: 4, lencana: [1] },
    "kas-kecil": { v: 2, tahap: "kerja", ev: 7, plan: new Array(20).fill(0), sp: 1 }, "hitung-kios": { v: 1, hasil: { r1: { bintang: 3 }, r2: { bintang: 2 } } } };
  Object.keys(S).forEach(function (l) { var x = r(l, S[l]), k = M.progress(l + "/", JSON.stringify(S[l])); sama([x.status, x.selesai, x.total], [k.state, k.done, k.total], l); });
  sama(r("hitung-kios", S["hitung-kios"]).skor, 5);
});
test("Studio Lintas and Ruang Mesin: the same mark as the game itself", function () {
  var h = teks("lintas-platform/index.html"), B = /var BOBOT = \{[^}]*\};\nfunction nilaiAkhir[\s\S]*?\n\}/.exec(h)[0], N = new Function(B + "function batas(x,a,b){return Math.max(a,Math.min(b,x));} return nilaiAkhir;")();
  var p = { bedah: 7, pilar: 16, tulis: 18, utas: 9 }; sama(r("lintas-platform", { tim: "lavojoy", poin: p, percaya: 62 }).skor, N(p, 62).akhir);
  h = teks("mesin-kantor/index.html"); var f = /function rasio[\s\S]*?\nfunction skor\(\) \{[\s\S]*?\n\}/.exec(h)[0];
  var S = { v: 1, tahap: "selesai", tahun: 2, sp: 1, log: [1, 2, 3, 4, 5, 6].map(function (i) { return { kel: i % 2, puncak: 1, poin: i + 2, risiko: i > 2, bersih: i > 3, biaya: 1 }; }), rawat: [{ ok: 1 }, { ok: 0 }, { ok: 1 }], riwayat: { ok: 1 }, tulis: { cek: [1, 1, 0, 1, 1] } };
  sama(r("mesin-kantor", S).skor, new Function("S", f + " return skor().total;")(S), "Ruang Mesin"); sama(r("mesin-kantor", S).status, "selesai");
});
test("step counts match the pages: Misi Terindeks, Revisi Wix, Website Claude, Detektif Deploy", function () {
  var h = teks("misi-terindeks/index.html"), L = /var LANGKAH = \[([\s\S]*?)\n\];/.exec(h)[1]; sama(r("misi-terindeks", { html: "x", langkah: 1 }).total, (L.match(/\["[A-E]", /g) || []).length, "misi");
  [["revisi-wix", 24], ["website-claude", 21]].forEach(function (x) { var t = teks(x[0] + "/index.html"); sama((t.slice(t.indexOf("const S=["), t.indexOf("done=new Set")).match(/\n\s*\{p:\d/g) || []).length, x[1], x[0]); sama(r(x[0], [0, 1]).total, x[1]); });
  sama(r("detektif-deploy", { hasil: { 0: { total: 110 }, 3: { total: 90 } }, main: null }), { status: "jalan", selesai: 2, total: 5, skor: 200, ringkas: "2 dari 5 kasus, nilai 200 dari 550" });
});
test("what must stay on the device stays there: the student's HTML file and the class game's key", function () {
  ok(P.BACA["misi-terindeks"].tanpaData && P.BACA["agensi-pemasaran"].tanpaData, "tanpaData");
  var j = JSON.stringify(r("misi-terindeks", { html: "RAHASIA", url: "RAHASIA", langkah: 3 })); ok(j.indexOf("RAHASIA") < 0, j);
  j = JSON.stringify(r("agensi-pemasaran", { me: { tim: "Tim A", kode: "RAHASIA", nama: "x" }, token: "RAHASIA" })); ok(j.indexOf("RAHASIA") < 0, j);
});
test("no page still says that everything stays in the browser only", function () { LAB.forEach(function (l) { ok(!/tersimpan di browser ini saja/.test(teks(l + "/index.html")), l); }); });
test("no database login in the repo; the config is read from outside the public folder; every query is prepared", function () {
  fs.readdirSync(__dirname).filter(function (f) { return /\.php$/.test(f); }).forEach(function (f) {
    var t = teks("progres/" + f); ok(!/mysql:host|bern\d+/.test(t), f + " names the database"); ok(!/(q|exec|query)\("[^"]*\$_(GET|POST)/.test(t), f + ": input inside a query");
  });
  ok(/dirname\(__DIR__, 3\) \. '\/lab-data\/config\.php'/.test(teks("progres/lib.php")), "config place"); ok(!fs.existsSync(path.join(__dirname, "config.php")), "config.php in the repo");
  var d = teks("progres/dosen.php"); ok(d.indexOf("current_user_can('manage_options')") > 0 && d.indexOf("current_user_can") < d.indexOf("$_SERVER['REQUEST_METHOD']"), "the sign-in check comes first"); ok(d.indexOf("check_admin_referer") > 0, "form check");
});
var buruk = hasil.filter(function (x) { return x.length > 1; });
hasil.forEach(function (x) { console.log((x.length > 1 ? "FAIL " : "ok   ") + x[0] + (x.length > 1 ? "\n     " + x[1] : "")); });
console.log("\n" + (hasil.length - buruk.length) + " of " + hasil.length + " passed"); process.exit(buruk.length ? 1 : 0);
