/* Tests for engine.js.

     node tests.js     prints one line per test; exit code 1 if any test fails
     tests.html        runs this same file in a browser, for viewing */
(function () {
  "use strict";

  var inNode = typeof module !== "undefined" && module.exports;
  var Engine = inNode ? require("./engine.js") : window.Engine;
  var FIXTURES = inNode ? require("./fixtures.js") : window.FIXTURES;
  var Server = inNode ? require("./server.js") : window.Server;
  var results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name: name, ok: true });
    } catch (e) {
      results.push({ name: name, ok: false, reason: e && e.message ? e.message : String(e) });
    }
  }

  function equal(actual, expected, what) {
    var a = JSON.stringify(actual), b = JSON.stringify(expected);
    if (a !== b) {
      throw new Error((what ? what + ": " : "") + "expected " + b + ", got " + a);
    }
  }

  /* ---- Tests ----------------------------------------------------------- */

  test("engine.js loads", function () {
    equal(typeof Engine, "object", "type of Engine");
  });

  /* ---- Task 2: game data ------------------------------------------------ */

  var DATA = Engine.DATA;

  function byId(list, id) {
    return list.filter(function (x) { return x.id === id; })[0];
  }
  function ids(list) {
    return list.map(function (x) { return x.id; });
  }

  test("data: segments (GDD 5.1)", function () {
    equal(ids(DATA.segments), ["mahasiswa", "pekerja", "keluarga"], "segments");
    equal(DATA.segments.map(function (s) { return s.name; }),
          ["Mahasiswa", "Pekerja kantoran", "Keluarga & komunitas"], "names");
    equal(DATA.segments.map(function (s) { return s.aov; }), [25000, 45000, 80000], "AOV");
    equal(DATA.segments.map(function (s) { return s.cvr; }), [0.06, 0.072, 0.054], "base CVR");
  });

  test("data: channels (GDD 5.1)", function () {
    equal(ids(DATA.channels), ["sosial", "search", "influencer"], "channels");
    equal(DATA.channels.map(function (c) { return c.name; }),
          ["Media sosial", "Search", "Influencer lokal"], "names");
    equal(DATA.channels.map(function (c) { return c.ctr; }), [0.02, 0.07, 0.035], "base CTR");
    equal(DATA.channels.map(function (c) { return c.cvrMult; }), [1.0, 1.3, 1.2], "CVR multiplier");
    equal(DATA.channels.map(function (c) { return c.k; }), [1000000, 400000, 600000], "K");
  });

  test("data: pools (GDD 5.1)", function () {
    equal(DATA.pool, {
      mahasiswa: { sosial: 80000, search: 2000, influencer: 30000 },
      pekerja: { sosial: 40000, search: 5000, influencer: 12000 },
      keluarga: { sosial: 30000, search: 3000, influencer: 12000 }
    }, "pool");
  });

  test("data: fit table, values (GDD 5.1)", function () {
    equal(ids(DATA.angles), ["harga", "rasa", "suasana"], "angles");
    equal(DATA.angles.map(function (a) { return a.name; }),
          ["Harga hemat", "Rasa & kualitas", "Suasana & tempat"], "names");
    equal(DATA.fit.mahasiswa.harga, 1.2, "Mahasiswa × Harga hemat");
    equal(DATA.fit.pekerja.rasa, 1.2, "Pekerja kantoran × Rasa & kualitas");
    equal(DATA.fit.keluarga.suasana, 1.2, "Keluarga & komunitas × Suasana & tempat");
    equal(DATA.fit.keluarga.harga, 0.7, "Keluarga & komunitas × Harga hemat");
  });

  test("data: fit table, every row and column has one 1,2, one 1,0, one 0,7", function () {
    var segs = ids(DATA.segments), angles = ids(DATA.angles);
    segs.forEach(function (s) {
      var row = angles.map(function (a) { return DATA.fit[s][a]; }).sort();
      equal(row, [0.7, 1, 1.2], "row " + s);
    });
    angles.forEach(function (a) {
      var col = segs.map(function (s) { return DATA.fit[s][a]; }).sort();
      equal(col, [0.7, 1, 1.2], "column " + a);
    });
  });

  test("data: bosan, HPP, steps, weeks (GDD 4, 5.1)", function () {
    equal(DATA.bosan, [1, 0.9, 0.8], "bosan");
    equal(DATA.hpp, 0.35, "HPP");
    equal(DATA.step, 250000, "budget step");
    equal(DATA.weeks, 8, "weeks");
  });

  test("data: offers (GDD 4)", function () {
    equal(DATA.offers.map(function (o) { return o.name; }),
          ["Tanpa promo", "Diskon 10%", "Diskon 25%", "Paket berdua"], "names");
    equal(byId(DATA.offers, "tanpa"),
          { id: "tanpa", name: "Tanpa promo", cvrMult: { mahasiswa: 1, pekerja: 1, keluarga: 1 }, price: 1, size: 1, discount: false }, "Tanpa promo");
    equal(byId(DATA.offers, "diskon10").cvrMult, { mahasiswa: 1.3, pekerja: 1.2, keluarga: 1.2 }, "Diskon 10% CVR");
    equal(byId(DATA.offers, "diskon25").cvrMult, { mahasiswa: 1.7, pekerja: 1.5, keluarga: 1.5 }, "Diskon 25% CVR");
    equal(byId(DATA.offers, "paket").cvrMult, { mahasiswa: 0.6, pekerja: 0.7, keluarga: 0.9 }, "Paket berdua CVR");
    equal(DATA.offers.map(function (o) { return o.price; }), [1, 0.9, 0.75, 0.9], "price paid");
    equal(DATA.offers.map(function (o) { return o.size; }), [1, 1, 1, 1.6], "order size");
    equal(DATA.offers.filter(function (o) { return o.discount; }).map(function (o) { return o.id; }),
          ["diskon10", "diskon25"], "offers that count as a discount");
  });

  test("data: research (GDD 4)", function () {
    equal(DATA.research.map(function (r) { return [r.name, r.cost]; }), [
      ["Riset pelanggan", 300000], ["Intip pesaing", 300000], ["Kabar pasar", 200000],
      ["Peta channel", 300000], ["Lewati", 0]
    ], "reports");
  });

  test("data: event cards (GDD 7)", function () {
    equal(DATA.cards.map(function (c) { return [c.id, c.name]; }), [
      [1, "Gerai baru dibuka"], [2, "Musim ujian kampus"], [3, "Tanggal gajian"],
      [4, "Harga biji kopi naik"], [5, "Kopi Fajar buka di sebelah"], [6, "Algoritma berubah"],
      [7, "Video viral"], [8, "Promo tanggal kembar"]
    ], "cards");
    equal(DATA.cards.map(function (c) { return c.week || 0; }), [1, 0, 0, 0, 0, 0, 0, 8], "fixed weeks");
    equal(DATA.cards.map(function (c) { return c.effect; }), [
      { poolMult: { sosial: 1.2, search: 1.2, influencer: 1.2 } },
      { cvrMult: { mahasiswa: 1.3 } },
      { cvrMult: { pekerja: 1.2, keluarga: 1.2 } },
      { hpp: 0.45 },
      { outsideSpend: { sosial: 1000000 } },
      { ctrMult: { sosial: 0.7 } },
      { poolMult: { influencer: 1.5 } },
      { spendMult: 0.8, discountCvrMult: 1.3 }
    ], "effects");
    DATA.cards.forEach(function (c) {
      if (!c.story) throw new Error("card " + c.id + " has no story");
      if (!c.hint) throw new Error("card " + c.id + " has no hint");
    });
  });

  test("data: budget and Kepuasan klien (GDD 8)", function () {
    equal(DATA.budget, { normal: 5000000, happy: 6000000, happyFrom: 80,
                         unhappy: 4000000, unhappyUpTo: 30, percobaan: 3000000 }, "budget");
    equal(DATA.kepuasan, { start: 50, min: 0, max: 100, bigProfit: 1000000, bigProfitStep: 10, profitStep: 5,
                           nothingSpent: -5, smallLoss: 500000, smallLossStep: -5, mediumLoss: 1500000,
                           mediumLossStep: -10, bigLossStep: -15, notLocked: -15, extendFrom: 50 }, "Kepuasan klien");
  });

  test("data: cannot be changed by accident", function () {
    try { DATA.segments[0].cvr = 1; } catch (e) { /* strict mode throws; that is fine */ }
    equal(DATA.segments[0].cvr, 0.06, "base CVR after an attempted change");
  });

  /* ---- Shared by the tests below ---------------------------------------- */

  var M = 1000000;

  function near(actual, expected, what) {
    if (Math.abs(actual - expected) > 1e-9) {
      throw new Error((what ? what + ": " : "") + "expected " + expected + ", got " + actual);
    }
  }
  function truthy(value, what) {
    if (!value) throw new Error(what);
  }
  function funnelOf(r) {
    return [r.reach, r.clicks, r.conversions];
  }
  // A locked team for resolveWeek. spend is [sosial, search, influencer].
  function team(id, segment, angle, offer, spend, research, history) {
    return { id: id, history: history || [], decision: {
      segment: segment, angle: angle, offer: offer, research: research || "lewati",
      spend: { sosial: spend[0], search: spend[1], influencer: spend[2] }, locked: true } };
  }

  /* ---- Task 3: one channel ---------------------------------------------- */

  test("channel: GDD 5.4, Media sosial", function () {
    equal(Engine.channelResult({ segment: "mahasiswa", channel: "sosial", spend: 3 * M, total: 6 * M,
                                 n: 6, ctrMult: 1.2, offer: "diskon10" }),
          { reach: 151709, clicks: 3641, conversions: 284 });
  });

  test("channel: GDD 5.4, Influencer lokal", function () {
    equal(Engine.channelResult({ segment: "mahasiswa", channel: "influencer", spend: 1.5 * M, total: 1.5 * M,
                                 n: 6, ctrMult: 1.2, offer: "diskon10" }),
          { reach: 61337, clicks: 2576, conversions: 241 });
  });

  test("channel: spend of Rp0 gives 0, 0, 0", function () {
    equal(Engine.channelResult({ segment: "mahasiswa", channel: "sosial", spend: 0, total: 6 * M, n: 6 }),
          { reach: 0, clicks: 0, conversions: 0 });
    equal(Engine.channelResult({ segment: "pekerja", channel: "search", spend: 0, total: 0, n: 4 }),
          { reach: 0, clicks: 0, conversions: 0 });
  });

  /* ---- Task 4: one team's week ------------------------------------------ */

  test("team: GDD 5.4 totals to the rupiah", function () {
    var r = Engine.teamResult({ segment: "mahasiswa", offer: "diskon10", ctrMult: 1.2, n: 6,
      spend: { sosial: 3 * M, search: 0, influencer: 1.5 * M },
      totals: { sosial: 6 * M, search: 0, influencer: 1.5 * M }, researchCost: 200000 });
    equal(funnelOf(r), [213046, 6217, 525], "reach, clicks, conversions");
    equal(r.channels.sosial, { reach: 151709, clicks: 3641, conversions: 284 }, "Media sosial");
    equal(r.channels.influencer, { reach: 61337, clicks: 2576, conversions: 241 }, "Influencer lokal");
    equal(r.revenue, 11812500, "revenue");
    equal(r.hpp, 4593750, "HPP");
    equal(r.cost, 4700000, "marketing cost");
    equal(r.profit, 2518750, "profit");
    equal(Math.round(r.cac), 8952, "CAC");
    equal(r.roas.toFixed(2), "2.51", "ROAS");
  });

  test("team: nothing spent gives empty CAC and ROAS, not an error", function () {
    var r = Engine.teamResult({ segment: "pekerja", offer: "tanpa", n: 6, spend: { sosial: 0, search: 0, influencer: 0 } });
    equal([r.reach, r.revenue, r.cost, r.profit, r.cac, r.roas], [0, 0, 0, 0, null, null]);
  });

  test("team: nothing sold gives empty CAC and ROAS 0", function () {
    var r = Engine.teamResult({ segment: "mahasiswa", offer: "tanpa", n: 6, ctrMult: 0.7,
      spend: { search: 250000 }, totals: { search: 100 * M } });
    equal(r.conversions, 0, "conversions");
    equal([r.cac, r.roas, r.profit], [null, 0, -250000]);
  });

  test("team: Paket berdua uses order size 1,6", function () {
    var r = Engine.teamResult({ segment: "keluarga", offer: "paket", ctrMult: 1.2, n: 6,
      spend: { sosial: 2 * M, search: 0.5 * M, influencer: 1 * M } });
    truthy(r.conversions > 0, "expected some conversions");
    equal(r.revenue, r.conversions * 80000 * 0.9 * 1.6, "revenue = conversions × AOV × 90% × 1,6");
    equal(r.hpp, r.conversions * 80000 * 0.35 * 1.6, "HPP = conversions × AOV × 35% × 1,6");
  });

  /* ---- Task 5: shared market -------------------------------------------- */

  test("market: GDD 5.4 worked example from a full six-team week", function () {
    var out = Engine.resolveWeek({ teams: [
      team("A", "mahasiswa", "harga", "diskon10", [3 * M, 0, 1.5 * M], "kabar"),
      team("B", "mahasiswa", "suasana", "tanpa", [3 * M, 0, 0]),
      team("C", "pekerja", "rasa", "tanpa", [2 * M, 1 * M, 0]),
      team("D", "pekerja", "harga", "diskon10", [1 * M, 0, 1 * M]),
      team("E", "keluarga", "suasana", "paket", [1.5 * M, 0.5 * M, 1 * M]),
      team("F", "keluarga", "rasa", "tanpa", [0, 0.75 * M, 0])
    ] });
    var a = out[0];
    equal(a.id, "A", "order of results");
    equal(funnelOf(a), [213046, 6217, 525], "reach, clicks, conversions");
    equal([a.revenue, a.hpp, a.cost, a.profit], [11812500, 4593750, 4700000, 2518750], "money");
    equal(Math.round(a.cac), 8952, "CAC");
    equal(a.roas.toFixed(2), "2.51", "ROAS");
  });

  test("market: GDD 5.4 crowded example from a full six-team week", function () {
    var out = Engine.resolveWeek({ teams: [
      team("A", "mahasiswa", "rasa", "tanpa", [3 * M, 0, 0]),
      team("B", "mahasiswa", "harga", "tanpa", [3 * M, 0, 0]),
      team("C", "mahasiswa", "harga", "diskon10", [3 * M, 0, 0]),
      team("D", "mahasiswa", "suasana", "tanpa", [3 * M, 0, 0]),
      team("E", "pekerja", "rasa", "tanpa", [2 * M, 1 * M, 0]),
      team("F", "keluarga", "suasana", "paket", [1 * M, 0, 1 * M])
    ] });
    var a = out[0];
    equal(funnelOf(a), [103760, 1453, 87], "reach, clicks, conversions");
    equal([a.revenue, a.profit], [2175000, -1586250], "revenue, profit");
    equal(Math.round(a.cac), 34483, "CAC");
    near(a.roas, 0.725, "ROAS");
  });

  test("market: equal spend in one pool gives equal reach", function () {
    var out = Engine.resolveWeek({ n: 6, teams: [
      team("A", "pekerja", "rasa", "tanpa", [2 * M, 0.5 * M, 0]),
      team("B", "pekerja", "harga", "diskon25", [2 * M, 0.5 * M, 0]),
      team("C", "pekerja", "suasana", "paket", [1 * M, 0, 0])
    ] });
    equal(out[0].reach, out[1].reach, "reach of A and B");
    truthy(out[2].reach < out[0].reach, "the smaller spender must reach fewer people");
  });

  test("market: a team alone in a segment is not affected by the others", function () {
    var alone = team("A", "keluarga", "suasana", "paket", [2 * M, 0.5 * M, 1 * M]);
    var quiet = Engine.resolveWeek({ n: 6, teams: [alone,
      team("B", "mahasiswa", "harga", "tanpa", [0.25 * M, 0, 0]),
      team("C", "pekerja", "rasa", "tanpa", [0.25 * M, 0, 0])] })[0];
    var busy = Engine.resolveWeek({ n: 6, teams: [alone,
      team("B", "mahasiswa", "harga", "diskon25", [5 * M, 2 * M, 3 * M]),
      team("C", "pekerja", "rasa", "diskon25", [5 * M, 2 * M, 3 * M]),
      team("D", "pekerja", "harga", "tanpa", [4 * M, 1 * M, 1 * M])] })[0];
    equal(busy, quiet);
  });

  test("market: channels are separate pools", function () {
    var a = team("A", "mahasiswa", "harga", "tanpa", [2 * M, 0, 0]);
    var without = Engine.resolveWeek({ n: 6, teams: [a, team("B", "mahasiswa", "harga", "tanpa", [0, 0, 0.5 * M])] })[0];
    var withRival = Engine.resolveWeek({ n: 6, teams: [a, team("B", "mahasiswa", "harga", "tanpa", [0, 0, 3 * M])] })[0];
    equal(withRival, without, "a rival on Influencer lokal does not change Media sosial");
  });

  /* ---- Task 6: fit and bosan -------------------------------------------- */

  test("bosan: weeks 1, 2, 3, 4 of the same sudut pesan", function () {
    var h = [];
    var seen = [];
    for (var week = 1; week <= 4; week++) {
      seen.push(Engine.ctrMultiplier("mahasiswa", "harga", h));
      h.push("harga");
    }
    equal(seen, [1.2 * 1.0, 1.2 * 0.9, 1.2 * 0.8, 1.2 * 0.8]);
  });

  test("bosan: one week of something else resets it", function () {
    equal(Engine.ctrMultiplier("mahasiswa", "harga", ["harga", "harga", "suasana"]), 1.2 * 1.0, "after a change");
    equal(Engine.ctrMultiplier("mahasiswa", "suasana", ["harga", "harga"]), 1.0 * 1.0, "the new sudut pesan");
    equal(Engine.ctrMultiplier("mahasiswa", "harga", ["harga", "harga", null]), 1.2 * 1.0, "after a week without ads");
    equal(Engine.angleStreak(["rasa", "harga", "harga"], "harga"), 3, "streak");
  });

  test("bosan: fit comes from the segment and the sudut pesan", function () {
    equal(Engine.ctrMultiplier("pekerja", "rasa", []), 1.2, "cocok");
    equal(Engine.ctrMultiplier("pekerja", "harga", []), 1.0, "biasa");
    equal(Engine.ctrMultiplier("pekerja", "suasana", []), 0.7, "kurang cocok");
  });

  test("bosan: the market uses each team's history", function () {
    var fresh = Engine.resolveWeek({ n: 6, teams: [team("A", "mahasiswa", "harga", "tanpa", [2 * M, 0, 0], "lewati", [])] })[0];
    var tired = Engine.resolveWeek({ n: 6, teams: [team("A", "mahasiswa", "harga", "tanpa", [2 * M, 0, 0], "lewati", ["harga", "harga"])] })[0];
    equal(tired.reach, fresh.reach, "reach does not change");
    equal(tired.clicks, Math.floor(fresh.reach * 0.02 * (1.2 * 0.8) + 0.5), "clicks at ×0,8");
    truthy(tired.clicks < fresh.clicks, "a tired sudut pesan must get fewer clicks");
  });

  /* ---- Tasks 7 and 8: event cards ---------------------------------------- */

  // One week of six teams. Expected numbers come from balance.py, the second
  // implementation of the GDD: [reach, clicks, conversions, revenue, HPP, profit].
  function sixTeams() {
    return [
      team("A", "mahasiswa", "harga", "diskon10", [3 * M, 0.5 * M, 1.5 * M], "kabar"),
      team("B", "mahasiswa", "suasana", "tanpa", [3 * M, 0, 0]),
      team("C", "pekerja", "rasa", "diskon25", [1 * M, 1 * M, 0.5 * M]),
      team("D", "keluarga", "suasana", "paket", [2 * M, 0.5 * M, 1 * M], "peta"),
      team("E", "pekerja", "harga", "tanpa", [0.5 * M, 0, 0]),
      team("F", "keluarga", "rasa", "diskon10", [0, 0.75 * M, 0])
    ];
  }
  var SIX_EXPECTED = [
      [[215303, 6407, 544, 12240000, 4760000, 2280000], [151709, 3034, 182, 4550000, 1592500, -42500], [54952, 2100, 264, 8910000, 4158000, 2252000], [71410, 2204, 119, 13708800, 5331200, 4577600], [17696, 354, 25, 1125000, 393750, 231250], [4385, 307, 26, 1872000, 728000, 394000]],
      [[258363, 7687, 653, 14692500, 5713750, 3778750], [182051, 3641, 218, 5450000, 1907500, 542500], [65941, 2520, 316, 10665000, 4977000, 3188000], [85692, 2644, 141, 16243200, 6316800, 6126400], [21235, 425, 31, 1395000, 488250, 406750], [5261, 368, 31, 2232000, 868000, 614000]],
      [[215303, 6407, 707, 15907500, 6186250, 4521250], [151709, 3034, 237, 5925000, 2073750, 851250], [54952, 2100, 264, 8910000, 4158000, 2252000], [71410, 2204, 119, 13708800, 5331200, 4577600], [17696, 354, 25, 1125000, 393750, 231250], [4385, 307, 26, 1872000, 728000, 394000]],
      [[215303, 6407, 544, 12240000, 4760000, 2280000], [151709, 3034, 182, 4550000, 1592500, -42500], [54952, 2100, 316, 10665000, 4977000, 3188000], [71410, 2204, 141, 16243200, 6316800, 6126400], [17696, 354, 31, 1395000, 488250, 406750], [4385, 307, 31, 2232000, 868000, 614000]],
      [[215303, 6407, 544, 12240000, 6120000, 920000], [151709, 3034, 182, 4550000, 2047500, -497500], [54952, 2100, 264, 8910000, 5346000, 1064000], [71410, 2204, 119, 13708800, 6854400, 3054400], [17696, 354, 25, 1125000, 506250, 118750], [4385, 307, 26, 1872000, 936000, 186000]],
      [[167354, 5256, 454, 10215000, 3972500, 1042500], [103760, 2075, 125, 3125000, 1093750, -968750], [42392, 1799, 231, 7796250, 3638250, 1658000], [53524, 1774, 98, 11289600, 4390400, 3099200], [11416, 228, 16, 720000, 252000, -32000], [4385, 307, 26, 1872000, 728000, 394000]],
      [[215303, 5315, 459, 10327500, 4016250, 1111250], [151709, 2124, 127, 3175000, 1111250, -936250], [54952, 1846, 236, 7965000, 3717000, 1748000], [71410, 1836, 101, 11635200, 4524800, 3310400], [17696, 248, 18, 810000, 283500, 26500], [4385, 307, 26, 1872000, 728000, 394000]],
      [[245971, 7695, 665, 14962500, 5818750, 3943750], [151709, 3034, 182, 4550000, 1592500, -42500], [59620, 2296, 289, 9753750, 4551750, 2702000], [80141, 2571, 140, 16128000, 6272000, 6056000], [17696, 354, 25, 1125000, 393750, 231250], [4385, 307, 26, 1872000, 728000, 394000]],
      [[185027, 5470, 603, 13567500, 5276250, 3091250], [132161, 2643, 159, 3975000, 1391250, -416250], [45079, 1728, 282, 9517500, 4441500, 2576000], [58933, 1820, 97, 11174400, 4345600, 3028800], [14502, 290, 21, 945000, 330750, 114250], [3680, 258, 28, 2016000, 784000, 482000]]
    ];

  function week(card) {
    return Engine.resolveWeek({ teams: sixTeams(), card: card });
  }
  function rows(out) {
    return out.map(function (r) { return [r.reach, r.clicks, r.conversions, r.revenue, r.hpp, r.profit]; });
  }
  function column(out, key) {
    return out.map(function (r) { return r[key]; });
  }
  var NO_CARD = week(null);

  test("cards: a week with no card matches balance.py", function () {
    equal(rows(NO_CARD), SIX_EXPECTED[0]);
    equal(rows(week(0)), SIX_EXPECTED[0], "card 0 means no card");
  });

  test("card 1, Gerai baru dibuka: all pools ×1,2", function () {
    var out = week(1);
    equal(rows(out), SIX_EXPECTED[1]);
    out.forEach(function (r, i) { truthy(r.reach > NO_CARD[i].reach, "team " + r.id + " must reach more people"); });
  });

  test("card 2, Musim ujian kampus: Mahasiswa CVR ×1,3", function () {
    var out = week(2);
    equal(rows(out), SIX_EXPECTED[2]);
    equal(column(out, "clicks"), column(NO_CARD, "clicks"), "clicks do not change");
    truthy(out[0].conversions > NO_CARD[0].conversions && out[1].conversions > NO_CARD[1].conversions, "Mahasiswa teams must sell more");
    equal(column(out, "conversions").slice(2), column(NO_CARD, "conversions").slice(2), "other segments");
  });

  test("card 3, Tanggal gajian: Pekerja kantoran and Keluarga & komunitas CVR ×1,2", function () {
    var out = week(3);
    equal(rows(out), SIX_EXPECTED[3]);
    equal(column(out, "conversions").slice(0, 2), column(NO_CARD, "conversions").slice(0, 2), "Mahasiswa");
    out.slice(2).forEach(function (r, i) { truthy(r.conversions > NO_CARD[i + 2].conversions, "team " + r.id + " must sell more"); });
  });

  test("card 4, Harga biji kopi naik: HPP 35% → 45%", function () {
    var out = week(4);
    equal(rows(out), SIX_EXPECTED[4]);
    equal(column(out, "revenue"), column(NO_CARD, "revenue"), "revenue does not change");
    equal(out[1].hpp, out[1].conversions * 25000 * 0.45, "HPP of team B at 45%");
    out.forEach(function (r, i) { truthy(r.profit < NO_CARD[i].profit, "team " + r.id + " must earn less"); });
  });

  test("card 5, Kopi Fajar buka di sebelah: lowers Media sosial reach only", function () {
    var out = week(5);
    equal(rows(out), SIX_EXPECTED[5]);
    out.forEach(function (r, i) {
      var before = NO_CARD[i].channels;
      if (before.sosial.reach > 0) truthy(r.channels.sosial.reach < before.sosial.reach, "team " + r.id + ": Media sosial must drop");
      equal(r.channels.search, before.search, "team " + r.id + ": Search");
      equal(r.channels.influencer, before.influencer, "team " + r.id + ": Influencer lokal");
    });
  });

  test("card 6, Algoritma berubah: Media sosial CTR ×0,7", function () {
    var out = week(6);
    equal(rows(out), SIX_EXPECTED[6]);
    equal(column(out, "reach"), column(NO_CARD, "reach"), "reach does not change");
    out.forEach(function (r, i) {
      var before = NO_CARD[i].channels;
      if (before.sosial.clicks > 0) truthy(r.channels.sosial.clicks < before.sosial.clicks, "team " + r.id + ": Media sosial clicks must drop");
      equal(r.channels.search, before.search, "team " + r.id + ": Search");
      equal(r.channels.influencer, before.influencer, "team " + r.id + ": Influencer lokal");
    });
  });

  test("card 7, Video viral: Influencer lokal pools ×1,5", function () {
    var out = week(7);
    equal(rows(out), SIX_EXPECTED[7]);
    out.forEach(function (r, i) {
      var before = NO_CARD[i].channels;
      if (before.influencer.reach > 0) truthy(r.channels.influencer.reach > before.influencer.reach, "team " + r.id + ": Influencer lokal must grow");
      equal(r.channels.sosial, before.sosial, "team " + r.id + ": Media sosial");
      equal(r.channels.search, before.search, "team " + r.id + ": Search");
    });
  });

  test("card 8, Promo tanggal kembar: budget counts as 80%, cost does not", function () {
    var out = week(8);
    equal(rows(out), SIX_EXPECTED[8]);
    equal(column(out, "cost"), column(NO_CARD, "cost"), "marketing cost is still the full amount");
    out.forEach(function (r, i) { truthy(r.reach < NO_CARD[i].reach, "team " + r.id + " must reach fewer people"); });
  });

  test("card 8, Promo tanggal kembar: CVR bonus for the two discounts only", function () {
    function conv(offer, card) {
      return Engine.channelResult({ segment: "pekerja", channel: "sosial", spend: 2 * M, total: 2 * M,
                                    n: 6, ctrMult: 1, offer: offer, card: card }).conversions;
    }
    truthy(conv("diskon10", 8) > conv("diskon10", null), "Diskon 10% must get the bonus");
    truthy(conv("diskon25", 8) > conv("diskon25", null), "Diskon 25% must get the bonus");
    equal(conv("tanpa", 8), conv("tanpa", null), "Tanpa promo");
    equal(conv("paket", 8), conv("paket", null), "Paket berdua");
  });

  test("cards: an unknown card is an error, not a silent no-card week", function () {
    var threw = false;
    try { week(9); } catch (e) { threw = true; }
    truthy(threw, "card 9 should be refused");
  });

  /* ---- Task 9: budget and Kepuasan klien --------------------------------- */

  function res(profit, roas, cost, locked) {
    return { profit: profit, roas: roas, cost: cost === undefined ? 4 * M : cost, locked: locked !== false };
  }
  function start(kepuasan, cash) {
    return { cash: cash === undefined ? 5 * M : cash, kepuasan: kepuasan, cut: false };
  }

  test("kepuasan: each row of the table in GDD 8", function () {
    function after(profit, locked) { return Engine.afterWeek(start(50), res(profit, 2, 4 * M, locked), 1).kepuasan; }
    equal(after(2.5 * M), 60, "a profit of Rp2.500.000");
    equal(after(1 * M), 60, "a profit of exactly Rp1.000.000");
    equal(after(1 * M - 1), 55, "a profit just under Rp1.000.000");
    equal(after(1), 55, "a profit of Rp1");
    equal(Engine.afterWeek(start(50), res(0, null, 0), 1).kepuasan, 45, "locked, nothing spent");
    equal(after(-1), 45, "a loss of Rp1");
    equal(after(-0.5 * M), 45, "a loss of exactly Rp500.000");
    equal(after(-0.5 * M - 1), 40, "a loss just over Rp500.000");
    equal(after(-1.5 * M), 40, "a loss of exactly Rp1.500.000");
    equal(after(-1.5 * M - 1), 35, "a loss just over Rp1.500.000");
    equal(after(-9 * M), 35, "a very big loss");
    equal(Engine.afterWeek(start(50), res(0, null, 0, false), 1).kepuasan, 35, "not locked");
    equal(Engine.afterWeek(start(50), res(-300000, null, 300000, false), 1).kepuasan, 35, "not locked, research bought: −15 once");
  });

  test("kepuasan: an efficient but tiny win is an ordinary win", function () {
    equal(Engine.afterWeek(start(50), res(200000, 6, 250000), 1).kepuasan, 55, "ROAS 6 on Rp250.000");
  });

  test("kepuasan: stays within 0–100", function () {
    equal(Engine.afterWeek(start(95), res(2 * M, 4), 1).kepuasan, 100, "top");
    equal(Engine.afterWeek(start(100), res(2 * M, 4), 1).kepuasan, 100, "already at the top");
    equal(Engine.afterWeek(start(5), res(-1 * M, 1), 1).kepuasan, 0, "bottom");
  });

  test("budget: each row of the table in GDD 8", function () {
    equal(Engine.afterWeek(start(70), res(2 * M, 4), 1).budgetNext, 6 * M, "Kepuasan klien 80");
    equal(Engine.afterWeek(start(74), res(0.5 * M, 2), 1).budgetNext, 5 * M, "Kepuasan klien 79");
    equal(Engine.afterWeek(start(36), res(-1, 1), 1).budgetNext, 5 * M, "Kepuasan klien 31");
    equal(Engine.afterWeek(start(35), res(-1, 1), 1).budgetNext, 4 * M, "Kepuasan klien 30");
    equal([Engine.budgetFor(80, false), Engine.budgetFor(79, false), Engine.budgetFor(31, false),
           Engine.budgetFor(30, false), Engine.budgetFor(90, true)], [6 * M, 5 * M, 5 * M, 4 * M, 3 * M]);
  });

  test("budget: money in hand = what was left + next week's budget", function () {
    var next = Engine.afterWeek(start(50, 7 * M), res(0.5 * M, 2, 4.2 * M), 3);
    equal(next.cash, 7 * M - 4.2 * M + 5 * M, "cash");
    equal(Engine.afterWeek(start(50, 7 * M), res(0.5 * M, 2, 4.2 * M), 8).cash, 7 * M - 4.2 * M, "no new budget after week 8");
    equal(Engine.afterWeek(start(50, 7 * M), res(0.5 * M, 2, 4.2 * M), 8).budgetNext, 0, "budget after week 8");
  });

  test("kontrak diputus: four weeks of big losses in a row", function () {
    var t = start(50), seen = [];
    for (var w = 1; w <= 4; w++) {
      t = Engine.afterWeek(t, res(-2 * M, 1, 4 * M), w);
      seen.push([t.kepuasan, t.cut, t.budgetNext]);
    }
    equal(seen, [[35, false, 5 * M], [20, false, 4 * M], [5, false, 4 * M], [0, true, 3 * M]]);
  });

  test("kontrak diputus: small losses take much longer", function () {
    var t = start(50), weeks = 0;
    while (!t.cut && weeks < 20) { weeks++; t = Engine.afterWeek(t, res(-0.3 * M, 1.4, 4 * M), weeks > 8 ? 8 : weeks); }
    equal(weeks, 10, "weeks of Rp300.000 losses until the contract is cut: more than a whole game");
  });

  test("kontrak diputus: masa percobaan lasts for the rest of the game", function () {
    var t = { cash: 3 * M, kepuasan: 0, cut: true };
    t = Engine.afterWeek(t, res(3 * M, 5, 2 * M), 5);
    equal([t.kepuasan, t.cut, t.budgetNext, t.kepuasanStep], [0, true, 3 * M, 0], "after a very good week");
  });

  /* ---- Task 10: checking decisions --------------------------------------- */

  function decision(changes) {
    var d = { segment: "mahasiswa", angle: "harga", offer: "diskon10", research: "kabar",
              spend: { sosial: 2.5 * M, search: 0, influencer: 1.5 * M }, locked: true };
    Object.keys(changes || {}).forEach(function (k) { d[k] = changes[k]; });
    return d;
  }
  function codes(check) {
    return check.errors.map(function (e) { return e.code + ":" + e.field; });
  }

  test("check: a complete, affordable set of decisions is accepted", function () {
    equal(Engine.checkDecisions(decision(), 5 * M), { ok: true, errors: [] });
    equal(Engine.checkDecisions(decision({ spend: { sosial: 0, search: 0, influencer: 0 }, research: "lewati" }), 5 * M).ok, true, "Rp0 everywhere");
    equal(Engine.checkDecisions(decision({ spend: { sosial: 4.75 * M } }), 4.95 * M).ok, true, "exactly the money in hand");
  });

  test("check: unknown options are refused", function () {
    equal(codes(Engine.checkDecisions(decision({ segment: "anak" }), 5 * M)), ["unknown:segment"]);
    equal(codes(Engine.checkDecisions(decision({ angle: "lucu" }), 5 * M)), ["unknown:angle"]);
    equal(codes(Engine.checkDecisions(decision({ offer: "gratis" }), 5 * M)), ["unknown:offer"]);
    equal(codes(Engine.checkDecisions(decision({ research: "mata-mata" }), 5 * M)), ["unknown:research"]);
    equal(codes(Engine.checkDecisions(decision({ spend: { sosial: 1 * M, radio: 1 * M } }), 5 * M)), ["unknown:spend"]);
  });

  test("check: a missing decision is refused", function () {
    equal(codes(Engine.checkDecisions(decision({ segment: undefined }), 5 * M)), ["missing:segment"]);
    equal(codes(Engine.checkDecisions(decision({ offer: null }), 5 * M)), ["missing:offer"]);
    equal(codes(Engine.checkDecisions(decision({ spend: undefined }), 5 * M)), ["missing:spend"]);
    equal(codes(Engine.checkDecisions({}, 5 * M)),
          ["missing:offer", "missing:research", "missing:angle", "missing:segment", "missing:spend"]);
  });

  test("check: amounts that are not steps of Rp250.000 are refused", function () {
    equal(codes(Engine.checkDecisions(decision({ spend: { sosial: 1.1 * M } }), 5 * M)), ["step:spend"]);
    equal(codes(Engine.checkDecisions(decision({ spend: { sosial: 250001 } }), 5 * M)), ["step:spend"]);
    equal(codes(Engine.checkDecisions(decision({ spend: { sosial: -250000 } }), 5 * M)), ["amount:spend"]);
    equal(codes(Engine.checkDecisions(decision({ spend: { sosial: "1000000" } }), 5 * M)), ["amount:spend"]);
  });

  test("check: spending more than the team has is refused", function () {
    equal(codes(Engine.checkDecisions(decision(), 4 * M)), ["over_budget:spend"], "ads over the money in hand");
    equal(codes(Engine.checkDecisions(decision({ spend: { sosial: 5 * M } }), 5 * M)), ["over_budget:spend"], "research tips it over");
    equal(Engine.checkDecisions(decision({ spend: { sosial: 5 * M }, research: "lewati" }), 5 * M).ok, true, "without research it fits");
  });

  test("check: every refusal gives a reason a student can read", function () {
    var all = Engine.checkDecisions({ segment: "anak", spend: { sosial: 1.1 * M } }, 0).errors;
    truthy(all.length >= 5, "expected several reasons");
    all.forEach(function (e) {
      truthy(typeof e.message === "string" && e.message.length > 10 && /\.$/.test(e.message), "reason for " + e.code + ":" + e.field);
    });
    equal(Engine.checkDecisions(decision({ spend: { sosial: 1.1 * M } }), 5 * M).errors[0].message,
          "Budget iklan harus kelipatan Rp250.000.");
  });

  test("check: a team that did not lock gets no ads and −15", function () {
    var a = team("A", "mahasiswa", "harga", "diskon10", [2.5 * M, 0, 1.5 * M], "lewati");
    a.decision.locked = false;
    var b = team("B", "mahasiswa", "harga", "tanpa", [2 * M, 0, 0]);
    var out = Engine.resolveWeek({ n: 6, teams: [a, b] });
    equal([out[0].locked, out[0].reach, out[0].revenue, out[0].cost, out[0].profit], [false, 0, 0, 0, 0], "team A");
    equal(Engine.afterWeek(start(50), out[0], 1).kepuasan, 35, "Kepuasan klien");
    var alone = Engine.resolveWeek({ n: 6, teams: [b] })[0];
    equal(funnelOf(out[1]), funnelOf(alone), "team B is alone in the pool");
  });

  test("check: an unlocked team still pays for research it bought", function () {
    var a = team("A", "mahasiswa", "harga", "diskon10", [2.5 * M, 0, 1.5 * M], "peta");
    a.decision.locked = false;
    var r = Engine.resolveWeek({ n: 6, teams: [a] })[0];
    equal([r.revenue, r.adSpend, r.cost, r.profit], [0, 0, 300000, -300000]);
  });

  /* ---- Task 11: research reports ----------------------------------------- */

  var LAST_WEEK = { card: 5, teams: [
    { id: "A", name: "Tim A", decision: team("A", "mahasiswa", "harga", "diskon10", [3 * M, 0, 1.5 * M]).decision },
    { id: "B", name: "Tim B", decision: team("B", "mahasiswa", "suasana", "tanpa", [3 * M, 0, 0]).decision },
    { id: "C", name: "Tim C", decision: team("C", "pekerja", "rasa", "tanpa", [1 * M, 1 * M, 0]).decision },
    { id: "D", name: "Tim D", decision: { segment: "keluarga", angle: "suasana", offer: "paket", research: "lewati",
                                          spend: { sosial: 2 * M, search: 0, influencer: 0 }, locked: false } }
  ] };
  var CARD_ORDER = [1, 3, 5, 2, 7, 4, 6, 8];

  test("report: Riset pelanggan uses words, never the raw multipliers", function () {
    var r = Engine.buildReport({ type: "pelanggan", segment: "pekerja", n: 4, week: 2 });
    equal(r.name, "Riset pelanggan", "name");
    equal(r.segmentName, "Pekerja kantoran", "segment");
    equal(r.angles, [
      { id: "harga", name: "Harga hemat", fit: "biasa" },
      { id: "rasa", name: "Rasa & kualitas", fit: "cocok" },
      { id: "suasana", name: "Suasana & tempat", fit: "kurang cocok" }
    ], "sudut pesan");
    truthy(!/1\.2|0\.7/.test(JSON.stringify(r)), "the report must not hold 1.2 or 0.7");
  });

  test("report: Riset pelanggan shows which penawaran the segment likes", function () {
    var mhs = Engine.buildReport({ type: "pelanggan", segment: "mahasiswa", n: 4, week: 2 });
    equal(mhs.offers.map(function (o) { return [o.name, o.ordersPercent]; }),
          [["Tanpa promo", 0], ["Diskon 10%", 30], ["Diskon 25%", 70], ["Paket berdua", -40]], "Mahasiswa");
    equal(mhs.favouriteOffer, "diskon25", "favourite");
    var kel = Engine.buildReport({ type: "pelanggan", segment: "keluarga", n: 4, week: 2 });
    equal(kel.offers.map(function (o) { return o.ordersPercent; }), [0, 20, 50, -10], "Keluarga & komunitas");
  });

  test("report: Intip pesaing lists every team's segment and budget last week", function () {
    var r = Engine.buildReport({ type: "pesaing", n: 4, week: 4, lastWeek: LAST_WEEK });
    equal(r.teams.length, 4, "teams");
    equal(r.teams[0], { id: "A", name: "Tim A", ranAds: true, segment: "mahasiswa", segmentName: "Mahasiswa",
                        spend: { sosial: 3 * M, search: 0, influencer: 1.5 * M } }, "Tim A");
    equal(r.teams[3], { id: "D", name: "Tim D", ranAds: false, segment: null, segmentName: null,
                        spend: { sosial: 0, search: 0, influencer: 0 } }, "a team that did not lock");
    truthy(JSON.stringify(r).indexOf("angle") < 0 && JSON.stringify(r).indexOf("offer") < 0,
           "the report shows segment and budget only");
    equal(Engine.buildReport({ type: "pesaing", n: 4, week: 1 }).teams, null, "week 1 has no last week");
  });

  test("report: Kabar pasar shows next week's card", function () {
    var r = Engine.buildReport({ type: "kabar", n: 4, week: 3, cards: CARD_ORDER });
    equal([r.nextWeek, r.card], [4, { id: 2, name: "Musim ujian kampus", story: "Mahasiswa begadang dan butuh kopi." }]);
    var last = Engine.buildReport({ type: "kabar", n: 4, week: 8, cards: CARD_ORDER });
    equal([last.nextWeek, last.card], [null, null], "week 8 has no next week");
  });

  test("report: Peta channel shows people per channel and how full it was", function () {
    var r = Engine.buildReport({ type: "peta", segment: "mahasiswa", n: 4, week: 4, lastWeek: LAST_WEEK });
    equal(r.channels.map(function (c) { return [c.name, c.people]; }),
          [["Media sosial", 320000], ["Search", 8000], ["Influencer lokal", 120000]], "people");
    // Media sosial: Rp6.000.000 from two teams + Rp4.000.000 from Kopi Fajar (card 5), K = Rp4.000.000
    equal(r.channels.map(function (c) { return c.filledPercentLastWeek; }),
          [Math.round((1 - Math.exp(-10 / 4)) * 100), 0, Math.round((1 - Math.exp(-1.5 / 2.4)) * 100)], "how full");
    equal(r.channels[0].filledPercentLastWeek, 92, "Media sosial last week");
    var first = Engine.buildReport({ type: "peta", segment: "pekerja", n: 4, week: 1 });
    equal(first.channels.map(function (c) { return c.filledPercentLastWeek; }), [null, null, null], "week 1");
  });

  test("report: Lewati and unknown reports", function () {
    equal(Engine.buildReport({ type: "lewati", n: 4, week: 2 }), { type: "lewati", name: "Lewati", week: 2 });
    var threw = false;
    try { Engine.buildReport({ type: "rahasia", n: 4, week: 2 }); } catch (e) { threw = true; }
    truthy(threw, "an unknown report should be refused");
  });

  /* ---- Task 12: the whole game ------------------------------------------- */

  test("game: the same seed gives the same card order", function () {
    equal(Engine.newGame({ seed: 2026 }).cards, Engine.newGame({ seed: 2026 }).cards);
  });

  test("game: week 1 and week 8 are fixed, the rest are shuffled", function () {
    var orders = {};
    for (var seed = 1; seed <= 40; seed++) {
      var cards = Engine.newGame({ seed: seed }).cards;
      equal(cards.length, 8, "eight weeks");
      equal([cards[0], cards[7]], [1, 8], "seed " + seed + ": first and last card");
      equal(cards.slice().sort(), [1, 2, 3, 4, 5, 6, 7, 8], "seed " + seed + ": every card once");
      orders[cards.join("")] = true;
    }
    truthy(Object.keys(orders).length > 20, "40 seeds should give many different orders");
  });

  test("game: a new game without a seed still works", function () {
    var g = Engine.newGame();
    equal([g.cards[0], g.cards[7], g.cards.length], [1, 8, 8]);
    equal(Engine.newGame({ seed: g.seed }).cards, g.cards, "its seed gives the same order again");
  });

  function final(id, totalProfit, kepuasan, cut, totalCost, totalConversions) {
    return { id: id, totalProfit: totalProfit, kepuasan: kepuasan, cut: !!cut,
             totalCost: totalCost || 30 * M, totalConversions: totalConversions || 1000 };
  }
  function outcome(list) {
    return Engine.endOfGame(list).map(function (r) { return r.id + " " + r.rank + " " + r.result; });
  }

  test("end: the four results", function () {
    equal(outcome([
      final("A", 4 * M, 70),            // profit and a happy client, but not the best
      final("B", 9 * M, 55),            // the best of those
      final("C", 12 * M, 45),           // most profit, client below 50
      final("D", -2 * M, 60),           // a loss over the game
      final("E", 15 * M, 0, true),      // contract cut during the game
      final("F", 0, 80)                 // exactly Rp0 is not above Rp0
    ]), ["E 1 diputus", "C 2 tidak_diperpanjang", "B 3 tahunan", "A 4 diperpanjang",
         "F 5 tidak_diperpanjang", "D 6 tidak_diperpanjang"]);
    equal(Engine.endOfGame([final("B", 9 * M, 55)])[0].resultName, "Kontrak tahunan Kopi Senja", "name on screen");
  });

  test("end: Kepuasan klien exactly 50 is enough", function () {
    equal(outcome([final("A", 1, 50), final("B", 1, 49)]), ["A 1 tahunan", "B 2 tidak_diperpanjang"]);
  });

  test("end: ties go to higher Kepuasan klien, then lower CAC", function () {
    equal(outcome([final("A", 8 * M, 60), final("B", 8 * M, 75)]),
          ["B 1 tahunan", "A 2 diperpanjang"], "higher Kepuasan klien");
    equal(outcome([final("A", 8 * M, 60, false, 30 * M, 1000), final("B", 8 * M, 60, false, 30 * M, 1500)]),
          ["B 1 tahunan", "A 2 diperpanjang"], "lower CAC");
    equal(outcome([final("A", 8 * M, 60), final("B", 8 * M, 60)]),
          ["A 1 tahunan", "B 1 tahunan"], "equal on everything: the win is shared");
  });

  test("end: nobody wins when nobody qualifies", function () {
    equal(outcome([final("A", -1 * M, 80), final("B", 5 * M, 0, true)]),
          ["B 1 diputus", "A 2 tidak_diperpanjang"]);
  });

  /* ---- Task 13: diminishing returns table (GDD 5.3) ---------------------- */

  test("GDD 5.3: the five rows of the diminishing returns table", function () {
    var rowsOf = [1.5 * M, 3 * M, 6 * M, 12 * M, 18 * M].map(function (total) {
      var reach = Engine.channelResult({ segment: "mahasiswa", channel: "sosial", spend: total, total: total, n: 6 }).reach;
      return [reach, Math.round(reach / (total / 1000))];
    });
    equal(rowsOf, [[106176, 71], [188865, 63], [303418, 51], [415039, 35], [456102, 25]]);
  });

  /* ---- Task 14: second opinion from balance.py --------------------------- */

  test("fixtures: 200 random weeks from balance.py match to the rupiah", function () {
    equal(FIXTURES.length, 200, "weeks in fixtures.js");
    var teams = 0, wrong = [];
    FIXTURES.forEach(function (w, i) {
      var out = Engine.resolveWeek({ n: w.n, card: w.card, teams: w.teams.map(function (t, j) {
        return team(j, t.segment, t.angle, t.offer, t.spend, t.research, t.history);
      }) });
      out.forEach(function (r, j) {
        teams++;
        var got = [r.reach, r.clicks, r.conversions, r.revenue, r.hpp, r.cost, r.profit];
        if (JSON.stringify(got) !== JSON.stringify(w.teams[j].expected)) {
          wrong.push("week " + (i + 1) + " team " + (j + 1) + " card " + w.card + ": expected " +
                     JSON.stringify(w.teams[j].expected) + ", got " + JSON.stringify(got));
        }
      });
    });
    truthy(teams > 1000, "expected more than 1.000 team-weeks, got " + teams);
    if (wrong.length) throw new Error(wrong.length + " of " + teams + " team-weeks differ. First: " + wrong[0]);
  });

  test("fixtures: every card, segment, offer and channel is covered", function () {
    var seen = { card: {}, segment: {}, offer: {}, channel: {} };
    FIXTURES.forEach(function (w) {
      seen.card[w.card] = true;
      w.teams.forEach(function (t) {
        seen.segment[t.segment] = true;
        seen.offer[t.offer] = true;
        t.spend.forEach(function (s, i) { if (s > 0) seen.channel[i] = true; });
      });
    });
    equal([Object.keys(seen.card).length, Object.keys(seen.segment).length,
           Object.keys(seen.offer).length, Object.keys(seen.channel).length], [9, 3, 4, 3]);
  });

  /* ---- Task 15: rules that must always hold ------------------------------ */

  var SEG_IDS = ids(DATA.segments), CH_IDS = ids(DATA.channels);
  var ANGLE_IDS = ids(DATA.angles), OFFER_IDS = ids(DATA.offers);

  function pick(rng, list) {
    return list[Math.floor(rng() * list.length)];
  }
  function randomSpend(rng) {
    return [0, 1, 2].map(function () { return Math.floor(rng() * 13) * DATA.step; });
  }
  function randomTeam(rng, id) {
    return team(id, pick(rng, SEG_IDS), pick(rng, ANGLE_IDS), pick(rng, OFFER_IDS), randomSpend(rng));
  }
  function randomClass(rng) {
    var n = 4 + Math.floor(rng() * 5), teams = [];
    for (var i = 0; i < n; i++) teams.push(randomTeam(rng, i));
    return { teams: teams, card: Math.floor(rng() * 9) };
  }
  function copyTeam(t, id) {
    var c = JSON.parse(JSON.stringify(t));
    c.id = id;
    return c;
  }
  var CASES = 1000;

  test("always: more spend never gives less reach (1.000 cases)", function () {
    var rng = Engine.random(101);
    for (var i = 0; i < CASES; i++) {
      var c = randomClass(rng), ch = pick(rng, CH_IDS);
      var before = Engine.resolveWeek(c)[0];
      c.teams[0].decision.spend[ch] += DATA.step * (1 + Math.floor(rng() * 8));
      var after = Engine.resolveWeek(c)[0];
      if (after.channels[ch].reach < before.channels[ch].reach || after.reach < before.reach) {
        throw new Error("case " + i + ": reach fell from " + before.reach + " to " + after.reach);
      }
    }
  });

  test("always: reach in a pool never exceeds the pool (1.000 cases)", function () {
    var rng = Engine.random(102);
    for (var i = 0; i < CASES; i++) {
      var c = randomClass(rng);
      // Push some classes to the limit: every team pours money into one segment.
      if (i % 4 === 0) c.teams.forEach(function (t) { t.decision.segment = "pekerja"; t.decision.spend.search = 20 * M; });
      var out = Engine.resolveWeek(c), n = c.teams.length;
      SEG_IDS.forEach(function (seg) {
        CH_IDS.forEach(function (ch) {
          var sum = 0;
          out.forEach(function (r) { if (r.segment === seg) sum += r.channels[ch].reach; });
          var effect = c.card ? byId(DATA.cards, c.card).effect : {};
          var pool = DATA.pool[seg][ch] * n * ((effect.poolMult && effect.poolMult[ch]) || 1);
          // Each team's reach is rounded to a whole person, so allow half a person per team.
          if (sum > pool + n / 2) throw new Error("case " + i + ": " + seg + "/" + ch + " reached " + sum + " of " + pool);
        });
      });
    }
  });

  test("always: a new rival never raises your reach (1.000 cases)", function () {
    var rng = Engine.random(103);
    for (var i = 0; i < CASES; i++) {
      var c = randomClass(rng), n = c.teams.length + 1;
      var before = Engine.resolveWeek({ teams: c.teams, card: c.card, n: n });
      var rival = randomTeam(rng, "rival");
      var after = Engine.resolveWeek({ teams: c.teams.concat([rival]), card: c.card, n: n });
      before.forEach(function (r, j) {
        CH_IDS.forEach(function (ch) {
          if (after[j].channels[ch].reach > r.channels[ch].reach) {
            throw new Error("case " + i + ": team " + j + " " + ch + " rose from " + r.channels[ch].reach + " to " + after[j].channels[ch].reach);
          }
        });
      });
    }
  });

  test("always: a class twice the size with every team doubled plays the same (1.000 cases)", function () {
    var rng = Engine.random(104);
    for (var i = 0; i < CASES; i++) {
      var c = randomClass(rng);
      var single = Engine.resolveWeek(c);
      var twins = c.teams.concat(c.teams.map(function (t, j) { return copyTeam(t, "twin" + j); }));
      var double = Engine.resolveWeek({ teams: twins, card: c.card });
      single.forEach(function (r, j) {
        var a = [r.reach, r.clicks, r.conversions, r.revenue, r.hpp, r.profit];
        var b = double[j], bb = [b.reach, b.clicks, b.conversions, b.revenue, b.hpp, b.profit];
        if (JSON.stringify(a) !== JSON.stringify(bb)) {
          throw new Error("case " + i + " card " + c.card + " team " + j + ": " + JSON.stringify(a) + " became " + JSON.stringify(bb));
        }
      });
    }
  });

  /* ---- Task 16: one scripted game ---------------------------------------- */

  // Four teams, eight weeks, every decision written out. Expected numbers were
  // worked out with balance.py and the tables of GDD 8.
  var SCRIPT_CARDS = [1, 3, 5, 2, 7, 4, 6, 8];
  function scripted(name, week) {
    if (name === "A") {     // steady; changes sudut pesan for two weeks; buys Kabar pasar twice
      return { segment: "mahasiswa", angle: week === 4 || week === 5 ? "suasana" : "harga", offer: "diskon10",
               spend: { sosial: 2.5 * M, search: 0, influencer: 1.5 * M },
               research: week === 2 || week === 7 ? "kabar" : "lewati", locked: true };
    }
    if (name === "B") {     // same sudut pesan every week
      return { segment: "pekerja", angle: "rasa", offer: "tanpa",
               spend: { sosial: 2 * M, search: 1 * M, influencer: 1 * M },
               research: week === 4 ? "pesaing" : "lewati", locked: true };
    }
    if (name === "C") {     // forgets to lock in week 3 after buying a report; spends nothing in week 5
      if (week === 3) return { segment: "keluarga", angle: "suasana", offer: "paket",
                               spend: { sosial: 1 * M, search: 0.5 * M, influencer: 1 * M }, research: "peta", locked: false };
      if (week === 5) return { segment: "keluarga", angle: "suasana", offer: "paket",
                               spend: { sosial: 0, search: 0, influencer: 0 }, research: "lewati", locked: true };
      return { segment: "keluarga", angle: "suasana", offer: "paket",
               spend: { sosial: 1.5 * M, search: 0.5 * M, influencer: 1 * M }, research: "lewati", locked: true };
    }
    // D: wrong sudut pesan, deep discount, everything on one small channel
    return { segment: "mahasiswa", angle: "rasa", offer: "diskon25",
             spend: { sosial: 0, search: week < 5 ? 4 * M : 3 * M, influencer: 0 }, research: "lewati", locked: true };
  }
  // Per week and team: [profit, conversions, money in hand after, Kepuasan klien after, kontrak diputus]
  var SCRIPT_EXPECTED = [
    {"A": [4208750, 597, 6000000, 60, false], "B": [4482500, 290, 6000000, 60, false], "C": [5588800, 122, 7000000, 60, false], "D": [-3430000, 57, 6000000, 35, false]},
    {"A": [1960000, 448, 6800000, 70, false], "B": [3634250, 261, 7000000, 70, false], "C": [4603200, 108, 9000000, 70, false], "D": [-3570000, 43, 6000000, 20, false]},
    {"A": [441250, 323, 7800000, 75, false], "B": [797000, 164, 8000000, 75, false], "C": [-300000, 0, 13700000, 55, false], "D": [-3620000, 38, 6000000, 5, false]},
    {"A": [3425000, 540, 9800000, 85, false], "B": [1374500, 194, 9700000, 85, false], "C": [4110400, 101, 15700000, 65, false], "D": [-3500000, 50, 5000000, 0, true]},
    {"A": [2270000, 456, 11800000, 95, false], "B": [2347250, 217, 11700000, 95, false], "C": [0, 0, 20700000, 60, false], "D": [-2650000, 35, 5000000, 0, true]},
    {"A": [1591250, 497, 13800000, 100, false], "B": [801500, 194, 13700000, 100, false], "C": [1665600, 81, 22700000, 70, false], "D": [-2737500, 35, 5000000, 0, true]},
    {"A": [915000, 372, 15600000, 100, false], "B": [914000, 168, 15700000, 100, false], "C": [1928000, 70, 25700000, 80, false], "D": [-2650000, 35, 5000000, 0, true]},
    {"A": [2022500, 438, 11600000, 100, false], "B": [738500, 162, 11700000, 100, false], "C": [1716800, 67, 22700000, 90, false], "D": [-2580000, 42, 2000000, 0, true]}
  ];

  test("scripted game: four teams, eight weeks, week by week", function () {
    var names = ["A", "B", "C", "D"], state = {};
    names.forEach(function (name) {
      state[name] = { cash: DATA.budget.normal, kepuasan: DATA.kepuasan.start, cut: false, history: [],
                      totalProfit: 0, totalCost: 0, totalConversions: 0 };
    });

    for (var w = 1; w <= 8; w++) {
      var teams = names.map(function (name) {
        var d = scripted(name, w);
        if (d.locked) equal(Engine.checkDecisions(d, state[name].cash).errors, [], "week " + w + " team " + name + " can be locked");
        return { id: name, decision: d, history: state[name].history };
      });
      var out = Engine.resolveWeek({ teams: teams, card: SCRIPT_CARDS[w - 1], n: 4 });
      var got = {};
      out.forEach(function (r) {
        var s = state[r.id];
        var next = Engine.afterWeek(s, r, w);
        s.cash = next.cash; s.kepuasan = next.kepuasan; s.cut = next.cut;
        s.history = s.history.concat([r.angle]);
        s.totalProfit += r.profit; s.totalCost += r.cost; s.totalConversions += r.conversions;
        got[r.id] = [r.profit, r.conversions, s.cash, s.kepuasan, s.cut];
      });
      equal(got, SCRIPT_EXPECTED[w - 1], "week " + w);
    }

    var totals = {};
    names.forEach(function (name) {
      totals[name] = [state[name].totalProfit, state[name].kepuasan, state[name].cut,
                      state[name].totalCost, state[name].totalConversions];
    });
    equal(totals, {"A": [16833750, 100, false, 32400000, 3671], "B": [15089500, 100, false, 32300000, 1650], "C": [19312800, 90, false, 18300000, 549], "D": [-24737500, 0, true, 28000000, 335]}, "totals after week 8");

    var end = Engine.endOfGame(names.map(function (name) {
      var s = state[name];
      return { id: name, totalProfit: s.totalProfit, kepuasan: s.kepuasan, cut: s.cut,
               totalCost: s.totalCost, totalConversions: s.totalConversions };
    }));
    equal(end.map(function (r) { return r.id + " " + r.rank + " " + r.result; }),
          ["C 1 tahunan", "A 2 diperpanjang", "B 3 diperpanjang", "D 4 diputus"], "end of game");
  });

  /* ---- The class server (server.js): tasks 38–42, 45–48 ------------------ */

  var ENV = { kodeDosen: "kode-dosen-uji", now: "2026-10-08T10:00:00Z" };

  // A database in memory with the same five tabs as the Google Sheet.
  function memoryDb() {
    var tabs = {};
    Object.keys(Server.TABS).forEach(function (t) { tabs[t] = []; });
    return {
      tabs: tabs,
      get: function (tab) { return JSON.parse(JSON.stringify(tabs[tab])); },
      put: function (tab, rows) { tabs[tab] = JSON.parse(JSON.stringify(rows)); }
    };
  }
  function ask(db, action, params) {
    return Server.handle(db, action, params, ENV);
  }
  function refusal(fn) {
    try { fn(); } catch (e) {
      if (!e.refused) throw e;
      return e.message;
    }
    return "NOT REFUSED";
  }
  function dosen(params) {
    params.kodeDosen = ENV.kodeDosen;
    return params;
  }
  function newClass(db, kode, cards) {
    ask(db, "createClass", dosen({ kode: kode || "UJI1", teams: ["A", "B", "C", "D"], cards: cards || SCRIPT_CARDS }));
    ["A", "B", "C", "D"].forEach(function (t) { ask(db, "join", { kode: kode || "UJI1", tim: t, nama: "Anggota " + t }); });
    return db;
  }
  function as(tim, extra, kode) {
    var p = { kode: kode || "UJI1", tim: tim, nama: "Anggota " + tim };
    Object.keys(extra || {}).forEach(function (k) { p[k] = extra[k]; });
    return p;
  }
  var SEEN = [];   // every answer given to a student, for the leak test
  function student(db, action, params) {
    var out = ask(db, action, params);
    SEEN.push({ action: action, tim: params.tim, out: out });
    return out;
  }
  // One team enters its scripted week through the same calls the page makes.
  function enter(db, name, week) {
    var d = scripted(name, week);
    student(db, "save", as(name, { field: "offer", value: d.offer }));
    student(db, "save", as(name, { field: "angle", value: d.angle }));
    student(db, "save", as(name, { field: "segment", value: d.segment }));
    student(db, "save", as(name, { field: "spend", value: d.spend }));
    if (d.research === "lewati") student(db, "save", as(name, { field: "research", value: "lewati" }));
    else student(db, "buy", as(name, { type: d.research, segment: "mahasiswa" }));
    if (d.locked) student(db, "lock", as(name, { on: true }));
  }
  function snapshot(db, week) {
    var got = {};
    db.tabs.Hasil.forEach(function (h) {
      if (h.minggu !== week) return;
      var t = db.tabs.Tim.filter(function (x) { return x.tim === h.tim; })[0];
      got[h.tim] = [h.profit, h.conversions, t.cash, t.kepuasan, t.cut];
    });
    return got;
  }

  test("server: only the lecturer can start a class", function () {
    var db = memoryDb();
    equal(refusal(function () { Server.handle(db, "createClass", { kodeDosen: "salah", kode: "UJI1", teams: ["A", "B", "C", "D"] }, ENV); }),
          "Kode dosen salah.");
    equal(refusal(function () { Server.handle(db, "createClass", { kode: "UJI1", teams: ["A", "B", "C", "D"] }, ENV); }), "Kode dosen salah.", "no kode dosen");
    equal(refusal(function () { Server.handle(db, "view", { kodeDosen: "", kode: "UJI1" }, { kodeDosen: "" }); }), "Kode dosen salah.", "server without a kode dosen");
    equal(db.tabs.Kelas.length, 0, "nothing was written");
  });

  test("server: starting a class fills the Kelas and Tim tabs", function () {
    var db = memoryDb();
    var view = ask(db, "createClass", dosen({ kode: "uji1", teams: ["Tim Arabika", "Tim Robusta", "Tim Gayo", "Tim Tubruk", ""], seed: 7 }));
    equal([db.tabs.Kelas.length, db.tabs.Tim.length], [1, 4], "rows");
    equal([db.tabs.Kelas[0].kode, db.tabs.Kelas[0].jumlahTim, db.tabs.Kelas[0].minggu, db.tabs.Kelas[0].status], ["UJI1", 4, 1, "buka"], "class");
    equal(JSON.parse(db.tabs.Kelas[0].cards), Engine.newGame({ seed: 7 }).cards, "card order from the seed");
    equal(db.tabs.Tim.map(function (t) { return [t.tim, t.cash, t.kepuasan]; })[0], ["Tim Arabika", 5 * M, 50], "team");
    equal(view.teams.length, 4, "view");
    equal(refusal(function () { ask(db, "createClass", dosen({ kode: "UJI1", teams: ["A", "B", "C", "D"] })); }), "Kode kelas “UJI1” sudah dipakai.");
    equal(refusal(function () { ask(db, "createClass", dosen({ kode: "UJI2", teams: ["A", "B", "C"] })); }), "Satu kelas berisi 4 sampai 8 tim.");
    equal(refusal(function () { ask(db, "createClass", dosen({ kode: "UJI2", teams: ["A", "B", "C", "a"] })); }), "Nama tim “A” dipakai dua kali.");
    equal(refusal(function () { ask(db, "createClass", dosen({ kode: "U 2", teams: ["A", "B", "C", "D"] })); }),
          "Kode kelas harus 4 sampai 12 huruf atau angka, diawali huruf, tanpa spasi.");
    equal(refusal(function () { ask(db, "createClass", dosen({ kode: "2026", teams: ["A", "B", "C", "D"] })); }),
          "Kode kelas harus 4 sampai 12 huruf atau angka, diawali huruf, tanpa spasi.", "a code of digits only");
  });

  test("server: joining a team", function () {
    var db = memoryDb();
    ask(db, "createClass", dosen({ kode: "UJI1", teams: ["Tim Arabika", "B", "C", "D"], cards: SCRIPT_CARDS }));
    equal(refusal(function () { ask(db, "join", { kode: "SALAH", tim: "B", nama: "Budi" }); }),
          "Kode kelas “SALAH” tidak ditemukan. Periksa lagi kode dari dosen.");
    equal(refusal(function () { ask(db, "join", { kode: "UJI1", tim: "Tim X", nama: "Budi" }); }),
          "Tim “Tim X” tidak ada di kelas ini. Periksa lagi nama tim.");
    equal(refusal(function () { ask(db, "join", { kode: "UJI1", tim: "B", nama: " " }); }), "Isi dulu namamu.");
    var s = ask(db, "join", { kode: " uji1 ", tim: "tim arabika", nama: "Budi" });
    equal([s.kelas.kode, s.kelas.minggu, s.kelas.status, s.tim.nama, s.tim.budget, s.tim.kepuasan, s.saya],
          ["UJI1", 1, "buka", "Tim Arabika", 5 * M, 50, "Budi"], "state after joining");
    equal(s.kartu.name, "Gerai baru dibuka", "week 1 card");
    ask(db, "join", { kode: "UJI1", tim: "Tim Arabika", nama: "budi" });
    ask(db, "join", { kode: "UJI1", tim: "Tim Arabika", nama: "Sari" });
    equal(JSON.parse(db.tabs.Tim[0].anggota), ["Budi", "Sari"], "members, each once");
    equal(refusal(function () { ask(db, "state", { kode: "UJI1", tim: "B", nama: "Budi" }); }),
          "Kamu belum masuk ke tim ini. Masuk dulu dari halaman awal.", "not a member of team B");
  });

  test("server: saving decisions keeps one clean row per team and week", function () {
    var db = newClass(memoryDb());
    for (var i = 0; i < 5; i++) {
      ask(db, "save", as("A", { field: "offer", value: i % 2 ? "diskon10" : "paket" }));
      ask(db, "save", as("A", { field: "spend", value: { sosial: i * 250000, search: 0, influencer: 250000 } }));
      ask(db, "save", as("B", { field: "angle", value: "rasa" }));
    }
    equal(db.tabs.Keputusan.map(function (r) { return [r.tim, r.minggu]; }), [["A", 1], ["B", 1]], "rows");
    var a = db.tabs.Keputusan[0];
    equal([a.offer, a.sosial, a.search, a.influencer, a.spendSet], ["paket", 1 * M, 0, 250000, true], "last save wins");
    equal(refusal(function () { ask(db, "save", as("A", { field: "offer", value: "gratis" })); }), "Pilihan itu tidak dikenal.");
    equal(refusal(function () { ask(db, "save", as("A", { field: "spend", value: { sosial: 100000 } })); }), "Budget iklan harus kelipatan Rp250.000.");
    equal(refusal(function () { ask(db, "save", as("A", { field: "spend", value: { sosial: 5.25 * M } })); }), "Budget tidak cukup untuk iklan ini.");
    equal(refusal(function () { ask(db, "save", as("A", { field: "research", value: "kabar" })); }), "Laporan harus dibeli lewat tombol Beli.");
    equal(refusal(function () { ask(db, "save", { kode: "UJI1", tim: "A", nama: "Orang Lain", field: "offer", value: "tanpa" }); }),
          "Kamu belum masuk ke tim ini. Masuk dulu dari halaman awal.");
  });

  test("server: locking uses the engine's checks", function () {
    var db = newClass(memoryDb());
    truthy(/^Belum bisa dikunci\. Penawaran belum dipilih\./.test(refusal(function () { ask(db, "lock", as("A", { on: true })); })), "nothing chosen yet");
    ask(db, "save", as("A", { field: "offer", value: "tanpa" }));
    ask(db, "save", as("A", { field: "angle", value: "harga" }));
    ask(db, "save", as("A", { field: "segment", value: "mahasiswa" }));
    ask(db, "save", as("A", { field: "research", value: "lewati" }));
    equal(refusal(function () { ask(db, "lock", as("A", { on: true })); }), "Belum bisa dikunci. Budget iklan belum diisi.");
    ask(db, "save", as("A", { field: "spend", value: { sosial: 0, search: 0, influencer: 0 } }));
    var s = ask(db, "lock", as("A", { on: true }));
    equal([s.keputusan.locked, s.keputusan.lockedBy], [true, "Anggota A"], "locked");
    equal(refusal(function () { ask(db, "save", as("A", { field: "offer", value: "paket" })); }),
          "Keputusan sudah dikunci. Buka kunci di Ruang Tim untuk mengubah.");
    equal(ask(db, "lock", as("A", { on: false })).keputusan.locked, false, "unlocked again");
    ask(db, "lock", as("A", { on: true }));
    ask(db, "unlockTeam", dosen({ kode: "UJI1", tim: "A" }));
    equal(db.tabs.Keputusan[0].locked, false, "the lecturer can unlock a team");
  });

  test("server: buying research", function () {
    var db = newClass(memoryDb());
    ask(db, "save", as("A", { field: "spend", value: { sosial: 4.75 * M, search: 0, influencer: 0 } }));
    equal(refusal(function () { ask(db, "buy", as("A", { type: "peta", segment: "pekerja" })); }),
          "Budget tidak cukup. Kurangi dulu budget iklan di Meja Iklan.");
    equal(refusal(function () { ask(db, "buy", as("A", { type: "peta" })); }), "Pilih dulu segmen yang mau diriset.");
    equal(refusal(function () { ask(db, "buy", as("A", { type: "lewati" })); }), "Laporan itu tidak dikenal.");
    var s = ask(db, "buy", as("A", { type: "kabar" }));
    equal([s.tim.budget, s.keputusan.research, s.keputusan.researchBought], [4.8 * M, "kabar", true], "charged, and shown as bought");
    equal(s.riset, [{ week: 1, type: "kabar", name: "Kabar pasar",
                      data: { nextWeek: 2, card: { id: 3, name: "Tanggal gajian", story: "Gaji baru masuk.",
                              hint: "Pekerja kantoran dan Keluarga & komunitas lebih mudah membeli minggu ini." } } }], "the report");
    equal(refusal(function () { ask(db, "buy", as("A", { type: "pesaing" })); }), "Timmu sudah membeli satu laporan minggu ini.");
    equal(refusal(function () { ask(db, "save", as("A", { field: "research", value: "lewati" })); }),
          "Laporan minggu ini sudah dibeli dan tidak bisa diganti.");
    equal(refusal(function () { ask(db, "save", as("A", { field: "spend", value: { sosial: 5 * M } })); }),
          "Budget tidak cukup untuk iklan ini.", "the report's price counts against the budget");
    ask(db, "buy", as("B", { type: "pelanggan", segment: "keluarga" }));
    equal(db.tabs.Riset.map(function (r) { return [r.tim, r.minggu, r.type, r.segment]; }),
          [["A", 1, "kabar", ""], ["B", 1, "pelanggan", "keluarga"]], "one row per purchase");
  });

  test("server: the scripted game, week by week, matches the expected values", function () {
    var db = newClass(memoryDb());
    SEEN = [];
    for (var w = 1; w <= 8; w++) {
      ["A", "B", "C", "D"].forEach(function (name) { enter(db, name, w); });
      var view = ask(db, "closeWeek", dosen({ kode: "UJI1" }));
      equal(snapshot(db, w), SCRIPT_EXPECTED[w - 1], "week " + w);
      equal(view.kelas.status, w < 8 ? "tutup" : "selesai", "status after week " + w);
      ["A", "B", "C", "D"].forEach(function (name) {
        var state = student(db, "state", as(name)), results = student(db, "results", as(name));
        equal(student(db, "sync", as(name)), { state: state, results: results }, "sync is state and results together");
      });
      if (w < 8) ask(db, "openWeek", dosen({ kode: "UJI1" }));
    }
    equal(db.tabs.Hasil.length, 32, "one Hasil row per team and week");
    equal(db.tabs.Keputusan.length, 32, "one Keputusan row per team and week");
    var ends = ["A", "B", "C", "D"].map(function (name) {
      var e = ask(db, "results", as(name)).end;
      return name + " " + e.rank + " " + e.result;
    });
    equal(ends, ["A 2 diperpanjang", "B 3 diperpanjang", "C 1 tahunan", "D 4 diputus"], "end of game");
  });

  test("server: what a student is told about a week", function () {
    var db = newClass(memoryDb());
    ["A", "B", "C", "D"].forEach(function (name) { enter(db, name, 1); });
    equal(ask(db, "results", as("A")), { weeks: [], end: null }, "nothing before the week is closed");
    ask(db, "closeWeek", dosen({ kode: "UJI1" }));
    var w = ask(db, "results", as("A")).weeks[0];
    equal([w.week, w.card.name, w.locked, w.profit, w.conversions, w.kepuasanBefore, w.kepuasanAfter, w.budgetNext],
          [1, "Gerai baru dibuka", true, SCRIPT_EXPECTED[0].A[0], 597, 50, 60, 5 * M], "own result");
    equal([w.segmentName, w.teamsInSegment, w.perSegment], ["Mahasiswa", 2, { mahasiswa: 2, pekerja: 1, keluarga: 1 }], "the market");
    equal(w.ranking.map(function (r) { return [r.rank, r.nama, r.totalProfit, r.own]; }),
          [[1, "C", SCRIPT_EXPECTED[0].C[0], false], [2, "B", SCRIPT_EXPECTED[0].B[0], false],
           [3, "A", SCRIPT_EXPECTED[0].A[0], true], [4, "D", SCRIPT_EXPECTED[0].D[0], false]], "ranking");
    near(w.breakEvenRoas, 0.9 / (0.9 - 0.35), "break-even with Diskon 10%");
    equal(w.channels.sosial.spend + w.channels.search.spend + w.channels.influencer.spend, 4 * M, "budget per channel");
    equal(refusal(function () { ask(db, "save", as("A", { field: "offer", value: "tanpa" })); }),
          "Minggu ini sudah ditutup. Tunggu dosen membuka minggu berikutnya.", "no changes while the week is closed");
    var s = ask(db, "openWeek", dosen({ kode: "UJI1" })) && ask(db, "state", as("A"));
    equal([s.kelas.minggu, s.kelas.status, s.tim.budget, s.keputusan.offer, s.keputusan.spend, s.keputusan.spendSet],
          [2, "buka", 6 * M, "", { sosial: 2.5 * M, search: 0, influencer: 1.5 * M }, false], "week 2 starts blank, with last week's budget as a suggestion");
    ask(db, "save", as("A", { field: "angle", value: "harga" }));
    equal(ask(db, "state", as("A")).pesanBerturut, 2, "second week in a row of the same sudut pesan");
  });

  test("server: a team that did not lock gets no ads and −15", function () {
    var db = newClass(memoryDb());
    ["A", "B", "C"].forEach(function (name) { enter(db, name, 1); });
    ask(db, "save", as("D", { field: "offer", value: "diskon25" }));
    ask(db, "save", as("D", { field: "spend", value: { sosial: 3 * M, search: 0, influencer: 0 } }));
    ask(db, "closeWeek", dosen({ kode: "UJI1" }));
    var d = db.tabs.Hasil.filter(function (h) { return h.tim === "D"; })[0];
    equal([d.locked, d.reach, d.revenue, d.cost, d.profit, d.kepuasanBefore, d.kepuasanAfter], [false, 0, 0, 0, 0, 50, 35], "team D");
    var a = db.tabs.Hasil.filter(function (h) { return h.tim === "A"; })[0];
    truthy(a.profit > 0 && a.kepuasanAfter > 50, "everyone else gets normal results");
  });

  test("server: closing, reopening and closing again gives the same results", function () {
    var db = newClass(memoryDb());
    ["A", "B", "C", "D"].forEach(function (name) { enter(db, name, 1); });
    ask(db, "closeWeek", dosen({ kode: "UJI1" }));
    ask(db, "openWeek", dosen({ kode: "UJI1" }));
    ["A", "B", "C", "D"].forEach(function (name) { enter(db, name, 2); });
    var teamsBefore = JSON.stringify(db.tabs.Tim);
    ask(db, "closeWeek", dosen({ kode: "UJI1" }));
    var hasil = JSON.stringify(db.tabs.Hasil), teams = JSON.stringify(db.tabs.Tim);

    var view = ask(db, "reopenWeek", dosen({ kode: "UJI1" }));
    equal([view.kelas.minggu, view.kelas.status], [2, "buka"], "week 2 is open again");
    equal(db.tabs.Hasil.length, 4, "week 2 results are gone, week 1 stays");
    equal(JSON.stringify(db.tabs.Tim), teamsBefore, "teams are as they were before closing");
    equal(view.teams.map(function (t) { return t.locked; }), [true, true, true, true], "decisions are kept, still locked");

    ask(db, "closeWeek", dosen({ kode: "UJI1" }));
    equal(JSON.stringify(db.tabs.Hasil), hasil, "same results");
    equal(JSON.stringify(db.tabs.Tim), teams, "same teams");
    equal(refusal(function () { ask(db, "closeWeek", dosen({ kode: "UJI1" })); }), "Minggu 2 sudah ditutup.");
    ask(db, "openWeek", dosen({ kode: "UJI1" }));
    equal(refusal(function () { ask(db, "openWeek", dosen({ kode: "UJI1" })); }), "Minggu 3 masih berjalan. Tutup dulu minggu ini.");
    equal(refusal(function () { ask(db, "reopenWeek", dosen({ kode: "UJI1" })); }), "Minggu 3 masih berjalan. Tidak ada yang perlu dibuka lagi.");
  });

  test("server: the lecturer's view of the class", function () {
    var db = newClass(memoryDb());
    enter(db, "A", 1);
    ask(db, "save", as("B", { field: "offer", value: "paket" }));
    var v = ask(db, "view", dosen({ kode: "UJI1" }));
    equal([v.kelas.minggu, v.kelas.status, v.kartu.name], [1, "buka", "Gerai baru dibuka"], "class");
    equal(v.teams.map(function (t) { return [t.nama, t.locked, t.anggota.length]; }),
          [["A", true, 1], ["B", false, 1], ["C", false, 1], ["D", false, 1]], "who has locked");
    equal(v.teams[0].keputusan, { offer: "Diskon 10%", research: "Lewati", angle: "Harga hemat", segment: "Mahasiswa",
                                  spend: { sosial: 2.5 * M, search: 0, influencer: 1.5 * M }, spendSet: true }, "decisions in words");
    equal(v.teams[2].keputusan, null, "a team that has done nothing yet");
    equal(ask(db, "classes", dosen({})), [{ kode: "UJI1", minggu: 1, status: "buka", jumlahTim: 4 }], "list of classes");
  });

  test("server: deleting a class removes all its rows and nothing else", function () {
    var db = newClass(memoryDb());
    newClass(db, "UJI2");
    ["A", "B", "C", "D"].forEach(function (name) { enter(db, name, 1); });
    ask(db, "save", as("A", { field: "offer", value: "paket" }, "UJI2"));
    ask(db, "closeWeek", dosen({ kode: "UJI1" }));
    ask(db, "deleteClass", dosen({ kode: "UJI1" }));
    equal(Object.keys(db.tabs).map(function (t) { return db.tabs[t].length; }), [1, 4, 1, 0, 0], "rows left per tab");
    equal(db.tabs.Keputusan[0].kelas, "UJI2", "the other class is untouched");
  });

  test("server: phones never receive the hidden numbers", function () {
    truthy(SEEN.length > 300, "expected the scripted game to have run first, got " + SEEN.length + " answers");
    var hidden = /"(pool|fit|k|ctr|cvr|cvrMult|ctrMult|poolMult|effect|bosan|aov|outsideSpend|spendMult|discountCvrMult|cards|seed|before)"\s*:/;
    SEEN.forEach(function (s, i) {
      var json = JSON.stringify(s.out), m = hidden.exec(json);
      if (m) throw new Error("answer " + i + " (" + s.action + " for team " + s.tim + ") holds " + m[0]);
    });
  });

  test("server: phones never receive another team's decisions for the open week", function () {
    var db = newClass(memoryDb());
    ["A", "B", "C", "D"].forEach(function (name) { enter(db, name, 1); });
    ask(db, "closeWeek", dosen({ kode: "UJI1" }));
    ask(db, "openWeek", dosen({ kode: "UJI1" }));
    // Week 2: B, C and D choose things A must not see. A buys every look it can.
    ask(db, "save", as("B", { field: "spend", value: { sosial: 1.75 * M, search: 3.25 * M, influencer: 0 } }));
    ask(db, "save", as("B", { field: "segment", value: "keluarga" }));
    ask(db, "save", as("B", { field: "offer", value: "diskon25" }));
    ask(db, "lock", as("C", { on: false }));
    var answers = [ask(db, "buy", as("A", { type: "pesaing" })), ask(db, "state", as("A")), ask(db, "results", as("A"))];
    var json = JSON.stringify(answers);
    truthy(json.indexOf("1750000") < 0 && json.indexOf("3250000") < 0, "team B's budget for the open week leaked");
    var report = answers[0].riset[0].data.teams;
    equal(report.map(function (t) { return [t.name, t.segmentName, t.spend.sosial + t.spend.search + t.spend.influencer]; }),
          [["A", "Mahasiswa", 4 * M], ["B", "Pekerja kantoran", 4 * M], ["C", "Keluarga & komunitas", 3 * M], ["D", "Mahasiswa", 4 * M]],
          "Intip pesaing shows last week only");
    truthy(JSON.stringify(report).indexOf("offer") < 0 && JSON.stringify(report).indexOf("angle") < 0, "Intip pesaing shows segment and budget only");
    truthy(json.indexOf("diskon25") < 0, "another team's penawaran leaked (B's this week, or D's last week)");
    equal(answers[1].keputusan.segment, "", "A's own segment for week 2 is still empty");
  });

  /* ---- The student page (index.html) -------------------------------------- */

  // Node only: these read the page as a file.
  // The names of the pictures the page draws itself (signs: [picture, x, y, z, …]).
  function PICTURES_IN_PAGE(page) {
    var out = {}, block = /var PICTURES = \{([\s\S]*?)\n {4}\};/.exec(page);
    if (block) (block[1].match(/\n {6}([a-z]+): function/g) || []).forEach(function (m) { out[m.replace(/[^a-z]/g, "").replace(/function$/, "")] = true; });
    return out;
  }
  if (inNode) {
    var PAGE = require("fs").readFileSync(require("path").join(__dirname, "index.html"), "utf8");

    test("page: names and costs on screen match the engine", function () {
      var m = /\/\*OPTIONS\*\/([\s\S]*?)\/\*END\*\//.exec(PAGE);
      truthy(m, "index.html must hold an OPTIONS block");
      var O = JSON.parse(m[1]);
      function pairs(list) { return list.map(function (x) { return [x.id, x.name]; }); }
      equal(pairs(O.offers), pairs(DATA.offers), "offers");
      equal(pairs(O.angles), pairs(DATA.angles), "sudut pesan");
      equal(pairs(O.segments), pairs(DATA.segments), "segments");
      equal(pairs(O.channels), pairs(DATA.channels), "channels");
      equal(pairs(O.results), pairs(DATA.results), "end results");
      equal(O.research.map(function (r) { return [r.id, r.name, r.cost]; }),
            DATA.research.map(function (r) { return [r.id, r.name, r.cost]; }), "research");
      equal([O.weeks, O.step], [DATA.weeks, DATA.step], "weeks and step");
    });

    /* Asked for by the students: how the game works, and why this or that
       happened. The page says the rules of GDD 8 in Cara bermain and under a
       week's results; these tests hold what it says to what the engine does. */
    function pagePart(re, what) {
      var m = re.exec(PAGE);
      truthy(m, "not found in index.html: " + what);
      return m[0];
    }
    function pageWhy() {
      var O = JSON.parse(/\/\*OPTIONS\*\/([\s\S]*?)\/\*END\*\//.exec(PAGE)[1]);
      var src = [pagePart(/  function dots\(x\) \{[\s\S]*?\n  \}/, "dots"), pagePart(/  function rp\(x\) \{[\s\S]*?\n  \}/, "rp"),
                 pagePart(/  function kepuasanRule\(w\) \{[\s\S]*?\n  \}/, "kepuasanRule"), pagePart(/  function whyLines\(w, prev\) \{[\s\S]*?\n  \}/, "whyLines")].join("\n");
      var box = { OPTIONS: O };
      require("vm").runInNewContext(src + "\nthis.kepuasanRule = kepuasanRule; this.whyLines = whyLines;", box);
      return box;
    }
    test("page: the rules it tells the students are the engine's (GDD 8)", function () {
      var O = JSON.parse(/\/\*OPTIONS\*\/([\s\S]*?)\/\*END\*\//.exec(PAGE)[1]);
      equal(O.rules.budget, DATA.budget, "budget");
      equal(O.rules.kepuasan, DATA.kepuasan, "kepuasan klien");
      // The step the page names for a week is the step the engine takes, at every edge.
      var page = pageWhy(), M = 1000000;
      [5 * M, M, M - 1, 1, 0, -1, -500000, -500001, -1500000, -1500001, -9 * M].forEach(function (profit) {
        [true, false].forEach(function (locked) {
          var team = { cash: 0, kepuasan: 50, cut: false }, res = { profit: profit, locked: locked, cost: 0 };
          equal(page.kepuasanRule(res).step, Engine.afterWeek(team, res, 3).kepuasanStep, "the step for a profit of " + profit + (locked ? "" : ", not locked"));
        });
      });
      var how = pagePart(/  function aturanAgensi\(\) \{[\s\S]*?\n  \}/, "aturanAgensi");
      truthy(/var k = OPTIONS\.rules\.kepuasan, b = OPTIONS\.rules\.budget, R = OPTIONS\.results;/.test(how), "Cara bermain must be written from OPTIONS.rules, not typed by hand");
      ["bigProfitStep", "profitStep", "nothingSpent", "smallLossStep", "mediumLossStep", "bigLossStep", "notLocked", "extendFrom", "start"].forEach(function (f) {
        truthy(how.indexOf("k." + f) >= 0, "Cara bermain leaves out " + f);
      });
      ["normal", "happy", "happyFrom", "unhappy", "unhappyUpTo", "percobaan"].forEach(function (f) { truthy(how.indexOf("b." + f) >= 0, "Cara bermain leaves out the budget's " + f); });
      truthy(/"tips-open": function \(\) \{ if \(window\.LabKit\) LabKit\.buka\("cara"\); \}/.test(PAGE) && /data-act="tips-open">Cara bermain<\/button>/.test(PAGE), "Cara bermain cannot be opened again");
      equal((PAGE.match(/pasangKit\(\); kartuMinggu\(\); raporAkhir\(\);/g) || []).length, 2, "the kit is not set up both with 3D on and with 3D off");
      truthy(!/tipsModal|tipsPending|A\.tipsOpen/.test(PAGE), "the game's own pop-up for Cara bermain is still there beside the kit's");
    });
    test("page: after a week it says why Kepuasan klien moved, why the budget is what it is, and what changed", function () {
      var page = pageWhy(), M = 1000000;
      function week(n, profit, before, extra) {
        var team = { cash: 0, kepuasan: before, cut: !!(extra && extra.cut) }, res = { profit: profit, locked: !(extra && extra.unlocked), cost: 0 };
        var next = Engine.afterWeek(team, res, n);
        return { week: n, profit: profit, locked: res.locked, kepuasanBefore: before, kepuasanAfter: next.kepuasan, cut: next.cut, budgetNext: next.budgetNext,
                 revenue: (extra && extra.revenue) || 0, hpp: (extra && extra.hpp) || 0, cost: (extra && extra.cost) || 0 };
      }
      equal(page.whyLines(week(1, 1200000, 50), null),
        ["Kepuasan klien naik 10 karena profit minggu ini Rp1.000.000 atau lebih.", "Budget minggu depan Rp5.000.000 karena Kepuasan klien di antara 31 dan 79."], "a good first week");
      equal(page.whyLines(week(2, 300000, 75), null),
        ["Kepuasan klien naik 5 karena minggu ini untung, tapi di bawah Rp1.000.000.", "Budget minggu depan Rp6.000.000 karena Kepuasan klien 80 atau lebih."], "a small profit lifts the budget");
      equal(page.whyLines(week(3, -2 * M, 40), null),
        ["Kepuasan klien turun 15 karena rugi minggu ini lebih dari Rp1.500.000.", "Budget minggu depan Rp4.000.000 karena Kepuasan klien 30 atau kurang."], "a big loss");
      equal(page.whyLines(week(4, 500000, 60, { unlocked: true }), null)[0], "Kepuasan klien turun 15 karena keputusan tidak dikunci.", "not locked");
      equal(page.whyLines(week(5, 2 * M, 95), null)[0], "Kepuasan klien naik 5 karena profit minggu ini Rp1.000.000 atau lebih. Kepuasan klien tidak bisa di bawah 0 atau di atas 100.", "at the top");
      equal(page.whyLines(week(6, -2 * M, 10), null),
        ["Kepuasan klien turun 10 karena rugi minggu ini lebih dari Rp1.500.000. Kepuasan klien tidak bisa di bawah 0 atau di atas 100.", "Budget minggu depan Rp3.000.000 karena kontrak sudah diputus."], "the contract ends");
      equal(page.whyLines(week(7, 800000, 0, { cut: true }), null),
        ["Kontrak sudah diputus, jadi Kepuasan klien tidak berubah lagi.", "Budget minggu depan Rp3.000.000 karena kontrak sudah diputus."], "after the contract ended");
      equal(page.whyLines(week(8, M, 50), null).length, 1, "after the last week there is no next budget");
      // against the week before
      var a = week(1, 400000, 50, { revenue: 3 * M, hpp: 1200000, cost: 1400000 }), b = week(2, 900000, 55, { revenue: 4 * M, hpp: 1600000, cost: 1500000 });
      equal(page.whyLines(b, a)[2], "Dibanding minggu 1: pendapatan naik Rp1.000.000, HPP naik Rp400.000, biaya pemasaran naik Rp100.000. Jadi profit naik Rp500.000.", "against the week before");
      // Numbers that do not follow the rule (the stand-in data may not): no reason is made up.
      var odd = week(2, 300000, 50); odd.kepuasanAfter = 47; odd.budgetNext = 4500000;
      equal(page.whyLines(odd, null), [], "a made-up reason for numbers that do not follow the rules");
      var own = pagePart(/  function ownResults\(w\) \{[\s\S]*?\n  \}/, "ownResults");
      truthy(/var why = whyLines\(w, byWeek\(w\.week - 1\)\);/.test(own) && /why\.map\(function \(t\) \{ return "<li>" \+ esc\(t\) \+ "<\/li>"; \}\)/.test(own), "Aula Pasar does not show the lines, or shows them unescaped");
    });

    /* Tasks 11 to 13 of PANDUAN.md: the game uses the shared kit of the labs. */
    function pageKit(A) {
      var O = JSON.parse(/\/\*OPTIONS\*\/([\s\S]*?)\/\*END\*\//.exec(PAGE)[1]);
      var src = [pagePart(/  function dots\(x\) \{[\s\S]*?\n  \}/, "dots"), pagePart(/  function rp\(x\) \{[\s\S]*?\n  \}/, "rp"),
                 pagePart(/  function dec\(x, digits\) \{[\s\S]*?\n  \}/, "dec"), pagePart(/  function byId\(list, id\) \{[\s\S]*?\n  \}/, "byId"),
                 pagePart(/  function langkahAgensi\(\) \{[\s\S]*?\n  \}/, "langkahAgensi"), pagePart(/  function aturanAgensi\(\) \{[\s\S]*?\n  \}/, "aturanAgensi"),
                 pagePart(/  var KAMUS = \[[\s\S]*?\n  \];/, "KAMUS"), pagePart(/  function umpanMinggu\(w, prev\) \{[\s\S]*?\n  \}/, "umpanMinggu"),
                 pagePart(/  function tipsMinggu\(w, prev\) \{[\s\S]*?\n  \}/, "tipsMinggu"),
                 pagePart(/  function kepuasanRule\(w\) \{[\s\S]*?\n  \}/, "kepuasanRule"), pagePart(/  function whyLines\(w, prev\) \{[\s\S]*?\n  \}/, "whyLines")].join("\n");
      var box = { OPTIONS: O, A: A || { d3: "off" } };
      require("vm").runInNewContext(src + "\nthis.langkahAgensi = langkahAgensi; this.aturanAgensi = aturanAgensi; this.KAMUS = KAMUS; this.umpanMinggu = umpanMinggu;", box);
      return box;
    }
    var KIT = require("../lab-kit/kit.js");
    test("page: loads the labs' kit by its one line and guards every call to it", function () {
      equal((PAGE.match(/<script src="\.\.\/lab-kit\/kit\.js"><\/script>/g) || []).length, 1, "the one line");
      truthy(PAGE.indexOf('<script src="../lab-kit/kit.js"></script>') < PAGE.indexOf("/* Agensi Pemasaran — the student game."), "the kit is loaded after the game's script");
      PAGE.split("\n").forEach(function (line) {
        if (line.indexOf("LabKit.") >= 0 && !/^\s*(\/\/|\/\*|\*)/.test(line)) truthy(/window\.LabKit/.test(line), "a call of the kit that is not guarded: " + line.trim());
      });
    });
    test("page: Cara bermain's steps and the Kamus, in plain short sentences (PANDUAN.md 4.1)", function () {
      var off = pageKit({ d3: "off" }), on = pageKit({ d3: "on" }), loading = pageKit({ d3: "loading" });
      equal([off.langkahAgensi().length, on.langkahAgensi().length, loading.langkahAgensi().length], [5, 6, 6], "steps without 3D, with it, and while it loads");
      equal(on.langkahAgensi()[0].judul, "Berjalan di kantor", "with 3D on, walking comes first");
      on.langkahAgensi().forEach(function (st) {
        st.teks.split(/(?<=[.?!])\s+/).forEach(function (sentence) { truthy(sentence.split(/\s+/).length <= 15, "too long: " + sentence); });
      });
      var rules = off.aturanAgensi().map(function (r) { return (r.teks || "") + " " + (r.isi || []).join(" "); }).join(" ");
      truthy(rules.indexOf("Profit Rp1.000.000 atau lebih: +10") >= 0 && rules.indexOf("Keputusan tidak dikunci: \u221215") >= 0 && rules.indexOf("Kepuasan klien 80 atau lebih: Rp6.000.000") >= 0, "the rules as the engine has them");
      // Every word of GDD.md section 11 is in the Kamus.
      var gdd = require("fs").readFileSync(require("path").join(__dirname, "GDD.md"), "utf8"), from = gdd.indexOf("## 11. Words on screen"), to = gdd.indexOf("\n## 12", from);
      var need = ["Laporan"];
      gdd.slice(from, to).split("\n").filter(function (l) { return /^\| /.test(l) && !/^\| (On screen|---|Export jawaban)/.test(l); }).forEach(function (l) {
        var first = l.split("|")[1].trim().split(" / ")[0];
        first.split(/,\s*/).forEach(function (t) { need.push(t); });
      });
      var terms = off.KAMUS.map(function (t) { return t.istilah.toLowerCase(); });
      equal(off.KAMUS.length, 25, "terms");
      need.forEach(function (t) { truthy(terms.indexOf(t.toLowerCase()) >= 0, "the Kamus has no " + t); });
      off.KAMUS.forEach(function (t) { truthy(/^[A-Z].*\.$/.test(t.arti) && t.arti.split(/\s+/).length <= 20, "the meaning of " + t.istilah + ": " + t.arti); });
    });
    test("page: the card of a week has the team's own reasons, exactly one tip, and names no option the team did not choose", function () {
      var k = pageKit(), O = JSON.parse(/\/\*OPTIONS\*\/([\s\S]*?)\/\*END\*\//.exec(PAGE)[1]), M = 1000000;
      function wk(n, extra) {
        var w = { week: n, locked: true, profit: 0, revenue: 3 * M, hpp: 1200000, cost: 1400000, roas: 2.1, breakEvenRoas: 1.5, teamsInSegment: 1,
                  segmentName: "Mahasiswa", kepuasanBefore: 50, kepuasanAfter: 55, cut: false, budgetNext: 5 * M, decision: { researchBought: false } };
        for (var f in extra || {}) w[f] = extra[f];
        return w;
      }
      function check(w, prev, tip, okList, what) {
        var u = k.umpanMinggu(w, prev);
        equal(KIT._.periksaUmpan(u), "", what + ": the kit would refuse the card");
        equal(u.tips, tip, what + ": the tip");
        equal(u.butir.map(function (b) { return b.ok; }), okList, what + ": what was right and wrong");
        var all = [u.nilai, u.tips].concat(u.berubah, u.butir.map(function (b) { return b.apa + " " + (b.kenapa || "") + " " + (b.saran || ""); })).join(" ");
        ["offers", "angles", "channels", "research"].forEach(function (list) {
          O[list].forEach(function (o) { truthy(all.indexOf(o.name) < 0, what + ": the card names " + o.name); });
        });
        O.segments.forEach(function (g) { if (g.name !== w.segmentName) truthy(all.indexOf(g.name) < 0, what + ": the card names another segment, " + g.name); });
        return u;
      }
      var good = check(wk(1, { profit: 1200000 }), null, "Ubah satu keputusan saja minggu depan, supaya kamu tahu mana yang berpengaruh.", [true, true, true, true], "a good week");
      equal([good.misi, good.judul, good.nilai], ["minggu-1", "Minggu 1", "Profit Rp1.200.000"], "the card's heading");
      check(wk(2, { locked: false, profit: 0, roas: null, teamsInSegment: 0 }), null, "Kunci keputusan sebelum minggu ditutup.", [false], "an unlocked week");
      check(wk(3, { profit: -300000, roas: 1.2 }), null, "Biaya pemasaranmu belum kembali. Lihat channel dengan konversi paling sedikit di tabelmu.", [true, false, false, true], "ROAS under break-even");
      check(wk(4, { profit: 200000, teamsInSegment: 3 }), null, "Segmenmu ramai minggu ini. Makin ramai, makin mahal.", [true, true, true, false], "a crowded segment");
      check(wk(5, { profit: -100000, roas: 1.6 }), wk(4, { profit: -50000, roas: 1.6 }), "Lab Riset menjual alasan di balik angka ini.", [true, false, true, true], "two losses and no report");
      check(wk(5, { profit: -100000, roas: 1.6, decision: { researchBought: true } }), wk(4, { profit: -50000, roas: 1.6 }), "Ubah satu keputusan saja minggu depan, supaya kamu tahu mana yang berpengaruh.", [true, false, true, true], "two losses, a report bought");
      var own = pagePart(/  function ownResults\(w\) \{[\s\S]*?\n  \}/, "ownResults"), end = pagePart(/  function endPanel\(\) \{[\s\S]*?\n  \}/, "endPanel");
      truthy(/if \(window\.LabKit\) h \+= '<div id="kartu-minggu" data-week="' \+ w\.week \+ '"><\/div>';/.test(own) && /var why = whyLines\(w, byWeek\(w\.week - 1\)\);/.test(own), "Aula Pasar leaves no place for the card, or no plain lines without the kit");
      truthy(/\(window\.LabKit \? '<div id="rapor-akhir"><\/div>' : '<button class="btn" data-act="copy">Copy semua teks<\/button>'\)/.test(end), "the end screen does not show the kit's report, or shows two Copy semua teks");
      truthy((PAGE.match(/u\.sekali = idMinggu\(w\);/g) || []).length === 2 && /function idMinggu\(w\) \{ return A\.state\.kelas\.kode \+ ":" \+ A\.state\.tim\.nama \+ ":" \+ w\.week \+ \(A\.state\.solo \? ":" \+ A\.state\.solo\.ulang : ""\); \}/.test(PAGE), "a week's card would be counted again each time the page is drawn");
    });

    test("page: the student game never loads the engine or the hidden numbers", function () {
      // Changed on purpose (PANDUAN.md, P10): one same-site script, the shared kit of the labs, and nothing else.
      equal((PAGE.match(/<script[^>]+src="[^"]*"/g) || []).map(function (t) { return /src="([^"]*)"/.exec(t)[1]; }), ["../lab-kit/tema.js", "../lab-kit/kit.js", "../progres/progres.js"],
            "the only scripts index.html loads through a script tag are the shared look, the labs' shared kit and Progres Lab");
      truthy(!/engine|DATA|kepuasan/i.test(require("fs").readFileSync(require("path").join(__dirname, "..", "lab-kit", "kit.js"), "utf8")), "the kit names the engine or its numbers");
      // The class server's address (SERVER_URL, an Apps Script web app) is talked to, not loaded as a file.
      var urls = (PAGE.match(/https?:\/\/[^"'\s)<]+/g) || []).filter(function (u) { return !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(u); });
      equal(urls.sort(), ["https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js",
                          "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"],
            "Three.js and its GLTF loader are the only outside files the page may load");
      equal((PAGE.match(/_SRI = "sha384-[A-Za-z0-9+\/=]{64}"/g) || []).length, 2, "both must be loaded with an integrity check");
      truthy(require("fs").statSync(require("path").join(__dirname, "index.html")).size < 300 * 1024, "index.html must stay under 300 KB");
      truthy(!/<img|[\s:,]url\(|\.(png|jpe?g|gif|webp)\b/.test(PAGE), "index.html itself must not use image files");
    });

    /* Main sendiri (GDD 13): solo.js plays the class rules on the student's device. */
    var Solo = require("./solo.js");
    function soloWeek(g, d) {
      ["offer", "angle", "segment", "spend"].forEach(function (f) { Solo.ask(g, "save", { field: f, value: d[f] }); });
      if (!Solo.ask(g, "state").keputusan.researchBought) Solo.ask(g, "save", { field: "research", value: "lewati" });
      Solo.ask(g, "lock", { on: true });
      Solo.close(g);
    }
    var PLAN = { offer: "tanpa", angle: "rasa", segment: "pekerja", spend: { sosial: 1000000, search: 500000, influencer: 500000 } };
    test("solo: a whole game against each level, every rival within its budget and with choices the rules accept", function () {
      Solo.LEVELS.forEach(function (L) {
        [1, 22, 333].forEach(function (seed) {
          var g = Solo.start({ nama: "Ayu", tim: "Agensi Pagi", level: L.id, seed: seed });
          for (var w = 1; w <= 8; w++) {
            var cash = {}; g.tabs.Tim.forEach(function (t) { cash[t.tim] = t.cash; });
            soloWeek(g, PLAN);
            g.tabs.Keputusan.filter(function (r) { return r.minggu === w && r.tim !== "Agensi Pagi"; }).forEach(function (r) {
              var c = Engine.checkDecisions({ offer: r.offer, angle: r.angle, segment: r.segment, research: r.research, spend: { sosial: r.sosial, search: r.search, influencer: r.influencer } }, cash[r.tim]);
              truthy(c.ok, L.id + ", " + r.tim + ", week " + w + ": " + JSON.stringify(c.errors));
            });
            equal(g.tabs.Hasil.filter(function (h) { return h.minggu === w; }).length, 6, "six results in week " + w);
            if (w < 8) Solo.next(g);
          }
          var R = Solo.ask(g, "results");
          equal([R.weeks.length, Solo.status(g)], [8, "selesai"], "eight weeks"); truthy(R.end && R.end.rank >= 1 && R.end.rank <= 6, "an end result");
          truthy(JSON.stringify(g).length < 200000, "the saved game is too big for the device: " + JSON.stringify(g).length);
        });
      });
    });
    test("solo: the rivals do not see the student's choices of the open week, and a week played again keeps theirs", function () {
      function rivals(g, w) { return g.tabs.Keputusan.filter(function (r) { return r.minggu === w && r.tim !== g.tim; }); }
      var other = { offer: "diskon25", angle: "harga", segment: "mahasiswa", spend: { sosial: 3000000, search: 0, influencer: 0 } };
      var a = Solo.start({ nama: "A", tim: "X", level: "ketat", seed: 5 }), b = Solo.start({ nama: "A", tim: "X", level: "ketat", seed: 5 });
      soloWeek(a, PLAN); soloWeek(b, other);
      equal(rivals(a, 1), rivals(b, 1), "week 1");
      var before = JSON.stringify(rivals(a, 1)), cash = a.tabs.Tim.map(function (t) { return t.cash; });
      Solo.redo(a);
      equal([Solo.status(a), a.ulang, Solo.ask(a, "state").keputusan.locked, Solo.ask(a, "state").keputusan.offer], ["buka", 1, false, "tanpa"], "open again, with the student's choices kept");
      soloWeek(a, PLAN);
      equal([JSON.stringify(rivals(a, 1)), a.tabs.Tim.map(function (t) { return t.cash; })], [before, cash], "the same choices give the same week");
      Solo.redo(a); soloWeek(a, other);
      equal(a.tabs.Hasil, b.tabs.Hasil.map(function (h) { h.kelas = a.kode; return h; }), "the other choices give the week of the other game");
      Solo.redo(a); soloWeek(a, PLAN);
      truthy(!Solo.canRedo(a), "three times at most");
      var refused = false; try { Solo.redo(a); } catch (e) { refused = e.refused === true; } truthy(refused, "a fourth time is refused");
    });
    test("solo: names", function () {
      var g = Solo.start({ nama: "A", tim: "agensi robusta", level: "santai", seed: 9 });
      equal(g.tabs.Tim.length, 6, "a student may take a rival's name");
      ["nama", "tim"].forEach(function (k) { var o = { nama: "A", tim: "B", level: "santai", seed: 1 }, no = false; o[k] = " "; try { Solo.start(o); } catch (e) { no = e.refused === true; } truthy(no, "an empty " + k); });
    });
    test("page: Main sendiri fetches the rules only when it is played, and shows the levels of solo.js", function () {
      equal(JSON.parse(/\/\*LEVELS\*\/([\s\S]*?)\/\*END-LEVELS\*\//.exec(PAGE)[1]), Solo.LEVELS.map(function (l) { return { id: l.id, name: l.name, note: l.note }; }), "levels");
      equal((PAGE.match(/"(engine|server|solo)\.js"/g) || []).length, 3, "the three files are named once, in loadSolo");
      equal((PAGE.match(/loadSolo\(\)/g) || []).length, 3, "loadSolo is called by SoloStore only (and defined once)");
      truthy(PAGE.indexOf('"solo.js"') > PAGE.indexOf("function loadSolo()") && PAGE.indexOf("loadSolo()") < PAGE.indexOf("/* ---- The 3D office (PLAN"), "where they are");
      truthy(/Pilihan lawan tetap sama/.test(PAGE) && /setelah " \+ \(solo\(\) \? "kamu" : "dosen"\)/.test(PAGE), "the words for playing alone");
    });

    test("page: the 3D office loads exactly the model files in assets/", function () {
      var fs = require("fs"), path = require("path"), dir = path.join(__dirname, "assets");
      var m = /\/\*ASSETS\*\/([\s\S]*?)\/\*END-ASSETS\*\//.exec(PAGE);
      truthy(m, "index.html must hold an ASSETS list");
      var listed = JSON.parse(m[1]).slice().sort();

      // Everything in assets/, folder by folder. A model's name is its path without ".glb".
      var models = [], others = [], bytes = 0;
      (function walk(sub) {
        fs.readdirSync(path.join(dir, sub)).forEach(function (f) {
          if (f === ".DS_Store") return;
          var rel = sub ? sub + "/" + f : f, full = path.join(dir, rel);
          if (fs.statSync(full).isDirectory()) { walk(rel); return; }
          bytes += fs.statSync(full).size;
          if (/\.glb$/.test(f)) models.push(rel.replace(/\.glb$/, "")); else others.push(rel);
        });
      })("");
      equal(models.sort(), listed, "assets/ holds the listed models and nothing else");

      var sounds = JSON.parse(/\/\*SOUNDS\*\/([\s\S]*?)\/\*END-SOUNDS\*\//.exec(PAGE)[1]);
      equal(others.sort(), ["Textures/colormap.png", "city/Textures/colormap.png", "food/Textures/colormap.png", "semua.txt"]
            .concat(sounds.map(function (n) { return "sounds/" + n + ".wav"; })).sort(),
            "besides models: one texture per kit, the pack with all models (kantor/tools/pack.js), and the sounds the page plays");

      // Every model a room, the corridor, the outside or a person uses must be in the list.
      var used = {};
      var re = /\["([A-Za-z][A-Za-z0-9\/-]*)",\s*-?[\d.]+,\s*-?[\d.]+/g, hit;
      while ((hit = re.exec(PAGE))) used[hit[1]] = true;
      var walker = /WALKER = \{ name: "([a-z-]+)"/.exec(PAGE);
      if (walker) used[walker[1]] = true;
      ["wall", "wallWindow", "character-female-a"].forEach(function (n) { used[n] = true; });
      delete used.camera;                      // made from boxes in the page
      Object.keys(PICTURES_IN_PAGE(PAGE)).forEach(function (n) { delete used[n]; });
      equal(Object.keys(used).sort(), listed, "models used by the office");

      truthy(bytes < 2.5 * 1024 * 1024, "assets/ must stay under 2,5 MB, is " + Math.round(bytes / 1024) + " KB");
    });
  }

  /* ---- The Apps Script bundle (apps-script/Bundle.gs) ---------------------- */

  if (inNode) {
    // A pretend Google Sheet and the few Apps Script services Code.gs uses.
    var pretendGoogle = function () {
      var sheets = {}, props = {};
      function sheet() {
        return { vals: [[]],
          getDataRange: function () { var s = this; return { getValues: function () { return s.vals.map(function (r) { return r.slice(); }); } }; },
          getLastRow: function () { return this.vals.length; },
          getRange: function (r) {
            var s = this;
            return { setValues: function (v) { for (var i = 0; i < v.length; i++) s.vals[r - 1 + i] = v[i].slice(); return this; },
                     setFontWeight: function () { return this; },
                     clearContent: function () { s.vals.length = r - 1; return this; } };
          },
          setFrozenRows: function () {} };
      }
      return { sheets: sheets, props: props, context: {
        console: { error: function () {} }, Logger: { log: function () {} },
        SpreadsheetApp: { flush: function () {}, getActiveSpreadsheet: function () {
          return { getSheetByName: function (n) { return sheets[n] || null; }, insertSheet: function (n) { sheets[n] = sheet(); return sheets[n]; } };
        } },
        PropertiesService: { getScriptProperties: function () {
          return { getProperty: function (k) { return props[k] || null; }, setProperty: function (k, v) { props[k] = v; } };
        } },
        Utilities: { getUuid: function () { return "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"; } },
        LockService: { getScriptLock: function () { return { waitLock: function () {}, releaseLock: function () {} }; } },
        ContentService: { MimeType: { JSON: "json" }, createTextOutput: function (text) { return { text: text, setMimeType: function () { return this; } }; } }
      } };
    };

    test("apps script: Bundle.gs is up to date", function () {
      var fs = require("fs"), path = require("path");
      var built = require("./apps-script/build.js").bundle();
      var onDisk = fs.readFileSync(path.join(__dirname, "apps-script", "Bundle.gs"), "utf8");
      truthy(built === onDisk, "apps-script/Bundle.gs is out of date: run `node apps-script/build.js`");
    });

    test("apps script: the bundle sets up a pretend Sheet and plays a week on it", function () {
      var vm = require("vm"), fs = require("fs"), path = require("path");
      var g = pretendGoogle();
      vm.createContext(g.context);
      vm.runInContext(fs.readFileSync(path.join(__dirname, "apps-script", "Bundle.gs"), "utf8"), g.context, { filename: "Bundle.gs" });
      function post(action, params) {
        return JSON.parse(g.context.doPost({ postData: { contents: JSON.stringify({ action: action, params: params }) } }).text);
      }

      g.context.setup();
      equal(Object.keys(g.sheets), ["Kelas", "Tim", "Keputusan", "Hasil", "Riset"], "the five tabs");
      equal(g.sheets.Tim.vals[0], Server.TABS.Tim, "header row of Tim");
      var kd = g.props.KODE_DOSEN;
      truthy(kd && kd.length >= 8, "setup() makes a kode dosen");

      equal(post("createClass", { kodeDosen: "salah", kode: "UJI1", teams: ["A", "B", "C", "D"] }),
            { ok: false, refused: true, error: "Kode dosen salah." }, "a wrong kode dosen");
      truthy(post("createClass", { kodeDosen: kd, kode: "UJI1", teams: ["A", "B", "C", "D"], cards: SCRIPT_CARDS }).ok, "create a class");
      ["A", "B", "C", "D"].forEach(function (name) {
        var d = scripted(name, 1), me = { kode: "UJI1", tim: name, nama: "Anggota " + name };
        function call(action, extra) {
          var p = { kode: me.kode, tim: me.tim, nama: me.nama };
          Object.keys(extra || {}).forEach(function (k) { p[k] = extra[k]; });
          var out = post(action, p);
          truthy(out.ok, action + " for team " + name + ": " + out.error);
          return out.data;
        }
        call("join");
        call("save", { field: "offer", value: d.offer });
        call("save", { field: "angle", value: d.angle });
        call("save", { field: "segment", value: d.segment });
        call("save", { field: "spend", value: d.spend });
        call("save", { field: "research", value: "lewati" });
        call("lock", { on: true });
      });
      equal(post("closeWeek", { kodeDosen: kd, kode: "UJI1" }).data.kelas.status, "tutup", "close the week");

      // The Sheet now holds what the engine worked out, read back through the web app.
      var a = post("sync", { kode: "UJI1", tim: "A", nama: "Anggota A" }).data;
      equal([a.results.weeks[0].profit, a.results.weeks[0].conversions, a.state.tim.kepuasan], SCRIPT_EXPECTED[0].A.slice(0, 2).concat([SCRIPT_EXPECTED[0].A[3]]),
            "team A's week 1, as in the scripted game");
      equal([g.sheets.Kelas.vals.length - 1, g.sheets.Tim.vals.length - 1, g.sheets.Keputusan.vals.length - 1, g.sheets.Hasil.vals.length - 1], [1, 4, 4, 4], "rows in the Sheet");
      equal(JSON.parse(g.context.doPost({ postData: { contents: "{" } }).text).error, "Permintaan tidak bisa dibaca.", "a request that cannot be read");
    });
  }

  /* ---- Report ---------------------------------------------------------- */

  var failed = results.filter(function (r) { return !r.ok; }).length;
  var summary = (results.length - failed) + " passed, " + failed + " failed";

  if (inNode) {
    results.forEach(function (r) {
      console.log((r.ok ? "ok    " : "FAIL  ") + r.name + (r.ok ? "" : "\n      " + r.reason));
    });
    console.log("\n" + summary);
    process.exitCode = failed ? 1 : 0;
  } else {
    window.TEST_RESULTS = { results: results, failed: failed, summary: summary };
  }
})();
