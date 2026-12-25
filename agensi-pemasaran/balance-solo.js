#!/usr/bin/env node
/* Balance check for Main sendiri (solo.js): four kinds of student against each
   level of rivals, played on the real rules.  node balance-solo.js [games]

   asal     picks at random, any amount of budget
   pemula   one segment, moderate budget, keeps changing the message, never reads a report
   belajar  buys Riset pelanggan once per game, then uses the message and offer
            that report recommends, and drops budget after a loss
   cermat   plays like a careful rival */
"use strict";
var E = require("./engine.js"), Solo = require("./solo.js"), D = E.DATA;
var GAMES = Number(process.argv[2]) || 200, CH = ["sosial", "search", "influencer"];
function pick(r, l) { return l[Math.floor(r() * l.length)]; }
function play(kind, level, seed) {
  var g = Solo.start({ nama: "x", tim: "Uji", level: level, seed: seed }), r = E.random(seed ^ 77), memo = { seg: pick(r, D.segments).id, scale: 1 };
  for (var w = 1; w <= D.weeks; w++) {
    var st = Solo.ask(g, "state"), cash = st.tim.budget, d;
    if (kind === "cermat") {
      // Borrow a careful rival's head: the same market, seen from the student's own team.
      var twin = JSON.parse(JSON.stringify(g)); twin.level = "ketat"; twin.seed = (g.seed + 5) >>> 0; twin.tabs.Tim = [twin.tabs.Tim[1], twin.tabs.Tim[0]].concat(twin.tabs.Tim.slice(2));
      d = Solo.decide(twin, w, 0);
    } else if (kind === "asal") {
      d = { offer: pick(r, D.offers).id, angle: pick(r, D.angles).id, segment: pick(r, D.segments).id, spend: { sosial: 0, search: 0, influencer: 0 } };
      for (var i = Math.floor(r() * (cash / D.step + 1)); i > 0; i--) d.spend[pick(r, CH)] += D.step;
    } else {
      d = { offer: "tanpa", angle: D.angles[(w + seed) % 3].id, segment: memo.seg, spend: { sosial: 1500000, search: 500000, influencer: 1000000 } };
      if (kind === "belajar") {
        if (w === 1) { var rep = Solo.ask(g, "buy", { type: "pelanggan", segment: memo.seg }).riset[0].data;
          memo.good = rep.angles.filter(function (a) { return a.fit === "cocok"; })[0].name; memo.ok = rep.angles.filter(function (a) { return a.fit === "biasa"; })[0].name; }
        d.angle = D.angles.filter(function (a) { return a.name === (w % 3 ? memo.good : memo.ok); })[0].id;
        var last = Solo.ask(g, "results").weeks.pop();
        if (last) memo.scale = Math.max(0.4, Math.min(1.2, memo.scale + (last.profit > 0 ? 0.1 : -0.25)));
        d.offer = "diskon10";
      }
      CH.forEach(function (c) { d.spend[c] = Math.round(d.spend[c] * memo.scale / D.step) * D.step; });
      while (CH.reduce(function (a, c) { return a + d.spend[c]; }, 0) > Solo.ask(g, "state").tim.budget) CH.forEach(function (c) { d.spend[c] = Math.max(0, d.spend[c] - D.step); });
    }
    ["offer", "angle", "segment", "spend"].forEach(function (f) { Solo.ask(g, "save", { field: f, value: d[f] }); });
    if (!Solo.ask(g, "state").keputusan.researchBought) Solo.ask(g, "save", { field: "research", value: "lewati" });
    Solo.ask(g, "lock", { on: true }); Solo.close(g); if (w < D.weeks) Solo.next(g);
  }
  var end = Solo.ask(g, "results").end;
  end.rivals = g.tabs.Tim.slice(1).map(function (t) { return t.totalProfit; });
  return end;
}
module.exports = { play: play };
if (require.main === module) {
  Solo.LEVELS.forEach(function (L) {
    console.log("\n" + L.name);
    ["asal", "pemula", "belajar", "cermat"].forEach(function (k) {
      var R = []; for (var s = 0; s < GAMES; s++) R.push(play(k, L.id, 1000 + s * 7919));
      function share(f) { return (100 * R.filter(f).length / R.length).toFixed(0).padStart(3) + "%"; }
      var mean = R.reduce(function (a, x) { return a + x.totalProfit; }, 0) / R.length, riv = R.reduce(function (a, x) { return a + x.rivals.reduce(function (p, q) { return p + q; }, 0) / 5; }, 0) / R.length;
      console.log("  " + k.padEnd(8) + " peringkat rata-rata " + (R.reduce(function (a, x) { return a + x.rank; }, 0) / R.length).toFixed(1) + "  juara " + share(function (x) { return x.result === "tahunan"; }) +
        "  diperpanjang+ " + share(function (x) { return x.result === "tahunan" || x.result === "diperpanjang"; }) + "  diputus " + share(function (x) { return x.result === "diputus"; }) + "  profit " + (mean / 1e6).toFixed(1) + " jt  lawan " + (riv / 1e6).toFixed(1) + " jt");
    });
  });
}
