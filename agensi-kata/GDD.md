# Agensi Kata: game design

An agency simulation for SEO and copywriting. Students pitch for fictional
clients, buy research, write complete blog posts by themselves, judge other
agencies' work anonymously, and read a Search Console style report.

Two modes share one engine (`engine.js`) and one set of clients (`data.js`):

| Mode | Who | How it runs | Saved where |
|---|---|---|---|
| **Latihan sendiri** (single play) | Any student, any time | The student is writer and account lead; teammates, 4 rival agencies and the judges are simulated | The student's device (`localStorage`) |
| **Main tim** (team play) | One class, 20 students, 5 agencies of 4 | The lecturer opens and closes each phase; all judging is done by students | Google Sheet through Apps Script, like Agensi Pemasaran |

Both modes are built. Decisions taken on 4 Dec 2026: absolute team score;
AI allowed for research if declared (each student fills a declaration field);
agencies are the students' own, entered by the lecturer when creating the
class; one class of 20 (5 agencies of 4).

## 1. Session (team play, 150 minutes)

| Time | Phase | Who acts |
|---|---|---|
| 0–15 | Join with class code, form agencies, read how to play | Everyone |
| 15–65 | **Round 1**: pitch → pitch judging → research → write → judging → report | Everyone |
| 65–110 | **Round 2**: same, new clients | Everyone |
| 110–140 | **Round 3**: client's reply email → rush research → revise → judging → report | Everyone |
| 140–150 | Final scoreboard, each student sees their own grade | Lecturer |

Phase times (lecturer can extend any phase):

| Phase | Round 1–2 | Round 3 |
|---|---|---|
| Pitch | 5 min | – |
| Pitch judging | 3 min | – |
| Research | 5 min | 3 min (prices ×2) |
| Writing | 25 min | 15 min (revision) |
| Judging | 8 min | 8 min |
| Report | 4 min | 4 min |

## 2. Clients and bidding

- 8 fictional clients in `data.js`, each with a brief type: launch, acquire
  customers, shift mindset, repair reputation (2), price increase, revive
  heritage, seasonal push. Each type has its own KPI.
- **2 clients per round**, drawn from the 8 (round 2 never repeats round 1).
- Each client takes **at most 3 agencies**, so every agency always has at
  least one rival on the same keyword.
- The account lead (rotates each round; the lecturer can choose, see below) sends a sealed bid: fee (within the
  client's range) and a one-sentence pitch.
- **Bid strength** = 50% pitch score + 30% price (cheaper is stronger) + 20%
  reputation.
- **Losing**: reputation −5, pitch cost Rp1 jt, and the agency is moved to the
  other client at that client's lowest fee. It still writes, so every student
  has work to be graded.

### Pitch score (objective + blind panel)

- **Rubric, 50%**, five automatic checks of 20 points: names the client; names
  the client's problem or goal; gives a concrete plan (number, time or
  channel); gives a reason to choose this agency; 12–40 words.
- **Blind panel, 50%**: agencies that did *not* bid on that client judge its
  pitches, names hidden, with three yes/no questions: answers the client's
  problem? clear plan? would I hire them? Score = share of "yes".
- The account lead's pitch score is 5% of their individual grade.

## 3. Writing

- Each of the 4 members writes **one complete post** per round: focus keyword,
  SEO title, meta description, article with `##` headings, one FAQ question
  and answer, CTA.
- **Minimum 300 words** (article + FAQ answer). Below that the SEO score is cut
  in proportion.
- Pasting and dropping text are blocked in the writing boxes. AI is not used
  during writing; research may use AI if declared in the field under the editor.
- A live SEO check and a Google preview update while typing.
- Round 3 revises the same post; the round-2 version is kept for comparison.

## 4. Judging (articles)

- Every student judges **3 complete articles** from **other agencies**, writer
  and agency hidden (shown as codes like `K-17`).
- Criteria, 1–5: **Jelas**, **Meyakinkan**, **Sesuai brief**; in round 3 also
  **Menjawab permintaan klien** (the client's email is shown beside it).
- Assignment: each article gets exactly 3 judges, never from its own agency,
  and no student judges the same writer twice in a session.
- Score per article: each judge's ratings are calibrated to that judge's own
  average (removes harsh and generous judges), then the middle of the three
  ratings is used. Copy score Q = average criterion × 20.
- **Judge credibility** = 100 − 25 × average distance from the consensus.
  Rating a rival down on purpose lowers the judge's own grade.

## 5. From writing to the report

For every post:

- **SEO score S (0–100)**: keyword at the start of the title (15); title 30–60
  characters (7.5); meta 120–155 characters with keyword (7.5); keyword in the
  first paragraph (10); ≥2 `##` headings, one with the keyword (10); keyword
  density 0.5–2.5%, above 3.5% is −5 (10); FAQ answered in the first sentence
  (15); readability (15); subtopics covered (10); +5 if the FAQ uses a real
  "people also ask" question and the team bought it. Multiplied by keyword
  match (main keyword 100%, variant 55–85%, other 20–45%) and by length.
- **Research R (0–100)**: keyword data 35, top-10 snapshot 25, people also ask
  20, audience insight 20.
- **Strength** = 0.40 S + 0.35 Q + 0.10 R + 0.15 reputation (± small seeded
  noise).
- The results page holds every student post for that client (8–12) plus 7
  existing websites. Sorted by strength → position.
- **Impressions** = keyword volume × visibility at that position (page 2 ≈ 6%).
- **Clicks** = impressions × CTR for that position (28% at #1 … 2% at #10) ×
  snippet factor 0.6–1.4 from the title and meta.
- **Conversions** = clicks × client's base rate × brief fit × CTA present.
- The team's best post represents the agency for the client's KPI, money and
  satisfaction.
- Every report shows up to four reasons ("Posisi #6 karena …").

## 6. Round 3: the client's email

The same client writes back about the weakest stage of round 2:

| Round-2 result | Email | New KPI |
|---|---|---|
| Page 2 | "Nobody can find us." | Position (target top 5) |
| Page 1, CTR below normal for the position | "People see us but don't click." | CTR |
| Clicks but few conversions | "Visitors come, nobody orders." | Conversions |
| Low brief-fit from judges | "That's not our message." | Brief fit ≥ 4 |
| Strong everywhere | "Now reach a second keyword." | SEO score on the variant keyword |

Two agencies for the same client can get different emails.

## 7. Grade (team play is the UAS)

**Final = 60% individual + 40% team.**

| Individual (60%) | Weight |
|---|---|
| Average SEO score of own posts | 40% |
| Average copy score from judges | 35% |
| Pitch score (rounds as account lead) | 5% |
| Round 3: client's target met (met = 100) | 10% |
| Judge credibility | 10% |

| Team (40%) | Weight |
|---|---|
| Net earnings ÷ potential earnings | 40% |
| Client satisfaction (capped at 100) | 40% |
| Final rank: 1st 100, then −10 per place (5th = 60) | 20% |

Team score is absolute, so a strong writer can reach 80+ on any team. A
strong team adds about 5–8 points. A student who never leads a pitch has the
pitch's 5% added to the copy score (40%).

## 8. Team play: what gets built

- **Student page** (`agensi-kata/`): mode choice; join with class code, name
  and agency; the same screens as single play, but waiting for the lecturer
  between phases; autosave every few seconds; rejoin with the same code.
- **Lecturer page** (`agensi-kata/dosen/`): create a class (code), see who
  joined and fix agencies, open/close each phase, extend a timer, live
  scoreboard for the projector, export all posts and grades (CSV + copy text).
- **Server** (`server.js`, plain JavaScript, tested in Node; `apps-script/`
  wraps it for Google Apps Script, as in Agensi Pemasaran).
- **Sheet tabs**: `Kelas` (code, phase, round, clients), `Siswa` (class, name,
  agency, role per round), `Tawaran` (bids and pitches), `Tulisan` (posts per
  round, before/after), `Nilai` (judge assignments and ratings), `Hasil`
  (scores, positions, metrics per post and agency).
- Tablet first: one working card per phase, 44 px targets, the writing boxes
  sit above the on-screen keyboard.

## 9. Later

- Classes that are not 20 students (agencies of 3 or 5).

## Account lead: the rules (added 23 Dec 2026)

1. By itself the lead rotates: the first member who joined leads round 1, the
   second round 2, the third round 3.
2. The lecturer can choose another member as lead, for the round that is running
   or a later one, from the join phase until the game ends. "Otomatis" gives the
   round back to the rotation. A round that is over cannot be changed.
3. The change works at once. Only the lead of the round can bid and buy research.
4. What the former lead already sent stays. The new lead can replace the bid while
   the pitch phase is open.
5. The pitch score goes to whoever sent the bid. If no bid was sent, nobody gets it.
6. A lead who was logged out and joins again with the same name has the same seat,
   and leads only if the lecturer has not chosen somebody else.
