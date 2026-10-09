#!/usr/bin/env python3
"""Balance check for Agensi Pemasaran. The model follows GDD.md sections 4-8.

Plays full 8-week games until the requested number of weeks is reached, with
four kinds of class, and reports how often a team loses money in a week.

    python3 balance.py                  # 1,000 weeks, 6 teams
    python3 balance.py --teams 8 --weeks 2000 --seed 7
    python3 balance.py --examples       # the worked examples in GDD 5.4
    python3 balance.py --dump           # write fixtures.js for tests.js

Random team: every decision picked at random, any amount of budget.
Smart team:  knows the fit table and the pool sizes, reads this week's event
             card, buys Intip pesaing from week 2, assumes rivals repeat last
             week, and adds budget in Rp250.000 steps only while the next step
             still adds profit. It keeps one segment for the whole game, and
             smart teams spread themselves evenly over the three segments.
Chaser team: the same, but every week it moves to the segment that looked
             best last week.
"""
import argparse
import math
import random
import statistics

# ---- GDD 5.1 base numbers ---------------------------------------------------
SEGMENTS = ["Mahasiswa", "Pekerja kantoran", "Keluarga & komunitas"]
CHANNELS = ["Media sosial", "Search", "Influencer lokal"]
ANGLES = ["Harga hemat", "Rasa & kualitas", "Suasana & tempat"]

AOV = [25_000, 45_000, 80_000]
CVR_BASE = [0.06, 0.072, 0.054]
CTR_BASE = [0.02, 0.07, 0.035]
CVR_CHANNEL = [1.0, 1.3, 1.2]
K_PER_TEAM = [1_000_000, 400_000, 600_000]
POOL_PER_TEAM = [  # [segment][channel]
    [80_000, 2_000, 30_000],
    [40_000, 5_000, 12_000],
    [30_000, 3_000, 12_000],
]
FIT = [  # [segment][angle]
    [1.2, 0.7, 1.0],
    [1.0, 1.2, 0.7],
    [0.7, 1.0, 1.2],
]
BOSAN = [1.0, 0.9, 0.8]
HPP = 0.35

# GDD 4: name, CVR multiplier per segment, price paid, order size
OFFERS = [
    ("Tanpa promo", [1.0, 1.0, 1.0], 1.00, 1.0),
    ("Diskon 10%", [1.3, 1.2, 1.2], 0.90, 1.0),
    ("Diskon 25%", [1.7, 1.5, 1.5], 0.75, 1.0),
    ("Paket berdua", [0.6, 0.7, 0.9], 0.90, 1.6),
]
DISCOUNTS = (1, 2)  # offers that get the Promo tanggal kembar bonus

RESEARCH_COSTS = [300_000, 300_000, 200_000, 300_000, 0]
INTIP_PESAING = 300_000
STEP = 250_000
SEGMENT_NOISE = 500_000  # chaser teams: how loosely they follow the best-looking segment

# ---- GDD 7 event cards ------------------------------------------------------
CARDS = {
    0: "Tanpa kartu",
    1: "Gerai baru dibuka",
    2: "Musim ujian kampus",
    3: "Tanggal gajian",
    4: "Harga biji kopi naik",
    5: "Kopi Fajar buka di sebelah",
    6: "Algoritma berubah",
    7: "Video viral",
    8: "Promo tanggal kembar",
}

# ---- GDD 8 ------------------------------------------------------------------
WEEKS = 8
BUDGET = 5_000_000
BUDGET_HAPPY = 6_000_000
BUDGET_UNHAPPY = 4_000_000
BUDGET_PERCOBAAN = 3_000_000
KEPUASAN_START = 50


def rnd(x):
    return int(math.floor(x + 0.5))


def effective(spend, card):
    """Promo tanggal kembar: every rupiah counts as Rp0,80."""
    return spend * 0.8 if card == 8 else spend


def outside_spend(ch, n, card):
    """Kopi Fajar: an outside buyer in every Media sosial pool."""
    return 1_000_000 * n if card == 5 and ch == 0 else 0


def funnel(seg, ctr_mult, offer, spend, rivals, n, card, research_cost=0):
    """One team's week. `rivals[ch]` is the effective spend of everyone else
    in the same pool, the outside buyer included. GDD 5.2."""
    _, offer_cvr, price, size = OFFERS[offer]
    reach = clicks = conv = 0
    for ch in range(3):
        s = effective(spend[ch], card)
        if s <= 0:
            continue
        pool = POOL_PER_TEAM[seg][ch] * n
        if card == 1:
            pool *= 1.2
        if card == 7 and ch == 2:
            pool *= 1.5
        total = s + rivals[ch]
        r = rnd(pool * (1 - math.exp(-total / (K_PER_TEAM[ch] * n))) * s / total)

        ctr = CTR_BASE[ch] * ctr_mult
        if card == 6 and ch == 0:
            ctr *= 0.7
        c = rnd(r * ctr)

        cvr = CVR_BASE[seg] * CVR_CHANNEL[ch] * offer_cvr[seg]
        if card == 2 and seg == 0:
            cvr *= 1.3
        if card == 3 and seg in (1, 2):
            cvr *= 1.2
        if card == 8 and offer in DISCOUNTS:
            cvr *= 1.3

        reach += r
        clicks += c
        conv += rnd(c * cvr)

    hpp_rate = 0.45 if card == 4 else HPP
    revenue = rnd(conv * AOV[seg] * price * size)
    hpp = rnd(conv * AOV[seg] * hpp_rate * size)
    cost = sum(spend) + research_cost
    return {
        "reach": reach, "clicks": clicks, "conv": conv,
        "revenue": revenue, "hpp": hpp, "cost": cost,
        "profit": revenue - hpp - cost,
        "roas": revenue / cost if cost else None,
        "cac": cost / conv if conv else None,
    }


def resolve_week(decisions, n, card):
    """All teams together in the shared market. GDD 6."""
    totals = [[outside_spend(ch, n, card) for ch in range(3)] for _ in range(3)]
    for d in decisions:
        for ch in range(3):
            totals[d["seg"]][ch] += effective(d["spend"][ch], card)
    results = []
    for d in decisions:
        rivals = [totals[d["seg"]][ch] - effective(d["spend"][ch], card) for ch in range(3)]
        results.append(funnel(d["seg"], d["ctr_mult"], d["offer"], d["spend"],
                              rivals, n, card, d["research"]))
    return results


# ---- Teams ------------------------------------------------------------------
class Team:
    def __init__(self, kind):
        self.kind = kind
        self.cash = BUDGET
        self.kepuasan = KEPUASAN_START
        self.cut = False
        self.last_angle = None
        self.streak = 0
        self.total_profit = 0

    def ctr_mult(self, seg, angle):
        streak = self.streak + 1 if angle == self.last_angle else 1
        return FIT[seg][angle] * BOSAN[min(streak, 3) - 1]

    def use_angle(self, angle):
        self.streak = self.streak + 1 if angle == self.last_angle else 1
        self.last_angle = angle


def decide_random(team, rng):
    seg = rng.randrange(3)
    angle = rng.randrange(3)
    research = rng.choice(RESEARCH_COSTS)
    research = research if research <= team.cash else 0
    steps = rng.randint(0, (team.cash - research) // STEP)
    spend = [0, 0, 0]
    for _ in range(steps):
        spend[rng.randrange(3)] += STEP
    return {"seg": seg, "angle": angle, "offer": rng.randrange(4),
            "spend": spend, "research": research}


def decide_smart(team, rng, n, card, week, last_totals, segments):
    """Best budget, offer and sudut pesan against last week's market, in one
    of `segments`: the best-looking one most of the time, not always."""
    research = INTIP_PESAING if week > 1 and team.cash >= INTIP_PESAING else 0
    steps = (team.cash - research) // STEP
    options = []
    for seg in segments:
        angle = max(range(3), key=lambda a: team.ctr_mult(seg, a))
        ctr_mult = team.ctr_mult(seg, angle)
        rivals = [last_totals[seg][ch] + outside_spend(ch, n, card) for ch in range(3)]
        best = None
        for offer in range(4):
            spend = [0, 0, 0]
            profit = 0
            for _ in range(steps):
                gains = []
                for ch in range(3):
                    spend[ch] += STEP
                    gains.append(funnel(seg, ctr_mult, offer, spend, rivals, n, card)["profit"])
                    spend[ch] -= STEP
                ch = max(range(3), key=lambda c: gains[c])
                if gains[ch] <= profit:
                    break
                spend[ch] += STEP
                profit = gains[ch]
            if best is None or profit > best[0]:
                best = (profit, {"seg": seg, "angle": angle, "offer": offer,
                                 "spend": spend[:], "research": research})
        options.append(best)
    top = max(o[0] for o in options)
    weights = [math.exp((o[0] - top) / SEGMENT_NOISE) for o in options]
    return rng.choices(options, weights)[0][1]


def first_week_guess(n):
    """Before any data: rivals spread evenly, spending a middling amount."""
    others = (n - 1) / 3
    return [[others * 2_000_000, others * 500_000, others * 1_000_000] for _ in range(3)]


def play_game(kinds, rng, log):
    n = len(kinds)
    teams = [Team(k) for k in kinds]
    for i, t in enumerate(t for t in teams if t.kind == "smart"):
        t.home = i % 3
    middle = [2, 3, 4, 5, 6, 7]
    rng.shuffle(middle)
    cards = [1] + middle + [8]
    last_totals = first_week_guess(n)

    for week in range(1, WEEKS + 1):
        card = cards[week - 1]
        decisions = []
        for i, t in enumerate(teams):
            if t.kind != "random":
                # Rivals only: take the team's own spend last week out again.
                seen = [row[:] for row in last_totals]
                if week > 1:
                    for ch in range(3):
                        seen[t.last["seg"]][ch] -= t.last["spend"][ch]
                segments = [t.home] if t.kind == "smart" else [0, 1, 2]
                d = decide_smart(t, rng, n, card, week, seen, segments)
            else:
                d = decide_random(t, rng)
            d["ctr_mult"] = t.ctr_mult(d["seg"], d["angle"])
            decisions.append(d)

        results = resolve_week(decisions, n, card)

        last_totals = [[0, 0, 0] for _ in range(3)]
        for t, d, r in zip(teams, decisions, results):
            for ch in range(3):
                last_totals[d["seg"]][ch] += d["spend"][ch]
            t.last = d
            t.use_angle(d["angle"])
            t.cash -= r["cost"]
            t.total_profit += r["profit"]

            # GDD 8: the client reacts to how much was won or lost.
            if r["profit"] >= 1_000_000:
                t.kepuasan += 10
            elif r["profit"] > 0:
                t.kepuasan += 5
            elif r["profit"] == 0 or r["profit"] >= -500_000:
                t.kepuasan -= 5
            elif r["profit"] >= -1_500_000:
                t.kepuasan -= 10
            else:
                t.kepuasan -= 15
            t.kepuasan = max(0, min(100, t.kepuasan))
            if t.kepuasan == 0:
                t.cut = True

            if t.cut:
                t.cash += BUDGET_PERCOBAAN
            elif t.kepuasan >= 80:
                t.cash += BUDGET_HAPPY
            elif t.kepuasan <= 30:
                t.cash += BUDGET_UNHAPPY
            else:
                t.cash += BUDGET

            log.append({"kind": t.kind, "card": card, "seg": d["seg"],
                        "crowd": sum(1 for x in decisions if x["seg"] == d["seg"]),
                        **r})
    return teams


# ---- Report -----------------------------------------------------------------
def rp(x):
    return "Rp" + f"{rnd(x):,}".replace(",", ".")


def pct(part, whole):
    return f"{100 * part / whole:5.1f}%" if whole else "    –"


def report(title, kinds, weeks, rng):
    log, teams = [], []
    games = math.ceil(weeks / WEEKS)
    for _ in range(games):
        teams += play_game(kinds, rng, log)

    print(f"\n=== {title} ===")
    print(f"{games} games, {games * WEEKS} weeks, {len(kinds)} teams per class")
    for kind in sorted(set(kinds)):
        rows = [r for r in log if r["kind"] == kind]
        mine = [t for t in teams if t.kind == kind]
        lost = [r for r in rows if r["profit"] < 0]
        roas = [r["roas"] for r in rows if r["roas"] is not None]
        cut = sum(1 for t in mine if t.cut)
        kept = sum(1 for t in mine if not t.cut and t.total_profit > 0 and t.kepuasan >= 50)
        print(f"\n  {kind} teams — {len(rows)} team-weeks")
        print(f"    lose money in a week       {pct(len(lost), len(rows))}")
        print(f"    spend nothing in a week    {pct(sum(1 for r in rows if r['cost'] == 0), len(rows))}")
        print(f"    average weekly profit      {rp(statistics.mean(r['profit'] for r in rows))}")
        print(f"    average weekly spend       {rp(statistics.mean(r['cost'] for r in rows))}")
        print(f"    median ROAS                {statistics.median(roas):.2f}")
        print(f"    game ends: kontrak diputus {pct(cut, len(mine))}")
        print(f"    game ends: diperpanjang    {pct(kept, len(mine))}")
        print(f"    game ends: 8-week loss     {pct(sum(1 for t in mine if t.total_profit < 0), len(mine))}")

        print("    lose money, by event card:")
        for card in range(1, 9):
            sub = [r for r in rows if r["card"] == card]
            print(f"      {CARDS[card]:<28}{pct(sum(1 for r in sub if r['profit'] < 0), len(sub))}")
        print("    lose money, by teams in the same segment:")
        for crowd in range(1, len(kinds) + 1):
            sub = [r for r in rows if r["crowd"] == crowd]
            if sub:
                print(f"      {crowd} team{'s' if crowd > 1 else ' '} ({len(sub):>5} team-weeks)   "
                      f"{pct(sum(1 for r in sub if r['profit'] < 0), len(sub))}")


def examples():
    """GDD 5.4: class of 6, no event card."""
    n, card = 6, 0
    print("Worked example — Team A")
    for ch, spend, rivals in ((0, [3_000_000, 0, 0], [3_000_000, 0, 0]),
                              (2, [0, 0, 1_500_000], [0, 0, 0])):
        r = funnel(0, FIT[0][0], 1, spend, rivals, n, card)
        print(f"  {CHANNELS[ch]:<17} reach {r['reach']:>7}  clicks {r['clicks']:>5}  conversions {r['conv']:>4}")
    r = funnel(0, FIT[0][0], 1, [3_000_000, 0, 1_500_000], [3_000_000, 0, 0], n, card, 200_000)
    show(r)

    print("Crowded example — four teams, kurang cocok, tanpa promo")
    r = funnel(0, FIT[0][1], 0, [3_000_000, 0, 0], [9_000_000, 0, 0], n, card)
    show(r)


def show(r):
    print(f"  total             reach {r['reach']:>7}  clicks {r['clicks']:>5}  conversions {r['conv']:>4}")
    print(f"  revenue {rp(r['revenue'])}  HPP {rp(r['hpp'])}  marketing cost {rp(r['cost'])}")
    print(f"  profit {rp(r['profit'])}  CAC {rp(r['cac'])}  ROAS {r['roas']:.2f}\n")


# ---- Fixtures for tests.js -------------------------------------------------
SEGMENT_IDS = ["mahasiswa", "pekerja", "keluarga"]
CHANNEL_IDS = ["sosial", "search", "influencer"]
ANGLE_IDS = ["harga", "rasa", "suasana"]
OFFER_IDS = ["tanpa", "diskon10", "diskon25", "paket"]
RESEARCH_IDS = ["pelanggan", "pesaing", "kabar", "peta", "lewati"]


def dump(path, weeks, seed):
    """Random weeks, with the results this script gives, for engine.js to
    replay. One line per week."""
    import json
    rng = random.Random(seed)
    lines = []
    for _ in range(weeks):
        n = rng.randint(4, 8)
        card = rng.randint(0, 8)
        decisions, teams = [], []
        for _ in range(n):
            seg, angle, offer = rng.randrange(3), rng.randrange(3), rng.randrange(4)
            research = rng.randrange(5)
            spend = [0, 0, 0]
            for _ in range(rng.randint(0, 28)):
                spend[rng.randrange(3)] += STEP
            streak = rng.randint(1, 4)
            other = rng.choice([a for a in range(3) if a != angle])
            history = [ANGLE_IDS[other]] * rng.randint(0, 2) + [ANGLE_IDS[angle]] * (streak - 1)
            decisions.append({"seg": seg, "offer": offer, "spend": spend,
                              "research": RESEARCH_COSTS[research],
                              "ctr_mult": FIT[seg][angle] * BOSAN[min(streak, 3) - 1]})
            teams.append({"segment": SEGMENT_IDS[seg], "angle": ANGLE_IDS[angle],
                          "offer": OFFER_IDS[offer], "research": RESEARCH_IDS[research],
                          "spend": spend, "history": history})
        for team, r in zip(teams, resolve_week(decisions, n, card)):
            team["expected"] = [r["reach"], r["clicks"], r["conv"], r["revenue"],
                                r["hpp"], r["cost"], r["profit"]]
        lines.append(json.dumps({"n": n, "card": card, "teams": teams}, separators=(",", ":")))
    with open(path, "w") as f:
        f.write("/* Written by `python3 balance.py --dump`. Do not edit by hand.\n")
        f.write(f"   {weeks} random weeks (seed {seed}) with the results balance.py gives.\n")
        f.write("   expected: [reach, clicks, conversions, revenue, HPP, marketing cost, profit] */\n")
        f.write("var FIXTURES = [\n" + ",\n".join(lines) + "\n];\n\n")
        f.write('if (typeof module !== "undefined" && module.exports) {\n  module.exports = FIXTURES;\n}\n')
    print(f"wrote {path}: {weeks} weeks, {sum(1 for _ in lines)} lines")


def main():
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    p.add_argument("--weeks", type=int, default=1000)
    p.add_argument("--teams", type=int, default=6)
    p.add_argument("--seed", type=int, default=1)
    p.add_argument("--examples", action="store_true")
    p.add_argument("--dump", action="store_true", help="write fixtures.js (200 random weeks)")
    a = p.parse_args()

    if a.dump:
        import os
        dump(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fixtures.js"), 200, a.seed)
        return

    if a.examples:
        examples()
        return

    half = a.teams // 2
    report("All random teams", ["random"] * a.teams, a.weeks, random.Random(a.seed))
    report("All smart teams, spread over the segments", ["smart"] * a.teams, a.weeks, random.Random(a.seed))
    report("All smart teams, chasing the best-looking segment", ["chaser"] * a.teams, a.weeks, random.Random(a.seed))
    report("Half smart, half random",
           ["smart"] * half + ["random"] * (a.teams - half), a.weeks, random.Random(a.seed))


if __name__ == "__main__":
    main()
