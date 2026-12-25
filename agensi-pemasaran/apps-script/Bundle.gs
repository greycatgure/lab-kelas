/* Agensi Pemasaran — everything the Google Apps Script project needs, in one file.
   Written by `node apps-script/build.js`. Do not edit here: change engine.js,
   server.js or apps-script/Code.gs and build again.

   Set-up: see README.md. In short: paste this file into the Apps Script project
   of your Google Sheet, run setup(), then deploy as a web app. */

/* ======================================================================
   1 of 3 — engine.js: the rules of the game
   ====================================================================== */

/* Agensi Pemasaran — rules engine. The rules are in GDD.md, sections 4–8.

   Plain JavaScript with no page code and no network code, so this one file
   runs unchanged in three places:
     - Node            node tests.js, node balance.js
     - a browser page  <script src="engine.js"></script>, then use Engine
     - Apps Script     pasted in as it is, then use Engine

   It holds the hidden numbers, so in class play it is never loaded on a
   student's phone. Main sendiri (solo.js) loads it when a student plays alone. */
var Engine = (function () {
  "use strict";

  /* Every number and on-screen name of the game. `name` and `story` are shown
     to students and must match the GDD exactly. */
  var DATA = {
    weeks: 8,
    step: 250000,   // budget iklan moves in steps of this many rupiah
    hpp: 0.35,      // cost of goods, share of the normal order value

    // GDD 5.1
    segments: [
      { id: "mahasiswa", name: "Mahasiswa", aov: 25000, cvr: 0.06 },
      { id: "pekerja", name: "Pekerja kantoran", aov: 45000, cvr: 0.072 },
      { id: "keluarga", name: "Keluarga & komunitas", aov: 80000, cvr: 0.054 }
    ],
    // k: saturation per team, in rupiah
    channels: [
      { id: "sosial", name: "Media sosial", note: "iklan Instagram dan TikTok", ctr: 0.02, cvrMult: 1.0, k: 1000000 },
      { id: "search", name: "Search", note: "iklan Google", ctr: 0.07, cvrMult: 1.3, k: 400000 },
      { id: "influencer", name: "Influencer lokal", note: "", ctr: 0.035, cvrMult: 1.2, k: 600000 }
    ],
    // People who can be reached in one week, per team
    pool: {
      mahasiswa: { sosial: 80000, search: 2000, influencer: 30000 },
      pekerja: { sosial: 40000, search: 5000, influencer: 12000 },
      keluarga: { sosial: 30000, search: 3000, influencer: 12000 }
    },
    angles: [
      { id: "harga", name: "Harga hemat" },
      { id: "rasa", name: "Rasa & kualitas" },
      { id: "suasana", name: "Suasana & tempat" }
    ],
    // Multiplies CTR. 1.2 cocok, 1.0 biasa, 0.7 kurang cocok
    fit: {
      mahasiswa: { harga: 1.2, rasa: 0.7, suasana: 1.0 },
      pekerja: { harga: 1.0, rasa: 1.2, suasana: 0.7 },
      keluarga: { harga: 0.7, rasa: 1.0, suasana: 1.2 }
    },
    // Multiplies CTR: 1st, 2nd, 3rd-and-later week in a row of one sudut pesan
    bosan: [1.0, 0.9, 0.8],

    // GDD 4, decision 1. price: share of the normal price paid;
    // size: one order counted in normal orders
    offers: [
      { id: "tanpa", name: "Tanpa promo", cvrMult: { mahasiswa: 1.0, pekerja: 1.0, keluarga: 1.0 }, price: 1.00, size: 1.0, discount: false },
      { id: "diskon10", name: "Diskon 10%", cvrMult: { mahasiswa: 1.3, pekerja: 1.2, keluarga: 1.2 }, price: 0.90, size: 1.0, discount: true },
      { id: "diskon25", name: "Diskon 25%", cvrMult: { mahasiswa: 1.7, pekerja: 1.5, keluarga: 1.5 }, price: 0.75, size: 1.0, discount: true },
      { id: "paket", name: "Paket berdua", cvrMult: { mahasiswa: 0.6, pekerja: 0.7, keluarga: 0.9 }, price: 0.90, size: 1.6, discount: false }
    ],

    // GDD 4, decision 2
    research: [
      { id: "pelanggan", name: "Riset pelanggan", cost: 300000 },
      { id: "pesaing", name: "Intip pesaing", cost: 300000 },
      { id: "kabar", name: "Kabar pasar", cost: 200000 },
      { id: "peta", name: "Peta channel", cost: 300000 },
      { id: "lewati", name: "Lewati", cost: 0 }
    ],

    // GDD 7. `week` is set for the two cards with a fixed week.
    // `story` and `hint` are shown to students; `hint` says in plain words
    // what the card does.
    // Effects, each for one week:
    //   poolMult        multiplies the pool, per channel
    //   cvrMult         multiplies CVR, per segment
    //   ctrMult         multiplies CTR, per channel
    //   hpp             replaces DATA.hpp
    //   outsideSpend    rupiah per team added to every pool of that channel
    //   spendMult       every rupiah of budget iklan counts as this much
    //   discountCvrMult multiplies CVR for offers with discount: true
    cards: [
      { id: 1, name: "Gerai baru dibuka", week: 1,
        story: "Kopi Senja baru buka. Orang penasaran.",
        hint: "Semua channel bisa menjangkau 20% lebih banyak orang.",
        effect: { poolMult: { sosial: 1.2, search: 1.2, influencer: 1.2 } } },
      { id: 2, name: "Musim ujian kampus",
        story: "Mahasiswa begadang dan butuh kopi.",
        hint: "Mahasiswa lebih mudah membeli minggu ini.",
        effect: { cvrMult: { mahasiswa: 1.3 } } },
      { id: 3, name: "Tanggal gajian",
        story: "Gaji baru masuk.",
        hint: "Pekerja kantoran dan Keluarga & komunitas lebih mudah membeli minggu ini.",
        effect: { cvrMult: { pekerja: 1.2, keluarga: 1.2 } } },
      { id: 4, name: "Harga biji kopi naik",
        story: "Pemasok menaikkan harga.",
        hint: "HPP naik dari 35% menjadi 45% dari harga normal.",
        effect: { hpp: 0.45 } },
      { id: 5, name: "Kopi Fajar buka di sebelah",
        story: "Pesaing baru memasang iklan besar-besaran.",
        hint: "Media sosial lebih ramai. Reach iklanmu di Media sosial turun.",
        effect: { outsideSpend: { sosial: 1000000 } } },
      { id: 6, name: "Algoritma berubah",
        story: "Media sosial mengubah cara menampilkan iklan.",
        hint: "CTR di Media sosial turun: iklan di sana lebih jarang diklik.",
        effect: { ctrMult: { sosial: 0.7 } } },
      { id: 7, name: "Video viral",
        story: "Video tentang Kopi Senja ramai dibagikan.",
        hint: "Influencer lokal bisa menjangkau 50% lebih banyak orang.",
        effect: { poolMult: { influencer: 1.5 } } },
      { id: 8, name: "Promo tanggal kembar", week: 8,
        story: "Semua merek beriklan di hari yang sama.",
        hint: "Iklan lebih mahal: setiap Rp1.000 hanya bekerja seperti Rp800. Diskon 10% dan Diskon 25% lebih laku.",
        effect: { spendMult: 0.8, discountCvrMult: 1.3 } }
    ],

    // GDD 8
    budget: {
      normal: 5000000,
      happy: 6000000, happyFrom: 80,       // Kepuasan klien 80 or more
      unhappy: 4000000, unhappyUpTo: 30,   // Kepuasan klien 30 or less
      percobaan: 3000000                   // after kontrak diputus
    },
    // The client reacts to how much was won or lost, not only to whether.
    kepuasan: {
      start: 50, min: 0, max: 100,
      bigProfit: 1000000, bigProfitStep: 10,     // profit of Rp1.000.000 or more
      profitStep: 5,                             // any other profit above Rp0
      nothingSpent: -5,                          // profit exactly Rp0
      smallLoss: 500000, smallLossStep: -5,      // a loss up to Rp500.000
      mediumLoss: 1500000, mediumLossStep: -10,  // a loss up to Rp1.500.000
      bigLossStep: -15,                          // a bigger loss
      notLocked: -15,
      extendFrom: 50                             // kontrak diperpanjang needs this or more
    },
    // End of the game, worst to best
    results: [
      { id: "diputus", name: "Kontrak diputus" },
      { id: "tidak_diperpanjang", name: "Kontrak tidak diperpanjang" },
      { id: "diperpanjang", name: "Kontrak diperpanjang" },
      { id: "tahunan", name: "Kontrak tahunan Kopi Senja" }
    ]
  };

  function deepFreeze(o) {
    Object.keys(o).forEach(function (k) {
      if (o[k] && typeof o[k] === "object") deepFreeze(o[k]);
    });
    return Object.freeze(o);
  }
  deepFreeze(DATA);

  var NO_EFFECT = Object.freeze({});
  var CHANNEL_IDS = DATA.channels.map(function (c) { return c.id; });

  /* ---- Small helpers --------------------------------------------------- */

  function round(x) {
    return Math.floor(x + 0.5);
  }

  function find(list, id, what) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    throw new Error("Unknown " + what + ": " + id);
  }

  function has(list, id) {
    return list.some(function (x) { return x.id === id; });
  }

  // The effect of a card id; an empty effect for "no card" (null, undefined, 0).
  function effectOf(card) {
    if (card === null || card === undefined || card === 0) return NO_EFFECT;
    return find(DATA.cards, card, "card").effect;
  }

  function mult(table, key) {
    return table && table[key] !== undefined ? table[key] : 1;
  }

  // What a rupiah of budget iklan counts as in the pool this week.
  function countedSpend(spend, card) {
    var m = effectOf(card).spendMult;
    return m === undefined ? spend : spend * m;
  }

  // Rupiah an outside buyer adds to one pool of this channel this week.
  function outsideSpend(channel, n, card) {
    var o = effectOf(card).outsideSpend;
    return o && o[channel] !== undefined ? o[channel] * n : 0;
  }

  /* ---- GDD 5.2: one team, one channel ---------------------------------- */

  /* o.spend   this team's counted spend on the channel
     o.total   counted spend of everyone in the same pool, this team and any
               outside buyer included (default: this team alone)
     o.n       number of teams in the class
     o.ctrMult fit × bosan (default 1)
     o.offer   offer id (default "tanpa")
     o.card    card id, or nothing */
  function channelResult(o) {
    var spend = o.spend || 0;
    if (!(spend > 0)) return { reach: 0, clicks: 0, conversions: 0 };

    var seg = find(DATA.segments, o.segment, "segment");
    var ch = find(DATA.channels, o.channel, "channel");
    var offer = find(DATA.offers, o.offer || "tanpa", "offer");
    var effect = effectOf(o.card);
    var total = o.total === undefined ? spend : o.total;

    var pool = DATA.pool[seg.id][ch.id] * o.n * mult(effect.poolMult, ch.id);
    var reach = round(pool * (1 - Math.exp(-total / (ch.k * o.n))) * spend / total);

    var ctr = ch.ctr * (o.ctrMult === undefined ? 1 : o.ctrMult) * mult(effect.ctrMult, ch.id);
    var clicks = round(reach * ctr);

    var cvr = seg.cvr * ch.cvrMult * offer.cvrMult[seg.id] * mult(effect.cvrMult, seg.id);
    if (offer.discount && effect.discountCvrMult !== undefined) cvr *= effect.discountCvrMult;
    var conversions = round(clicks * cvr);

    return { reach: reach, clicks: clicks, conversions: conversions };
  }

  /* ---- GDD 5.2: one team's week ---------------------------------------- */

  /* o.spend        { sosial, search, influencer } in rupiah, as the team set it
     o.totals       counted spend of everyone in each pool of the team's
                    segment, the team included (default: the team alone)
     o.researchCost rupiah (default 0)
     CAC and ROAS are null when they cannot be worked out. */
  function teamResult(o) {
    var seg = find(DATA.segments, o.segment, "segment");
    var offer = find(DATA.offers, o.offer || "tanpa", "offer");
    var effect = effectOf(o.card);
    var spend = o.spend || {};
    var channels = {}, reach = 0, clicks = 0, conversions = 0, adSpend = 0;

    CHANNEL_IDS.forEach(function (id) {
      var raw = spend[id] || 0;
      var counted = countedSpend(raw, o.card);
      var r = channelResult({
        segment: seg.id, channel: id, spend: counted,
        total: o.totals && o.totals[id] !== undefined ? o.totals[id] : counted,
        n: o.n, ctrMult: o.ctrMult, offer: offer.id, card: o.card
      });
      channels[id] = r;
      reach += r.reach;
      clicks += r.clicks;
      conversions += r.conversions;
      adSpend += raw;
    });

    var hppRate = effect.hpp === undefined ? DATA.hpp : effect.hpp;
    var revenue = round(conversions * seg.aov * offer.price * offer.size);
    var hpp = round(conversions * seg.aov * hppRate * offer.size);
    var cost = adSpend + (o.researchCost || 0);

    return {
      channels: channels,
      reach: reach, clicks: clicks, conversions: conversions,
      revenue: revenue, hpp: hpp, adSpend: adSpend, cost: cost,
      profit: revenue - hpp - cost,
      cac: conversions > 0 ? cost / conversions : null,
      roas: cost > 0 ? revenue / cost : null
    };
  }

  /* ---- GDD 5.1: fit and bosan ------------------------------------------ */

  // history: the team's sudut pesan of earlier weeks, oldest first. A week
  // without ads is null and breaks the run.
  function angleStreak(history, angle) {
    var streak = 1;
    for (var i = (history || []).length - 1; i >= 0 && history[i] === angle; i--) streak++;
    return streak;
  }

  function ctrMultiplier(segment, angle, history) {
    find(DATA.segments, segment, "segment");
    find(DATA.angles, angle, "sudut pesan");
    var streak = angleStreak(history, angle);
    return DATA.fit[segment][angle] * DATA.bosan[Math.min(streak, DATA.bosan.length) - 1];
  }

  /* ---- GDD 6: all teams in one market ---------------------------------- */

  function researchCost(decision) {
    return decision && decision.research ? find(DATA.research, decision.research, "riset").cost : 0;
  }

  function ranAds(team) {
    return !!(team.decision && team.decision.locked === true);
  }

  /* o.teams  [{ id, decision, history }], decision being
              { segment, angle, offer, research, spend: {…}, locked }
     o.card   card id, or nothing
     o.n      number of teams in the class (default: o.teams.length)
     Returns one result per team, in the same order. A team that did not lock
     runs no ads; research it already bought is still paid for. */
  function resolveWeek(o) {
    var teams = o.teams;
    var n = o.n || teams.length;

    var totals = {};
    DATA.segments.forEach(function (seg) {
      totals[seg.id] = {};
      CHANNEL_IDS.forEach(function (ch) { totals[seg.id][ch] = outsideSpend(ch, n, o.card); });
    });
    teams.forEach(function (t) {
      if (!ranAds(t)) return;
      var d = t.decision;
      find(DATA.segments, d.segment, "segment");
      CHANNEL_IDS.forEach(function (ch) {
        totals[d.segment][ch] += countedSpend((d.spend && d.spend[ch]) || 0, o.card);
      });
    });

    return teams.map(function (t) {
      var d = t.decision || {};
      var locked = ranAds(t);
      var r;
      if (locked) {
        r = teamResult({
          segment: d.segment, offer: d.offer, spend: d.spend,
          ctrMult: ctrMultiplier(d.segment, d.angle, t.history),
          totals: totals[d.segment], n: n, card: o.card,
          researchCost: researchCost(d)
        });
      } else {
        var cost = researchCost(d);
        var zero = {};
        CHANNEL_IDS.forEach(function (ch) { zero[ch] = { reach: 0, clicks: 0, conversions: 0 }; });
        r = { channels: zero, reach: 0, clicks: 0, conversions: 0, revenue: 0, hpp: 0,
              adSpend: 0, cost: cost, profit: -cost, cac: null, roas: null };
      }
      r.id = t.id;
      r.locked = locked;
      r.segment = locked ? d.segment : null;
      r.angle = locked ? d.angle : null;
      return r;
    });
  }

  /* ---- GDD 8: budget and Kepuasan klien -------------------------------- */

  function budgetFor(kepuasan, cut) {
    if (cut) return DATA.budget.percobaan;
    if (kepuasan >= DATA.budget.happyFrom) return DATA.budget.happy;
    if (kepuasan <= DATA.budget.unhappyUpTo) return DATA.budget.unhappy;
    return DATA.budget.normal;
  }

  function kepuasanStep(result) {
    var k = DATA.kepuasan;
    if (!result.locked) return k.notLocked;
    if (result.profit >= k.bigProfit) return k.bigProfitStep;
    if (result.profit > 0) return k.profitStep;
    if (result.profit === 0) return k.nothingSpent;
    if (result.profit >= -k.smallLoss) return k.smallLossStep;
    if (result.profit >= -k.mediumLoss) return k.mediumLossStep;
    return k.bigLossStep;
  }

  /* team    { cash, kepuasan, cut } before the week's results
     result  that team's result from resolveWeek
     week    the week just played, 1–8
     Returns the team's state at the start of the next week. */
  function afterWeek(team, result, week) {
    var k = DATA.kepuasan;
    var cut = !!team.cut;
    var step = cut ? 0 : kepuasanStep(result);
    var kepuasan = cut ? team.kepuasan : Math.max(k.min, Math.min(k.max, team.kepuasan + step));
    if (kepuasan <= k.min) cut = true;
    var budgetNext = week >= DATA.weeks ? 0 : budgetFor(kepuasan, cut);

    return {
      cash: team.cash - result.cost + budgetNext,
      kepuasan: kepuasan,
      cut: cut,
      kepuasanStep: step,
      budgetNext: budgetNext
    };
  }

  /* ---- GDD 4: checking a team's decisions ------------------------------ */

  var FIELDS = [
    { key: "offer", list: "offers", label: "Penawaran" },
    { key: "research", list: "research", label: "Riset" },
    { key: "angle", list: "angles", label: "Sudut pesan" },
    { key: "segment", list: "segments", label: "Segmen sasaran" }
  ];

  /* Can this set of decisions be locked? `cash` is the team's money in hand.
     Returns { ok, errors: [{ code, field, message }] }. The messages are shown
     to students. */
  function checkDecisions(decision, cash) {
    var d = decision || {};
    var errors = [];
    function add(code, field, message) {
      errors.push({ code: code, field: field, message: message });
    }

    FIELDS.forEach(function (f) {
      var v = d[f.key];
      if (v === undefined || v === null || v === "") {
        add("missing", f.key, f.label + " belum dipilih.");
      } else if (!has(DATA[f.list], v)) {
        add("unknown", f.key, "Pilihan " + f.label + " tidak dikenal.");
      }
    });

    var total = 0;
    if (!d.spend || typeof d.spend !== "object") {
      add("missing", "spend", "Budget iklan belum diisi.");
    } else {
      var badChannel = Object.keys(d.spend).some(function (ch) { return CHANNEL_IDS.indexOf(ch) < 0; });
      var badAmount = false, badStep = false;
      CHANNEL_IDS.forEach(function (ch) {
        var v = d.spend[ch] === undefined ? 0 : d.spend[ch];
        if (typeof v !== "number" || !isFinite(v) || v < 0) { badAmount = true; return; }
        if (v % DATA.step !== 0) badStep = true;
        total += v;
      });
      if (badChannel) add("unknown", "spend", "Channel iklan tidak dikenal.");
      if (badAmount) add("amount", "spend", "Budget iklan harus berupa angka, paling kecil Rp0.");
      else if (badStep) add("step", "spend", "Budget iklan harus kelipatan Rp250.000.");
    }

    var research = d.research && has(DATA.research, d.research) ? find(DATA.research, d.research, "riset").cost : 0;
    if (total + research > cash) {
      add("over_budget", "spend", "Budget tidak cukup untuk iklan dan riset ini.");
    }

    return { ok: errors.length === 0, errors: errors };
  }

  /* ---- GDD 4: research reports ----------------------------------------- */

  function fitWord(value) {
    return value > 1 ? "cocok" : value < 1 ? "kurang cocok" : "biasa";
  }

  /* o.type      research id
     o.segment   for "pelanggan" and "peta": the segment the team picked
     o.n         number of teams in the class
     o.week      the week the report is bought in
     o.cards     card id per week, from newGame()
     o.lastWeek  { card, teams: [{ id, name, decision }] } of the week before,
                 or nothing in week 1
     Returns plain data for the page to show. */
  function buildReport(o) {
    var type = find(DATA.research, o.type, "riset");
    var report = { type: type.id, name: type.name, week: o.week };
    var last = o.lastWeek && o.lastWeek.teams ? o.lastWeek : null;

    if (type.id === "pelanggan") {
      var seg = find(DATA.segments, o.segment, "segment");
      report.segment = seg.id;
      report.segmentName = seg.name;
      report.angles = DATA.angles.map(function (a) {
        return { id: a.id, name: a.name, fit: fitWord(DATA.fit[seg.id][a.id]) };
      });
      // How many more or fewer orders each penawaran brings, against Tanpa promo.
      report.offers = DATA.offers.map(function (f) {
        return { id: f.id, name: f.name, ordersPercent: round((f.cvrMult[seg.id] - 1) * 100) };
      });
      report.favouriteOffer = report.offers.slice().sort(function (a, b) {
        return b.ordersPercent - a.ordersPercent;
      })[0].id;
    }

    if (type.id === "pesaing") {
      report.teams = last ? last.teams.map(function (t) {
        var ran = ranAds(t);
        var spend = {};
        CHANNEL_IDS.forEach(function (ch) {
          spend[ch] = ran ? ((t.decision.spend && t.decision.spend[ch]) || 0) : 0;
        });
        return {
          id: t.id, name: t.name, ranAds: ran,
          segment: ran ? t.decision.segment : null,
          segmentName: ran ? find(DATA.segments, t.decision.segment, "segment").name : null,
          spend: spend
        };
      }) : null;
    }

    if (type.id === "kabar") {
      var next = o.cards && o.week < DATA.weeks ? o.cards[o.week] : null;
      var card = next ? find(DATA.cards, next, "card") : null;
      report.nextWeek = card ? o.week + 1 : null;
      report.card = card ? { id: card.id, name: card.name, story: card.story } : null;
    }

    if (type.id === "peta") {
      var s = find(DATA.segments, o.segment, "segment");
      report.segment = s.id;
      report.segmentName = s.name;
      report.channels = DATA.channels.map(function (ch) {
        var filled = null;
        if (last) {
          var total = outsideSpend(ch.id, o.n, last.card);
          last.teams.forEach(function (t) {
            if (ranAds(t) && t.decision.segment === s.id) {
              total += countedSpend((t.decision.spend && t.decision.spend[ch.id]) || 0, last.card);
            }
          });
          filled = round((1 - Math.exp(-total / (ch.k * o.n))) * 100);
        }
        return { id: ch.id, name: ch.name, people: DATA.pool[s.id][ch.id] * o.n, filledPercentLastWeek: filled };
      });
    }

    return report;
  }

  /* ---- GDD 7 and 8: the whole game ------------------------------------- */

  // Small seeded random number generator (mulberry32): same seed, same numbers.
  function random(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Card order for one class: cards with a fixed week stay there, the rest
  // are shuffled over the other weeks.
  function newGame(o) {
    var seed = o && o.seed !== undefined ? o.seed : Math.floor(Math.random() * 4294967296);
    var rng = random(seed);
    var free = DATA.cards.filter(function (c) { return !c.week; }).map(function (c) { return c.id; });
    for (var i = free.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = free[i]; free[i] = free[j]; free[j] = tmp;
    }
    var cards = [];
    for (var week = 1; week <= DATA.weeks; week++) {
      var fixed = DATA.cards.filter(function (c) { return c.week === week; })[0];
      cards.push(fixed ? fixed.id : free.shift());
    }
    return { seed: seed, cards: cards };
  }

  function overallCac(t) {
    return t.totalConversions > 0 ? t.totalCost / t.totalConversions : Infinity;
  }

  // Higher total profit first; then higher Kepuasan klien; then lower CAC.
  function compareTeams(a, b) {
    if (a.totalProfit !== b.totalProfit) return b.totalProfit - a.totalProfit;
    if (a.kepuasan !== b.kepuasan) return b.kepuasan - a.kepuasan;
    var ca = overallCac(a), cb = overallCac(b);
    return ca === cb ? 0 : ca - cb;
  }

  /* teams  [{ id, totalProfit, kepuasan, cut, totalCost, totalConversions }]
            after week 8
     Returns [{ id, rank, result, resultName }] in ranking order. Teams that
     are equal on all three measures share a rank, and share the win. */
  function endOfGame(teams) {
    var sorted = teams.slice().sort(compareTeams);
    function eligible(t) {
      return !t.cut && t.totalProfit > 0 && t.kepuasan >= DATA.kepuasan.extendFrom;
    }
    var best = sorted.filter(eligible)[0];

    return sorted.map(function (t, i) {
      var rank = i + 1;
      for (var j = i - 1; j >= 0 && compareTeams(sorted[j], t) === 0; j--) rank = j + 1;
      var result = t.cut ? "diputus"
        : !eligible(t) ? "tidak_diperpanjang"
        : compareTeams(best, t) === 0 ? "tahunan"
        : "diperpanjang";
      return { id: t.id, rank: rank, result: result, resultName: find(DATA.results, result, "result").name };
    });
  }

  return {
    DATA: DATA,
    channelResult: channelResult,
    teamResult: teamResult,
    angleStreak: angleStreak,
    ctrMultiplier: ctrMultiplier,
    resolveWeek: resolveWeek,
    afterWeek: afterWeek,
    budgetFor: budgetFor,
    checkDecisions: checkDecisions,
    buildReport: buildReport,
    random: random,
    newGame: newGame,
    endOfGame: endOfGame
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = Engine;
}

/* ======================================================================
   2 of 3 — server.js: who may do what
   ====================================================================== */

/* Agensi Pemasaran — the class server (PLAN.md tasks 37–48).

   All the rules of who may do what, on top of engine.js. Plain JavaScript with
   no Google code in it, so it runs in two places:
     - Node          node tests.js, against a database kept in memory
     - Apps Script   pasted in as it is, behind apps-script/Code.gs, which
                     reads and writes the Google Sheet

   Server.handle(db, action, params, env) does one request.
     db      { get(tab) -> array of row objects, put(tab, rows) }
     env     { kodeDosen, now }
   A refused request throws an Error with `refused = true` and a message that
   is ready to show to the student or the lecturer.

   Nothing returned to a student may hold the hidden numbers (pool sizes, K,
   the fit table) or another team's decisions for the open week. */
var Server = (function () {
  "use strict";

  var E = typeof Engine !== "undefined" ? Engine : require("./engine.js");
  var D = E.DATA;
  var CH = D.channels.map(function (c) { return c.id; });

  // The five tabs of GDD 10 and their header rows.
  var TABS = {
    Kelas: ["kode", "jumlahTim", "minggu", "status", "cards", "dibuat"],
    Tim: ["kelas", "tim", "anggota", "cash", "kepuasan", "cut", "history", "totalProfit", "totalCost", "totalConversions"],
    Keputusan: ["kelas", "minggu", "tim", "offer", "research", "researchSegment", "researchBought", "angle", "segment",
                "sosial", "search", "influencer", "spendSet", "locked", "lockedBy", "waktu"],
    Hasil: ["kelas", "minggu", "tim", "locked", "segment", "reach", "clicks", "conversions", "revenue", "hpp", "cost",
            "profit", "cac", "roas", "kepuasanBefore", "kepuasanAfter", "cut", "budgetNext", "detail"],
    Riset: ["kelas", "minggu", "tim", "type", "segment", "data"]
  };

  /* ---- Helpers ---------------------------------------------------------- */

  function refuse(message) {
    var e = new Error(message);
    e.refused = true;
    throw e;
  }
  function text(v) {
    return String(v === null || v === undefined ? "" : v).trim();
  }
  function same(a, b) {
    return text(a).toLowerCase() === text(b).toLowerCase();
  }
  function bool(v) {
    return v === true || v === "TRUE" || v === "true";
  }
  function parse(v, fallback) {
    if (v === "" || v === null || v === undefined) return fallback;
    if (typeof v !== "string") return v;
    try { return JSON.parse(v); } catch (e) { return fallback; }
  }
  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function nameOf(list, id) {
    var o = byId(D[list], id);
    return o ? o.name : "";
  }
  function costOf(research) {
    var o = byId(D.research, research);
    return o ? o.cost : 0;
  }

  /* ---- Rows ------------------------------------------------------------- */

  function classOf(db, kode) {
    var rows = db.get("Kelas");
    for (var i = 0; i < rows.length; i++) if (same(rows[i].kode, kode)) return { rows: rows, row: rows[i] };
    refuse("Kode kelas “" + text(kode).toUpperCase() + "” tidak ditemukan. Periksa lagi kode dari dosen.");
  }
  function teamsOf(db, kode) {
    var all = db.get("Tim");
    return { all: all, rows: all.filter(function (t) { return same(t.kelas, kode); }) };
  }
  function teamOf(teams, tim) {
    for (var i = 0; i < teams.rows.length; i++) if (same(teams.rows[i].tim, tim)) return teams.rows[i];
    refuse("Tim “" + text(tim) + "” tidak ada di kelas ini. Periksa lagi nama tim.");
  }
  function isMember(team, nama) {
    return parse(team.anggota, []).some(function (a) { return same(a, nama); });
  }

  function spendOf(row) {
    return { sosial: Number(row.sosial) || 0, search: Number(row.search) || 0, influencer: Number(row.influencer) || 0 };
  }
  function spendTotal(row) {
    return (Number(row.sosial) || 0) + (Number(row.search) || 0) + (Number(row.influencer) || 0);
  }
  function boughtCost(row) {
    return row && bool(row.researchBought) ? costOf(row.research) : 0;
  }

  // The team's decision row for a week, made on first use. Last week's budget
  // iklan is filled in as a suggestion when the team can still afford it.
  function decisionOf(rows, kelas, week, team, create) {
    var found = null, last = null;
    rows.forEach(function (r) {
      if (!same(r.kelas, kelas.kode) || !same(r.tim, team.tim)) return;
      if (Number(r.minggu) === week) found = r;
      if (Number(r.minggu) === week - 1) last = r;
    });
    if (found || !create) return found;
    var keep = last && spendTotal(last) <= Number(team.cash);
    found = { kelas: kelas.kode, minggu: week, tim: team.tim, offer: "", research: "", researchSegment: "",
              researchBought: false, angle: "", segment: "",
              sosial: keep ? Number(last.sosial) || 0 : 0, search: keep ? Number(last.search) || 0 : 0,
              influencer: keep ? Number(last.influencer) || 0 : 0,
              spendSet: false, locked: false, lockedBy: "", waktu: "" };
    rows.push(found);
    return found;
  }

  // A decision row as the engine wants it.
  function forEngine(row) {
    if (!row) return { locked: false };
    return {
      offer: text(row.offer), angle: text(row.angle), segment: text(row.segment),
      research: bool(row.researchBought) || row.research === "lewati" ? text(row.research) : "",
      spend: bool(row.spendSet) ? spendOf(row) : undefined,
      locked: bool(row.locked)
    };
  }

  function cardOf(kelas, week) {
    var id = parse(kelas.cards, [])[week - 1];
    var c = id ? byId(D.cards, id) : null;
    return c ? { id: c.id, name: c.name, story: c.story, hint: c.hint } : null;
  }

  /* ---- What a student sees ---------------------------------------------- */

  function stateFor(db, kelas, team, nama) {
    var week = Number(kelas.minggu), rows = db.get("Keputusan");
    var d = decisionOf(rows, kelas, week, team, false) ||
            decisionOf([].concat(rows), kelas, week, team, true);   // a blank one, not saved
    var history = parse(team.history, []);
    var reports = db.get("Riset").filter(function (r) { return same(r.kelas, kelas.kode) && same(r.tim, team.tim); });
    return {
      demo: false,
      kelas: { kode: kelas.kode, minggu: week, mingguTotal: D.weeks, status: kelas.status, jumlahTim: Number(kelas.jumlahTim) },
      kartu: kelas.status === "selesai" ? null : cardOf(kelas, week),
      tim: { nama: team.tim, budget: Number(team.cash) - (kelas.status === "buka" ? boughtCost(d) : 0),
             kepuasan: Number(team.kepuasan), cut: bool(team.cut) },
      saya: nama,
      keputusan: {
        offer: text(d.offer), research: text(d.research), researchSegment: text(d.researchSegment),
        researchBought: bool(d.researchBought), angle: text(d.angle), segment: text(d.segment),
        spend: spendOf(d), spendSet: bool(d.spendSet), locked: bool(d.locked), lockedBy: text(d.lockedBy)
      },
      pesanBerturut: d.angle ? E.angleStreak(history, text(d.angle)) : 1,
      riset: reports.map(function (r) {
        return { week: Number(r.minggu), type: r.type, name: nameOf("research", r.type), data: parse(r.data, {}) };
      })
    };
  }

  function breakEven(decision, cardId) {
    var offer = byId(D.offers, decision && decision.offer) || D.offers[0];
    var card = cardId ? byId(D.cards, cardId) : null;
    var hpp = card && card.effect.hpp !== undefined ? card.effect.hpp : D.hpp;
    return offer.price / (offer.price - hpp);
  }

  function resultsFor(db, kelas, team) {
    var all = db.get("Hasil").filter(function (h) { return same(h.kelas, kelas.kode); });
    var mine = all.filter(function (h) { return same(h.tim, team.tim); })
                  .sort(function (a, b) { return Number(a.minggu) - Number(b.minggu); });
    var weeks = mine.map(function (h) {
      var week = Number(h.minggu), detail = parse(h.detail, {});
      var perSegment = {};
      D.segments.forEach(function (s) { perSegment[s.id] = 0; });
      var totals = {};
      all.forEach(function (o) {
        if (Number(o.minggu) === week && o.segment) perSegment[o.segment]++;
        if (Number(o.minggu) <= week) totals[o.tim] = (totals[o.tim] || 0) + Number(o.profit);
      });
      var ranking = Object.keys(totals).map(function (tim) {
        return { nama: tim, totalProfit: totals[tim], own: same(tim, team.tim) };
      }).sort(function (a, b) { return b.totalProfit - a.totalProfit; });
      ranking.forEach(function (r, i) { r.rank = i > 0 && ranking[i - 1].totalProfit === r.totalProfit ? ranking[i - 1].rank : i + 1; });
      var card = cardOf(kelas, week);
      return {
        week: week, card: card, locked: bool(h.locked), decision: detail.decision || null, channels: detail.channels || {},
        reach: Number(h.reach), clicks: Number(h.clicks), conversions: Number(h.conversions),
        revenue: Number(h.revenue), hpp: Number(h.hpp), cost: Number(h.cost), profit: Number(h.profit),
        cac: h.cac === "" || h.cac === null ? null : Number(h.cac),
        roas: h.roas === "" || h.roas === null ? null : Number(h.roas),
        breakEvenRoas: breakEven(detail.decision, card && card.id),
        segmentName: nameOf("segments", h.segment), teamsInSegment: h.segment ? perSegment[h.segment] : 0,
        perSegment: perSegment, ranking: ranking,
        kepuasanBefore: Number(h.kepuasanBefore), kepuasanAfter: Number(h.kepuasanAfter),
        cut: bool(h.cut), budgetNext: Number(h.budgetNext)
      };
    });

    var end = null;
    if (kelas.status === "selesai") {
      var final = E.endOfGame(teamsOf(db, kelas.kode).rows.map(function (t) {
        return { id: t.tim, totalProfit: Number(t.totalProfit), kepuasan: Number(t.kepuasan), cut: bool(t.cut),
                 totalCost: Number(t.totalCost), totalConversions: Number(t.totalConversions) };
      }));
      final.forEach(function (f) {
        if (same(f.id, team.tim)) end = { result: f.result, rank: f.rank, totalProfit: Number(team.totalProfit), kepuasan: Number(team.kepuasan) };
      });
    }
    return { weeks: weeks, end: end };
  }

  /* ---- Student requests -------------------------------------------------- */

  // Class, team and membership for a student request.
  function who(db, p, mustBeMember) {
    var c = classOf(db, p.kode), teams = teamsOf(db, c.row.kode), team = teamOf(teams, p.tim);
    var nama = text(p.nama);
    if (!nama) refuse("Isi dulu namamu.");
    if (mustBeMember && !isMember(team, nama)) refuse("Kamu belum masuk ke tim ini. Masuk dulu dari halaman awal.");
    return { kelas: c.row, kelasRows: c.rows, teams: teams, team: team, nama: nama };
  }

  // The team's decision row for the open week, ready to be changed.
  function openDecision(db, w) {
    if (w.kelas.status === "tutup") refuse("Minggu ini sudah ditutup. Tunggu dosen membuka minggu berikutnya.");
    if (w.kelas.status !== "buka") refuse("Permainan sudah selesai. Keputusan tidak bisa diubah lagi.");
    var rows = db.get("Keputusan");
    var d = decisionOf(rows, w.kelas, Number(w.kelas.minggu), w.team, true);
    return { rows: rows, d: d };
  }
  function notLocked(d) {
    if (bool(d.locked)) refuse("Keputusan sudah dikunci. Buka kunci di Ruang Tim untuk mengubah.");
  }

  var STUDENT = {
    join: function (db, p) {
      if (!text(p.kode)) refuse("Isi dulu kode kelas.");
      if (!text(p.tim)) refuse("Isi dulu nama tim.");
      var w = who(db, p, false);
      if (!isMember(w.team, w.nama)) {
        w.team.anggota = JSON.stringify(parse(w.team.anggota, []).concat([w.nama]));
        db.put("Tim", w.teams.all);
      }
      return stateFor(db, w.kelas, w.team, w.nama);
    },

    state: function (db, p) {
      var w = who(db, p, true);
      return stateFor(db, w.kelas, w.team, w.nama);
    },

    save: function (db, p) {
      var w = who(db, p, true), o = openDecision(db, w), d = o.d, field = p.field, value = p.value;
      notLocked(d);
      if (field === "spend") {
        var v = value || {}, total = 0;
        CH.forEach(function (ch) {
          var x = v[ch] === undefined ? 0 : v[ch];
          if (typeof x !== "number" || !isFinite(x) || x < 0) refuse("Budget iklan harus berupa angka, paling kecil Rp0.");
          if (x % D.step !== 0) refuse("Budget iklan harus kelipatan Rp250.000.");
          total += x;
        });
        if (total + boughtCost(d) > Number(w.team.cash)) refuse("Budget tidak cukup untuk iklan ini.");
        CH.forEach(function (ch) { d[ch] = v[ch] || 0; });
        d.spendSet = true;
      } else if (field === "research") {
        if (bool(d.researchBought)) refuse("Laporan minggu ini sudah dibeli dan tidak bisa diganti.");
        if (value !== "lewati" && value !== "") refuse("Laporan harus dibeli lewat tombol Beli.");
        d.research = value;
      } else if (field === "offer" || field === "angle" || field === "segment") {
        var list = { offer: "offers", angle: "angles", segment: "segments" }[field];
        if (!byId(D[list], value)) refuse("Pilihan itu tidak dikenal.");
        d[field] = value;
      } else {
        refuse("Keputusan itu tidak dikenal.");
      }
      db.put("Keputusan", o.rows);
      return stateFor(db, w.kelas, w.team, w.nama);
    },

    buy: function (db, p) {
      var w = who(db, p, true), o = openDecision(db, w), d = o.d;
      notLocked(d);
      var type = byId(D.research, p.type);
      if (!type || type.id === "lewati") refuse("Laporan itu tidak dikenal.");
      if (bool(d.researchBought)) refuse("Timmu sudah membeli satu laporan minggu ini.");
      var needsSegment = type.id === "pelanggan" || type.id === "peta";
      if (needsSegment && !byId(D.segments, p.segment)) refuse("Pilih dulu segmen yang mau diriset.");
      if (type.cost + spendTotal(d) > Number(w.team.cash)) refuse("Budget tidak cukup. Kurangi dulu budget iklan di Meja Iklan.");

      var week = Number(w.kelas.minggu), last = null;
      if (week > 1) {
        last = { card: parse(w.kelas.cards, [])[week - 2], teams: w.teams.rows.map(function (t) {
          var row = decisionOf(o.rows, w.kelas, week - 1, t, false);
          return { id: t.tim, name: t.tim, decision: forEngine(row) };
        }) };
      }
      var r = E.buildReport({ type: type.id, segment: p.segment, n: Number(w.kelas.jumlahTim), week: week,
                              cards: parse(w.kelas.cards, []), lastWeek: last });
      var data = {};
      if (r.segmentName) data.segmentName = r.segmentName;
      if (r.angles) data.angles = r.angles.map(function (a) { return { name: a.name, fit: a.fit }; });
      if (r.offers) data.offers = r.offers.filter(function (x) { return x.id !== "tanpa"; })
                                          .map(function (x) { return { name: x.name, ordersPercent: x.ordersPercent }; });
      if (type.id === "pesaing") data.teams = r.teams && r.teams.map(function (t) {
        return { name: t.name, ranAds: t.ranAds, segmentName: t.segmentName, spend: t.spend };
      });
      if (type.id === "kabar") {
        data.nextWeek = r.nextWeek;
        data.card = r.card ? cardOf(w.kelas, r.nextWeek) : null;
      }
      if (r.channels) data.channels = r.channels.map(function (c) {
        return { name: c.name, people: c.people, filledPercentLastWeek: c.filledPercentLastWeek };
      });

      d.research = type.id;
      d.researchSegment = needsSegment ? p.segment : "";
      d.researchBought = true;
      db.put("Keputusan", o.rows);
      var riset = db.get("Riset");
      riset.push({ kelas: w.kelas.kode, minggu: week, tim: w.team.tim, type: type.id,
                   segment: needsSegment ? p.segment : "", data: JSON.stringify(data) });
      db.put("Riset", riset);
      return stateFor(db, w.kelas, w.team, w.nama);
    },

    lock: function (db, p, env) {
      var w = who(db, p, true), o = openDecision(db, w), d = o.d;
      if (p.on) {
        var check = E.checkDecisions(forEngine(d), Number(w.team.cash));
        if (!check.ok) {
          refuse("Belum bisa dikunci. " + check.errors.map(function (e) { return e.message; }).join(" "));
        }
        d.locked = true; d.lockedBy = w.nama; d.waktu = env.now || "";
      } else {
        d.locked = false; d.lockedBy = ""; d.waktu = "";
      }
      db.put("Keputusan", o.rows);
      return stateFor(db, w.kelas, w.team, w.nama);
    },

    results: function (db, p) {
      var w = who(db, p, true);
      return resultsFor(db, w.kelas, w.team);
    },

    // State and results in one answer: what an open page asks for again and
    // again, so it costs one request instead of two.
    sync: function (db, p) {
      var w = who(db, p, true);
      return { state: stateFor(db, w.kelas, w.team, w.nama), results: resultsFor(db, w.kelas, w.team) };
    }
  };

  /* ---- Lecturer requests ------------------------------------------------- */

  function classView(db, kelas) {
    var week = Number(kelas.minggu), decisions = db.get("Keputusan"), hasil = db.get("Hasil");
    var teams = teamsOf(db, kelas.kode).rows;
    var final = kelas.status === "selesai" ? E.endOfGame(teams.map(function (t) {
      return { id: t.tim, totalProfit: Number(t.totalProfit), kepuasan: Number(t.kepuasan), cut: bool(t.cut),
               totalCost: Number(t.totalCost), totalConversions: Number(t.totalConversions) };
    })) : null;
    return {
      kelas: { kode: kelas.kode, minggu: week, mingguTotal: D.weeks, status: kelas.status, jumlahTim: Number(kelas.jumlahTim),
               cards: parse(kelas.cards, []).map(function (id) { return byId(D.cards, id).name; }) },
      kartu: kelas.status === "selesai" ? null : cardOf(kelas, week),
      teams: teams.map(function (t) {
        var d = decisionOf(decisions, kelas, week, t, false);
        var end = final ? final.filter(function (f) { return same(f.id, t.tim); })[0] : null;
        return {
          nama: t.tim, anggota: parse(t.anggota, []), budget: Number(t.cash), kepuasan: Number(t.kepuasan), cut: bool(t.cut),
          totalProfit: Number(t.totalProfit), locked: !!d && bool(d.locked), lockedBy: d ? text(d.lockedBy) : "",
          keputusan: d ? { offer: nameOf("offers", d.offer), research: nameOf("research", d.research), angle: nameOf("angles", d.angle),
                           segment: nameOf("segments", d.segment), spend: spendOf(d), spendSet: bool(d.spendSet) } : null,
          hasil: hasil.filter(function (h) { return same(h.kelas, kelas.kode) && same(h.tim, t.tim); })
                      .sort(function (a, b) { return Number(a.minggu) - Number(b.minggu); })
                      .map(function (h) {
                        return { minggu: Number(h.minggu), locked: bool(h.locked), segment: nameOf("segments", h.segment),
                                 reach: Number(h.reach), clicks: Number(h.clicks), conversions: Number(h.conversions),
                                 revenue: Number(h.revenue), cost: Number(h.cost), profit: Number(h.profit),
                                 cac: h.cac === "" || h.cac === null ? null : Number(h.cac),
                                 roas: h.roas === "" || h.roas === null ? null : Number(h.roas),
                                 kepuasanAfter: Number(h.kepuasanAfter) };
                      }),
          akhir: end ? { rank: end.rank, result: end.result, resultName: end.resultName } : null
        };
      })
    };
  }

  var LECTURER = {
    classes: function (db) {
      return db.get("Kelas").map(function (k) {
        return { kode: k.kode, minggu: Number(k.minggu), status: k.status, jumlahTim: Number(k.jumlahTim) };
      });
    },

    createClass: function (db, p, env) {
      var kode = text(p.kode).toUpperCase();
      // A letter first, so that a spreadsheet never mistakes the code for a number.
      if (!/^[A-Z][A-Z0-9]{3,11}$/.test(kode)) refuse("Kode kelas harus 4 sampai 12 huruf atau angka, diawali huruf, tanpa spasi.");
      var kelas = db.get("Kelas");
      if (kelas.some(function (k) { return same(k.kode, kode); })) refuse("Kode kelas “" + kode + "” sudah dipakai.");
      var names = (p.teams || []).map(text).filter(function (n) { return n; });
      if (names.length < 4 || names.length > 8) refuse("Satu kelas berisi 4 sampai 8 tim.");
      names.forEach(function (n, i) {
        if (n.length > 24) refuse("Nama tim paling panjang 24 huruf.");
        if (names.some(function (m, j) { return j !== i && same(m, n); })) refuse("Nama tim “" + n + "” dipakai dua kali.");
      });
      var cards = p.cards;
      if (cards) {
        if (cards.length !== D.weeks || cards.slice().sort().join() !== D.cards.map(function (c) { return c.id; }).join() ||
            cards[0] !== 1 || cards[D.weeks - 1] !== 8) refuse("Urutan kartu tidak sah.");
      } else {
        cards = E.newGame(p.seed === undefined ? undefined : { seed: p.seed }).cards;
      }
      kelas.push({ kode: kode, jumlahTim: names.length, minggu: 1, status: "buka", cards: JSON.stringify(cards), dibuat: env.now || "" });
      db.put("Kelas", kelas);
      var teams = db.get("Tim");
      names.forEach(function (n) {
        teams.push({ kelas: kode, tim: n, anggota: "[]", cash: D.budget.normal, kepuasan: D.kepuasan.start, cut: false,
                     history: "[]", totalProfit: 0, totalCost: 0, totalConversions: 0 });
      });
      db.put("Tim", teams);
      return classView(db, kelas[kelas.length - 1]);
    },

    view: function (db, p) {
      return classView(db, classOf(db, p.kode).row);
    },

    closeWeek: function (db, p) {
      var c = classOf(db, p.kode), kelas = c.row, week = Number(kelas.minggu);
      if (kelas.status !== "buka") refuse("Minggu " + week + " sudah ditutup.");
      var teams = teamsOf(db, kelas.kode), decisions = db.get("Keputusan"), hasil = db.get("Hasil");
      var card = parse(kelas.cards, [])[week - 1];
      var entries = teams.rows.map(function (t) {
        var row = decisionOf(decisions, kelas, week, t, false);
        return { id: t.tim, decision: forEngine(row), history: parse(t.history, []), row: row };
      });
      var results = E.resolveWeek({ teams: entries, card: card, n: Number(kelas.jumlahTim) });

      results.forEach(function (r, i) {
        var t = teams.rows[i], row = entries[i].row;
        var before = { cash: Number(t.cash), kepuasan: Number(t.kepuasan), cut: bool(t.cut), totalProfit: Number(t.totalProfit),
                       totalCost: Number(t.totalCost), totalConversions: Number(t.totalConversions) };
        var next = E.afterWeek(before, r, week);
        var channels = {};
        CH.forEach(function (ch) {
          channels[ch] = { spend: r.locked && row ? Number(row[ch]) || 0 : 0, reach: r.channels[ch].reach,
                           clicks: r.channels[ch].clicks, conversions: r.channels[ch].conversions };
        });
        hasil.push({
          kelas: kelas.kode, minggu: week, tim: t.tim, locked: r.locked, segment: r.segment || "",
          reach: r.reach, clicks: r.clicks, conversions: r.conversions, revenue: r.revenue, hpp: r.hpp, cost: r.cost,
          profit: r.profit, cac: r.cac === null ? "" : r.cac, roas: r.roas === null ? "" : r.roas,
          kepuasanBefore: before.kepuasan, kepuasanAfter: next.kepuasan, cut: next.cut, budgetNext: next.budgetNext,
          detail: JSON.stringify({ channels: channels, before: before, decision: row ? {
            offer: text(row.offer), research: text(row.research), angle: text(row.angle), segment: text(row.segment),
            spend: spendOf(row) } : null })
        });
        t.cash = next.cash; t.kepuasan = next.kepuasan; t.cut = next.cut;
        t.history = JSON.stringify(parse(t.history, []).concat([r.angle]));
        t.totalProfit = before.totalProfit + r.profit;
        t.totalCost = before.totalCost + r.cost;
        t.totalConversions = before.totalConversions + r.conversions;
      });

      kelas.status = week >= D.weeks ? "selesai" : "tutup";
      db.put("Hasil", hasil);
      db.put("Tim", teams.all);
      db.put("Kelas", c.rows);
      return classView(db, kelas);
    },

    openWeek: function (db, p) {
      var c = classOf(db, p.kode), kelas = c.row;
      if (kelas.status === "buka") refuse("Minggu " + kelas.minggu + " masih berjalan. Tutup dulu minggu ini.");
      if (kelas.status === "selesai") refuse("Permainan sudah selesai.");
      kelas.minggu = Number(kelas.minggu) + 1;
      kelas.status = "buka";
      db.put("Kelas", c.rows);
      return classView(db, kelas);
    },

    // Undo the last closing: the results go, the teams get their state back,
    // and the same week is open again with the decisions as they were.
    reopenWeek: function (db, p) {
      var c = classOf(db, p.kode), kelas = c.row, week = Number(kelas.minggu);
      if (kelas.status === "buka") refuse("Minggu " + week + " masih berjalan. Tidak ada yang perlu dibuka lagi.");
      var teams = teamsOf(db, kelas.kode), hasil = db.get("Hasil");
      var keep = [];
      hasil.forEach(function (h) {
        if (!same(h.kelas, kelas.kode) || Number(h.minggu) !== week) { keep.push(h); return; }
        var t = teamOf(teams, h.tim), before = parse(h.detail, {}).before;
        t.cash = before.cash; t.kepuasan = before.kepuasan; t.cut = before.cut;
        t.totalProfit = before.totalProfit; t.totalCost = before.totalCost; t.totalConversions = before.totalConversions;
        t.history = JSON.stringify(parse(t.history, []).slice(0, week - 1));
      });
      kelas.status = "buka";
      db.put("Hasil", keep);
      db.put("Tim", teams.all);
      db.put("Kelas", c.rows);
      return classView(db, kelas);
    },

    unlockTeam: function (db, p) {
      var c = classOf(db, p.kode), kelas = c.row;
      if (kelas.status !== "buka") refuse("Minggu ini sudah ditutup.");
      var team = teamOf(teamsOf(db, kelas.kode), p.tim), rows = db.get("Keputusan");
      var d = decisionOf(rows, kelas, Number(kelas.minggu), team, false);
      if (d) { d.locked = false; d.lockedBy = ""; d.waktu = ""; db.put("Keputusan", rows); }
      return classView(db, kelas);
    },

    deleteClass: function (db, p) {
      var kode = classOf(db, p.kode).row.kode;
      db.put("Kelas", db.get("Kelas").filter(function (r) { return !same(r.kode, kode); }));
      ["Tim", "Keputusan", "Hasil", "Riset"].forEach(function (tab) {
        db.put(tab, db.get(tab).filter(function (r) { return !same(r.kelas, kode); }));
      });
      return { deleted: kode };
    }
  };

  /* ---- One request ------------------------------------------------------ */

  function handle(db, action, params, env) {
    var p = params || {};
    env = env || {};
    if (STUDENT[action]) return STUDENT[action](db, p, env);
    if (LECTURER[action]) {
      if (!env.kodeDosen || text(p.kodeDosen) !== String(env.kodeDosen)) refuse("Kode dosen salah.");
      return LECTURER[action](db, p, env);
    }
    refuse("Permintaan tidak dikenal.");
  }

  return {
    TABS: TABS,
    handle: handle,
    studentActions: Object.keys(STUDENT),
    lecturerActions: Object.keys(LECTURER),
    writes: ["join", "save", "buy", "lock", "createClass", "closeWeek", "openWeek", "reopenWeek", "unlockTeam", "deleteClass"]
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = Server;
}

/* ======================================================================
   3 of 3 — Code.gs: the Google Sheet and the web app
   ====================================================================== */

/* Agensi Pemasaran — the Google Apps Script side (PLAN.md tasks 37–41).

   It needs engine.js and server.js in the same Apps Script project. The easy
   way: `node apps-script/build.js` writes Bundle.gs, which holds all three;
   paste that one file. Set-up steps are in ../README.md.

   NOT YET RUN AGAINST A REAL SHEET. server.js itself is tested in Node. */

var KODE_DOSEN_KEY = "KODE_DOSEN";

/* ---- The Sheet as a database -------------------------------------------- */

// One request reads each tab at most once and writes each changed tab once.
function sheetDb() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var cache = {}, dirty = {};

  function read(tab) {
    var sheet = book.getSheetByName(tab);
    if (!sheet) throw new Error("Tab " + tab + " belum ada. Jalankan setup() dulu.");
    var values = sheet.getDataRange().getValues();
    var headers = Server.TABS[tab];
    var rows = [];
    for (var r = 1; r < values.length; r++) {
      var empty = true, row = {};
      for (var c = 0; c < headers.length; c++) {
        var v = values[r][c];
        if (v !== "" && v !== null && v !== undefined) empty = false;
        row[headers[c]] = v instanceof Date ? v.toISOString() : v;
      }
      if (!empty) rows.push(row);
    }
    return rows;
  }

  return {
    get: function (tab) {
      if (!cache[tab]) cache[tab] = read(tab);
      return JSON.parse(JSON.stringify(cache[tab]));
    },
    put: function (tab, rows) {
      cache[tab] = JSON.parse(JSON.stringify(rows));
      dirty[tab] = true;
    },
    flush: function () {
      Object.keys(dirty).forEach(function (tab) {
        var sheet = book.getSheetByName(tab), headers = Server.TABS[tab], rows = cache[tab];
        // Write the new rows over the old ones first, then clear what is left
        // below. The tab is never empty in between, so a phone reading at that
        // moment cannot find its class missing.
        var last = sheet.getLastRow();
        if (rows.length) {
          sheet.getRange(2, 1, rows.length, headers.length).setValues(rows.map(function (row) {
            return headers.map(function (h) { return row[h] === undefined || row[h] === null ? "" : row[h]; });
          }));
        }
        if (last > rows.length + 1) {
          sheet.getRange(rows.length + 2, 1, last - rows.length - 1, headers.length).clearContent();
        }
      });
      dirty = {};
    }
  };
}

/* ---- Set-up -------------------------------------------------------------- */

// Run once from the Apps Script editor. Safe to run again: it never deletes rows.
function setup() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(Server.TABS).forEach(function (tab) {
    var headers = Server.TABS[tab];
    var sheet = book.getSheetByName(tab) || book.insertSheet(tab);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
    sheet.setFrozenRows(1);
  });

  var props = PropertiesService.getScriptProperties();
  var kode = props.getProperty(KODE_DOSEN_KEY);
  if (!kode) {
    kode = Utilities.getUuid().replace(/-/g, "").slice(0, 12);
    props.setProperty(KODE_DOSEN_KEY, kode);
  }
  Logger.log("Tabs siap: " + Object.keys(Server.TABS).join(", "));
  Logger.log("Kode dosen: " + kode + " (ubah di Project Settings → Script Properties → " + KODE_DOSEN_KEY + ")");
}

/* ---- The web app --------------------------------------------------------- */

// Opening the address in a browser only shows that the web app is alive.
function doGet() {
  return json({ ok: true, data: { name: "Agensi Pemasaran", alive: true } });
}

// Every request is a POST with a text body: {"action": "...", "params": {...}}.
// Names never travel in the address.
function doPost(e) {
  var action = "", params = {};
  try {
    var body = JSON.parse(e.postData.contents);
    action = String(body.action || "");
    params = body.params || {};
  } catch (err) {
    return json({ ok: false, refused: true, error: "Permintaan tidak bisa dibaca." });
  }

  var writes = Server.writes.indexOf(action) >= 0;
  var lock = writes ? LockService.getScriptLock() : null;
  try {
    // Changes go one at a time, so two phones saving together cannot mix rows.
    if (lock) lock.waitLock(20000);
    var db = sheetDb();
    var data = Server.handle(db, action, params, {
      kodeDosen: PropertiesService.getScriptProperties().getProperty(KODE_DOSEN_KEY),
      now: new Date().toISOString()
    });
    db.flush();
    // Without this the Sheet is written only after the lock is let go, and the next request reads old rows and erases this one.
    SpreadsheetApp.flush();
    return json({ ok: true, data: data });
  } catch (err) {
    if (err && err.refused) return json({ ok: false, refused: true, error: err.message });
    console.error(err && err.stack ? err.stack : err);
    return json({ ok: false, refused: false, error: "Server sedang sibuk atau bermasalah. Coba lagi sebentar lagi." });
  } finally {
    if (lock) {
      try { lock.releaseLock(); } catch (ignore) { /* the lock was never taken */ }
    }
  }
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

