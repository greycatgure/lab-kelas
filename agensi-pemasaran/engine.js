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
