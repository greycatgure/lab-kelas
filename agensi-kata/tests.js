/* Tests for Agensi Kata's class server. Runs a whole class of 20 students
   through three rounds against a database kept in memory.

     node agensi-kata/tests.js     one line per test; exit code 1 if any fails */
"use strict";
var Server = require("./server.js"), D = require("./data.js"), E = require("./engine.js");
var results = [];
function test(name, fn) { try { fn(); results.push({ name: name, ok: true }); } catch (e) { results.push({ name: name, ok: false, reason: e && e.message ? e.message : String(e) }); } }
function ok(v, what) { if (!v) throw new Error(what); }
function refused(fn, what) { var r = false; try { fn(); } catch (e) { r = !!e.refused; } ok(r, what + " was not refused"); }

function memoryDb() {
  var t = {}; Object.keys(Server.TABS).forEach(function (k) { t[k] = []; });
  return { get: function (k) { return JSON.parse(JSON.stringify(t[k])); }, put: function (k, rows) { t[k] = JSON.parse(JSON.stringify(rows)); }, raw: t };
}
var clock = Date.parse("2026-12-10T01:00:00Z");
function env() { clock += 1000; return { kodeDosen: "dosen123", now: new Date(clock).toISOString() }; }
var db = memoryDb(), H = function (a, p) { return Server.handle(db, a, p, env()); };
var AG = ["Huruf Kapital", "Tinta Muda", "Kata Kita", "Rangkai", "Pena Biru"], K, tokens = {};
var article = function (b, good) {
  var kw = good ? b.kw.main : "artikel kami", sub = b.subtopics;
  var para = function (i) { return "Kamu perlu tahu soal " + sub[i % 6] + ". Banyak orang bertanya tentang ini setiap hari. Kami menjelaskannya dengan jujur dan singkat supaya mudah dipahami."; };
  var body = "Ini panduan " + kw + " dari " + b.brand + ". Kamu akan menemukan jawaban yang jelas di sini.\n\n";
  for (var i = 0; i < 6; i++) body += (i % 2 ? "" : "## " + (i === 0 ? kw : sub[i]) + "\n") + para(i) + " " + para(i + 1) + "\n\n";
  return { kw: kw, title: (kw.charAt(0).toUpperCase() + kw.slice(1) + ": panduan singkat untuk kamu").slice(0, 60), meta: ("Cari " + kw + "? " + b.brand + " menjelaskan " + sub[0] + ", " + sub[1] + ", dan " + sub[2] + " dengan jujur. Cek panduannya dan coba sekarang.").slice(0, 155),
           body: body, faqQ: b.paa[0], faqA: "Jawabannya ada di " + sub[0] + ". " + b.brand + " menjelaskan semuanya di halaman ini.", cta: "Pesan sekarang lewat WhatsApp kami" };
};

test("lecturer: a class needs the lecturer code, at least two agencies, and distinct names", function () {
  refused(function () { H("createClass", { kodeDosen: "salah", agensi: AG }); }, "a wrong lecturer code");
  refused(function () { H("createClass", { kodeDosen: "dosen123", agensi: ["Satu"] }); }, "one agency");
  refused(function () { H("createClass", { kodeDosen: "dosen123", agensi: ["A", "a"] }); }, "two agencies with the same name");
  K = H("createClass", { kodeDosen: "dosen123", kode: "UAS1", agensi: AG }).kode;
  ok(K === "UAS1", "class code " + K);
});

test("students: 20 join their own agency; the same name gets the same session back", function () {
  for (var i = 0; i < 20; i++) { var r = H("join", { kode: K, nama: "Mahasiswa " + (i + 1), agensi: AG[i % 5] }); tokens["Mahasiswa " + (i + 1)] = r.token; }
  var again = H("join", { kode: K, nama: "mahasiswa 1", agensi: AG[0] });
  ok(again.token === tokens["Mahasiswa 1"], "rejoin gives another token");
  var back = H("join", { kode: K, nama: "Mahasiswa 1", agensi: AG[1] });
  ok(back.token === tokens["Mahasiswa 1"] && back.agensi === AG[0], "a student who picks another agency on the way back does not get their own seat");
  refused(function () { H("join", { kode: K, nama: "X Y", agensi: "Agensi Lain" }); }, "an agency not in the class");
  ok(db.raw.Siswa.length === 20, "students " + db.raw.Siswa.length);
});

function st(n) { return H("state", { kode: K, token: tokens[n] }); }
function next() { return H("next", { kodeDosen: "dosen123", kode: K }); }
function leadOf(ag) { var n = Object.keys(tokens).filter(function (n) { return st(n).agensi === ag; })[0]; return st(n).lead; }

function playRound(R) {
  var s1 = st("Mahasiswa 1");
  if (R < 3) {
    ok(s1.tahap === "bid" && s1.klien.length === 2, "round " + R + " opens with bidding on 2 clients");
    var notLead = Object.keys(tokens).filter(function (n) { var s = st(n); return !s.isLead; })[0];
    refused(function () { H("bid", { kode: K, token: tokens[notLead], klien: s1.klien[0], fee: 10, pitch: "kami akan menulis artikel yang bagus sekali" }); }, "a bid from a member who is not the lead");
    // four agencies bid on the first client, one on the second; Pena Biru sends nothing in round 2
    AG.forEach(function (ag, i) {
      if (R === 2 && ag === "Pena Biru") return;
      var L = leadOf(ag), c = i < 4 ? s1.klien[0] : s1.klien[1], b = D.briefs.filter(function (x) { return x.id === c; })[0];
      H("bid", { kode: K, token: tokens[L], klien: c, fee: b.fee[0] + i, pitch: i % 2 ? "Pilih kami saja ya teman semua." : b.brand + ", tim kami fokus pada SEO karena sudah paham " + b.area + " dan akan menulis 4 artikel dalam satu bulan." });
    });
    next(); // to pitch judging
    Object.keys(tokens).forEach(function (n, i) {
      var s = st(n); ok(s.tahap === "pj", "pitch judging is open");
      s.pitches.forEach(function (p) { H("vote", { kode: K, token: tokens[n], pitch: p.kode, jawab: { masalah: i % 3 ? "Ya" : "Tidak", rencana: "Ya", pilih: i % 2 ? "Ya" : "Tidak" } }); });
      ok(!JSON.stringify(s.pitches).includes("\"agensi\""), "a pitch shows its agency");
    });
    next(); // to shop: allocation happens
    var A = db.raw.Agensi.map(function (a) { return JSON.parse(a.alokasi)[R]; });
    var count = {}; A.forEach(function (x) { count[x.client] = (count[x.client] || 0) + 1; });
    Object.keys(count).forEach(function (c) { ok(count[c] <= 3, "client " + c + " has " + count[c] + " agencies"); });
    ok(Object.keys(count).length === 2, "both clients have agencies");
    ok(A.filter(function (x) { return x.lost; }).length >= 1, "with four bids on one client, one agency loses");
    if (R === 2) ok(A.filter(function (x) { return x.none; }).length === 1, "an agency with no bid is placed and marked");
  } else {
    ok(s1.tahap === "email" && s1.email && s1.email.kpi, "round 3 opens with the client's email");
    next(); // shop
  }
  AG.forEach(function (ag) { var L = leadOf(ag); H("buy", { kode: K, token: tokens[L], item: "kw" }); if (ag !== "Rangkai") H("buy", { kode: K, token: tokens[L], item: "serp" }); });
  next(); // write
  Object.keys(tokens).forEach(function (n, i) {
    var s = st(n), b = D.briefs.filter(function (x) { return x.id === s.alokasi.client; })[0];
    if (R === 3 && i !== 19) ok(s.sebelum && s.post.body === s.sebelum.body, "round 3 starts from the round-2 post");
    var post = article(b, i % 4 !== 3); if (R === 3) post.title = "Baru: " + post.title;
    if (i !== 19) H("save", { kode: K, token: tokens[n], post: post, ai: i % 5 === 0 ? "ChatGPT untuk riset kata kunci" : "", kirim: true });
  });
  next(); // review: judges assigned
  var N = db.raw.Nilai.filter(function (n) { return +n.ronde === R; });
  var per = {}; N.forEach(function (n) { per[n.penulis] = (per[n.penulis] || 0) + 1; });
  Object.keys(per).forEach(function (w) { ok(per[w] === 3, w + " has " + per[w] + " judges"); });
  var agOf = {}; db.raw.Siswa.forEach(function (s) { agOf[s.nama] = s.agensi; });
  N.forEach(function (n) { ok(agOf[n.juri] !== agOf[n.penulis], "a judge from the writer's own agency"); });
  var loads = {}; N.forEach(function (n) { loads[n.juri] = (loads[n.juri] || 0) + 1; });
  ok(Math.max.apply(null, Object.values(loads)) <= 4, "one judge has " + Math.max.apply(null, Object.values(loads)) + " pieces");
  Object.keys(tokens).forEach(function (n, i) {
    var s = st(n);
    ok(!JSON.stringify(s.tugas).match(/Mahasiswa \d+/), "a judged piece shows its writer");
    s.tugas.forEach(function (t) { var v = { clarity: 3 + (i % 3), persuasion: 3, fit: 4 }; if (R === 3) v.request = 4; H("rate", { kode: K, token: tokens[n], tulisan: t.kode, nilai: v }); });
  });
  refused(function () { H("rate", { kode: K, token: tokens["Mahasiswa 1"], tulisan: "Z-00", nilai: { clarity: 5 } }); }, "rating a piece that is not yours to judge");
  next(); // report
  var s = st("Mahasiswa 2");
  ok(s.tahap === "report" && s.hasil && s.hasil.S >= 0 && s.hasil.page.pos >= 1, "the report has a score and a position");
  ok(s.hasilTim && s.hasilTim.kpi, "the report has the team KPI");
  next(); // to the next round or final
}

test("round 1: bidding, pitch judging, allocation, research, writing, judging, report", function () { next(); playRound(1); });
test("round 2: an agency that sends no bid is still placed", function () { playRound(2); });
test("round 3: the email, revision from round 2, judging with the extra criterion, report", function () { playRound(3); });

test("final: every student has a grade between 0 and 100; 60% individual and 40% team", function () {
  var d = H("dash", { kodeDosen: "dosen123", kode: K });
  ok(d.kelas.tahap === "final" && d.nilai.length === 20, "grades for 20 students");
  d.nilai.forEach(function (g) {
    ok(g.akhir >= 0 && g.akhir <= 100, g.nama + " has " + g.akhir);
    ok(Math.abs(g.akhir - Math.round(0.6 * g.individu + 0.4 * g.tim)) <= 1, g.nama + " does not add up");
  });
  var s = st("Mahasiswa 3"); ok(s.nilai && s.nilai.akhir === d.nilai.filter(function (g) { return g.nama === "Mahasiswa 3"; })[0].akhir, "the student sees their own grade");
  ok(!s.nilai || !("timDetail" in s.nilai) || s.nilai.nama === "Mahasiswa 3", "a student sees only their own grade");
  var noPost = d.nilai.filter(function (g) { return g.nama === "Mahasiswa 20"; })[0];
  ok(noPost.seo < d.nilai.filter(function (g) { return g.nama === "Mahasiswa 1"; })[0].seo, "a student who never saved a post scores lower");
});

test("export: posts with their AI declaration, and the grades", function () {
  var x = H("export", { kodeDosen: "dosen123", kode: K });
  ok(x.tulisan.length >= 57 && x.nilai.length === 20, "posts " + x.tulisan.length);
  ok(x.tulisan.some(function (t) { return /ChatGPT/.test(t.ai); }), "AI declarations are kept");
});

test("phases: actions outside their phase are refused", function () {
  refused(function () { H("bid", { kode: K, token: tokens["Mahasiswa 1"], klien: "kopi", fee: 9, pitch: "satu dua tiga empat lima enam" }); }, "bidding after the game");
  refused(function () { next(); }, "a phase after final");
});

test("close and delete: a closed class locks students out, can reopen, and delete removes only its rows", function () {
  var D2 = "dosen123", K2 = H("createClass", { kodeDosen: D2, kode: "UAS2", agensi: ["Satu", "Dua"] }).kode;
  var t2 = H("join", { kode: K2, nama: "Rina Sari", agensi: "Satu" }).token;
  H("next", { kodeDosen: D2, kode: K2 });
  refused(function () { H("closeClass", { kodeDosen: "salah", kode: K2 }); }, "closing with a wrong lecturer code");
  H("closeClass", { kodeDosen: D2, kode: K2, tutup: true });
  refused(function () { H("state", { kode: K2, token: t2 }); }, "a student polling a closed class");
  refused(function () { H("join", { kode: K2, nama: "Budi", agensi: "Dua" }); }, "joining a closed class");
  refused(function () { H("classInfo", { kode: K2 }); }, "looking up a closed class");
  refused(function () { H("next", { kodeDosen: D2, kode: K2 }); }, "moving a closed class to the next phase");
  ok(H("classes", { kodeDosen: D2 }).filter(function (c) { return c.kode === K2; })[0].tutup, "the class list marks it closed");
  ok(H("dash", { kodeDosen: D2, kode: K2 }).kelas.tutup, "the dashboard still opens and marks it closed");
  ok(Array.isArray(H("export", { kodeDosen: D2, kode: K2 }).nilai), "a closed class can still be exported");
  H("closeClass", { kodeDosen: D2, kode: K2, tutup: false });
  ok(H("state", { kode: K2, token: t2 }).tahap === "bid", "reopened: the student is back where the class was");
  var before = db.raw.Siswa.filter(function (r) { return r.kelas === K; }).length;
  refused(function () { H("deleteClass", { kodeDosen: "salah", kode: K2 }); }, "deleting with a wrong lecturer code");
  H("deleteClass", { kodeDosen: D2, kode: K2 });
  refused(function () { H("dash", { kodeDosen: D2, kode: K2 }); }, "the deleted class");
  ok(!db.raw.Siswa.some(function (r) { return r.kelas === K2; }) && !db.raw.Agensi.some(function (r) { return r.kelas === K2; }), "its rows are gone");
  ok(db.raw.Siswa.filter(function (r) { return r.kelas === K; }).length === before && before === 20, "the other class is untouched");
});

test("lead: the lecturer can choose who leads this round or a later one; it works at once and only inside the agency", function () {
  var D2 = "dosen123", K3 = H("createClass", { kodeDosen: D2, kode: "UAS3", agensi: ["Satu", "Dua"] }).kode, tk = {};
  ["Ani", "Budi", "Cici"].forEach(function (n) { tk[n] = H("join", { kode: K3, nama: n, agensi: "Satu" }).token; }); tk.Dedi = H("join", { kode: K3, nama: "Dedi", agensi: "Dua" }).token;
  var S = function (n) { return H("state", { kode: K3, token: tk[n] }); }, set = function (p) { return H("setLead", Object.assign({ kodeDosen: D2, kode: K3, agensi: "Satu" }, p)); }, mk = function (n) { var s = S(n), b = D.briefs.filter(function (x) { return x.id === s.klien[0]; })[0]; return H("bid", { kode: K3, token: tk[n], klien: b.id, fee: b.fee[0], pitch: b.brand + " kami bantu dengan artikel yang jelas dan rapi" }); };
  refused(function () { H("setLead", { kodeDosen: "salah", kode: K3, agensi: "Satu", ronde: 1, nama: "Budi" }); }, "a student choosing the lead");
  refused(function () { set({ ronde: 1, nama: "Dedi" }); }, "a lead from another agency"); refused(function () { set({ ronde: 4, nama: "Budi" }); }, "round 4"); refused(function () { set({ agensi: "Tiga", ronde: 1, nama: "Budi" }); }, "an unknown agency");
  set({ ronde: 2, nama: "Cici" });
  H("next", { kodeDosen: D2, kode: K3 }); ok(S("Ani").isLead, "round 1 follows the order of joining"); mk("Ani");
  ok(set({ ronde: 1, nama: "budi" }).lead === "Budi" && S("Budi").isLead && !S("Ani").isLead && S("Cici").lead === "Budi", "the new lead does not lead at once");
  ok(S("Budi").tawaran && S("Budi").tawaran.pitch, "the bid of the former lead is gone"); refused(function () { mk("Ani"); }, "a bid from the former lead"); mk("Budi");
  H("next", { kodeDosen: D2, kode: K3 }); H("next", { kodeDosen: D2, kode: K3 });
  H("buy", { kode: K3, token: tk.Budi, item: "kw" }); refused(function () { H("buy", { kode: K3, token: tk.Ani, item: "serp" }); }, "research bought by the former lead");
  ok(JSON.parse(db.raw.Agensi.filter(function (a) { return a.kelas === K3 && a.agensi === "Satu"; })[0].alokasi)[1].lead === "Budi", "the pitch score goes to whoever sent the bid");
  var d = H("dash", { kodeDosen: D2, kode: K3 }).agensi[0]; ok(d.lead === "Budi" && d.leads[2] === "Cici" && d.leads[3] === "Cici" && d.dipilih[2] && !d.dipilih[3], "the lecturer's page: " + JSON.stringify(d.leads));
  ok(set({ ronde: 1, nama: "" }).lead === "Ani", "back to the order of joining");
  for (var i = 0; i < 4; i++) H("next", { kodeDosen: D2, kode: K3 });
  ok(S("Cici").ronde === 2 && S("Cici").isLead, "the lead chosen ahead for round 2"); refused(function () { set({ ronde: 1, nama: "Budi" }); }, "a round that is over");
  H("deleteClass", { kodeDosen: D2, kode: K3 });
});

test("apps script: Bundle.gs is up to date with data.js, engine.js, server.js and Code.gs", function () {
  var fs = require("fs"), path = require("path");
  ok(fs.readFileSync(path.join(__dirname, "apps-script", "Bundle.gs"), "utf8") === require("./apps-script/build.js").bundle(), "run node agensi-kata/apps-script/build.js");
});

var failed = results.filter(function (r) { return !r.ok; }).length;
results.forEach(function (r) { console.log((r.ok ? "ok    " : "FAIL  ") + r.name + (r.ok ? "" : "\n      " + r.reason)); });
console.log("\n" + (results.length - failed) + " passed, " + failed + " failed");
process.exitCode = failed ? 1 : 0;
