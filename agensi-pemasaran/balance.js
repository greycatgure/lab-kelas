#!/usr/bin/env node
/* Balance check for Agensi Pemasaran, played on the real engine (engine.js).

   Plays full 8-week games until the requested number of weeks is reached, with
   five kinds of class, and reports how often a team loses money in a week.

     node balance.js                    1.000 weeks, 6 teams
     node balance.js --teams 8 --weeks 2000 --seed 7
     node balance.js --sizes            also compare classes of 4 to 8 teams

   Random team: every decision picked at random, any amount of budget.
   Smart team:  knows the fit table and the pool sizes, reads this week's event
                card, buys Intip pesaing from week 2, assumes rivals repeat last
                week, and adds budget in Rp250.000 steps only while the next
                step still adds profit. It keeps one segment for the whole
                game, and smart teams spread themselves evenly over the three
                segments.
   Careful team: a smart team that moves its budget only half-way from last
                week's to the new best answer, so it does not overreact.
   Chaser team: the same as smart, but every week it moves to the segment that
                looked best last week.

   The same three teams live in balance.py, which has its own copy of the model
   and is kept as a second opinion. */
"use strict";

var Engine = require("./engine.js");
var DATA = Engine.DATA;

var SEGMENTS = DATA.segments.map(function (s) { return s.id; });
var CHANNELS = DATA.channels.map(function (c) { return c.id; });
var ANGLES = DATA.angles.map(function (a) { return a.id; });
var OFFERS = DATA.offers.map(function (o) { return o.id; });
var RESEARCH = DATA.research.map(function (r) { return r.id; });
var STEP = DATA.step;
var INTIP_PESAING = researchCost("pesaing");
var SEGMENT_NOISE = 500000;  // chaser teams: how loosely they follow the best-looking segment

function researchCost(id) {
  return DATA.research.filter(function (r) { return r.id === id; })[0].cost;
}
function card(id) {
  return DATA.cards.filter(function (c) { return c.id === id; })[0];
}
function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
function randint(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}
function countedSpend(spend, cardId) {
  var m = card(cardId).effect.spendMult;
  return m === undefined ? spend : spend * m;
}
function outsideSpend(ch, n, cardId) {
  var o = card(cardId).effect.outsideSpend;
  return o && o[ch] !== undefined ? o[ch] * n : 0;
}
function emptySpend() {
  return { sosial: 0, search: 0, influencer: 0 };
}
function emptyTotals(fill) {
  var t = {};
  SEGMENTS.forEach(function (seg) {
    t[seg] = {};
    CHANNELS.forEach(function (ch) { t[seg][ch] = fill ? fill(ch) : 0; });
  });
  return t;
}

/* ---- Teams -------------------------------------------------------------- */

function newTeam(kind) {
  return { kind: kind, cash: DATA.budget.normal, kepuasan: DATA.kepuasan.start, cut: false,
           history: [], totalProfit: 0, last: null, home: null };
}

function decideRandom(team, rng) {
  var research = pick(rng, RESEARCH);
  if (researchCost(research) > team.cash) research = "lewati";
  var steps = randint(rng, 0, Math.floor((team.cash - researchCost(research)) / STEP));
  var spend = emptySpend();
  for (var i = 0; i < steps; i++) spend[pick(rng, CHANNELS)] += STEP;
  return { segment: pick(rng, SEGMENTS), angle: pick(rng, ANGLES), offer: pick(rng, OFFERS),
           research: research, spend: spend, locked: true };
}

// Best budget, offer and sudut pesan against last week's market, in one of
// `segments`: the best-looking one most of the time, not always.
function decideSmart(team, rng, n, cardId, week, rivalsLastWeek, segments) {
  var research = week > 1 && team.cash >= INTIP_PESAING ? "pesaing" : "lewati";
  var steps = Math.floor((team.cash - researchCost(research)) / STEP);

  function profitOf(seg, ctrMult, offer, spend, rivals) {
    var totals = {};
    CHANNELS.forEach(function (ch) { totals[ch] = countedSpend(spend[ch], cardId) + rivals[ch]; });
    return Engine.teamResult({ segment: seg, offer: offer, ctrMult: ctrMult, spend: spend,
                               totals: totals, n: n, card: cardId }).profit;
  }

  var options = segments.map(function (seg) {
    var angle = ANGLES.reduce(function (best, a) {
      return Engine.ctrMultiplier(seg, a, team.history) > Engine.ctrMultiplier(seg, best, team.history) ? a : best;
    });
    var ctrMult = Engine.ctrMultiplier(seg, angle, team.history);
    var rivals = {};
    CHANNELS.forEach(function (ch) { rivals[ch] = rivalsLastWeek[seg][ch] + outsideSpend(ch, n, cardId); });

    var best = null;
    OFFERS.forEach(function (offer) {
      var spend = emptySpend(), profit = 0;
      for (var s = 0; s < steps; s++) {
        var bestCh = null, bestGain = -Infinity;
        CHANNELS.forEach(function (ch) {
          spend[ch] += STEP;
          var gain = profitOf(seg, ctrMult, offer, spend, rivals);
          spend[ch] -= STEP;
          if (gain > bestGain) { bestGain = gain; bestCh = ch; }
        });
        if (bestGain <= profit) break;
        spend[bestCh] += STEP;
        profit = bestGain;
      }
      if (best === null || profit > best.profit) {
        best = { profit: profit, decision: { segment: seg, angle: angle, offer: offer, research: research,
                                             spend: { sosial: spend.sosial, search: spend.search, influencer: spend.influencer },
                                             locked: true } };
      }
    });
    return best;
  });

  var top = Math.max.apply(null, options.map(function (o) { return o.profit; }));
  var weights = options.map(function (o) { return Math.exp((o.profit - top) / SEGMENT_NOISE); });
  var roll = rng() * weights.reduce(function (a, b) { return a + b; }, 0);
  for (var i = 0; i < options.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return options[i].decision;
  }
  return options[options.length - 1].decision;
}

// Before any data: rivals spread evenly, spending a middling amount.
function firstWeekGuess(n) {
  var others = (n - 1) / 3;
  var guess = { sosial: others * 2000000, search: others * 500000, influencer: others * 1000000 };
  return emptyTotals(function (ch) { return guess[ch]; });
}

/* ---- One game ----------------------------------------------------------- */

function playGame(kinds, rng, log) {
  var n = kinds.length;
  var teams = kinds.map(newTeam);
  teams.filter(function (t) { return t.kind === "smart" || t.kind === "careful"; })
       .forEach(function (t, i) { t.home = SEGMENTS[i % 3]; });
  var cards = Engine.newGame({ seed: Math.floor(rng() * 4294967296) }).cards;
  var lastTotals = firstWeekGuess(n);

  for (var week = 1; week <= DATA.weeks; week++) {
    var cardId = cards[week - 1];
    var entries = teams.map(function (t, i) {
      var d;
      if (t.kind === "random") {
        d = decideRandom(t, rng);
      } else {
        // Rivals only: take the team's own spend last week out again.
        var seen = emptyTotals(), own = t.last;
        SEGMENTS.forEach(function (seg) {
          CHANNELS.forEach(function (ch) {
            seen[seg][ch] = lastTotals[seg][ch] - (own && own.segment === seg ? own.spend[ch] : 0);
          });
        });
        d = decideSmart(t, rng, n, cardId, week, seen, t.kind === "chaser" ? SEGMENTS : [t.home]);
        if (t.kind === "careful" && own) {
          CHANNELS.forEach(function (ch) {
            d.spend[ch] = Math.floor(((own.spend[ch] + d.spend[ch]) / 2) / STEP) * STEP;
          });
        }
      }
      return { id: i, decision: d, history: t.history };
    });

    var results = Engine.resolveWeek({ teams: entries, card: cardId, n: n });

    lastTotals = emptyTotals();
    results.forEach(function (r, i) {
      var t = teams[i], d = entries[i].decision;
      CHANNELS.forEach(function (ch) { lastTotals[d.segment][ch] += d.spend[ch]; });
      var next = Engine.afterWeek(t, r, week);
      t.cash = next.cash; t.kepuasan = next.kepuasan; t.cut = next.cut;
      t.history = t.history.concat([r.angle]);
      t.totalProfit += r.profit;
      t.last = d;
      log.push({ kind: t.kind, card: cardId, profit: r.profit, cost: r.cost, roas: r.roas,
                 crowd: entries.filter(function (e) { return e.decision.segment === d.segment; }).length });
    });
  }
  return teams;
}

/* ---- Report ------------------------------------------------------------- */

function rp(x) {
  var s = String(Math.abs(Math.round(x))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return "Rp" + (x < 0 ? "-" : "") + s;
}
function pct(part, whole) {
  return whole ? (100 * part / whole).toFixed(1).padStart(5) + "%" : "    –";
}
function mean(list) {
  return list.reduce(function (a, b) { return a + b; }, 0) / list.length;
}
function median(list) {
  var s = list.slice().sort(function (a, b) { return a - b; });
  var m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function lost(rows) {
  return rows.filter(function (r) { return r.profit < 0; }).length;
}

// Plays the games and returns the numbers per kind of team.
function run(kinds, weeks, seed) {
  var rng = Engine.random(seed);
  var log = [], teams = [];
  var games = Math.ceil(weeks / DATA.weeks);
  for (var g = 0; g < games; g++) teams = teams.concat(playGame(kinds, rng, log));

  var out = { games: games, weeks: games * DATA.weeks, teams: kinds.length, kinds: {} };
  kinds.filter(function (k, i) { return kinds.indexOf(k) === i; }).sort().forEach(function (kind) {
    var rows = log.filter(function (r) { return r.kind === kind; });
    var mine = teams.filter(function (t) { return t.kind === kind; });
    var k = DATA.kepuasan;
    out.kinds[kind] = {
      rows: rows, teamWeeks: rows.length,
      lossRate: 100 * lost(rows) / rows.length,
      nothingSpent: rows.filter(function (r) { return r.cost === 0; }).length,
      meanProfit: mean(rows.map(function (r) { return r.profit; })),
      meanSpend: mean(rows.map(function (r) { return r.cost; })),
      medianRoas: median(rows.filter(function (r) { return r.roas !== null; }).map(function (r) { return r.roas; })),
      teamsPlayed: mine.length,
      cut: mine.filter(function (t) { return t.cut; }).length,
      extended: mine.filter(function (t) { return !t.cut && t.totalProfit > 0 && t.kepuasan >= k.extendFrom; }).length,
      gameLoss: mine.filter(function (t) { return t.totalProfit < 0; }).length
    };
  });
  return out;
}

function report(title, kinds, weeks, seed) {
  var out = run(kinds, weeks, seed);
  console.log("\n=== " + title + " ===");
  console.log(out.games + " games, " + out.weeks + " weeks, " + out.teams + " teams per class");
  Object.keys(out.kinds).forEach(function (kind) {
    var k = out.kinds[kind];
    console.log("\n  " + kind + " teams — " + k.teamWeeks + " team-weeks");
    console.log("    lose money in a week       " + pct(lost(k.rows), k.teamWeeks));
    console.log("    spend nothing in a week    " + pct(k.nothingSpent, k.teamWeeks));
    console.log("    average weekly profit      " + rp(k.meanProfit));
    console.log("    average weekly spend       " + rp(k.meanSpend));
    console.log("    median ROAS                " + k.medianRoas.toFixed(2));
    console.log("    game ends: kontrak diputus " + pct(k.cut, k.teamsPlayed));
    console.log("    game ends: diperpanjang    " + pct(k.extended, k.teamsPlayed));
    console.log("    game ends: 8-week loss     " + pct(k.gameLoss, k.teamsPlayed));

    console.log("    lose money, by event card:");
    DATA.cards.forEach(function (c) {
      var sub = k.rows.filter(function (r) { return r.card === c.id; });
      console.log("      " + c.name.padEnd(28) + pct(lost(sub), sub.length));
    });
    console.log("    lose money, by teams in the same segment:");
    for (var crowd = 1; crowd <= kinds.length; crowd++) {
      var sub = k.rows.filter(function (r) { return r.crowd === crowd; });
      if (sub.length) {
        console.log("      " + crowd + " team" + (crowd > 1 ? "s" : " ") + " (" + String(sub.length).padStart(5) +
                    " team-weeks)   " + pct(lost(sub), sub.length));
      }
    }
  });
  return out;
}

function classes(teams) {
  var half = Math.floor(teams / 2);
  function fill(kind, count) {
    var list = [];
    for (var i = 0; i < count; i++) list.push(kind);
    return list;
  }
  return [
    ["All random teams", fill("random", teams)],
    ["All smart teams, spread over the segments", fill("smart", teams)],
    ["All careful teams, spread over the segments", fill("careful", teams)],
    ["All smart teams, chasing the best-looking segment", fill("chaser", teams)],
    ["Half smart, half random", fill("smart", half).concat(fill("random", teams - half))]
  ];
}

// Loss rate per kind of team, for classes of 4 to 8 teams. GDD 6 says the game
// plays the same at any class size.
function sizes(weeks, seed) {
  var counts = [4, 5, 6, 7, 8], table = {}, order = [];
  counts.forEach(function (teams) {
    classes(teams).forEach(function (c) {
      var out = run(c[1], weeks, seed);
      Object.keys(out.kinds).forEach(function (kind) {
        var label = c[0] + (Object.keys(out.kinds).length > 1 ? ": the " + kind + " teams" : "");
        if (!table[label]) { table[label] = {}; order.push(label); }
        table[label][teams] = out.kinds[kind].lossRate;
      });
    });
  });

  console.log("\n=== Lose money in a week, by class size (" + weeks + " weeks each) ===\n");
  console.log("  " + "".padEnd(54) + counts.map(function (t) { return (t + " teams").padStart(9); }).join("") + "   spread");
  order.forEach(function (label) {
    var rates = counts.map(function (t) { return table[label][t]; });
    var spread = Math.max.apply(null, rates) - Math.min.apply(null, rates);
    console.log("  " + label.padEnd(54) + rates.map(function (r) { return (r.toFixed(1) + "%").padStart(9); }).join("") +
                (spread.toFixed(1) + " pts").padStart(11));
  });
  return table;
}

function main(argv) {
  var a = { weeks: 1000, teams: 6, seed: 1, sizes: false };
  for (var i = 0; i < argv.length; i++) {
    if (argv[i] === "--sizes") a.sizes = true;
    else if (/^--(weeks|teams|seed)$/.test(argv[i]) && /^\d+$/.test(argv[i + 1] || "")) a[argv[i].slice(2)] = Number(argv[++i]);
    else { console.error("Usage: node balance.js [--weeks N] [--teams N] [--seed N] [--sizes]"); process.exit(2); }
  }

  classes(a.teams).forEach(function (c) { report(c[0], c[1], a.weeks, a.seed); });
  if (a.sizes) sizes(a.weeks, a.seed);
}

if (require.main === module) main(process.argv.slice(2));

module.exports = { run: run, classes: classes, sizes: sizes };
