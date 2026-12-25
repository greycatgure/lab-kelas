# Agensi Pemasaran — Game Design Document

Status: design draft, no game code yet. All numbers are starting values to be
tuned in a playtest. `balance.py` in this folder plays the model in bulk and
reproduces the worked examples in 5.4 (`python3 balance.py --examples`).

This document is written in English for the people building the game. Every
name a student will see on screen (rooms, buttons, cards, options) is given in
Bahasa Indonesia and should be used exactly as written here.

---

## 1. Summary

**Agensi Pemasaran** is a class-wide marketing simulation for the Pemasaran
Digital course. Each student team runs a small digital marketing agency. Their
client is **Kopi Senja**, a coffee chain opening outlets in Palembang. Every
team handles one outlet, and all outlets fight for the same people in the same
city.

The game runs for **8 rounds, one per week**. Each week a team walks through a
small 3D office, makes at most five decisions, and locks them. When the
lecturer closes the round, all teams' decisions are resolved together in one
shared market, and the results appear in the market hall.

At the end of week 8, Kopi Senja gives its yearly contract to one agency.

### What students should learn

- How a funnel works: reach → clicks → conversions → revenue.
- What CAC and ROAS mean, and why a high ROAS is not the same as a high profit.
- Diminishing returns: the second million rupiah buys less than the first.
- Message–market fit: the same ad works differently on different segments.
- Competition: your result depends on what other agencies do, not only on you.

### Fixed constraints

| Constraint | Consequence for the design |
| --- | --- |
| Played on students' own phones, including iPhones | Portrait layout, one-thumb play, no hover, no keyboard needed in the 3D view |
| Graphics must stay light | Low-poly models; one small texture per model kit; models and sounds under 2,5 MB in all; nothing drawn while the office is out of view |
| Text in plain Bahasa Indonesia | Short sentences; CAC, ROAS, CTR, budget stay in English |
| Results saved to a Google Sheet | The Sheet is also the shared market: all teams read and write the same class data |
| One round per week | A round must be playable in 15–20 minutes, in class or at home |

---

## 2. Players, teams and the weekly rhythm

- A class has **4 to 8 teams** of **3 to 5 students**. The number of teams is
  called **N** and is used in the market formulas.
- Each student opens the game on their own phone and joins with a class code,
  a team name and their own name.
- All members of a team see the same agency. Any member can change a decision
  while the round is open. The last saved choice counts.
- One member presses **Kunci keputusan** in the team war room. The team can
  unlock and change again until the round is closed.

### One round

1. **Lecturer opens the week.** The event card for the week is shown to
   everyone.
2. **Teams play.** They visit the rooms, make up to five decisions, and lock.
3. **Lecturer closes the week.** All locked decisions are resolved together.
4. **Results appear** in the market hall: each team's own funnel in full, plus
   the class ranking.

If a team has not locked when the week is closed, no ads run for that team that
week (Rp0 budget iklan, Rp0 revenue) and the client is unhappy (see section 8).
A report the team already bought that week is still paid for.

---

## 3. The office: six rooms

The office is one floor, drawn in 3D as **one map**: a corridor with three
rooms on each side. It is built from Kenney's models (Furniture Kit, Mini
Characters). The camera looks down at an angle and follows the student's
avatar.

```
   Lobi Klien   Lab Riset   Studio Konten
   ─────────────── koridor ───────────────
   Meja Iklan   Ruang Tim   Aula Pasar
```

- **Walking.** Tap any floor, in any room, and the avatar finds its own way
  there through the door openings and the corridor.
- **The office fills the screen.** Only the top bar (minggu, budget, Kepuasan
  klien) and the bottom list stay around it. Everything else pops up over
  the picture, so it plays like a game and the page itself never scrolls.
- **The task bar.** A bar at the bottom of the picture always says what to do
  next ("Tugas 2 dari 5 — Riset di Lab Riset") with one button, **Ke sana**,
  that walks the avatar there. In the room of the next task it says what to
  tap ("Ketuk meja riset untuk membuka Riset") with a **Buka** button. When
  all five are chosen it points to locking in Ruang Tim, and after that to
  the results in Aula Pasar.
- **The thing to tap.** Each room has one marked thing. Tapping it, from
  anywhere, walks the avatar to it, and the room's screen **pops up over the
  lower part of the picture**; the view shifts so the avatar stays visible
  above it. **Tutup** closes the pop-up to walk on. Walking into a room does
  not open its screen by itself.
- **The week's event card** pops up once when a new week starts, with the
  budget for the week and a **Mulai minggu** button. It waits while results
  are being read.
- **The client talks.** In the lobby, a speech bubble over the client gives
  the start of this week's brief.
- **Sounds.** Four short sounds: a click for every button, one when a task is
  finished (a new tick in the list), one when the week is locked, and one
  when the event card appears. **Suara: nyala / mati** on the picture turns
  them off, and the choice is remembered; a classroom of forty phones may
  want them off.
- **Around the office.** Cups, mugs and pastries on the tables (it is a coffee
  client), small buildings in the distance behind the two outer walls, and a
  terrace with a parasol at the open end of the corridor.
- **A market corner in Aula Pasar.** Beside the results screen: a cashier at
  a till, a drinks fridge, a bread stand and a shopping cart. The colleague
  who walks the corridor comes in as a customer, waits at the till and
  leaves again. It makes the room read as "the market" where the week's
  sales happen.
- **Walking never fails silently.** Furniture is arranged so that every room
  has a lane to walk in. If a student taps a spot that is walled in by
  furniture, the avatar goes to the nearest place it can reach.
- **Lihat seluruh kantor.** A button zooms out to show every room at once, and
  back (**Ikuti tokoh**).
- **Low walls.** Only the two outer walls are full height. Walls between rooms
  are low, or they would hide the room behind them from this camera.
- **Life.** A client stands at the reception desk, a guest sits on the lobby
  sofa, a colleague stands in Ruang Tim and another walks the corridor. Wall
  signs and screens (the Kopi Senja sign, a chart, the class ranking) are
  drawn by the page itself.

| Room | Thing to tap | Opens |
| --- | --- | --- |
| Lobi Klien | meja resepsionis | Penawaran |
| Lab Riset | meja riset | Riset |
| Studio Konten | kamera | Sudut pesan |
| Meja Iklan | meja iklan | Budget iklan |
| Ruang Tim | meja tim | Segmen sasaran |
| Aula Pasar | papan hasil | the results |

The office is drawn all the time while it is on screen, because the people in
it move. It stops drawing when it is scrolled out of view or the page is in
the background.

| # | Room (on screen) | Purpose | Decision made here |
| --- | --- | --- | --- |
| 1 | **Lobi Klien** | Meet the Kopi Senja owner. Read the weekly brief, the event card, the budget and the client's mood. | **Penawaran** |
| 2 | **Lab Riset** | Buy one research report. Read past reports and your own past results. | **Riset** |
| 3 | **Studio Konten** | Choose what this week's content says. | **Sudut pesan** |
| 4 | **Meja Iklan** | Put the budget into channels. A live meter shows money left. | **Budget iklan** |
| 5 | **Ruang Tim** | Choose who to aim at, check the summary of all five decisions, lock. | **Segmen sasaran** + Kunci keputusan |
| 6 | **Aula Pasar** | The shared market. Last week's results, the class ranking, how crowded each segment was. | none |

A small list of the five decisions stays at the bottom of the screen with a
tick beside each finished one, so a student can also jump straight to a room
without walking: the room's screen opens at once, and the avatar is put at
that room's thing to tap. This list is the fallback for weak phones: the game
is fully playable from it with the 3D view turned off.

**3D on and off.** The 3D view is on by default, and the student can turn it
off (**Matikan 3D**) and on again (**Nyalakan tampilan 3D**); the choice is
remembered on the phone. It starts off when the phone asks for less motion.
It turns itself off, with a short message, when the phone draws fewer than 18
frames a second, and the game simply goes on without it when Three.js, its
GLTF loader or any model file cannot be loaded.

---

## 4. Decisions per round (maximum 5)

Each decision is one screen with one choice. Rooms can be visited in any order.

### Decision 1 — Penawaran (Lobi Klien)

The offer Kopi Senja runs this week. The client pays for the discount, so it
changes both how many people buy and how much each order earns.

| Option | Orders (CVR ×) | Price paid | Notes |
| --- | --- | --- | --- |
| Tanpa promo | ×1,0 | 100% | |
| Diskon 10% | ×1,2 (Mahasiswa ×1,3) | 90% | |
| Diskon 25% | ×1,5 (Mahasiswa ×1,7) | 75% | Raises ROAS, lowers profit per order |
| Paket berdua | ×0,7 (Keluarga ×0,9, Mahasiswa ×0,6) | 90% | Each order is 1,6 normal orders in size |

### Decision 2 — Riset (Lab Riset)

Buy one report, or skip. The cost comes out of the same budget as ads.

| Report | Cost | What it shows |
| --- | --- | --- |
| Riset pelanggan | Rp300.000 | For one segment the team picks: which sudut pesan is cocok / biasa / kurang cocok, and how many more or fewer orders each penawaran brings (for example "Diskon 10%: pesanan +30%") |
| Intip pesaing | Rp300.000 | Last week's segmen sasaran and budget per channel of every team |
| Kabar pasar | Rp200.000 | Next week's event card, one week early |
| Peta channel | Rp300.000 | For one segment: how many people each channel can reach, and how full each channel was last week |
| Lewati | Rp0 | Nothing |

Reports stay in the lab for the rest of the game. The fit table and the market
sizes in section 5 are **hidden from students**; research is how they find them.

### Decision 3 — Sudut pesan (Studio Konten)

What the content talks about. One choice:

- **Harga hemat**
- **Rasa & kualitas**
- **Suasana & tempat**

Using the same sudut pesan several weeks in a row makes people tired of it
(see *bosan* in section 5).

### Decision 4 — Budget iklan (Meja Iklan)

Three steppers, in steps of Rp250.000:

- **Media sosial** (iklan Instagram dan TikTok)
- **Search** (iklan Google)
- **Influencer lokal**

The team may spend less than it has. Money not spent stays with the team for
later weeks. The team may not spend more than it has.

### Decision 5 — Segmen sasaran (Ruang Tim)

Who all of this week's ads aim at. One choice:

- **Mahasiswa**
- **Pekerja kantoran**
- **Keluarga & komunitas**

---

## 5. The model

### 5.1 Base numbers

**Segments**

| Segment | Normal order value (AOV) | Base CVR |
| --- | --- | --- |
| Mahasiswa | Rp25.000 | 6% |
| Pekerja kantoran | Rp45.000 | 7,2% |
| Keluarga & komunitas | Rp80.000 | 5,4% |

**Channels**

| Channel | Base CTR | CVR multiplier | Saturation K, per team |
| --- | --- | --- | --- |
| Media sosial | 2,0% | ×1,0 | Rp1.000.000 |
| Search | 7,0% | ×1,3 | Rp400.000 |
| Influencer lokal | 3,5% | ×1,2 | Rp600.000 |

**Pool: people who can be reached in one week, per team**

| | Media sosial | Search | Influencer lokal |
| --- | --- | --- | --- |
| Mahasiswa | 80.000 | 2.000 | 30.000 |
| Pekerja kantoran | 40.000 | 5.000 | 12.000 |
| Keluarga & komunitas | 30.000 | 3.000 | 12.000 |

**Fit between sudut pesan and segment (multiplies CTR)**

| | Harga hemat | Rasa & kualitas | Suasana & tempat |
| --- | --- | --- | --- |
| Mahasiswa | 1,2 | 0,7 | 1,0 |
| Pekerja kantoran | 1,0 | 1,2 | 0,7 |
| Keluarga & komunitas | 0,7 | 1,0 | 1,2 |

**Bosan (creative fatigue, multiplies CTR)** — counted on how many weeks in a
row the team has used the same sudut pesan: week 1 ×1,0, week 2 ×0,9, week 3
and later ×0,8. Using a different sudut pesan for one week resets the count,
and so does a week in which the team ran no ads.

**Cost of goods (HPP):** 35% of the normal order value.

### 5.2 Formulas

For one team, one channel, one week. `S` is the team's spend on that channel.
`Pool` and `K` are the per-team values above **multiplied by N**, the number of
teams in the class.

**Reach** — with diminishing returns, shared with every team in the same pool
(section 6 explains the sharing):

```
T          = total spend of all teams aiming at the same segment on the same channel
ReachTotal = Pool × (1 − e^(−T / K))
Reach      = ReachTotal × (S / T)
```

**Clicks**

```
CTR    = CTR base (channel) × Fit (sudut pesan, segment) × Bosan
Clicks = Reach × CTR
```

**Conversions** (orders from new customers)

```
CVR         = CVR base (segment) × CVR multiplier (channel) × CVR multiplier (penawaran)
Conversions = Clicks × CVR
```

Reach, clicks and conversions are each rounded to a whole number per channel,
then added across the three channels.

**Money**

```
Revenue            = Conversions × AOV × price paid × order size
HPP                = Conversions × AOV × 35% × order size
Marketing cost     = Budget iklan (three channels) + Riset
Profit             = Revenue − HPP − Marketing cost
CAC                = Marketing cost ÷ Conversions
ROAS               = Revenue ÷ Marketing cost
```

`order size` is 1,6 for Paket berdua and 1 otherwise. Event cards multiply one
of the values above for one week (section 7).

Because HPP is 35%, a team with no promo breaks even at **ROAS 1,54**, not at
ROAS 1. With Diskon 10% or Paket berdua break-even moves to ROAS 1,64, and
with Diskon 25% to ROAS 1,88. This is the main "ROAS is not profit" lesson and
the results screen should say it in words.

### 5.3 Diminishing returns, in numbers

Mahasiswa on Media sosial in a class of 6 teams (Pool 480.000, K Rp6.000.000):

| Total spend in the pool | People reached | Reached per Rp1.000 |
| --- | --- | --- |
| Rp1.500.000 | 106.176 | 71 |
| Rp3.000.000 | 188.865 | 63 |
| Rp6.000.000 | 303.418 | 51 |
| Rp12.000.000 | 415.039 | 35 |
| Rp18.000.000 | 456.102 | 25 |

Doubling the money never doubles the reach, and the pool can never be reached
completely.

### 5.4 Worked example

Class of 6 teams, no event effect. Team A chooses:

- Segmen sasaran: Mahasiswa
- Sudut pesan: Harga hemat (fit 1,2; first week, so bosan ×1,0)
- Penawaran: Diskon 10% (Mahasiswa ×1,3; price paid 90%)
- Budget iklan: Media sosial Rp3.000.000, Influencer lokal Rp1.500.000, Search Rp0
- Riset: Kabar pasar, Rp200.000

One other team also aims at Mahasiswa, with Rp3.000.000 on Media sosial only.

| Step | Media sosial | Influencer lokal |
| --- | --- | --- |
| Pool × N | 480.000 | 180.000 |
| K × N | Rp6.000.000 | Rp3.600.000 |
| T (all teams) | Rp6.000.000 | Rp1.500.000 |
| ReachTotal | 303.418 | 61.337 |
| Team A's share S / T | 50% | 100% |
| **Reach** | 151.709 | 61.337 |
| CTR | 2,0% × 1,2 = 2,4% | 3,5% × 1,2 = 4,2% |
| **Clicks** | 3.641 | 2.576 |
| CVR | 6% × 1,0 × 1,3 = 7,8% | 6% × 1,2 × 1,3 = 9,36% |
| **Conversions** | 284 | 241 |

Totals for the week:

- Reach 213.046 · Clicks 6.217 · Conversions 525
- Revenue = 525 × Rp25.000 × 90% = **Rp11.812.500**
- HPP = 525 × Rp25.000 × 35% = Rp4.593.750
- Marketing cost = Rp4.500.000 + Rp200.000 = Rp4.700.000
- **Profit = Rp2.518.750**
- **CAC = Rp8.952**
- **ROAS = 2,51**

This is a good week: the fit is right and only two of six teams are in the
segment. If four teams crowd the same pool with Rp3.000.000 each and Team A's
sudut pesan is kurang cocok (0,7) with no promo, the same Rp3.000.000 on Media
sosial gives 103.760 reach, 1.453 clicks, 87 conversions, CAC Rp34.483,
ROAS 0,72 and a **loss of Rp1.586.250**.

### 5.5 Balance: the accepted numbers

Two things were changed on 8 Oct 2026, after looking at what made the game
hard:

- **The margin.** HPP went from 40% to 35% of the normal order value (45%
  under the card Harga biji kopi naik). Break-even with no promo moved from
  ROAS 1,67 to 1,54.
- **The client's reaction to a loss.** It used to be the same −15 for a loss
  of Rp1 and a loss of Rp5.000.000, so one unlucky week cancelled three good
  ones and most weak teams lost their contract. It now depends on how much
  was won or lost (section 8).

Base CVR (6% / 7,2% / 5,4%) and everything else stayed as they were.

This is what the numbers give, and what `node balance.js` must keep showing
(6 teams, 1.000 weeks, seed 1). A change of more than 3 points in a loss rate
means a rule or a number has changed and this table needs a new decision.

| Class | Lose money in a week | Kontrak diputus | Kontrak diperpanjang |
| --- | --- | --- | --- |
| All random teams | 58,5% | 14,5% | 18,5% |
| All smart teams, spread over the segments | 0,0% | 0% | 100% |
| All careful teams, spread over the segments | 0,0% | 0% | 100% |
| All smart teams, chasing the best-looking segment | 48,4% | 0% | 29,9% |
| Half and half: the random teams | 64,2% | 25,6% | 7,2% |
| Half and half: the smart teams | 5,6% | 0% | 100% |

Before the change the first row read 64,3% / 74,9% / 2,0%: careless play
loses money about as often as before, but it no longer ends the contract for
three teams in four.

The kinds of team are described at the top of `balance.js`. Smart and careful
teams know the hidden tables from week 1, so they are an upper limit, not a
forecast; a real class should land between the random and the smart rows.

Class size: careful teams lose money in 0–3% of weeks at every size from 4 to
8 teams. Plain smart teams still overshoot in classes of 7 or 8 (12% of
weeks), which is a habit of that simulated team, not of the rules (task 18 in
`PLAN.md`).

---

## 6. How teams share one market

There is one city and one audience. For each pair of segment and channel there
is a single pool of people (nine pools in all), and every team aiming at that
segment draws from it.

- **Pools grow with the class.** Pool and K are multiplied by N, so the game
  plays the same with 4 teams or 8.
- **Spend is added up.** All money aimed at a pool goes into one total, `T`.
  That total decides how many people are reached altogether.
- **Reach is split by share of spend.** A team that puts in 30% of the money in
  a pool gets 30% of the people reached there.
- **Crowds hurt everyone.** Because the pool saturates, each extra team in a
  pool lowers the reach per rupiah for all teams in it. An empty segment is
  cheap; a crowded one is expensive.
- **Channels are separate pools.** Two teams aiming at Mahasiswa only compete
  on the channels they both use.

The pools are sized so that results are healthy when about one third of the
class is in each segment. If everybody chases Mahasiswa, everybody loses money
there.

What teams can see of each other:

| Where | What | Cost |
| --- | --- | --- |
| Aula Pasar | Ranking by total profit; how many teams aimed at each segment last week | free |
| Lab Riset → Intip pesaing | Every team's segment and budget per channel last week | Rp300.000 |

Nobody can see another team's choices for the current week.

---

## 7. Event cards

One card per week, shown to everyone in Lobi Klien when the week opens. A card
lasts for that week only.

Week 1 is always card 1 and week 8 is always card 8. Cards 2–7 are shuffled
once per class for weeks 2–7.

| # | Card | Story | Effect |
| --- | --- | --- | --- |
| 1 | **Gerai baru dibuka** | Kopi Senja baru buka. Orang penasaran. | All pools ×1,2 |
| 2 | **Musim ujian kampus** | Mahasiswa begadang dan butuh kopi. | Mahasiswa: CVR ×1,3 |
| 3 | **Tanggal gajian** | Gaji baru masuk. | Pekerja kantoran and Keluarga & komunitas: CVR ×1,2 |
| 4 | **Harga biji kopi naik** | Pemasok menaikkan harga. | HPP 35% → 45% |
| 5 | **Kopi Fajar buka di sebelah** | Pesaing baru memasang iklan besar-besaran. | An outside buyer adds Rp1.000.000 × N to `T` in every Media sosial pool |
| 6 | **Algoritma berubah** | Media sosial mengubah cara menampilkan iklan. | Media sosial: CTR ×0,7 |
| 7 | **Video viral** | Video tentang Kopi Senja ramai dibagikan. | Influencer lokal: all pools ×1,5 |
| 8 | **Promo tanggal kembar** | Semua merek beriklan di hari yang sama. | Every rupiah of budget iklan counts as Rp0,80 on all channels; teams using Diskon 10% or Diskon 25% get CVR ×1,3 |

Each card is shown with its story and one plain sentence saying what it does
(for example "Mahasiswa lebih mudah membeli minggu ini."). The sentences are
kept with the cards in `engine.js`.

Cards do not ask for a separate answer. Teams respond through their five normal
decisions, and Kabar pasar lets a team see the next card early enough to save
budget for it.

---

## 8. Budget, client mood, and win/lose rules

### Budget

- Kopi Senja gives each team **Rp5.000.000 at the start of every week**.
- Budget iklan and Riset are both paid from it.
- Money not spent carries over to the next week. Money left after week 8 goes
  back to the client and is worth nothing to the team.

### Kepuasan klien (0–100, starts at 50)

Changes once per week, after results. The client reacts to how much was won
or lost, not only to whether:

| Result of the week | Change |
| --- | --- |
| Profit of Rp1.000.000 or more | +10 |
| Any other profit above Rp0 | +5 |
| Profit exactly Rp0 (locked, but nothing spent) | −5 |
| Loss up to Rp500.000 | −5 |
| Loss up to Rp1.500.000 | −10 |
| Loss of more than Rp1.500.000 | −15 |
| Decisions not locked when the week closed | −15 |

A near miss now costs as much as one ordinary good week earns, so a team can
recover from it. Big losses still cost three good weeks each, and four of
them in a row still end the contract. A string of small losses would take
ten weeks to do that, which is longer than the game.

The client's mood changes next week's budget:

| Kepuasan klien | Budget next week |
| --- | --- |
| 80 or more | Rp6.000.000 |
| 31 to 79 | Rp5.000.000 |
| 30 or less | Rp4.000.000 |

### Lose

- **Kontrak diputus.** If Kepuasan klien reaches 0, Kopi Senja ends the
  contract. The team keeps playing so it can keep learning, on a fixed budget
  of Rp3.000.000 per week (*masa percobaan*), but it can no longer win or be
  extended.
- **Kontrak tidak diperpanjang.** After week 8, a team whose total profit is
  Rp0 or less, or whose Kepuasan klien is below 50.

### Win

- **Kontrak diperpanjang.** After week 8, every team with total profit above
  Rp0 and Kepuasan klien 50 or more. This is the "pass" result and several
  teams can reach it.
- **Kontrak tahunan Kopi Senja.** Among those teams, the one with the highest
  total profit over 8 weeks. Ties are broken by higher Kepuasan klien, then by
  lower overall CAC. Teams still equal after that share the contract.

Total profit is the sum of the eight weekly profits. It is the only score on
the ranking; reach, clicks, CAC and ROAS are shown to explain it.

---

## 9. What the student sees after a round

In Aula Pasar, for the team's own outlet:

1. The funnel as four bars: Reach → Clicks → Conversions → Revenue, per channel
   and in total.
2. Three numbers: CAC, ROAS, Profit, each with one sentence saying what it
   means this week (for example: "ROAS 1,9 — di atas balik modal 1,54").
3. One sentence on the market: how many teams were in the same segment.
4. Kepuasan klien, the change, and next week's budget.
5. The class ranking by total profit.

---

## 10. Data kept in the Google Sheet

The Sheet is both the record of student results and the shared market state.

| Tab | One row per | Holds |
| --- | --- | --- |
| Kelas | class | class code, N, current week, open/closed, order of event cards |
| Tim | team | team name, members, budget in hand, Kepuasan klien, contract status |
| Keputusan | team per week | the five decisions, locked or not, who locked, time |
| Hasil | team per week | reach, clicks, conversions, revenue, HPP, marketing cost, profit, CAC, ROAS |
| Riset | report bought | team, week, report, what it showed |

Rounds are resolved in one place when the lecturer closes the week, never on a
student's phone, so that every team gets results from the same numbers.

---

## 11. Words on screen

One word per thing, on every screen. English marketing terms stay in English.

| On screen | Means | Used in |
| --- | --- | --- |
| Budget | The team's money in hand, from Kopi Senja | Top bar, Lobi Klien, Meja Iklan |
| Sisa budget | Budget minus this week's budget iklan (and a report about to be bought) | Meja Iklan, Lab Riset, Ruang Tim |
| Kepuasan klien | The client's mood, 0–100 | Top bar, Lobi Klien, Aula Pasar |
| Kartu kejadian | The event card of the week | Lobi Klien, Aula Pasar, Kabar pasar |
| Penawaran | Decision 1: the promo Kopi Senja runs | Lobi Klien |
| Riset / laporan | Decision 2: "riset" is the decision, "laporan" is what the team buys and reads | Lab Riset |
| Sudut pesan | Decision 3: what the content talks about | Studio Konten |
| Budget iklan | Decision 4: money put into the three channels | Meja Iklan |
| Channel | Media sosial, Search, Influencer lokal | Meja Iklan, Aula Pasar, Lab Riset |
| Segmen sasaran / segmen | Decision 5: who the ads aim at | Ruang Tim, Aula Pasar, Lab Riset |
| Kunci keputusan / Buka kunci | Lock and unlock the week's five decisions | Ruang Tim |
| Reach | People reached | Aula Pasar |
| Klik | Clicks | Aula Pasar |
| Konversi | Conversions; counted in "pesanan" (orders from new customers) | Aula Pasar |
| Pendapatan | Revenue | Aula Pasar |
| HPP | Cost of goods; explained on screen as "biaya membuat kopi yang terjual" | Aula Pasar, kartu kejadian |
| Biaya pemasaran | Budget iklan plus the price of a report | Aula Pasar, Lab Riset |
| CAC, ROAS, CTR | Kept in English | Aula Pasar, kartu kejadian |
| Balik modal | Break-even ROAS | Aula Pasar |
| Profit | Pendapatan − HPP − biaya pemasaran | Aula Pasar, Lobi Klien |
| Peringkat kelas | Ranking by total profit | Aula Pasar |
| Masa percobaan | Playing on after kontrak diputus | Lobi Klien |
| Export jawaban / Copy semua teks | Same words as the other labs | End of game |

The names of rooms, options, cards and end results are in sections 3, 4, 7
and 8, and `tests.js` checks that the page uses exactly those names.

---

## 12. Open questions

1. **3D approach. Decided (8 Oct 2026).** Four trials were built in `trial/`:
   A (CSS 3D), B (Three.js with boxes), C (Kenney models, room to room) and
   D (Kenney models, the whole office as one decorated map). **D is what the
   game uses**, after it ran well on an iPhone and an Android phone. The
   price: two outside scripts (Three.js r128 and its GLTF loader, both with
   an integrity check), 77 model files, three small textures and four sounds
   in `assets/`, about 2,3 MB to download on first open, and a few hundred
   draw calls a frame (about 600 with the whole office in view).
   The 3D view needs the internet the first time; the game does not.
2. **In class or at home.** If rounds are played at home during the week, the
   lecturer needs a fixed closing time and a view of who has not locked.
3. **Grading.** Whether the result (contract kept, ranking) counts toward the
   course mark, or only a short written reflection after week 8.
4. **Repeat customers.** The model counts only new orders. Returning customers
   would add a CAC-versus-lifetime-value lesson but also a sixth thing to
   explain. Left out for now.

---

## 13. Main sendiri (25 Dec 2026)

A student can play alone, any time, against five computer agencies. The market
is that of a class of six teams. The rules are not written twice: `solo.js` runs
`server.js` and `engine.js` on the student's device.

| | In class | Main sendiri |
| --- | --- | --- |
| Rivals | Other teams | Five computer agencies, three levels |
| Who closes the week | The lecturer | The student, in Ruang Tim (this also locks) |
| Playing a week again | The lecturer's Buka lagi | **Ulangi minggu ini**, three times in a game, not after week 8 |
| Where the game is kept | Google Sheet | The device; a summary goes to Progres Lab |

**The rivals are fair.** They decide from the event card, their own past weeks and
what everybody did last week, never from the student's choices of the open week.
In a week played again they keep their choices, so the difference is the
student's own doing. That is the lesson of the button.

**The levels** (`node balance-solo.js`, 150 games each):

| Student | Santai: first place | Seimbang | Ketat |
| --- | --- | --- | --- |
| Picks at random | 16% | 1% | 0% |
| Never reads a report | 41% | 0% | 0% |
| Buys Riset pelanggan and uses it | 78% | 19% | 0% |
| Reads the market with care | 95% | 62% | 39% |

**The hidden numbers.** Playing alone, the engine is on the student's device, so a
student who reads code can find them there. They were already public in this
repository. In class play the page still never loads the engine.

