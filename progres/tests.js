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
var TANPA = ["website-ke-google", "lencana", "lab-kit", "kantor", "papan-skor", "progres"];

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
/* ---- Badges (lencana.js) ---- */
var L = require("./lencana.js"), U = L.ATURAN.lab, MK = L.ATURAN.mk;
function menu() { var h = teks("index.html"), a = []; h.replace(/path: "([a-z0-9-]+)\/", ?\s*nm: "([^"]+)",\s*mk: "([^"]+)"/g, function (_, p, nm, mk) { a.push([p, nm.replace(/&amp;/g, "&"), mk]); }); return a; }
function penuh(v) { var o = {}; Object.keys(U).forEach(function (l) { var j = {}; Object.keys(U[l].j || {}).forEach(function (k) { j[k] = v; }); o[l] = { n: v, j: j, c: 1, t: 1 }; }); return o; }
test("lencana: every game of the menu has one, under its own name and mata kuliah, and every jalur can be reached", function () {
  var m = menu(); ok(m.length >= 18, "menu read: " + m.length); sama(Object.keys(U).sort(), m.map(function (x) { return x[0]; }).sort(), "games");
  m.forEach(function (x) { sama([U[x[0]].nm, U[x[0]].mk], [x[1], x[2]], x[0]); });
  Object.keys(MK).forEach(function (k) { Object.keys(MK[k].jalur).forEach(function (j) { ok(Object.keys(U).some(function (l) { return U[l].mk === k && Object.keys(U[l].j || {}).some(function (a) { return U[l].j[a][1] === j; }); }), k + " " + j); }); });
  Object.keys(U).forEach(function (l) { Object.keys(U[l].j || {}).forEach(function (a) { ok(MK[U[l].mk].jalur[U[l].j[a][1]], l + " " + a + ": unknown jalur"); }); sama(!!L.UKUR[l], !!U[l].j && l !== "agensi-pemasaran", l + " measured"); });
});
test("lencana: two students with the same average get different titles", function () {
  function dari(a, b, c) { var s = {}; [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].forEach(function (i) { s["m" + i] = { score: [3, 8].indexOf(i) >= 0 ? b : i > 8 ? c : a, attempts: 1 }; }); var t = JSON.stringify({ v: 1, m: s }); return L.lencanaLab("copywriting-seo", L.ukur("copywriting-seo", t, P.ringkasan("copywriting-seo", t))); }
  var x = dari(90, 100, 80), y = dari(90, 80, 100); sama([x.t, y.t, x.nilai, y.nilai], [3, 3, 90, 90]); sama([x.judul, y.judul], ["Juru Bujuk", "Juru Audit"]); sama(x.gaya, "Sekali coba langsung bisa.");
});
test("lencana: levels at 70 and 85, only when everything with a mark is finished; the best is kept", function () {
  var mk = "Kesekretariatan 2", a = penuh(85); sama(L.lencanaMk(mk, a).t, 3); ok(L.lencanaMk(mk, a).utama, "utama"); sama(L.lencanaMk(mk, penuh(84)).t, 2); sama(L.lencanaMk(mk, penuh(69)).t, 1);
  a["kas-kecil"].t = 0; sama(L.lencanaMk(mk, a).t, 0); a = penuh(90); a["denah-berskala"].j.ukur = 10; a["denah-berskala"].j.gambar = 10; ok(!L.lencanaMk(mk, a).utama && L.lencanaMk(mk, a).t === 3, "not every jalur");
  sama(L.terbaik("hitung-kios", { n: 80, j: { harga: 100, biaya: 20 }, t: 1, c: 0 }, { n: 10, j: { biaya: 50 }, t: 0 }), { n: 80, j: { harga: 100, biaya: 50, modal: 0 }, c: 0, t: 1 });
  sama(L.terbaik("hitung-kios", undefined, { n: 80, j: { harga: 90 }, t: 1 }).j.harga, 90, "the first time");
  sama(L.ringkas(penuh(100)).masterMk, 5); sama(L.ringkas({}).lencana, 0); Object.keys(MK).forEach(function (k) { [{}, penuh(50), penuh(75), penuh(86)].forEach(function (s) { var z = L.lanjut(L.lencanaMk(k, s)); ok(z === null || (U[z.lab] && !/undefined|null/.test(z.teks)), k + ": " + (z && z.teks)); }); });
});
test("lencana: Laci Kas Kecil gets the mark its own report shows", function () {
  var h = teks("kas-kecil/index.html"), f = /function skor\(\) \{[\s\S]*?\n\}/.exec(h)[0];
  var S = { v: 2, tahap: "selesai", plan: new Array(20).fill(0), ev: 20, log: new Array(20).fill({ poin: 9 }), sp: 0, rep: 88, ditanggung: 50000, tutup: { senin: { ok: [1, 1] }, selasa: { ok: [1, 0] }, rabu: { ok: [1, 1] }, kamis: { ok: [1, 1] } }, audit: { rabu: { ok: [1, 1, 1, 1] }, jumat: { ok: [1, 1, 1], qok: [1, 0] } } };
  var asli = new Function("S", "function poinTotal(){var t=0;S.log.forEach(function(x){t+=x.poin});return t;}" + f + "return skor().total;")(S), t = JSON.stringify(S); sama(L.ukur("kas-kecil", t, P.ringkasan("kas-kecil", t)).n, asli);
});
test("lencana: the title for every game of the office follows the strongest mata kuliah; one game short gives none", function () {
  var a = penuh(75); sama(L.ringkas(a).kantor.gelar, "Direktur Konten"); Object.keys(MK).forEach(function (k) { var s = penuh(72); Object.keys(s).forEach(function (l) { if (U[l].mk === k) s[l].n = 95; }); sama(L.ringkas(s).kantor.gelar, MK[k].direktur, k); });
  a["misi-terindeks"].t = 0; sama([L.ringkas(a).kantor.gelar, L.ringkas(a).kantor.n, L.ringkas(a).kantor.dari], ["", 17, 18]); sama(L.ringkas(penuh(90)).kantor.gelar, "Direktur Utama"); sama(L.ringkas({}).kantor.gelar, "");
});
test("lencana: a broken or empty save measures nothing and breaks nothing", function () {
  Object.keys(L.UKUR).forEach(function (l) { [null, "", "{", "{}", "[]", "5", "null", '{"m":5,"skor":3,"log":1,"hasil":2,"ST":1,"poin":null}'].forEach(function (m) { var u = L.ukur(l, m, { status: "jalan", skor: null }); sama(u.n, 0, l + " " + m); }); });
});
test("lencana: the lecturer's page reads the same rules, and counts the same", function () {
  var cp = require("child_process"); if (cp.spawnSync("php", ["-v"]).status !== 0) return;
  var acak = [1, 2, 3, 4, 5, 6].map(function (b) { var s = penuh(0), x = b * 7919; function r(m) { x = (x * 16807) % 2147483647; return x % m; } Object.keys(s).forEach(function (l) { if (r(5) === 0 && b < 4) { delete s[l]; return; } s[l].n = 60 + r(41); s[l].t = b > 3 || r(4) ? 1 : 0; Object.keys(s[l].j).forEach(function (k) { s[l].j[k] = 60 + r(41); }); }); return s; }).concat([{}, penuh(100), penuh(85), penuh(84)]);
  var j = cp.spawnSync("php", ["-r", "require $argv[1]; echo json_encode(array_map(function ($s) { $l = lencana($s); return $l + ['gelar' => gelarKantor($l)]; }, json_decode(stream_get_contents(STDIN), true)));", path.join(__dirname, "lib.php")], { input: JSON.stringify(acak) }), php = JSON.parse(String(j.stdout));
  acak.forEach(function (s, i) { var g = L.ringkas(s).kantor; sama(php[i].gelar, [g.n, g.dari, g.gelar], "gelar " + i); Object.keys(MK).forEach(function (k) { var a = L.lencanaMk(k, s), b = php[i][k]; sama([b.t, b.nilai, b.beres, b.total, b.kuat, b.utama], [a.t, a.nilai, a.beres, a.total, a.kuat ? MK[k].jalur[a.kuat][0] : "", a.utama], k + " " + i);
    a.labs.forEach(function (l) { var y = b.labs[l.lab]; sama([y.t, y.nilai, y.judul], [l.t, l.nilai, l.judul], l.lab); }); }); });
});
test("the lecturer's page: one way of writing a class, the names on the menu, and what was written in Sehari Jadi Sekretaris", function () {
  var cp = require("child_process"); if (cp.spawnSync("php", ["-v"]).status !== 0) return;
  var simpan = JSON.stringify({ v: 1, k: { "sehari-sekretaris-v1": JSON.stringify({ best: { bank: 88.4, ruang: "x" }, alasan: { bank: { n: 1, teks: "" }, mesin: { n: 9, teks: "Mesin C" } }, tulisan: { bank: { n: 2, teks: "Karena aman" } } }) } });
  var j = cp.spawnSync("php", ["-r", "require $argv[1]; echo json_encode([array_map('kelas', ['5 nb', '5-NB', '5NB', 'Kelas Malam', 'Kelas 5-nb']), namaLab('website-claude'), namaLab('sehari-sekretaris'), sehari(stream_get_contents(STDIN)), sehari('rusak')['n']]);", path.join(__dirname, "lib.php")], { input: simpan });
  sama(JSON.parse(String(j.stdout)), [["5NB", "5NB", "5NB", "KELAS MALAM", "5NB"], U["website-claude"].nm, "Sehari Jadi Sekretaris", { nilai: { bank: 88 }, alasan: { bank: { teks: "Karena aman", n: 2 }, mesin: { teks: "Mesin C", n: 3 } }, n: 5 }, 0]);
});
test("the lecturer's lists hold every game, played or not", function () {
  var cp = require("child_process"); if (cp.spawnSync("php", ["-v"]).status !== 0) return;
  var fs = require("fs"), akar = path.join(__dirname, ".."), j = JSON.parse(String(cp.spawnSync("php", ["-r", "require $argv[1]; echo json_encode(semuaGame());", path.join(__dirname, "lib.php")]).stdout));
  Object.keys(U).concat(["sehari-sekretaris"]).forEach(function (l) { if (fs.existsSync(path.join(akar, l, "index.html"))) ok(j[l], l + " is listed"); });
  ok(!j.lencana && !j.kantor && !j["website-ke-google"], "only games");
});
var J = require("./jawaban.js");
function mesin() { var h = teks("sehari-sekretaris/index.html"), a = h.indexOf("/* ==JAM-ENGINE=="), z = h.indexOf("/* ==END-JAM-ENGINE=="), p = /window\.MESIN=(\{[^}]*\})/.exec(teks("progres/jawaban.php"))[1]; return new Function(h.slice(a, z) + "return " + p + ";")(); }
test("jawaban: a perfect day reads as all right, and what was wrong shows", function () {
  var E = mesin(); for (var benih = 1; benih < 60; benih++) {
    var H = E.buatHari(benih), d = H.dokumen, L = {}; H.bank.perlu.forEach(function (p) { L[p.id] = 1; });
    var cap = {}; ["A", "B"].forEach(function (x) { Object.keys(E.TITIK).forEach(function (t) { cap[x + t] = E.lolos(H.gambar, x, t) ? "ok" : "no"; }); });
    var j = { dokumen: { runut: true, urutan: [E.ALUR], temu: d.salah, uang: [E.harusBayar(d)], bayar: E.harusBayar(d), lingkar: E.CACAT, ganti: "kontrak" }, bank: { beres: L, salah: {}, loket: H.bank.perlu.map(function (p) { return [p.id, p.id]; }), kirim1: ["akta", "ktp", "ttd", "nib", "mohon"], pesan: "telepon" },
      mesin: { pilih: "sedang", bendera: E.balik(H.mesin, "sedang"), bekal: H.mesin.masalah }, gambar: { cap: cap, pilih: H.gambar.unggul, pindah: E.perluPindah(H.gambar) }, ruang: { ltk: H.ruang.awal, uji: [["laci"]] } };
    var M = J.sehari(E, { hari: 2, benih: benih, j: {}, arsip: Object.keys(j).map(function (id) { return { h: 1, b: benih, id: id, n: 90, jam: 600, j: j[id] }; }) });
    sama([M.length, M[0].h], [1, 1]); ["dokumen", "bank", "mesin", "gambar"].forEach(function (id) { var t = M[0].tugas[id]; ok(!t.rusak && t.baris.length >= 3, id); t.baris.forEach(function (x) { ok(x.ok === true, benih + " " + id + ": " + x.apa); }); });
    ok(M[0].tugas.ruang.denah && M[0].tugas.ruang.baris.some(function (x) { return x.ok === false; }), "ruang");
  }
  var P = J.sehari(E, { hari: 3, benih: 4, hasil: {}, j: { bank: { loket: [["garansi", "tabungan"]], beres: {}, salah: { garansi: 1 }, tulis: { versi: [{ t: "satu", b: [false, false, false] }, { t: "dua", b: [true, true, true] }] } } }, arsip: [{ h: 1, b: 9, id: "bank", n: 50, jam: 1, j: {} }] });
  sama(P.map(function (m) { return m.h; }), [3, 1], "newest first"); var h = J.htmlTugas(E, P[0].tugas.bank); ok(/Tabungan/.test(h) && /Salah loket 1 kali/.test(h) && /Percobaan 1/.test(h) && /Jawaban terakhir/.test(h), "attempts and drafts");
});
test("jawaban: nothing from a student's save becomes HTML, and a broken save breaks nothing", function () {
  var E = mesin(), X = "<img src=x onerror=alert(1)> dan beberapa kata lagi", isi = [X, [X], { a: X }, null, 5, -1, "__proto__", "constructor"], ids = Object.keys(E.TUGAS);
  isi.forEach(function (v) { ids.forEach(function (id) { var j = { tali: v, urutan: v, cocok: [[v, v, 0]], temu: v, uang: [v], bayar: v, lingkar: v, ganti: v, beres: v, salah: v, loket: [[v, v]], kirim1: v, serahan: v, pesan: v, pilih: v, bendera: v, bekal: v, ltk: v, uji: [v], cap: v, pindah: v, tulis: { versi: [{ t: X, b: v }], teks: X, bagian: v } };
    [{ j: {}, arsip: [{ h: v, b: 3, id: id, n: v, jam: v, j: j }] }, { hari: v, benih: 3, hasil: v, j: { [id]: j } }].forEach(function (s) { J.sehari(E, s).forEach(function (m) { ok(!/<img/.test(J.htmlTugas(E, m.tugas[id])), id); }); }); }); J.sehari(E, v); });
  isi.forEach(function (v) { ["mesin-kantor", "kas-kecil", "x"].forEach(function (l) { var k = { a: JSON.stringify({ log: [v, { judul: v, nm: v, aksi: v, alasan: v }], m: { m1: { score: 5, attempts: v } }, t: v, tulis: { teks: X } }), "labkit.a": JSON.stringify({ benar: { x: { apa: v } }, salah: { x: { apa: v, judul: v } } }), b: "{" }; ok(!/<img/.test(J.htmlUmum(J.umum(l, k, function () { return false; }))), l); }); });
});
var buruk = hasil.filter(function (x) { return x.length > 1; });
hasil.forEach(function (x) { console.log((x.length > 1 ? "FAIL " : "ok   ") + x[0] + (x.length > 1 ? "\n     " + x[1] : "")); });
console.log("\n" + (hasil.length - buruk.length) + " of " + hasil.length + " passed"); process.exit(buruk.length ? 1 : 0);
