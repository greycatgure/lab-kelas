# Agensi Pemasaran — Build Plan

A checklist for building the whole game, in order. Each task is sized to be
finished and tested in one session. The rules of the game are in `GDD.md`; the
rules of the repo are in `../CLAUDE.md`.

Every task ends with a **Test** line. A task is done only when that test passes. Unless a test says
otherwise, it is checked with `node tests.js`.

## Decisions this plan rests on

- **Files.** The student game is one file, `index.html`, like every other lab.
  The lecturer page is `dosen/index.html`. The rules engine is `engine.js`.
- **The engine never runs on a student's phone.** Weeks are resolved in the
  Google Apps Script behind the Sheet (GDD section 10), so the hidden numbers
  (pool sizes, fit table) are never sent to students. `engine.js` is plain
  JavaScript with no page or network code, so the same file runs in the test
  page, the balance page and Apps Script.
- **Tests run from the terminal with Node** (`node tests.js`), so Claude Code
  checks them itself after every task. `tests.html` runs the same tests in a
  browser and stays for viewing. Node v24 is installed at `/usr/local/bin/node`.
- **The 3D office is one map built from Kenney's models** (trial D, chosen on
  8 Oct 2026 after trials A to D). It loads Three.js and its GLTF loader from
  CDNs with integrity checks, and 57 model files from `assets/`. The game
  stays fully playable with the 3D view off or any of that missing.
- **Tasks marked (needs you)** need your Google account or your decision.
- **Added while building (8 Oct 2026).** The class rules live in `server.js`,
  which has no Google code in it and is tested in Node. `apps-script/Code.gs`
  only reads and writes the Sheet. `dev-server.js` answers the pages the way
  the web app will, with a database in memory, so the whole class flow can be
  tried on this computer (`node dev-server.js`, then open the pages with
  `?api=1`). Every request to the server is a POST, so names never travel in
  the address.

---

## A. Engine

- [x] **1. Test runner.** Create `tests.js` with a tiny `test(name, fn)` helper
  and one sample test, and an empty `engine.js` that loads both in Node and in
  a page (and can still be pasted into Apps Script unchanged). `tests.html`
  runs the same `tests.js` for viewing.
  **Test:** `node tests.js` prints one passing line and exits with 0; breaking
  the sample test prints the reason and exits with 1; `tests.html` shows the
  same result.
- [x] **2. Game data.** Put every table from GDD 4, 5.1, 7 and 8 into one
  `DATA` object in `engine.js` (segments, channels, pools, K, CTR, CVR, fit,
  bosan, offers, research costs, cards, budgets, Kepuasan klien steps).
  **Test:** tests check a value from each table and that each fit row and
  column holds one 1,2, one 1,0 and one 0,7.
- [x] **3. One channel.** `channelResult()`: reach, clicks and conversions for
  one team on one channel, given the pool total, with GDD rounding.
  **Test:** the Media sosial and Influencer lokal columns of GDD 5.4, number
  for number; spend of Rp0 gives 0, 0, 0.
- [x] **4. One team's week.** `teamResult()`: add the three channels, then
  revenue, HPP, marketing cost, profit, CAC and ROAS.
  **Test:** the 5.4 totals to the rupiah; CAC and ROAS are empty, not an
  error, when nothing is spent or nothing is sold; Paket berdua uses order
  size 1,6.
- [x] **5. Shared market.** `resolveWeek(decisions, N)`: build the total spend
  per pool, then resolve every team against it.
  **Test:** both 5.4 examples come out of full six-team inputs; two teams with
  equal spend in one pool get equal reach; a team alone in a segment is not
  affected by the others.
- [x] **6. Fit and bosan.** CTR multiplier from segment, sudut pesan and the
  team's history of sudut pesan.
  **Test:** weeks 1, 2, 3, 4 of the same sudut pesan give ×1,0, ×0,9, ×0,8,
  ×0,8; one week of something else resets it.
- [x] **7. Event cards 1–4.** Gerai baru dibuka, Musim ujian kampus, Tanggal
  gajian, Harga biji kopi naik.
  **Test:** one test per card, comparing the same decisions with and without
  the card.
- [x] **8. Event cards 5–8.** Kopi Fajar buka di sebelah, Algoritma berubah,
  Video viral, Promo tanggal kembar.
  **Test:** one test per card; card 5 lowers Media sosial reach only; card 8
  gives the CVR bonus to the two discounts only.
- [x] **9. Budget and Kepuasan klien.** `afterWeek()`: update money in hand,
  Kepuasan klien, next week's budget, kontrak diputus and masa percobaan.
  **Test:** each row of the two tables in GDD 8; four losing weeks in a row
  end in kontrak diputus and a Rp3.000.000 budget; values stay within 0–100.
- [x] **10. Checking decisions.** `checkDecisions()`: refuse unknown options,
  amounts that are not steps of Rp250.000, and spending more than the team
  has. A team that did not lock gets no ads and −15.
  **Test:** one test per refusal, each returning a clear reason; an unlocked
  team gets Rp0 revenue and −15.
- [x] **11. Research reports.** `buildReport()`: the content of Riset
  pelanggan, Intip pesaing, Kabar pasar and Peta channel, as plain data.
  **Test:** each report for a known week; Riset pelanggan returns cocok /
  biasa / kurang cocok words, never the raw multipliers.
- [x] **12. Whole game.** `newGame()` and `endOfGame()`: card order (week 1 and
  week 8 fixed, the rest shuffled from a seed), the four end results, the
  ranking and its tie-breaks.
  **Test:** the same seed gives the same card order; a hand-made set of final
  scores gives the right result for each team and the right winner on a tie.

## B. Tests

Tasks 1–12 each add their own tests. This section adds the checks that cut
across them.

- [x] **13. Diminishing returns table.** Test the five rows of GDD 5.3.
  **Test:** all five rows match.
- [x] **14. Second opinion from `balance.py`.** Add `--dump` to `balance.py`
  to write 200 random weeks (decisions and results) to `fixtures.js`. Replay
  them through `engine.js` in `tests.js`.
  **Test:** all 200 weeks match to the rupiah. Any mismatch is settled against
  the GDD, and the wrong side is fixed.
- [x] **15. Rules that must always hold.** Random-input tests: more spend never
  gives less reach; reach in a pool never exceeds the pool; a new rival never
  raises your reach; doubling N with doubled teams gives the same results.
  **Test:** 1.000 random cases per rule, all green.
- [x] **16. One scripted game.** Eight fixed weeks for four teams, written out
  by hand, played through `newGame()` → `resolveWeek()` → `afterWeek()` →
  `endOfGame()`.
  **Test:** money in hand, Kepuasan klien and end result of each team match
  the expected values.

## C. Balance script

- [x] **17. Balance script.** `balance.js`, run with Node: the random, smart
  and chaser teams from `balance.py`, rewritten on top of `engine.js`, with
  the same report.
  **Test:** for 6 teams and 1.000 weeks, every loss rate is within 3 points of
  `balance.py`.
- [ ] **18. Class sizes and cards.** Add a run for 4, 5, 6, 7 and 8 teams and
  the loss rate per event card.
  **Test:** the smart-team loss rate differs by less than 5 points between 4
  and 8 teams (GDD 6 says the game plays the same at any class size).
  **Built, test not passed (8 Oct 2026).** `node balance.js --sizes` works, but
  smart teams lose money in 4,7% of weeks with 4 teams and 23,2% with 8. The
  cause is mostly the smart team itself: three or more of them in one segment
  all answer last week's market at once and overshoot. Careful teams, which
  move their budget only half-way each week, lose 8,6% with 4 teams and 2,7%
  with 8 — much closer, but still 5,9 points apart. To settle in task 19.
  **After the margin change:** careful teams lose 3,0% with 4 teams and 0,1%
  with 8, inside the 5-point limit. Plain smart teams are 0,2% and 12,3%,
  still outside it. Whether the test should be judged on the careful teams
  is still your call.
- [x] **19. Settle the numbers (needs you).** Decide base CVR, the Kepuasan
  klien penalty, and whether Aula Pasar shows teams per segment for free.
  Update GDD, `DATA`, the 5.4 examples and the tests together.
  Starting point, measured with `balance.py` at base CVR 6% / 7,2% / 5,4%
  (6 teams, 1.000 weeks): random teams lose money in 63,9% of weeks; smart
  teams spread over the segments in 1,4%; smart teams all chasing the same
  segment in 50,8%. If the target for random play is about 50%, the numbers
  need to become a little kinder than they are now.
  **Test:** `node tests.js` all passing; `node balance.js` shows the loss
  rates you accepted, written into GDD as the target.
  **Decided (8 Oct 2026):** keep every number as it is; soften nothing now.
  The accepted loss rates are in GDD 5.5.
  **Changed later the same day, by you:** HPP 40% → 35% (45% under Harga biji
  kopi naik), and the client's reaction to a loss now depends on its size
  (GDD 8). Engine, `balance.py`, fixtures, tests, the game page and the
  Apps Script bundle were all updated together; the new loss rates are in
  GDD 5.5.
- [ ] **19b. Classroom paper test (needs you).** `playtest.html`, for the
  lecturer only: pick the event card, type each team's five decisions, press
  resolve, and show every team's results and the ranking large enough for a
  projector. It runs `engine.js` on the lecturer's laptop and keeps the game
  so far on that laptop; no Sheet, no student phones.
  **Test:** the 5.4 example typed in gives the GDD numbers. Then two or three
  weeks played in class with teams calling out their decisions. Write down
  what was fun, what was confusing and what was too slow, and change GDD
  before any 3D is built.
  **Built (8 Oct 2026):** `playtest.html` works and the 5.4 example typed in
  gives the GDD numbers. Still to do, by you: the two or three weeks in class.

## D. 3D office

- [x] **20. 3D trial: two ways.** The same single room, built twice on two
  blank pages:
  - **A — CSS 3D.** Fixed camera, a door to tap. No library.
  - **B — Three.js.** A small scene with a tap-to-walk avatar. Three.js is
    loaded from a CDN, so `index.html` stays a single file.

  **Test (needs you):** try both on a low-end Android phone and an older
  iPhone, on mobile data. Pick the one that feels better and still runs
  smoothly, and write the choice into GDD open question 1. If B wins, also
  reword the "no dependencies" line in `../CLAUDE.md`, and note that the game
  then needs the internet to load Three.js on first open.
  **Built (8 Oct 2026):** `trial/a.html` and `trial/b.html`. Both draw the
  room, change room through the door and show an fps counter; B's avatar walks
  to where the floor is tapped (it still walks through furniture).
  **Chosen by you (8 Oct 2026): B, Three.js.** Written into GDD open question
  1 and `../CLAUDE.md`. The check on the two real phones moves to task 51.
  **Added later: `trial/c.html`,** the whole office (corridor and six rooms)
  built from Kenney's GLB models (Furniture Kit, Mini Characters) with idle
  and walk animations. It is a trial only: the game itself still uses boxes.
  It loads a second outside file (the GLTF loader), 39 model files and one
  texture image, about 1 MB.
  **Added later: `trial/d.html`,** the same office as one map: all rooms are
  built at once, the camera follows the avatar, walls between rooms are low,
  and the avatar finds its own way through the door openings (a grid search).
  About 190 draw calls when following the avatar and 410 with the whole
  office in view, against roughly 60 for a single room in trial C.
  **Decorated (8 Oct 2026),** after it ran well on your iPhone and Android
  phone: more props in every room, wall pictures drawn in the page, a guest
  sitting in the lobby, a colleague walking the corridor, shadows. Now 57
  models (about 1.9 MB with the characters) and about 270 draw calls when
  following the avatar.
- [x] **21. Page frame.** `index.html` at phone width: top bar (minggu,
  budget, Kepuasan klien), room area, and the bottom list of five decisions
  with ticks. No 3D, no data yet.
  **Test:** at 360 px wide nothing scrolls sideways; every button is at least
  44 px tall; the page works with one thumb.
- [x] **22. Stand-in data.** A small data layer with five calls (join, read
  state, save decision, lock, read results) backed by made-up data for weeks
  1–3 on the device. The Sheet replaces it in task 43.
  **Test:** a decision saved, then the page reloaded, is still there.
  **Changed while building:** the stand-in covers all eight weeks, so that
  every event card and the end of the game can be tried. Its results come
  from a toy formula in the page, not from the engine.
- [x] **23. Join screen.** Kode kelas, nama tim, nama; remembered on the
  device.
  **Test:** joining once, closing the tab and reopening goes straight to the
  office; a wrong kode kelas gives a plain message.
- [x] **24. Office map.** Six rooms around the corridor, built the way task 20
  chose: tap a door to move (A), or tap the floor and the avatar walks there
  (B). The bottom list also jumps to a room.
  **Test:** every room can be reached both ways; the room name on screen
  matches GDD section 3.
  **Built (8 Oct 2026).** A corridor with six doors, and six rooms. Walking
  through every door and back, and jumping to every room from the list, were
  both checked by script in the browser at 360 px.
  **Rebuilt the same day as one map** (trial D moved into the game): tap any
  floor and the avatar finds its way; tap a room's marked thing to open its
  screen; the list puts the avatar at that thing. Checked by script: walking
  to the corridor and to three rooms, opening screens, and a whole week.
  **Then more models and sounds (Kenney Food Kit, City Kit Commercial,
  Interface Sounds):** cups and pastries on the tables, buildings outside,
  a terrace, and four sounds with a mute button. `assets/` is now 72 models,
  three textures and four sounds, about 2,1 MB.
  **Then Kenney Mini Market:** a market corner in Aula Pasar (cashier, till,
  drinks fridge, bread stand, cart) with the walking colleague as customer,
  and a bread stand in the lobby. 77 models, about 2,3 MB. While adding it
  I found that furniture could cut part of a room off and make taps there do
  nothing: Aula Pasar was rearranged to keep lanes, and path-finding now goes
  to the nearest reachable place.
  **Then made into a game view:** the office fills the screen; a task bar
  says what to do next and walks the avatar there; room screens, the week's
  event card and messages pop up over the picture; the client has a speech
  bubble. Checked by script: a week played by following the task bar only,
  and a second week ending with results first and the new card after.
- [x] **25. Room furniture.** A few flat-colour shapes per room and one thing
  to tap that opens the room's screen.
  **Test:** each room is recognisable without its label; `index.html` itself
  stays under 300 KB and has no image files. If task 20 chose Three.js, it is
  the only outside file the page loads.
  **Built.** `tests.js` checks the size of `index.html` (about 120 KB now).
  **Changed with the move to Kenney's models:** the page may now load two
  outside scripts (Three.js and its GLTF loader, both with integrity checks)
  and the models in `assets/`, which hold one small texture image. `tests.js`
  checks that `assets/` holds exactly the models the office uses and stays
  under 2,5 MB.
- [x] **26. 3D off.** A switch to turn the 3D view off, turned off
  automatically when the phone asks for reduced motion or draws too slowly.
  **Test:** a whole week can be played from the list alone with 3D off.
  **Built and checked in the browser:** a week played with 3D off; off by
  button and on again; off by itself at 10 frames a second; off by default
  with reduced motion; the game goes on when Three.js is missing or does not
  match its integrity check. All of these were checked again with the new
  one-map office, plus missing model files.

## E. Room screens

- [x] **27. Lobi Klien.** Weekly brief, event card with its story, budget,
  Kepuasan klien, and the Penawaran choice.
  **Test:** each of the four choices saves and ticks decision 1; each of the
  eight cards shows its own text.
- [x] **28. Lab Riset: buying.** The four reports and Lewati, with cost and
  money left after buying. One report per week.
  **Test:** buying lowers the money shown at Meja Iklan; a report the team
  cannot afford cannot be picked.
- [x] **29. Lab Riset: reading.** The four report views, plus the shelf of old
  reports and the team's own past results.
  **Test:** a report bought in week 1 is still readable in week 3.
- [x] **30. Studio Konten.** The Sudut pesan choice, with a note when the same
  one has been used the week before.
  **Test:** the note appears from the second week in a row and goes away after
  a change.
- [x] **31. Meja Iklan.** Three steppers in steps of Rp250.000 and a live
  money-left meter.
  **Test:** the total cannot pass the money in hand; Rp0 on all three is
  allowed; amounts are shown as Rp1.250.000, not 1250000.
- [x] **32. Ruang Tim.** The Segmen sasaran choice, the summary of all five
  decisions, Kunci keputusan and buka kunci.
  **Test:** locking is refused with a clear message while a decision is
  missing; after locking, every room is read-only until unlocked.
- [x] **33. Aula Pasar: own results.** Funnel bars per channel and in total;
  CAC, ROAS and Profit each with one sentence; Kepuasan klien change and next
  week's budget.
  **Test:** the 5.4 example shows the same numbers as the GDD; a losing week
  and a week with nothing spent both read sensibly.
- [x] **34. Aula Pasar: the class.** Ranking by total profit, teams per segment
  last week, and a waiting screen while the week is still open.
  **Test:** week 1 before any results shows the waiting screen, not empty
  tables.
- [ ] **35. End of game.** The team's end result (four possible), an 8-week
  summary, **Export jawaban** and **Copy semua teks**.
  **Test:** each of the four results shows its own text; Copy semua teks works
  on iPhone Safari.
  **Built (8 Oct 2026):** all four results show their own text, and Copy semua
  teks falls back to selecting the text when the browser refuses to copy.
  Not ticked: it still has to be tried on a real iPhone (task 51).
- [x] **36. Wording pass.** List every word shown to students in one table
  (term, meaning, where used). Fix anything long, inconsistent or translated
  by force.
  **Test:** one term per thing across all screens; CAC, ROAS, CTR, CVR and
  budget are left in English; every name matches the GDD.

## F. Google Sheet connection

**State on 8 Oct 2026.** Everything in this section and in section G is
written, and works against `dev-server.js` and in `node tests.js`. Nothing has
run against a real Google Sheet yet: that needs your Google account (steps in
`README.md`). Tasks are ticked only where their Test line does not depend on
the real Sheet.

- [ ] **37. Sheet set-up (needs you).** An Apps Script file with a `setup()`
  that creates the five tabs of GDD 10 with their headers. You create the
  Sheet, paste the script and run it once.
  **Test:** the Sheet has Kelas, Tim, Keputusan, Hasil and Riset, each with
  its header row.
  **Built:** `apps-script/Code.gs` with `setup()`. `node apps-script/build.js`
  joins it with `engine.js` and `server.js` into one file to paste,
  `apps-script/Bundle.gs`. `tests.js` runs that bundle against a pretend
  Sheet (set-up, a class, a week) and fails if it is out of date. Still to
  do, by you: README steps 1–3.
- [ ] **38. Reading state.** Web app call that returns, for one team: week,
  open or closed, event card, money in hand, Kepuasan klien, its decisions
  and its past results. You publish the web app (needs you).
  **Test:** the web app address opened in a browser with a test class returns
  the right data, and nothing about other teams' current decisions.
  **Built and tested in Node** (`state` and `results` in `server.js`). Changed:
  requests are POSTs, so opening the address only shows that the web app is
  alive. Still to do, by you: publish the web app (README step 4).
- [ ] **39. Joining and saving.** Calls to join a team, save a decision and
  lock or unlock, each checked with `checkDecisions()` and guarded so two
  phones saving at once cannot mix rows.
  **Test:** two saves sent at the same moment leave one clean row; a save
  after the week is closed is refused.
  **Built and tested in Node**, one request after another. The guard against
  two requests at the very same moment is Apps Script's own lock in `Code.gs`,
  which can only be tried on the real web app.
- [x] **40. Buying research.** Call that charges the team, builds the report
  with `buildReport()`, stores it in Riset and returns it.
  **Test:** a second purchase in the same week is refused; the Riset tab has
  one row per purchase.
- [ ] **41. Closing a week.** `engine.js` copied into the Apps Script project;
  a `closeWeek()` that resolves all teams, writes Hasil, updates Tim and moves
  the class to the next week.
  **Test:** run on a test class holding the task 16 game; the Hasil tab
  matches the expected values row for row.
  **Built and tested in Node:** the task 16 game played through the server
  matches week by week. Still to do: the same on the real Sheet (task 52).
- [x] **42. What phones must never receive.** Review every response of the web
  app.
  **Test:** no response holds pool sizes, K, the fit table, or another team's
  decisions for the open week.
- [ ] **43. Connect the game.** Swap the stand-in data of task 22 for the web
  app, with loading, error and try-again states.
  **Test:** a full week played on one phone appears in the Sheet; with the
  network off, the page says so and keeps the unsent choice.
  **Built and tested against `dev-server.js`:** a week played on the page
  reaches the server, and with the connection cut the page says so, keeps the
  choice on screen and offers Coba lagi. Still to do, by you: fill in
  `SERVER_URL` and try it on the real Sheet.
- [ ] **44. Several phones, one team.** Refresh the team's state when the page
  comes back to the front and every 30 seconds while open. With 30–40 phones
  this is many requests at once, and Apps Script only handles a limited
  number at the same time, so: stop asking while the page is in the
  background, spread the phones out so they do not all ask in the same
  second, and wait longer after a failed request.
  **Test:** a choice made on one phone shows on a second phone of the same
  team within 30 seconds; a lock on one locks the other; with 40 tabs open on
  a laptop for five minutes, no tab shows an error.
  **Built and tested against `dev-server.js`** with two pages of one team: a
  choice and a lock on one show on the other, and both follow the lecturer
  closing and opening a week. The 40-tab test only means something against
  the real web app, so it is still to do.
  An open page now asks with one request (`sync`) instead of two, and the
  Sheet writer never leaves a tab empty while it writes.

## G. Lecturer page

Tested against `dev-server.js`; the real Sheet run is task 52.

- [x] **45. Start a class.** `dosen/index.html`: kode dosen, then create a
  class with its kode kelas and team names. The card order is shuffled here.
  **Test:** a wrong kode dosen gets nothing from the web app; a new class
  appears in the Kelas and Tim tabs.
- [x] **46. Run a week.** Open the week, see which teams have locked, close
  the week after a confirm step.
  **Test:** closing with one team unlocked gives that team no ads and −15, and
  everyone else normal results.
- [x] **47. See the class.** A table of every team's decisions and results per
  week, the ranking, and a copy-as-text button.
  **Test:** the numbers equal the Hasil tab; the table is readable on a phone
  and on a laptop.
- [x] **48. Undo mistakes.** Reopen the week just closed (removing its
  results), unlock one team, delete a test class.
  **Test:** closing, reopening and closing again gives the same results as
  closing once.

## H. Deploy

- [ ] **49. Menu and README.** Add the lab to the `LABS` array in the root
  `index.html` and to the table in the root `README.md`.
  **Test:** the card opens the game from the menu page.
- [ ] **50. Lecturer guide.** A short `README.md` in this folder: how to set
  up the Sheet, start a class, run a week, and what to do when something goes
  wrong.
  **Test:** the steps, followed exactly on a fresh Sheet, give a working
  class.
  **Written (8 Oct 2026),** in Bahasa Indonesia. Not ticked until the steps
  have been followed on a real Sheet.
- [ ] **51. Real phones (needs you).** Play one week on a low-end Android
  phone and on iPhone Safari, on mobile data.
  **Test:** first load under 5 seconds; no sideways scroll; every screen
  usable with one thumb; Copy semua teks works.
- [ ] **52. Dress rehearsal (needs you).** One full 8-week game against the
  real Sheet with four test teams, played in one sitting, with several real
  phones open in each team at the same time (aim for as many phones as a real
  class, not one per team).
  **Test:** the winner and all end results match what `engine.js` gives for
  the same decisions; no row in the Sheet is missing or doubled; no phone
  shows a failed or stuck update while all are open together.
- [ ] **53. Publish (needs your go-ahead).** Commit and push, then check the
  public page.
  **Test:** the public menu shows the lab, and a phone that has never opened
  it can join a class and lock a week.
