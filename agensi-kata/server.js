/* Agensi Kata — the class server (team play).

   Plain JavaScript with no Google code in it, so it runs in two places:
     - Node          node tests.js, against a database kept in memory
     - Apps Script   inside apps-script/Bundle.gs, behind Code.gs and a Google Sheet

   Server.handle(db, action, params, env) does one request.
     db   { get(tab) -> array of row objects, put(tab, rows) }
     env  { kodeDosen, now }   now = ISO time string
   A refused request throws an Error with refused = true and a message ready to
   show. Nothing returned to a student names the writer of a piece they judge,
   or the agency behind a pitch. */
var Server = (function () {
  "use strict";
  var D = typeof GAME_DATA !== "undefined" ? GAME_DATA : require("./data.js");
  var E = typeof ENGINE !== "undefined" ? ENGINE : require("./engine.js");

  var TABS = {
    Kelas:   ["kode", "agensi", "ronde", "tahap", "sampai", "klien", "seed", "dibuat", "tutup"],
    Siswa:   ["kelas", "nama", "agensi", "token", "urut", "waktu"],
    Agensi:  ["kelas", "agensi", "kas", "rep", "riset", "alokasi", "hasil", "email", "ketua"],
    Tawaran: ["kelas", "ronde", "agensi", "klien", "fee", "pitch", "oleh", "waktu"],
    Pitch:   ["kelas", "ronde", "juri", "agensi", "jawab"],
    Tulisan: ["kelas", "ronde", "nama", "agensi", "klien", "post", "sebelum", "ai", "kirim", "waktu"],
    Nilai:   ["kelas", "ronde", "juri", "penulis", "nilai"],
    Hasil:   ["kelas", "ronde", "nama", "data"]
  };
  var PHASES = { 1: ["bid", "pj", "shop", "write", "review", "report"], 2: ["bid", "pj", "shop", "write", "review", "report"], 3: ["email", "shop", "write", "review", "report"] };
  var MINUTES = { bid: 5, pj: 3, shop: 5, write: 25, review: 8, report: 4, email: 2 };
  var MINUTES_R3 = { shop: 3, write: 15 };
  var START_CASH = 20, START_REP = 50, MAX_PER_CLIENT = 3;

  /* ---- helpers ---------------------------------------------------------- */
  function refuse(m) { var e = new Error(m); e.refused = true; throw e; }
  function txt(v) { return String(v === null || v === undefined ? "" : v).trim(); }
  function same(a, b) { return txt(a).toLowerCase() === txt(b).toLowerCase(); }
  function parse(v, fb) { if (v === "" || v === null || v === undefined) return fb; if (typeof v !== "string") return v; try { return JSON.parse(v); } catch (e) { return fb; } }
  function js(v) { return JSON.stringify(v); }
  function num(v) { var n = +v; return isFinite(n) ? n : 0; }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
  function code(seed, s) { var h = hash(seed + "|" + s), a = "ABCDEFGHJKLMNPRSTUVWXYZ"; return a[h % a.length] + "-" + (10 + (h >>> 8) % 90); }
  function brief(id) { for (var i = 0; i < D.briefs.length; i++) if (D.briefs[i].id === id) return D.briefs[i]; return null; }
  function median(a) { var s = a.slice().sort(function (x, y) { return x - y; }); var n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }
  function avg(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; }
  function addMin(iso, m) { return new Date(new Date(iso).getTime() + m * 60000).toISOString(); }
  function blankPost() { return { kw: "", title: "", meta: "", body: "", faqQ: "", faqA: "", cta: "" }; }

  function getClass(db, kode) {
    var k = db.get("Kelas").filter(function (r) { return same(r.kode, kode); })[0];
    if (!k) refuse("Kode kelas tidak ditemukan. Periksa lagi kodenya.");
    k.agensi = parse(k.agensi, []); k.klien = parse(k.klien, {}); k.ronde = num(k.ronde); k.seed = num(k.seed); k.tutup = txt(k.tutup);
    return k;
  }
  function saveClass(db, k) {
    var rows = db.get("Kelas").map(function (r) { return same(r.kode, k.kode) ? { kode: k.kode, agensi: js(k.agensi), ronde: k.ronde, tahap: k.tahap, sampai: k.sampai, klien: js(k.klien), seed: k.seed, dibuat: k.dibuat, tutup: k.tutup || "" } : r; });
    db.put("Kelas", rows);
  }
  function agencies(db, kode) {
    return db.get("Agensi").filter(function (r) { return same(r.kelas, kode); }).map(function (r) {
      return { agensi: r.agensi, kas: num(r.kas), rep: num(r.rep), riset: parse(r.riset, {}), alokasi: parse(r.alokasi, {}), hasil: parse(r.hasil, {}), email: parse(r.email, null), ketua: parse(r.ketua, {}) };
    });
  }
  function saveAgency(db, kode, a) {
    var row = { kelas: kode, agensi: a.agensi, kas: +a.kas.toFixed(1), rep: Math.round(a.rep), riset: js(a.riset), alokasi: js(a.alokasi), hasil: js(a.hasil), email: a.email ? js(a.email) : "", ketua: js(a.ketua || {}) };
    var rows = db.get("Agensi"), found = false;
    rows = rows.map(function (r) { if (same(r.kelas, kode) && same(r.agensi, a.agensi)) { found = true; return row; } return r; });
    if (!found) rows.push(row);
    db.put("Agensi", rows);
  }
  function members(db, kode, agensi) {
    return db.get("Siswa").filter(function (r) { return same(r.kelas, kode) && (!agensi || same(r.agensi, agensi)); }).sort(function (a, b) { return num(a.urut) - num(b.urut); });
  }
  function student(db, k, token) {
    var s = db.get("Siswa").filter(function (r) { return same(r.kelas, k.kode) && txt(r.token) === txt(token); })[0];
    if (!s) refuse("Sesi tidak dikenali. Masuk lagi dengan kode kelas, nama, dan agensimu.");
    return s;
  }
  /* Account lead. By itself it rotates: round 1 the first member who joined,
     round 2 the second, and so on. A lead the lecturer chose for a round
     (setLead) goes first, as long as that student is in the agency. */
  function lead(db, kode, agensi, ronde) {
    var m = members(db, kode, agensi), a = agencies(db, kode).filter(function (x) { return same(x.agensi, agensi); })[0], pick = a && a.ketua[ronde];
    if (pick) { var chosen = m.filter(function (s) { return same(s.nama, pick); })[0]; if (chosen) return chosen.nama; }
    return m.length ? m[(ronde - 1) % m.length].nama : "";
  }
  function isLead(db, k, s) { return same(lead(db, k.kode, s.agensi, Math.max(1, k.ronde)), s.nama); }
  function needPhase(k, ph) { if (k.tahap !== ph) refuse("Tahap ini sudah ditutup atau belum dibuka oleh dosen."); }
  function needOpen(k) { if (k.tutup) refuse("Kelas ini sudah ditutup oleh dosen."); }
  function needDosen(env, p) { if (!env.kodeDosen || txt(p.kodeDosen) !== txt(env.kodeDosen)) refuse("Kode dosen salah."); }
  function clientOf(a, ronde) { var r = a.alokasi[ronde >= 3 ? 2 : ronde]; return r ? r.client : null; }
  function riset(a, ronde) { var r = {}, own = a.riset || {}; [1, 2, 3].forEach(function (x) { if (x === ronde || (ronde === 3 && x === 2)) Object.keys(own[x] || {}).forEach(function (k) { r[k] = true; }); }); return r; }
  function rows(db, tab, kode, ronde) { return db.get(tab).filter(function (r) { return same(r.kelas, kode) && (ronde === undefined || num(r.ronde) === ronde); }); }

  /* ---- lecturer ----------------------------------------------------------- */
  function createClass(db, p, env) {
    needDosen(env, p);
    var names = (p.agensi || []).map(txt).filter(Boolean);
    if (names.length < 2) refuse("Isi minimal dua nama agensi.");
    if (names.some(function (n, i) { return names.findIndex(function (m) { return same(m, n); }) !== i; })) refuse("Ada nama agensi yang sama.");
    var kode = txt(p.kode).toUpperCase() || ("AK" + (100 + hash(env.now) % 900));
    if (db.get("Kelas").some(function (r) { return same(r.kode, kode); })) refuse("Kode kelas " + kode + " sudah dipakai.");
    var seed = hash(kode + env.now) % 1000000;
    var order = D.briefs.map(function (b) { return b.id; }).sort(function (a, b) { return hash(seed + a) - hash(seed + b); });
    var rowsK = db.get("Kelas"); rowsK.push({ kode: kode, agensi: js(names), ronde: 0, tahap: "join", sampai: "", klien: js({ 1: order.slice(0, 2), 2: order.slice(2, 4) }), seed: seed, dibuat: env.now }); db.put("Kelas", rowsK);
    names.forEach(function (n) { saveAgency(db, kode, { agensi: n, kas: START_CASH, rep: START_REP, riset: {}, alokasi: {}, hasil: {}, email: null }); });
    return { kode: kode };
  }

  function next(db, p, env) {
    needDosen(env, p);
    var k = getClass(db, p.kode); needOpen(k);
    if (k.tahap === "final") refuse("Permainan sudah selesai.");
    // A second press, or a press on an old screen, must not skip a phase.
    if (p.dari !== undefined && p.dari !== k.ronde + "|" + k.tahap) refuse("Tahap ini sudah ditutup. Halaman diperbarui.");
    var list = PHASES[Math.max(1, k.ronde)], i = list.indexOf(k.tahap);
    var from = k.tahap, to, ronde = k.ronde;
    if (k.tahap === "join") { ronde = 1; to = "bid"; }
    else if (i < list.length - 1) to = list[i + 1];
    else if (k.ronde < 3) { ronde = k.ronde + 1; to = PHASES[ronde][0]; }
    else to = "final";
    // work done when a phase closes
    if (from === "pj") allocate(db, k);
    if (to === "review") assignJudges(db, k);
    if (from === "review") computeRound(db, k);
    if (to === "email") prepareRound3(db, k);
    k.ronde = ronde; k.tahap = to;
    var m = ronde === 3 && MINUTES_R3[to] ? MINUTES_R3[to] : MINUTES[to];
    k.sampai = m ? addMin(env.now, m) : "";
    saveClass(db, k);
    return { ronde: k.ronde, tahap: k.tahap, sampai: k.sampai };
  }

  /* bids → clients. Agencies that sent no bid are treated as losing. */
  function allocate(db, k) {
    var R = k.ronde, clients = k.klien[R], A = agencies(db, k.kode), bids = rows(db, "Tawaran", k.kode, R), votes = rows(db, "Pitch", k.kode, R);
    var slots = {}; clients.forEach(function (c) { slots[c] = []; });
    var list = A.map(function (a) {
      var b = bids.filter(function (x) { return same(x.agensi, a.agensi); })[0];
      if (!b) return { a: a, client: null, fee: 0, score: -1, none: true };
      var br = brief(b.klien), rub = E.pitchRubric(b.pitch, br);
      var vs = votes.filter(function (v) { return same(v.agensi, a.agensi); }).map(function (v) { var j = parse(v.jawab, {}); return ["masalah", "rencana", "pilih"].filter(function (q) { return j[q] === "Ya"; }).length / 3; });
      var peer = vs.length ? Math.round(avg(vs) * 100) : rub.score;
      var pitch = Math.round(0.5 * rub.score + 0.5 * peer), fee = Math.min(br.fee[1], Math.max(br.fee[0], num(b.fee)));
      var score = 0.5 * pitch + 0.3 * 100 * (br.fee[1] - fee) / (br.fee[1] - br.fee[0]) + 0.2 * a.rep;
      return { a: a, client: b.klien, fee: fee, score: score, pitch: pitch, rubric: rub.score, peer: peer, oleh: b.oleh };
    });
    list.sort(function (x, y) { return y.score - x.score; }).forEach(function (x) {
      if (x.client && slots[x.client] && slots[x.client].length < MAX_PER_CLIENT) slots[x.client].push(x); else x.lost = true;
    });
    list.filter(function (x) { return x.lost; }).forEach(function (x) {
      var c = clients.slice().sort(function (p, q) { return slots[p].length - slots[q].length; })[0];
      x.wanted = x.client; x.client = c; x.fee = brief(c).fee[0]; slots[c].push(x);
      x.a.rep = Math.max(20, x.a.rep - 5); x.a.kas -= 1;
    });
    list.forEach(function (x) {
      x.a.alokasi[R] = { client: x.client, fee: x.fee, lost: !!x.lost, none: !!x.none, wanted: x.wanted || null, pitch: x.pitch || 0, rubric: x.rubric || 0, peer: x.peer || 0, lead: x.oleh || lead(db, k.kode, x.a.agensi, R) };
      saveAgency(db, k.kode, x.a);
    });
  }

  /* Each submitted post gets 3 judges from other agencies; spread the work evenly. */
  function assignJudges(db, k) {
    var R = k.ronde, posts = rows(db, "Tulisan", k.kode, R);
    // anything still a draft is submitted as it is
    db.put("Tulisan", db.get("Tulisan").map(function (r) { return same(r.kelas, k.kode) && num(r.ronde) === R ? Object.assign({}, r, { kirim: true }) : r; }));
    var judges = members(db, k.kode), load = {}, seen = {};
    judges.forEach(function (j) { load[j.nama] = 0; });
    rows(db, "Nilai", k.kode).forEach(function (n) { seen[n.juri + ">" + n.penulis] = true; });
    var out = db.get("Nilai").filter(function (n) { return !(same(n.kelas, k.kode) && num(n.ronde) === R); });
    posts = posts.filter(function (p) { var pp = parse(p.post, blankPost()); return txt(pp.body) || txt(pp.title); });
    posts.sort(function (a, b) { return hash(k.seed + a.nama) - hash(k.seed + b.nama); }).forEach(function (p) {
      var cand = judges.filter(function (j) { return !same(j.agensi, p.agensi); }).sort(function (a, b) {
        return (load[a.nama] - load[b.nama]) || ((seen[a.nama + ">" + p.nama] ? 1 : 0) - (seen[b.nama + ">" + p.nama] ? 1 : 0)) || (hash(k.seed + R + a.nama + p.nama) - hash(k.seed + R + b.nama + p.nama));
      }).slice(0, 3);
      cand.forEach(function (j) { load[j.nama]++; out.push({ kelas: k.kode, ronde: R, juri: j.nama, penulis: p.nama, nilai: "" }); });
    });
    db.put("Nilai", out);
  }

  function prepareRound3(db, k) {
    var A = agencies(db, k.kode);
    A.forEach(function (a) {
      var h = a.hasil[2]; if (!h) return;
      a.email = E.diagnose({ team: h.team, peer: { crit: h.teamCrit }, brief: brief(a.alokasi[2].client) });
      saveAgency(db, k.kode, a);
    });
    var t = db.get("Tulisan"), add = [];
    t.forEach(function (r) { if (same(r.kelas, k.kode) && num(r.ronde) === 2) add.push({ kelas: k.kode, ronde: 3, nama: r.nama, agensi: r.agensi, klien: r.klien, post: r.post, sebelum: r.post, ai: "", kirim: "", waktu: "" }); });
    db.put("Tulisan", t.filter(function (r) { return !(same(r.kelas, k.kode) && num(r.ronde) === 3); }).concat(add));
  }

  /* Ratings → calibrated copy score per writer; credibility per judge. */
  function ratings(db, k, R) {
    var N = rows(db, "Nilai", k.kode, R).map(function (n) { return { juri: n.juri, penulis: n.penulis, v: parse(n.nilai, null) }; }).filter(function (n) { return n.v; });
    var crit = R === 3 ? ["clarity", "persuasion", "fit", "request"] : ["clarity", "persuasion", "fit"];
    var mean = function (v) { return avg(crit.map(function (c) { return num(v[c]); })); };
    var global = avg(N.map(function (n) { return mean(n.v); })) || 3, bias = {};
    N.forEach(function (n) { (bias[n.juri] = bias[n.juri] || []).push(mean(n.v)); });
    Object.keys(bias).forEach(function (j) { bias[j] = avg(bias[j]) - global; });
    var byWriter = {};
    N.forEach(function (n) { (byWriter[n.penulis] = byWriter[n.penulis] || []).push(n); });
    var Q = {}, dev = {};
    Object.keys(byWriter).forEach(function (w) {
      var list = byWriter[w], c = {};
      crit.forEach(function (cr) { var vals = list.map(function (n) { return E.clamp(num(n.v[cr]) - (list.length > 1 ? bias[n.juri] : 0), 1, 5); }); c[cr] = vals.length >= 3 ? median(vals) : avg(vals); });
      var consensus = avg(crit.map(function (cr) { return c[cr]; }));
      Q[w] = { crit: c, Q: Math.round(E.clamp(consensus * 20, 20, 100)), n: list.length };
      list.forEach(function (n) { (dev[n.juri] = dev[n.juri] || []).push(Math.abs(mean(n.v) - consensus)); });
    });
    return { Q: Q, dev: dev };
  }

  function computeRound(db, k) {
    var R = k.ronde, A = agencies(db, k.kode), posts = rows(db, "Tulisan", k.kode, R), rt = ratings(db, k, R);
    var rng = E.rng(k.seed + R * 7919), results = [], byClient = {};
    posts.forEach(function (row) {
      var a = A.filter(function (x) { return same(x.agensi, row.agensi); })[0]; if (!a) return;
      var c = clientOf(a, R); if (!c) return;
      var b = brief(c), post = parse(row.post, blankPost()), res = riset(a, R), seo = E.seoScore(post, b, res);
      var q = rt.Q[row.nama];
      if (!q) { var est = E.peerScore(post, b, seo, res, rng, R === 3 ? E.requestAnswered(a.email, parse(row.sebelum, blankPost()), post) : null); q = { crit: est.crit, Q: est.Q, n: 0 }; }
      var page = { name: row.nama, agensi: a.agensi, nama: row.nama, strength: E.strength(seo.score, q.Q, E.researchScore(res), a.rep, (rng() - 0.5) * 6), snippet: E.snippet(post, q.crit.persuasion), fit: q.crit.fit, hasCTA: E.hasCTA(post) };
      results.push({ row: row, post: post, seo: seo, q: q, page: page, client: c, a: a, res: res });
      (byClient[c] = byClient[c] || []).push(page);
    });
    Object.keys(byClient).forEach(function (c) { E.serp(brief(c), byClient[c], brief(c).kw.vol); });
    var hasil = db.get("Hasil").filter(function (h) { return !(same(h.kelas, k.kode) && num(h.ronde) === R); });
    A.forEach(function (a) {
      var mine = results.filter(function (r) { return r.a === a; }), al = a.alokasi[R >= 3 ? 2 : R];
      if (!al) return;
      var b = brief(al.client), best = mine.sort(function (x, y) { return y.page.strength - x.page.strength; })[0];
      var kpi, target, val, att;
      if (!best) { kpi = R === 3 && a.email ? a.email.kpi : b.kpi; target = 1; val = 0; att = 0; }
      else if (R === 3 && a.email) { kpi = a.email.kpi; target = a.email.target; val = E.reqKpiValue(a.email, best.page, { crit: best.q.crit }, best.seo, best.post, b); att = E.reqAttain(a.email, val); }
      else { kpi = b.kpi; target = E.kpiTarget(b, kpi); val = E.kpiValue(kpi, best.page, { crit: best.q.crit }, best.seo); att = E.clamp(val / target, 0, 1.3); }
      var pay = R === 3 ? al.fee * 0.5 : al.fee, earned = +(pay * Math.min(att, 1.2)).toFixed(1), sat = Math.round(E.clamp(att * 100, 0, 120));
      var spend = (a.riset[R] && a.riset[R]._spend) || 0;
      a.kas = +(a.kas + earned).toFixed(1);
      a.rep = Math.round(E.clamp(50 + (sat - 70) / 2 + (a.rep - 50) * 0.5, 20, 90));
      var pk = function (p) { return { pos: p.pos, impr: p.impr, clicks: p.clicks, ctr: p.ctr, conv: p.conv }; };
      a.hasil[R] = { client: al.client, kpi: kpi, target: target, val: val, att: att, earned: earned, spend: spend, sat: sat, potential: +(pay * 1.2).toFixed(1),
                     team: best ? pk(best.page) : { pos: 99, impr: 0, clicks: 0, ctr: 0, conv: 0 }, teamCrit: best ? best.q.crit : { clarity: 3, persuasion: 3, fit: 3 }, bestWriter: best ? best.row.nama : "" };
      saveAgency(db, k.kode, a);
      mine.forEach(function (r) {
        var own = null;
        if (R === 3 && a.email) { var v = E.reqKpiValue(a.email, r.page, { crit: r.q.crit }, r.seo, r.post, b); own = { val: v, att: E.reqAttain(a.email, v) }; }
        var serp = (byClient[al.client] || []).map(function (p) { return { nama: p.nama, agensi: p.agensi, pos: p.pos }; });
        hasil.push({ kelas: k.kode, ronde: R, nama: r.row.nama, data: js({ client: al.client, S: r.seo.score, checks: r.seo.checks.map(function (c) { return { name: c.name, ok: c.ok, pts: c.pts, max: c.max, tip: c.tip }; }), words: r.seo.words, match: r.seo.match,
          Q: r.q.Q, crit: r.q.crit, judged: r.q.n, R: E.researchScore(r.res), page: pk(r.page), own: own, serp: serp }) });
      });
    });
    db.put("Hasil", hasil);
    // judge credibility per judge for this round
    var cred = db.get("Hasil").filter(function (h) { return same(h.kelas, k.kode) && num(h.ronde) === R; });
    db.put("Hasil", db.get("Hasil").map(function (h) {
      if (!(same(h.kelas, k.kode) && num(h.ronde) === R)) return h;
      var d = parse(h.data, {}); d.dev = rt.dev[h.nama] || []; return Object.assign({}, h, { data: js(d) });
    }));
    return cred.length;
  }

  function grades(db, k) {
    var A = agencies(db, k.kode), cash = A.map(function (a) { return a.kas; });
    var team = {};
    A.forEach(function (a) {
      var H = [1, 2, 3].map(function (r) { return a.hasil[r]; }).filter(Boolean);
      var pot = H.reduce(function (s, h) { return s + h.potential; }, 0), net = H.reduce(function (s, h) { return s + h.earned - h.spend; }, 0);
      var profit = pot ? E.clamp(net / pot * 100, 0, 100) : 0, sat = E.clamp(avg(H.map(function (h) { return h.sat; })), 0, 100);
      var rank = cash.filter(function (x) { return x > a.kas; }).length + 1;
      team[a.agensi] = { profit: profit, sat: sat, rank: rank, rankS: 100 - (rank - 1) * 10, score: 0.4 * profit + 0.4 * sat + 0.2 * (100 - (rank - 1) * 10), kas: a.kas };
    });
    var H = rows(db, "Hasil", k.kode).map(function (h) { return { nama: h.nama, ronde: num(h.ronde), d: parse(h.data, {}) }; });
    return members(db, k.kode).map(function (s) {
      var mine = H.filter(function (h) { return same(h.nama, s.nama); });
      var aS = avg(mine.map(function (h) { return h.d.S; })), aQ = avg(mine.map(function (h) { return h.d.Q; }));
      var leadP = A.filter(function (a) { return same(a.agensi, s.agensi); }).map(function (a) { return [1, 2].map(function (r) { return a.alokasi[r]; }).filter(function (x) { return x && same(x.lead, s.nama) && !x.none; }).map(function (x) { return x.pitch; }); })[0] || [];
      var r3 = mine.filter(function (h) { return h.ronde === 3; })[0], impr = r3 && r3.d.own ? E.clamp(r3.d.own.att * 100, 0, 100) : 0;
      var dev = [].concat.apply([], mine.map(function (h) { return h.d.dev || []; })), cred = dev.length ? E.clamp(100 - avg(dev) * 25, 0, 100) : 0;
      var pitch = leadP.length ? avg(leadP) : null;
      // a student who never led keeps the pitch weight in their copy score
      var ind = pitch === null ? 0.4 * aS + 0.4 * aQ + 0.1 * impr + 0.1 * cred : 0.4 * aS + 0.35 * aQ + 0.05 * pitch + 0.1 * impr + 0.1 * cred;
      var t = team[s.agensi] || { score: 0 };
      return { nama: s.nama, agensi: s.agensi, seo: Math.round(aS), copy: Math.round(aQ), pitch: pitch === null ? null : Math.round(pitch), perbaikan: Math.round(impr), kredibilitas: Math.round(cred),
               individu: Math.round(ind), tim: Math.round(t.score), akhir: Math.round(0.6 * ind + 0.4 * t.score), timDetail: t };
    });
  }

  function dash(db, p, env) {
    needDosen(env, p);
    var k = getClass(db, p.kode), R = Math.max(1, k.ronde), A = agencies(db, k.kode), S = members(db, k.kode);
    var T = rows(db, "Tulisan", k.kode, R), N = rows(db, "Nilai", k.kode, R), bids = rows(db, "Tawaran", k.kode, R), V = rows(db, "Pitch", k.kode, R);
    return {
      now: env.now,
      kelas: { kode: k.kode, ronde: k.ronde, tahap: k.tahap, sampai: k.sampai, klien: k.klien, tutup: k.tutup },
      agensi: A.map(function (a) {
        return { agensi: a.agensi, kas: a.kas, rep: a.rep, alokasi: a.alokasi, hasil: a.hasil, email: a.email, tawaran: !!bids.filter(function (b) { return same(b.agensi, a.agensi); })[0], lead: lead(db, k.kode, a.agensi, R),
          leads: { 1: lead(db, k.kode, a.agensi, 1), 2: lead(db, k.kode, a.agensi, 2), 3: lead(db, k.kode, a.agensi, 3) }, dipilih: { 1: !!a.ketua[1], 2: !!a.ketua[2], 3: !!a.ketua[3] },
          anggota: S.filter(function (s) { return same(s.agensi, a.agensi); }).map(function (s) {
            var t = T.filter(function (x) { return same(x.nama, s.nama); })[0], pp = t ? parse(t.post, blankPost()) : null;
            var mine = N.filter(function (n) { return same(n.juri, s.nama); });
            return { nama: s.nama, kata: pp ? E.seoScore(pp, brief(t.klien) || D.briefs[0], {}).words : 0, kirim: !!(t && (t.kirim === true || t.kirim === "TRUE" || t.kirim === "true")), juri: mine.length, dinilai: mine.filter(function (n) { return n.nilai; }).length, pitchVote: V.filter(function (v) { return same(v.juri, s.nama); }).length, ai: t ? t.ai : "" };
          }) };
      }),
      nilai: k.tahap === "final" ? grades(db, k) : null
    };
  }

  function exportAll(db, p, env) {
    needDosen(env, p);
    var k = getClass(db, p.kode);
    var posts = rows(db, "Tulisan", k.kode).map(function (r) { return { ronde: num(r.ronde), nama: r.nama, agensi: r.agensi, klien: (brief(r.klien) || {}).brand || r.klien, ai: r.ai, post: parse(r.post, blankPost()) }; });
    var hasil = rows(db, "Hasil", k.kode).map(function (h) { var d = parse(h.data, {}); return { ronde: num(h.ronde), nama: h.nama, seo: d.S, copy: d.Q, posisi: d.page && d.page.pos }; });
    return { nilai: grades(db, k), tulisan: posts, hasil: hasil };
  }

  /* ---- students ------------------------------------------------------------ */
  function join(db, p, env) {
    var k = getClass(db, p.kode), nama = txt(p.nama).replace(/\s+/g, " ");
    if (nama.length < 2 || nama.length > 40) refuse("Tulis nama lengkapmu (2–40 huruf).");
    var S = db.get("Siswa"), me = S.filter(function (r) { return same(r.kelas, k.kode) && same(r.nama, nama); })[0];
    // The same name comes back to the same seat, whatever agency was picked this time.
    if (me) return { token: me.token, nama: me.nama, agensi: me.agensi, kembali: true };
    var ag = k.agensi.filter(function (a) { return same(a, p.agensi); })[0];
    if (!ag) refuse("Pilih agensimu dari daftar.");
    if (k.tahap === "final") refuse("Permainan kelas ini sudah selesai.");
    var token = (hash(k.kode + nama + env.now).toString(36) + hash(env.now + nama).toString(36)).slice(0, 14);
    S.push({ kelas: k.kode, nama: nama, agensi: ag, token: token, urut: S.filter(function (r) { return same(r.kelas, k.kode); }).length + 1, waktu: env.now });
    db.put("Siswa", S);
    return { token: token, nama: nama, agensi: ag };
  }

  function state(db, p, env) {
    var k = getClass(db, p.kode), s = student(db, k, p.token), R = Math.max(1, k.ronde), A = agencies(db, k.kode);
    var a = A.filter(function (x) { return same(x.agensi, s.agensi); })[0];
    var out = { kelas: k.kode, ronde: k.ronde, tahap: k.tahap, sampai: k.sampai, now: env.now, nama: s.nama, agensi: s.agensi,
                lead: lead(db, k.kode, s.agensi, R), isLead: isLead(db, k, s), tim: members(db, k.kode, s.agensi).map(function (m) { return m.nama; }),
                kas: a.kas, rep: a.rep, klien: k.klien[R] || null, papan: A.map(function (x) { return { agensi: x.agensi, kas: x.kas }; }) };
    var bid = rows(db, "Tawaran", k.kode, R).filter(function (b) { return same(b.agensi, s.agensi); })[0];
    if (k.tahap === "bid") out.tawaran = bid ? { klien: bid.klien, fee: num(bid.fee), pitch: bid.pitch } : null;
    if (k.tahap === "pj") {
      var bids = rows(db, "Tawaran", k.kode, R), mine = bid ? bid.klien : null;
      var pool = bids.filter(function (b) { return !same(b.agensi, s.agensi) && b.klien !== mine; });
      if (!pool.length) pool = bids.filter(function (b) { return !same(b.agensi, s.agensi); });
      var V = rows(db, "Pitch", k.kode, R).filter(function (v) { return same(v.juri, s.nama); });
      out.pitches = pool.map(function (b) { var c = code(k.seed + "p" + R, b.agensi), v = V.filter(function (x) { return same(x.agensi, b.agensi); })[0]; return { kode: c, klien: b.klien, pitch: b.pitch, jawab: v ? parse(v.jawab, {}) : {} }; });
    }
    var al = a.alokasi[R >= 3 ? 2 : R];
    if (al && ["shop", "write", "review", "report", "email"].indexOf(k.tahap) >= 0) {
      out.alokasi = al; out.riset = riset(a, R); out.belanja = (a.riset[R] || {})._spend || 0;
      out.saingan = A.filter(function (x) { return x !== a && x.alokasi[R >= 3 ? 2 : R] && x.alokasi[R >= 3 ? 2 : R].client === al.client; }).map(function (x) { return x.agensi; });
    }
    if (R === 3 && a.email) out.email = a.email;
    if (k.tahap === "write" || k.tahap === "review" || k.tahap === "report") {
      var t = rows(db, "Tulisan", k.kode, R).filter(function (r) { return same(r.nama, s.nama); })[0];
      out.post = t ? parse(t.post, blankPost()) : blankPost(); out.ai = t ? t.ai : ""; out.kirim = !!(t && (t.kirim === true || t.kirim === "TRUE" || t.kirim === "true"));
      if (R === 3 && t) out.sebelum = parse(t.sebelum, null);
    }
    if (k.tahap === "review") {
      var mineN = rows(db, "Nilai", k.kode, R).filter(function (n) { return same(n.juri, s.nama); }), T = rows(db, "Tulisan", k.kode, R);
      out.tugas = mineN.filter(function (n) { return T.some(function (x) { return same(x.nama, n.penulis); }); }).map(function (n) {
        var t = T.filter(function (x) { return same(x.nama, n.penulis); })[0], ag = A.filter(function (x) { return same(x.agensi, t.agensi); })[0];
        return { kode: code(k.seed + "w" + R, n.penulis), klien: t.klien, email: R === 3 && ag && ag.email ? { subj: ag.email.subj, body: ag.email.body } : null, post: parse(t.post, blankPost()), nilai: parse(n.nilai, {}) };
      });
    }
    if (k.tahap === "report" || k.tahap === "email" || k.tahap === "final" || (k.tahap === "bid" && k.ronde > 1)) {
      var shownR = k.tahap === "report" ? R : k.tahap === "final" ? 3 : R - 1;
      var h = rows(db, "Hasil", k.kode, shownR).filter(function (x) { return same(x.nama, s.nama); })[0];
      out.hasil = h ? parse(h.data, null) : null; out.hasilTim = a.hasil[shownR] || null; out.hasilRonde = shownR;
      if (out.hasil && out.hasil.serp) out.hasil.serp = out.hasil.serp.map(function (x) { return { pos: x.pos, me: same(x.nama, s.nama), tim: same(x.agensi, s.agensi), agensi: same(x.agensi, s.agensi) ? x.agensi : x.agensi }; });
    }
    if (k.tahap === "final") out.nilai = grades(db, k).filter(function (g) { return same(g.nama, s.nama); })[0];
    return out;
  }

  function bid(db, p, env) {
    var k = getClass(db, p.kode), s = student(db, k, p.token); needPhase(k, "bid");
    if (!isLead(db, k, s)) refuse("Hanya account lead ronde ini yang mengirim penawaran.");
    var c = txt(p.klien); if ((k.klien[k.ronde] || []).indexOf(c) < 0) refuse("Pilih salah satu klien ronde ini.");
    var b = brief(c), fee = Math.min(b.fee[1], Math.max(b.fee[0], Math.round(num(p.fee))));
    var pitch = txt(p.pitch); if (pitch.split(/\s+/).length < 6) refuse("Tulis pitch minimal satu kalimat (6 kata).");
    if (pitch.length > 400) refuse("Pitch terlalu panjang.");
    var T = db.get("Tawaran").filter(function (r) { return !(same(r.kelas, k.kode) && num(r.ronde) === k.ronde && same(r.agensi, s.agensi)); });
    T.push({ kelas: k.kode, ronde: k.ronde, agensi: s.agensi, klien: c, fee: fee, pitch: pitch, oleh: s.nama, waktu: env.now });
    db.put("Tawaran", T);
    return { ok: true };
  }

  function vote(db, p, env) {
    var k = getClass(db, p.kode), s = student(db, k, p.token); needPhase(k, "pj");
    var bids = rows(db, "Tawaran", k.kode, k.ronde), target = bids.filter(function (b) { return code(k.seed + "p" + k.ronde, b.agensi) === txt(p.pitch); })[0];
    if (!target) refuse("Pitch tidak ditemukan.");
    if (same(target.agensi, s.agensi)) refuse("Kamu tidak boleh menilai pitch agensimu sendiri.");
    var j = p.jawab || {}, clean = {};
    ["masalah", "rencana", "pilih"].forEach(function (q) { if (j[q] === "Ya" || j[q] === "Tidak") clean[q] = j[q]; });
    var V = db.get("Pitch").filter(function (v) { return !(same(v.kelas, k.kode) && num(v.ronde) === k.ronde && same(v.juri, s.nama) && same(v.agensi, target.agensi)); });
    V.push({ kelas: k.kode, ronde: k.ronde, juri: s.nama, agensi: target.agensi, jawab: js(clean) });
    db.put("Pitch", V);
    return { ok: true };
  }

  function buy(db, p, env) {
    var k = getClass(db, p.kode), s = student(db, k, p.token); needPhase(k, "shop");
    if (!isLead(db, k, s)) refuse("Hanya account lead ronde ini yang membeli riset.");
    var it = D.shop.filter(function (x) { return x.id === p.item; })[0]; if (!it) refuse("Barang riset tidak dikenal.");
    var a = agencies(db, k.kode).filter(function (x) { return same(x.agensi, s.agensi); })[0], R = k.ronde;
    if (riset(a, R)[it.id]) return { ok: true, kas: a.kas };
    var price = it.price * (R === 3 ? 2 : 1);
    if (a.kas < price) refuse("Kas agensi tidak cukup.");
    a.riset[R] = a.riset[R] || {}; a.riset[R][it.id] = true; a.riset[R]._spend = (a.riset[R]._spend || 0) + price; a.kas -= price;
    saveAgency(db, k.kode, a);
    return { ok: true, kas: a.kas };
  }

  function save(db, p, env) {
    var k = getClass(db, p.kode), s = student(db, k, p.token); needPhase(k, "write");
    var a = agencies(db, k.kode).filter(function (x) { return same(x.agensi, s.agensi); })[0], c = clientOf(a, k.ronde);
    var post = blankPost(), src = p.post || {};
    Object.keys(post).forEach(function (f) { post[f] = String(src[f] || "").slice(0, f === "body" ? 20000 : 600); });
    var T = db.get("Tulisan"), found = false;
    T = T.map(function (r) {
      if (same(r.kelas, k.kode) && num(r.ronde) === k.ronde && same(r.nama, s.nama)) { found = true; return Object.assign({}, r, { post: js(post), ai: txt(p.ai).slice(0, 300), kirim: !!p.kirim || r.kirim === true || r.kirim === "TRUE", waktu: env.now, klien: c }); }
      return r;
    });
    if (!found) T.push({ kelas: k.kode, ronde: k.ronde, nama: s.nama, agensi: s.agensi, klien: c, post: js(post), sebelum: "", ai: txt(p.ai).slice(0, 300), kirim: !!p.kirim, waktu: env.now });
    db.put("Tulisan", T);
    return { ok: true, waktu: env.now };
  }

  function rate(db, p, env) {
    var k = getClass(db, p.kode), s = student(db, k, p.token); needPhase(k, "review");
    var crit = k.ronde === 3 ? ["clarity", "persuasion", "fit", "request"] : ["clarity", "persuasion", "fit"], v = {};
    crit.forEach(function (c) { var n = Math.round(num((p.nilai || {})[c])); if (n >= 1 && n <= 5) v[c] = n; });
    var done = false;
    var N = db.get("Nilai").map(function (n) {
      if (same(n.kelas, k.kode) && num(n.ronde) === k.ronde && same(n.juri, s.nama) && code(k.seed + "w" + k.ronde, n.penulis) === txt(p.tulisan)) {
        done = true; var old = parse(n.nilai, {}) || {}; Object.keys(v).forEach(function (c) { old[c] = v[c]; }); return Object.assign({}, n, { nilai: js(old) });
      }
      return n;
    });
    if (!done) refuse("Tulisan ini bukan tugas menilaimu.");
    db.put("Nilai", N);
    return { ok: true };
  }

  function extend(db, p, env) {
    needDosen(env, p);
    var k = getClass(db, p.kode); needOpen(k); var m = Math.max(1, Math.min(30, Math.round(num(p.menit) || 2)));
    k.sampai = addMin(k.sampai && k.sampai > env.now ? k.sampai : env.now, m); saveClass(db, k);
    return { sampai: k.sampai };
  }
  /* The lecturer chooses who leads an agency in a round: this one or a later one.
     An empty name gives the round back to the rotation. It works at once; a bid
     or research the former lead already sent stays. */
  function setLead(db, p, env) {
    needDosen(env, p);
    var k = getClass(db, p.kode); needOpen(k);
    if (k.tahap === "final") refuse("Permainan sudah selesai.");
    var a = agencies(db, k.kode).filter(function (x) { return same(x.agensi, p.agensi); })[0]; if (!a) refuse("Agensi tidak ditemukan.");
    var r = Math.round(num(p.ronde)); if (r < 1 || r > 3) refuse("Pilih ronde 1, 2, atau 3.");
    if (r < k.ronde) refuse("Ronde itu sudah lewat.");
    if (!txt(p.nama)) delete a.ketua[r];
    else {
      var s = members(db, k.kode, a.agensi).filter(function (x) { return same(x.nama, p.nama); })[0];
      if (!s) refuse("Mahasiswa itu tidak ada di agensi ini.");
      a.ketua[r] = s.nama;
    }
    saveAgency(db, k.kode, a);
    return { agensi: a.agensi, ronde: r, lead: lead(db, k.kode, a.agensi, r) };
  }
  function classes(db, p, env) {
    needDosen(env, p);
    return db.get("Kelas").map(function (r) { return { kode: r.kode, ronde: num(r.ronde), tahap: r.tahap, dibuat: r.dibuat, tutup: txt(r.tutup), siswa: members(db, r.kode).length }; });
  }
  function deleteClass(db, p, env) {
    needDosen(env, p); var k = getClass(db, p.kode);
    Object.keys(TABS).forEach(function (t) { db.put(t, db.get(t).filter(function (r) { return !same(t === "Kelas" ? r.kode : r.kelas, k.kode); })); });
    return { ok: true };
  }
  // Close a class: students can no longer join, play or see it; the lecturer keeps the dashboard and the export. It can be opened again.
  function closeClass(db, p, env) {
    needDosen(env, p); var k = getClass(db, p.kode);
    k.tutup = p.tutup === false ? "" : (k.tutup || env.now); saveClass(db, k);
    return { kode: k.kode, tutup: k.tutup };
  }
  function classInfo(db, p) { var k = getClass(db, p.kode); return { kode: k.kode, agensi: k.agensi, tahap: k.tahap }; }

  var STUDENT = { join: 1, state: 1, bid: 1, vote: 1, buy: 1, save: 1, rate: 1, classInfo: 1 };
  var ACTIONS = { join: join, state: state, bid: bid, vote: vote, buy: buy, save: save, rate: rate, classInfo: classInfo,
                  createClass: createClass, next: next, extend: extend, setLead: setLead, dash: dash, classes: classes, deleteClass: deleteClass, closeClass: closeClass, "export": exportAll };
  function handle(db, action, params, env) {
    var f = ACTIONS[action]; if (!f) refuse("Permintaan tidak dikenal.");
    if (STUDENT[action]) needOpen(getClass(db, (params || {}).kode));
    return f(db, params || {}, env || {});
  }
  return { TABS: TABS, PHASES: PHASES, handle: handle, writes: ["join", "bid", "vote", "buy", "save", "rate", "createClass", "next", "extend", "setLead", "deleteClass", "closeClass"], _: { code: code, grades: grades } };
})();
if (typeof module !== "undefined" && module.exports) module.exports = Server;
