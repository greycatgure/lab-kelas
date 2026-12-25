/* Agensi Pemasaran — Main sendiri: one student against five computer agencies.

   The rules are not written again here. This file runs the class server
   (server.js) on the student's own device, with the student as one team and
   five rivals as the others, so a week works out exactly as it does in class.
   index.html loads engine.js, server.js and this file only after the student
   has chosen Main sendiri; in class play none of them is loaded.

   The rivals decide from what a team could know: this week's card, their own
   past weeks, and what everybody did last week. They never see the student's
   choices of the open week.

   Plain JavaScript, no page code: also runs in Node (tests.js, balance-solo.js). */
var Solo = (function () {
  "use strict";

  var E = typeof Engine !== "undefined" ? Engine : require("./engine.js");
  var S = typeof Server !== "undefined" ? Server : require("./server.js");
  var D = E.DATA;
  var SEG = D.segments.map(function (s) { return s.id; });
  var CH = D.channels.map(function (c) { return c.id; });
  var ENV = { kodeDosen: "sendiri" };
  var ULANG = 3;     // how many weeks may be played again in one game

  /* How a rival thinks:
       santai   picks by feeling, with its own favourite segment
       belajar  has found a message that works, spends less after a loss
       hati     reads the market, and moves its budget half-way at a time
       lincah   reads the market, and moves to the segment that looks best
     The last two misjudge a week now and then (SALAH), as people do, and keep
     part of the budget in hand (PAKAI). balance-solo.js shows what each level
     means for a student. */
  var SALAH = 0.4, PAKAI = 0.6;
  var LEVELS = [
    { id: "santai", name: "Santai", note: "Lawan sering asal pilih. Cocok untuk main pertama.",
      rivals: ["santai", "santai", "santai", "santai", "santai"] },
    { id: "seimbang", name: "Seimbang", note: "Dua lawan belajar dari hasilnya. Sisanya masih coba-coba.",
      rivals: ["belajar", "santai", "belajar", "santai", "santai"] },
    { id: "ketat", name: "Ketat", note: "Lawan membaca pasar dengan cermat. Sulit menjadi yang pertama.",
      rivals: ["hati", "belajar", "lincah", "belajar", "hati"] }
  ];
  var NAMES = ["Agensi Arabika", "Agensi Robusta", "Agensi Liberika", "Agensi Tubruk", "Agensi Gayo", "Agensi Toraja"];

  function level(id) {
    return LEVELS.filter(function (l) { return l.id === id; })[0] || LEVELS[0];
  }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function same(a, b) { return String(a).trim().toLowerCase() === String(b).trim().toLowerCase(); }
  function none() { return { sosial: 0, search: 0, influencer: 0 }; }
  function sum(sp) { return CH.reduce(function (t, c) { return t + (Number(sp[c]) || 0); }, 0); }
  function effect(card) { return D.cards.filter(function (c) { return c.id === card; })[0].effect; }

  /* The class's five tabs, kept in one object. Rows are copied on the way out,
     so a refused request changes nothing. */
  function dbOf(g) {
    return {
      get: function (tab) { return copy(g.tabs[tab] || []); },
      put: function (tab, rows) { g.tabs[tab] = copy(rows); }
    };
  }
  function me(g, extra) {
    var p = { kode: g.kode, tim: g.tim, nama: g.nama };
    Object.keys(extra || {}).forEach(function (k) { p[k] = extra[k]; });
    return p;
  }
  function ask(g, action, params) { return S.handle(dbOf(g), action, me(g, params), ENV); }
  function boss(g, action, params) {
    var p = me(g, params); p.kodeDosen = ENV.kodeDosen;
    return S.handle(dbOf(g), action, p, ENV);
  }

  /* o: { nama, tim, level, seed }. Returns the saved game: plain data. */
  function start(o) {
    var seed = (o.seed === undefined ? Math.floor(Math.random() * 4294967296) : o.seed) >>> 0;
    var g = { v: 1, kode: "S" + ("000000" + seed.toString(36).toUpperCase()).slice(-7), nama: String(o.nama || "").trim(),
              tim: String(o.tim || "").trim(), level: level(o.level).id, seed: seed, ulang: 0, ulangMinggu: 0,
              tabs: { Kelas: [], Tim: [], Keputusan: [], Hasil: [], Riset: [] } };
    if (!g.nama) throw refusal("Isi dulu namamu.");
    if (!g.tim) throw refusal("Isi dulu nama agensimu.");
    var rivals = NAMES.filter(function (n) { return !same(n, g.tim); }).slice(0, level(g.level).rivals.length);
    boss(g, "createClass", { teams: [g.tim].concat(rivals), seed: seed });
    ask(g, "join");
    return g;
  }
  function refusal(message) { var e = new Error(message); e.refused = true; return e; }
  function week(g) { return Number(g.tabs.Kelas[0].minggu); }
  function status(g) { return g.tabs.Kelas[0].status; }

  /* ---- The rivals -------------------------------------------------------- */

  function pick(rng, list) { return list[Math.floor(rng() * list.length)]; }

  // What was spent last week in every pool, without the team itself.
  function market(g, w, team) {
    var t = {}, n = Number(g.tabs.Kelas[0].jumlahTim);
    SEG.forEach(function (s) {
      t[s] = none();
      // Before any results: rivals spread evenly, spending a middling amount.
      if (w === 1) { t[s].sosial = (n - 1) / 3 * 2000000; t[s].search = (n - 1) / 3 * 500000; t[s].influencer = (n - 1) / 3 * 1000000; }
    });
    g.tabs.Keputusan.forEach(function (r) {
      if (Number(r.minggu) !== w - 1 || r.locked !== true || r.tim === team) return;
      CH.forEach(function (c) { t[r.segment][c] += Number(r[c]) || 0; });
    });
    return t;
  }

  function feeling(rng, team, home) {
    var steps = Math.floor(team.cash * (0.3 + 0.4 * rng()) / D.step), sp = none(), favourite = pick(rng, CH);
    for (var i = 0; i < steps; i++) sp[rng() < 0.5 ? favourite : pick(rng, CH)] += D.step;
    return { segment: rng() < 0.6 ? home : pick(rng, SEG), angle: pick(rng, D.angles).id, offer: pick(rng, D.offers).id, spend: sp };
  }

  function learning(rng, g, team, home, w) {
    var fit = D.fit[home], known = D.angles.map(function (a) { return a.id; }).sort(function (a, b) { return fit[b] - fit[a]; });
    var angle = w === 1 && rng() < 0.6 ? pick(rng, known) : known[w % 3 === 0 ? 1 : 0], sp = none(), scale = 0.55;
    g.tabs.Hasil.forEach(function (h) { if (h.tim === team.tim) scale = Math.max(0.25, Math.min(0.7, scale + (Number(h.profit) > 0 ? 0.05 : -0.15))); });
    for (var i = Math.floor(Math.min(team.cash, D.budget.happy) * scale / D.step); i > 0; i--) { var x = rng(); sp[x < 0.5 ? "sosial" : x < 0.7 ? "search" : "influencer"] += D.step; }
    return { segment: home, angle: angle, offer: rng() < 0.6 ? "diskon10" : pick(rng, D.offers).id, spend: sp };
  }

  // The best answer to last week's market in one of `segments`, budget added
  // step by step only while the next step still brings in more than it costs.
  function thinking(rng, team, seen, n, card, segments) {
    var fx = effect(card), m = fx.spendMult === undefined ? 1 : fx.spendMult, max = Math.floor(team.cash * PAKAI / D.step), wrong = rng() < SALAH;
    var options = segments.map(function (seg) {
      var angle = wrong ? pick(rng, D.angles).id : D.angles.map(function (a) { return a.id; }).reduce(function (best, a) {
        return E.ctrMultiplier(seg, a, team.history) > E.ctrMultiplier(seg, best, team.history) ? a : best;
      });
      var ctr = E.ctrMultiplier(seg, angle, team.history), best = null;
      (wrong ? [pick(rng, D.offers)] : D.offers).forEach(function (offer) {
        var sp = none(), profit = 0;
        function worth() {
          var totals = {};
          CH.forEach(function (c) { totals[c] = sp[c] * m + seen[seg][c] * m + (fx.outsideSpend && fx.outsideSpend[c] ? fx.outsideSpend[c] * n : 0); });
          return E.teamResult({ segment: seg, offer: offer.id, ctrMult: ctr, spend: sp, totals: totals, n: n, card: card }).profit;
        }
        for (var s = 0; s < max; s++) {
          var top = null, gain = -Infinity;
          CH.forEach(function (c) { sp[c] += D.step; var p = worth(); sp[c] -= D.step; if (p > gain) { gain = p; top = c; } });
          if (gain <= profit) break;
          sp[top] += D.step; profit = gain;
        }
        if (!best || profit > best.profit) best = { profit: profit, segment: seg, angle: angle, offer: offer.id, spend: copy(sp) };
      });
      return best;
    });
    var highest = Math.max.apply(null, options.map(function (o) { return o.profit; }));
    var weights = options.map(function (o) { return Math.exp((o.profit - highest) / 500000); });
    var roll = rng() * weights.reduce(function (a, b) { return a + b; }, 0);
    for (var i = 0; i < options.length; i++) { roll -= weights[i]; if (roll <= 0) return options[i]; }
    return options[options.length - 1];
  }

  // One rival's five decisions for week w. The same game and week always give the same answer.
  function decide(g, w, index) {
    var row = g.tabs.Tim[index + 1], kind = level(g.level).rivals[index], card = JSON.parse(g.tabs.Kelas[0].cards)[w - 1];
    var rng = E.random((g.seed ^ Math.imul(w * 31 + index + 1, 2654435761)) >>> 0);
    var team = { tim: row.tim, cash: Number(row.cash), history: JSON.parse(row.history) };
    var home = SEG[(index + g.seed % 3) % 3];
    if (kind === "santai") return feeling(rng, team, home);
    if (kind === "belajar") return learning(rng, g, team, home, w);
    var d = thinking(rng, team, market(g, w, row.tim), g.tabs.Tim.length, card, kind === "lincah" ? SEG : [home]);
    var last = g.tabs.Keputusan.filter(function (r) { return Number(r.minggu) === w - 1 && r.tim === row.tim; })[0];
    if (kind === "hati" && last) {
      CH.forEach(function (c) { d.spend[c] = Math.floor((Number(last[c]) + d.spend[c]) / 2 / D.step) * D.step; });
      // Half-way to a smaller budget can still be more than there is.
      while (sum(d.spend) > team.cash) CH.forEach(function (c) { if (sum(d.spend) > team.cash && d.spend[c] > 0) d.spend[c] -= D.step; });
    }
    return d;
  }

  /* ---- The week ---------------------------------------------------------- */

  // The rivals choose, the week is worked out. In a week played again the
  // rivals keep what they chose: only the student's own choices change.
  function close(g) {
    var w = week(g), rows = g.tabs.Keputusan;
    if (status(g) !== "buka") throw refusal("Minggu ini sudah ditutup.");
    g.tabs.Tim.slice(1).forEach(function (t, i) {
      if (rows.some(function (r) { return Number(r.minggu) === w && r.tim === t.tim; })) return;
      var d = decide(g, w, i);
      rows.push({ kelas: g.kode, minggu: w, tim: t.tim, offer: d.offer, research: "lewati", researchSegment: "", researchBought: false,
                  angle: d.angle, segment: d.segment, sosial: d.spend.sosial, search: d.spend.search, influencer: d.spend.influencer,
                  spendSet: true, locked: true, lockedBy: t.tim, waktu: "" });
    });
    boss(g, "closeWeek");
  }
  function next(g) { boss(g, "openWeek"); }

  function canRedo(g) { return status(g) === "tutup" && g.ulang < ULANG; }
  // The week just closed, open again. The student's choices are kept, but can be changed.
  function redo(g) {
    if (!canRedo(g)) throw refusal(status(g) === "tutup" ? "Kesempatan mengulang sudah habis." : "Hanya minggu yang baru ditutup yang bisa diulang.");
    boss(g, "reopenWeek");
    ask(g, "lock", { on: false });
    g.ulang++;
  }

  return { LEVELS: LEVELS, ULANG: ULANG, NAMES: NAMES, level: level, start: start, ask: ask, close: close, next: next,
           redo: redo, canRedo: canRedo, week: week, status: status, decide: decide };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = Solo;
}
