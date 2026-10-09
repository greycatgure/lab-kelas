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
