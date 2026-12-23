/* Plays random classes on server.js and on kelas.php and compares every answer.
     node agensi-kata/tes-php.js [number of classes]        needs php */
"use strict";
var S = require("./server.js"), D = require("./data.js"), E = require("./engine.js"), fs = require("fs"), cp = require("child_process"), path = require("path"), os = require("os");
var N = +process.argv[2] || 12, log = [], clock = Date.parse("2026-12-23T01:00:00Z");
if (JSON.stringify(D) !== fs.readFileSync(path.join(__dirname, "data.json"), "utf8")) { console.log("FAIL data.json is not data.js; write it again"); process.exit(1); }
function db() { var t = {}; Object.keys(S.TABS).forEach(function (k) { t[k] = []; }); return { get: function (k) { return JSON.parse(JSON.stringify(t[k])); }, put: function (k, r) { t[k] = JSON.parse(JSON.stringify(r)); } }; }
function play(n) {
  var R = E.rng(n * 7717 + 5), pick = function (a) { return a[Math.floor(R() * a.length)]; }, B = db(), kode = "UJI" + n, tok = {}, names = [];
  function H(a, p) {
    p = JSON.parse(JSON.stringify(p), function (k, v) { return typeof v === "string" ? v.toWellFormed() : v; }); clock += 1000 + Math.floor(R() * 9000); var env = { kodeDosen: "d", now: new Date(clock).toISOString() }, q = JSON.parse(JSON.stringify(p)), out, tolak = null;
    try { out = S.handle(B, a, Object.assign({ kodeDosen: "d", kode: kode }, q), env); } catch (e) { if (!e.refused) throw e; tolak = e.message; }
    log.push({ k: kode, a: a, p: Object.assign({ kode: kode }, q), now: env.now, token: a === "join" && out ? out.token : null, out: out === undefined ? null : JSON.parse(JSON.stringify(out)), tolak: tolak }); return out;
  }
  var ag = ["Huruf Kapital", "Tinta Müda", "Kata & Kita", "Rangkai \"R\"", "Pena Biru 🖊"].slice(0, 2 + Math.floor(R() * 4)); H("createClass", { agensi: ag });
  var total = 3 + Math.floor(R() * 26);
  for (var i = 0; i < total; i++) { var nm = pick(["Siti", "Budi", "Élodie", "Nur  Aini", "O'Hara", "Rizky 😀"]) + " " + i; var r = H("join", { nama: nm, agensi: pick(ag) }); tok[r.nama] = r.token; names.push(r.nama); }
  H("join", { nama: names[0].toUpperCase(), agensi: pick(ag) }); H("join", { nama: "x", agensi: ag[0] }); H("join", { nama: "Orang Baru", agensi: "tidak ada" }); H("state", { token: "salah" });
  var W = "kamu anda kami tim hemat 24 jam gratis cerita nyata pernah contoh mudah? karena sudah fokus artikel minggu lokasi harga café naïve ÿ 100% 😀 — “kutip” pertama coba mampir pesan".split(" ");
  function kal(b, len) { var o = []; for (var i = 0; i < len; i++) o.push(R() < .18 ? b.kw.main : R() < .15 ? pick(b.subtopics) : R() < .1 ? b.brand : R() < .1 ? pick(b.cues) : R() < .05 ? pick(b.paa) : pick(W)); return o.join(pick([" ", " ", " ", "  ", "\u00a0"])) + pick([". ", "? ", "! ", ".\n", "\n\n", " "]); }
  function txt(b, n, l) { var s = ""; for (var i = 0; i < n; i++) s += (R() < .2 ? "\n" + pick(["## ", "### ", "##", "# "]) + pick([b.kw.main, pick(b.subtopics), "Judul Lain"]) + "\n" : "") + kal(b, 1 + Math.floor(R() * l)) + (R() < .2 ? pick(["\n\n", "\n \n", "\r\n\r\n"]) : ""); return s; }
  function post(b) { return { kw: pick([b.kw.main, b.kw.main.toUpperCase(), b.kw.variants[0][0], b.kw.main + " murah", "lain sekali", "", " " + b.kw.main + " "]), title: pick([b.kw.main + ": " + kal(b, 3).trim(), kal(b, 6).trim(), "", "Panduan " + b.kw.main]), meta: pick([kal(b, 14).trim(), ("Cek " + b.kw.main + " " + kal(b, 20)).slice(0, 150), ""]), body: pick([1, 1, 1, 0]) ? txt(b, 4 + Math.floor(R() * 45), 26) : pick(["", "pendek saja", kal(b, 5)]), faqQ: pick([pick(b.paa), kal(b, 5), ""]), faqA: pick([kal(b, 12) + kal(b, 9), pick(b.paa) + " Ya.", ""]), cta: pick(["Pesan sekarang lewat WhatsApp", "Beli", "", " coba  dulu yuk "]) }; }
  var each = function (f) { names.forEach(function (n) { f(n, H("state", { token: tok[n] })); }); }, next = function () { H("dash", {}); return H("next", {}); };
  for (var g = 0; g < 6; g++) H("setLead", { agensi: pick(ag), ronde: pick([1, 2, 3]), nama: pick(names) });
  next();
  for (var ro = 1; ro <= 3; ro++) {
    if (ro < 3) {
      each(function (n, s) { if (R() < .8) { var c = pick(s.klien), b = D.briefs.filter(function (x) { return x.id === c; })[0]; H("bid", { token: tok[n], klien: c, fee: Math.round(R() * 25), pitch: pick([b.brand + ", tim kami fokus pada SEO karena sudah paham dan akan menulis 4 artikel dalam satu bulan untuk kalian", kal(b, 14), "pendek", kal(b, 7)]) }); } });
      next(); each(function (n, s) { s.pitches.forEach(function (p) { if (R() < .8) H("vote", { token: tok[n], pitch: p.kode, jawab: { masalah: pick(["Ya", "Tidak"]), rencana: pick(["Ya", "Tidak", "?"]), pilih: pick(["Ya", "Tidak"]) } }); }); if (R() < .1) H("vote", { token: tok[n], pitch: "Z-1", jawab: {} }); });
    }
    next(); each(function (n) { if (R() < .7) H("buy", { token: tok[n], item: pick(["kw", "serp", "paa", "aud", "x"]) }); if (R() < .5) H("buy", { token: tok[n], item: pick(["kw", "serp", "paa", "aud"]) }); });
    next(); each(function (n, s) { if (s.alokasi && R() < .85) { var b = D.briefs.filter(function (x) { return x.id === s.alokasi.client; })[0], p = R() < .3 && ro === 3 ? Object.assign({}, s.post, { title: "Baru " + s.post.title, cta: "Pesan lewat WhatsApp kami" }) : post(b); H("save", { token: tok[n], post: p, ai: pick(["", "ChatGPT"]), kirim: R() < .6 }); if (R() < .2) H("save", { token: tok[n], post: p, ai: "", kirim: false }); } });
    H("setLead", { agensi: pick(ag), ronde: pick([ro, ro, 2, 3, 1, 9]), nama: pick([pick(names), pick(names), "", "bukan siapa"]) }); H("dash", {});
    H("extend", { menit: pick([2, 0, 99]) }); next();
    each(function (n, s) { s.tugas.forEach(function (t) { if (R() < .75) { var v = { clarity: 1 + Math.floor(R() * 5), persuasion: 1 + Math.floor(R() * 5), fit: 1 + Math.floor(R() * 6) }; if (ro === 3 && R() < .8) v.request = 1 + Math.floor(R() * 5); H("rate", { token: tok[n], tulisan: t.kode, nilai: v }); } }); });
    each(function () {}); next(); each(function () {}); next(); each(function () {});
  }
  H("dash", {}); H("export", {}); H("closeClass", { tutup: true }); H("state", { token: tok[names[0]] }); H("closeClass", { tutup: false }); H("state", { token: tok[names[0]] }); H("next", {}); H("deleteClass", {}); H("dash", {});
}
for (var i = 1; i <= N; i++) play(i);
var f = path.join(os.tmpdir(), "ak-tes-" + process.pid + ".json"); fs.writeFileSync(f, JSON.stringify(log));
var php = cp.spawnSync("php", ["-d", "memory_limit=1G", path.join(__dirname, "tes-php.php"), f], { maxBuffer: 1e9, encoding: "utf8" }); fs.unlinkSync(f);
if (php.status) { console.log("FAIL php: " + (php.stdout + php.stderr).slice(-1500)); process.exit(1); }
var got = JSON.parse(php.stdout), beda = 0;
function cmp(a, b, w) {
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) < 1e-9 ? "" : w + ": " + a + " / " + b;
  if (a === undefined) a = null; if (b === undefined) b = null;
  if (a && b && typeof a === "object" && typeof b === "object") { if (Array.isArray(a) !== Array.isArray(b) && (Object.keys(a).length || Object.keys(b).length)) return w + ": list / object"; var k = Object.keys(Object.assign({}, a, b)); for (var i = 0; i < k.length; i++) { var x = cmp(a[k[i]], b[k[i]], w + "." + k[i]); if (x) return x; } return ""; }
  return a === b ? "" : w + ": " + JSON.stringify(a) + " / " + JSON.stringify(b);
}
log.forEach(function (l, i) { var x = l.tolak !== got[i].tolak ? "refusal: " + l.tolak + " / " + got[i].tolak : cmp(l.out, got[i].out, "out"); if (x && beda++ < 6) console.log("FAIL " + l.k + " " + l.a + " #" + i + " " + x.slice(0, 300)); });
console.log((beda ? "FAIL " + beda + " of " : "ok   all ") + log.length + " answers are the same in " + N + " classes"); process.exit(beda ? 1 : 0);
