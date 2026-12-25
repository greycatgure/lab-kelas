# Kantor Lab Bisnis — Design Document

Status: built, on the branch `kantor-slice-1`, not published. The build plan
(section 13) says task by task what is done; what is left needs the lecturer:
real phones, listening to the sounds, a class trial, and the go-ahead to
publish. Stage 1 of turning the whole `lab-kelas` repo into one 3D office.

This document is written in English for the people building it. Every name a
student will see on screen is given in Bahasa Indonesia and should be used
exactly as written here. Sizes marked "measured" were read from the files in
this repo on 8 Oct 2026; everything else is an estimate to be checked while
building.

---

## 1. Summary

**Kantor Lab Bisnis** is one small office building in 3D. A student arrives on
the street outside, walks in, signs the guest book at reception, sees this
week's tasks and their own progress, and walks to a room. Each existing lab in
the repo has its own room. Walking into a room opens that lab, exactly as it
is today.

It is built the same way as the 3D office of Agensi Pemasaran (see
`agensi-pemasaran/GDD.md` section 3): Three.js, Kenney's CC0 models, a camera
that follows a tap-to-walk avatar, low walls between rooms, things that pop up
over the picture.

### Stage 1, and only stage 1

| In stage 1 | Not in stage 1 |
| --- | --- |
| The street, the reception, one room per lab, the Agensi Pemasaran wing | Any change to the nine existing labs |
| Walking into a room opens the existing lab, unchanged | Tasks or scoring inside the rooms themselves |
| A guest book (name, NPM, class) kept on the student's device | Accounts, passwords, a class server |
| This week's tasks, written by the lecturer in one block of the menu page | The lecturer seeing every student's progress |
| The student's own progress, read from what each lab already saves | Other students' avatars in the building |
| The current `index.html` menu, unchanged, whenever 3D is off | Merging Agensi Pemasaran's office into this map |

### Fixed constraints

| Constraint | Consequence |
| --- | --- |
| The nine labs stay byte-for-byte as they are, unless changed on purpose | A test compares their files with recorded checksums (task 1); a lab changed on purpose is recorded again, one lab at a time, after its own tests pass (task 52, and `PANDUAN.md`) |
| With 3D off, the current menu is the page | The menu is what the page *is*; the office is added on top, on request |
| First load under 3 MB | The street is the only thing loaded first; budget in section 8 |
| A room's models load only when the student walks near | Rooms are empty shells until then (section 8) |
| Phones first, including iPhones | Everything from `CLAUDE.md` still applies; sounds must be WAV, not OGG |
| Sounds from Kenney Interface Sounds | Section 9 |

---

## 2. What we learned from Agensi Pemasaran's office

These are the parts worth carrying over, and the mistakes not to repeat.

**Carry over**

- **One map, low walls.** Only the north and west outer walls are full height;
  every other wall is low, or it hides the room behind it from the camera.
- **Rooms of 5 × 5 units, corridors 2 units deep**, a person 0.8 units tall,
  furniture placed by the middle of its footprint with a size like `"h0.6"`.
- **Path-finding on a grid of 0.2 units**: breadth-first search, then
  straightening, and going to the nearest reachable square when the tapped
  spot is walled in.
- **Game view.** The picture fills the screen; cards, lists and messages pop up
  over it; a bar at the bottom says what to do next.
- **Fallbacks.** 3D starts off under reduced motion, turns itself off below 18
  frames a second, and the page works without it when Three.js or a model
  cannot be loaded.
- **Tests that read the page and the folders**: every model named exists,
  nothing unused is shipped, totals stay under a limit.

**Do not repeat**

- **Furniture sealed off half a room** (Aula Pasar) and taps there did
  nothing. Here, every room's layout is checked by a test before anyone looks
  at it (section 10, `map.js`).
- **Buildings outside loomed over the walls.** Anything outside is small and
  well back, or in a scene of its own.
- **Everything was loaded at once**: 77 models, 2,3 MB (measured). That is
  fine for six rooms and wrong for a whole building.
- **Characters are the heavy part**: 210–270 KB each (measured), against
  5–40 KB for most furniture. People are budgeted like gold.
- **OGG sounds do not play on older iPhones.** The four sounds in use were
  converted to WAV with a one-off helper that is not in the repo. Here the
  conversion becomes a repeatable step (task 4).
- **A tab in the background does not draw.** Checks by script must run with
  the page in front.

---

## 3. The labs today

All ten folders, as the menu page lists them (Agensi Pemasaran is not in the
menu yet). The last two columns were read from each lab's code: where it saves
on the device, and what progress can be read from that save without touching
the lab.

| Folder | Lab | Mata kuliah · kelas | Saves under | Progress that can be read |
| --- | --- | --- | --- | --- |
| `copywriting-seo/` | Lab Tiga Engine | Copywriting dan SEO · 5BDB | `labtigaengine.v1` | missions with a score, out of 10; XP; badges |
| `analitik-prepost/` | Lab Analitik & Pre-Post | Copywriting dan SEO · 5BDB | `labanalitik.v1` | step reached, out of 4 |
| `pemasaran-digital/` | Studio UMKM | Pemasaran Digital · 3NF | `studioumkm.v1` | mission reached, out of 10; finished or not (shape differs from the others; to be read in task 18) |
| `perancangan-web/` | Ruang Rancang | Perancangan Web · 5NB | `ruangrancang.v1` | missions with a score, out of 8; XP; badges |
| `perancangan-web-lanjutan/` | Studio Kode | Perancangan Web · 5NB | `studiokode.v1` | challenges with a score, out of 10; XP; badges |
| `kesekretariatan/` | Meja Sekretaris | Kesekretariatan 2 · D3 Administrasi Bisnis | `mejasekretaris.v1` | tasks with a score, out of 7; XP; badges |
| `kas-kecil/` | Laci Kas Kecil | Kesekretariatan 2 · D3 Administrasi Bisnis | `laciKasKecil.v2` | stage of the week (mulai … selesai, or dipecat); Surat Peringatan count |
| `kewirausahaan/` | Ruang Usaha | Manajemen dan Kewirausahaan · D3 Teknik Komputer | `ruangusaha.v1` | missions with a score, out of 10; XP; badges |
| `hitung-kios/` | Hitung Kios | Manajemen dan Kewirausahaan · D3 Teknik Komputer | `hitungKios.v1` | rounds with stars, out of 6; total stars out of 18 |
| `agensi-pemasaran/` | Agensi Pemasaran | Pemasaran Digital | its own data layer | week reached, out of 8 (from its own page, not from here) |

Other facts that shape the design:

- **None of the nine labs links back to the menu.** Opened as a page of its
  own, the only way back is the browser's Back button.
- **Most labs ask for nama and NPM themselves** and keep them in their own
  save. Reception can read them to fill in the guest book, but must not write
  into a lab's save.
- **No lab uses a canvas or 3D.** They are ordinary scrolling pages of
  50–120 KB, with some fixed bars, so they sit well inside a frame.
- **Five labs share one save shape** (`xp`, `badges`, `m` with a score per
  mission): Lab Tiga Engine, Ruang Rancang, Studio Kode, Meja Sekretaris and
  Ruang Usaha. One reader covers all five; the other four need one each.
- **Correction (9 Oct 2026):** an earlier version of this table said Studio
  Kode has 7 challenges. It has 10, as the menu says; the count was mine and
  it was wrong. The readers' numbers are now checked by a test against each
  lab's own page and against the menu.

---

## 4. The building

### 4.1 Two scenes

1. **Jalan** (the street). Where the student starts. It is its own scene, so
   the building can have a proper front without hiding anything, and so that
   very little has to load first.
2. **Gedung** (inside). One map, like Agensi Pemasaran's office, reached by
   walking through the front door.

Walking through the door fades from one scene to the other. While the student
walks along the street to the door, the reception's models are already
loading.

### 4.2 Jalan

```
        (small buildings in the distance, City Kit low-detail)

   ┌───────────┐   ┌───────────────────────┐   ┌──────────┐
   │ neighbour │   │   KANTOR LAB BISNIS   │   │ neighbour│
   │           │   │        [pintu]        │   │          │
   └───────────┘   └───────────┬───────────┘   └──────────┘
   ░░░░░░░░░░░░░ trotoar ░░░░░░│░░░░░░░ [ KIOS: Hitung Kios ] ░░░░
   ═══════════════════════ jalan ══ (mobil parkir) ═══════════════
              ●  student starts here, on the pavement
```

- **The building** is one detailed City Kit Commercial building of at most
  130 KB, with a sign drawn by the page: **KANTOR LAB BISNIS**. Its door is
  the thing to tap.
- **Neighbours and distance**: City Kit low-detail buildings (5–26 KB each,
  measured), small and well back.
- **The road and pavement** are flat shapes drawn by the page. None of the
  kits in `models/` has road pieces.
- **Cars** come from the Car Kit: one parked car, later a second that drives
  past. Cars are heavy, 163–261 KB each (measured), so they load *after* the
  student can already walk (section 8).
- **The kiosk** on the pavement is the room of **Hitung Kios** (section 5).
  It is the first lab a new student sees.
- **Trees and a hedge** from the Platformer Kit stand on the pavement's far
  ends (decided 9 Oct 2026, section 11).
- **Not walkable**: the road. The avatar stays on the pavement.

### 4.3 Gedung

```
                                   N
          ┌──────────┬──────────┬──────────┬──────────┬──────────┐
          │ Lab Tiga │ Lab      │ Studio   │ Ruang    │ Studio   │  full-height
          │ Engine   │ Analitik │ UMKM     │ Rancang  │ Kode     │  wall on the
          │          │& Pre-Post│          │          │          │  north and
  ┌───────┴─── ──────┴─── ──────┴─── ──────┴─── ──────┴─── ──────┤  west sides
  │                         koridor                              │  only
  ├───── ─┬──────────┬──────     ──────────┬──────────┬────── ───┤
  │ Sayap │ Laci Kas     Resepsionis          Meja    │ Ruang    │
  │ Agensi│ Kecil    │  buku tamu          │ Sekre-   │ Usaha    │
  │       │          │  papan tugas        │ taris    │          │
  │       │          │  papan kemajuan     │          │          │
  └───────┴──────────┴───────┤ pintu ├─────┴──────────┴──────────┘
                              to Jalan
```

- **Size**: rooms are 5 × 5, Resepsionis is 10 × 5, the corridor is 2 deep.
  The building is 25 wide and 12 deep, plus the wing's hall on the west; the
  corridor runs on over the wing, so the wing has a door like every room.
- **Doors**: rooms open onto the corridor, except the two front-office rooms,
  which open onto reception. Reception itself has a wide opening onto the
  corridor and the front door to the street.
- **Who sits where**:
  - *Front office, beside reception*: Laci Kas Kecil and Meja Sekretaris.
    A cashier's window and a secretary's desk are front-office jobs.
  - *North-west, next to the Agensi wing*: the three marketing and writing
    labs (Lab Tiga Engine, Lab Analitik & Pre-Post, Studio UMKM).
  - *North-east*: the two web labs (Ruang Rancang, Studio Kode).
  - *South-east*: Ruang Usaha, nearest the street kiosk of the same course.
- **Walls**: full height on the north and west outer sides; low everywhere
  else; the south side toward the camera is open, with the front door in it.
- **Doors** are openings in the low walls, each in the colour its lab has in
  the menu (`c` in `DAFTAR LAB`), with the lab's name above it.
- **Longest walk**: from the front door to Studio Kode, about 17 units, a
  little over 7 seconds (worked out by the walking test; the first sketch of
  this document said 15 units to Lab Tiga Engine, which is in fact 12).
  Nobody has to walk: the task board and the progress board both have a
  **Ke sana** button, and the menu is one tap away.

### 4.4 Lihat seluruh kantor

A button zooms out to show the whole building, as in Agensi Pemasaran. Here
it is also a **progress map**: every room shows its name and the student's
progress in it ("4 dari 10"). Far rooms are drawn as plain shells in this
view, never with their furniture (section 8).

---

## 5. One room per lab

Each room uses the lab's own name on its door. "Thing to tap" is the marked
object the avatar walks to, as in Agensi Pemasaran. Furniture is from the
Furniture Kit unless another kit is named; pictures on walls are drawn by the
page, with no image files.

| Lab (folder) | Room | What it looks like | Thing to tap |
| --- | --- | --- | --- |
| **Hitung Kios** (`hitung-kios/`) | A kiosk on the pavement outside | Mini Market till, bread stand and drinks fridge; Food Kit goods on the counter; City Kit awning and parasol; the Mini Market employee as the seller. A price board with "BEP?" | kios |
| **Laci Kas Kecil** (`kas-kecil/`) | Cashier's window beside reception | The Mini Market till as the cash desk, a cabinet as the safe, a low Mini Market fence as a queue rail, one colleague waiting with a slip. A sign "KAS KECIL" | laci kas |
| **Meja Sekretaris** (`kesekretariatan/`) | Secretary's office beside reception | A desk with laptop and books, closed bookcases as filing cabinets, a wall calendar and a travel map, a copier made from boxes | meja sekretaris |
| **Lab Tiga Engine** (`copywriting-seo/`) | Writers' room | Three big screens on the north wall, labelled Search, Answer and Generative; one long table with laptops; bookcases | meja tulis |
| **Lab Analitik & Pre-Post** (`analitik-prepost/`) | Data room | Two wall charts, "Sebelum" and "Sesudah"; two desks with double screens; a whiteboard | papan data |
| **Studio UMKM** (`pemasaran-digital/`) | Small photo studio with a meeting corner | A camera on a tripod (from boxes, as in Agensi), a backdrop, a product table with Food Kit items, a content calendar on the wall, the UMKM partner at a small table | meja mitra |
| **Ruang Rancang** (`perancangan-web/`) | Design studio | A big table, wireframes pinned to the wall, a board of sticky notes, one screen | meja rancang |
| **Studio Kode** (`perancangan-web-lanjutan/`) | Coding room | Two rows of desks with screens and keyboards; a test bench showing a narrow "360" phone and a wide "1280" screen | meja kode |
| **Ruang Usaha** (`kewirausahaan/`) | Start-up corner | A Business Model Canvas on the wall, a round table with stools, a laptop, cardboard boxes of stock | meja usaha |
| **Agensi Pemasaran** (`agensi-pemasaran/`) | Its own wing (section 7) | In this map only the wing's hall: the Kopi Senja sign, a counter, and the wing's door | pintu sayap |

**People.** Each character file is 210–270 KB, so:

- the avatar, the receptionist and the kiosk seller each have their own file;
- every other room borrows from a **pool of three colleagues**. When a room
  comes into view, a free colleague is placed in it; when the room is far
  again, the colleague goes back to the pool. Six character files serve the
  whole building.

---

## 6. Resepsionis

Reception is the hub. Three things live there, each opened by tapping its
object, and each a pop-up over the picture.

### 6.1 Buku tamu (the login)

There are no accounts in any lab today, so "login" is a guest book.

- **Asked once**: nama, NPM, kelas (chosen from the classes in the menu), and
  one of six avatars. Only the chosen avatar's file is ever downloaded.
- **Kept on the device only**, under its own key. Nothing is sent anywhere in
  stage 1.
- **Filled in for the student when possible**: if any lab on this device
  already holds a nama and NPM, the guest book starts with those.
- **Never written into a lab.** Each lab keeps asking for the name itself,
  as now.
- **Can be skipped** ("Nanti saja"): the building works without it; the
  boards then show every class.
- **As built (task 17):** reception brings the book out by itself the first
  time an unsigned visitor arrives, once a visit; after that it is opened by
  tapping it. Only the name is required. The form sits at the top of the
  screen, so the phone's keyboard does not cover the fields. The six avatars
  are `character-female-a`, `-b`, `-d` and `character-male-b`, `-d`, `-f` of
  the Mini Characters kit; none of them is anybody else in the building.

### 6.2 Papan tugas (this week's tasks)

- **Written by the lecturer** in one block of the root `index.html`, next to
  `DAFTAR LAB` and in the same style, so it is edited the same way the menu
  is today:

  ```
  kelas  : "5BDB"
  mulai  : "2026-10-12"     sampai : "2026-10-18"
  lab    : "copywriting-seo/"
  teks   : "Selesaikan Misi 4 dan 5. Kumpulkan lewat Export jawaban."
  ```

- **Shown** for the student's class and today's date: a short list, each with
  the lab's name, the text, the last day, a **Ke sana** button that walks the
  avatar to that room, and a tick the student sets themselves.
- **Ticks are kept on the device.** Stage 1 does not try to work out from a
  lab's save whether a task is done.
- **Also on the menu page**: with 3D off, the same list appears above the
  cards, so the task board does not depend on 3D.
- **As built (task 20):** the block is `var TUGAS = [...]` under the heading
  `PAPAN TUGAS`, and it ships empty: with no task in force the menu shows no
  list and the board says "Belum ada tugas untuk minggu ini." A task's
  `kelas` is the beginning of a class as `DAFTAR LAB` writes it ("5BDB"
  matches "5BDB · STr Bisnis Digital"); `""` means every class. The rule for
  which tasks show lives in the menu page only (`tugasUntuk`), and the office
  asks the menu page: one place, so they cannot disagree.

### 6.3 Papan kemajuan (the student's own progress)

- **One row per lab** of the student's class (all labs if no class is
  chosen): the lab's name, a bar, and one line such as "6 dari 10 misi ·
  320 XP · 3 lencana", or "Belum mulai".
- **Read from each lab's own save** (section 3), by one small reader per save
  shape. A reader never changes anything, and answers "belum bisa dibaca"
  when a save is missing, damaged or of a newer version.
- **This device only.** A student who works on two phones sees two different
  boards, exactly as with the labs today. The board says so.
- **Ke sana** on every row.
- **As built (tasks 18 and 19):** the readers are in `kantor/map.js`
  (`PROGRESS`), one per save shape. The same line is shown on each lab's
  card, and the card is made again when a lab is closed. Agensi Pemasaran is
  not on the board: it is not in the menu, and its progress is in its own
  page. A lab on the street is reached by **Ke sana** too: the avatar goes
  out through the door first.

---

## 7. Opening a lab

### 7.1 The nine labs

1. The avatar walks into a room (through its door, or sent by **Ke sana**).
2. A **lab card** pops up over the picture: the lab's name, its line from the
   menu, the student's progress in it, and one button, **Buka lab**.
3. **Buka lab** opens the lab, unchanged, in a frame that covers the screen
   below a 44 px strip: **← Kantor** on the left, the lab's name in the
   middle, **Buka di halaman sendiri** on the right.
4. While a lab is open the office stops drawing and its sound is silent.
5. **← Kantor**, or the phone's Back button, closes the frame. The avatar is
   where it was, the progress board is read again, and a sound plays if the
   progress went up.

Why a frame and not a plain link: the labs have no way back to the menu, and
loading the building again after every lab would cost time and data. Because
the frame is on the same site, the lab reads and writes its own save exactly
as before.

**Buka di halaman sendiri** opens the lab as an ordinary page, for the case
where something does not work inside the frame on some phone.

### 7.2 Agensi Pemasaran, its own wing

Agensi Pemasaran is a full-screen 3D game with its own office, so it is not
put in a frame: two 3D pictures at once is too much for a weak phone.

- In this map the wing is a hall on the west side with the Kopi Senja sign
  and one door.
- Walking through that door shows the lab card, and **Buka lab** goes to
  `agensi-pemasaran/` as a page of its own.
- The models the two offices share are loaded from the same addresses, so
  whatever the building has already downloaded is not downloaded again in the
  wing.
- **The way through is one movement** (added 9 Oct 2026). **Buka lab** does
  not cut to the other page: the avatar walks to the wing's door and reaches
  for it, the picture goes dark as it does at the front door, and only then
  does the page change. Agensi Pemasaran, seeing the office's fresh note,
  comes in from the same dark. Coming back, the office starts dark and comes
  in when the hall is there. For this, a few lines were added at the top of
  `agensi-pemasaran/index.html`; they do nothing when that page is opened
  any other way.
- Coming back is the phone's Back button, and the card says so. The office
  then opens again where the student left it: in the wing's hall, at the
  door, with the card showing. When the browser loads the page anew instead
  of keeping it, a note kept for that tab (used once, ignored after six
  hours) tells the office where to start.
- The card's words are written in `kantor/map.js`, taken from the game's own
  page, because Agensi Pemasaran is not in `DAFTAR LAB` yet. When it joins the
  menu, the menu's entry is used and the copy in `map.js` must go; a test
  fails on purpose to say so.
- A **← Kantor Lab Bisnis** link inside Agensi Pemasaran would be better than
  the Back button, but it changes that lab, so it is a separate task that
  needs your go-ahead (task 37).

---

## 8. Loading: little first, the rest on the way

### 8.1 Nothing 3D until asked

The root page opens as today's menu, at once. At the top is one new card,
**Masuk ke Kantor Lab Bisnis**. Until the student taps it, not one byte of
Three.js or of any model is downloaded. The choice is remembered: next time
the building starts by itself, and **Menu biasa** is always one tap away.

### 8.2 What "first load" means, and its budget

*First load* is everything needed before the student can walk on the street.
It is counted the hard way: file sizes on disk, and the two outside scripts at
their full size (they are about 144 KB over the wire, 684 KB unpacked).

| First load | Size |
| --- | --- |
| Three.js r128 and its GLTF loader | 684 KB (measured) |
| The menu page with the office code (allowance) | 200 KB |
| The avatar: one character file | 270 KB (measured, largest) |
| The building front: one detailed City Kit building | at most 130 KB |
| Six low-detail buildings, an awning, the City Kit texture | 85 KB |
| A tree and a hedge, the Platformer Kit texture | 60 KB (measured) |
| The kiosk without its seller: till, bread stand, fridge, parasol, four Food Kit items, textures | 160 KB |
| First sounds | 60 KB |
| **Total** | **about 1,7 MB** |

**Measured for Slice 1 (9 Oct 2026)**, with the street as built in task 12
and no kiosk, car or sound yet: **1,25 MB in 19 files** by file size (the
test adds them up), and the same number seen in the browser's network list.
About 0,84 MB of it travels when the scripts come compressed.

Arriving a moment later, without holding anything up: one parked car and the
Car Kit texture (180 KB) and the kiosk's seller (210 KB). That makes about
2,1 MB on the street, against the limit of **3 MB**.

### 8.3 Rooms wake up when the student comes near

Every room is in one of four states:

| State | What is drawn | When |
| --- | --- | --- |
| **Shell** | Floor in the room's colour, low walls, the door, the name | Always, from the moment the map exists. Costs no download. |
| **Waking** | The shell, with "Memuat…" under the name | The avatar is within 8 units of the door, or the room is the target of a **Ke sana** |
| **Awake** | Furniture, pictures, a colleague from the pool | Its models have arrived |
| **Resting** | The shell again; the furniture is kept in memory, not drawn | The avatar is more than 14 units away |

- **A room's lab never waits for its models.** Walking into a shell shows the
  lab card just the same. Models are decoration; the lab is the point.
- **If a model cannot be loaded**, the room stays a shell and nothing else
  breaks.
- **Shared furniture is fetched once.** A desk downloaded for reception is
  the same file in every other room.
- **Reception** starts loading when the student starts walking to the front
  door.
- **The student's own rooms first.** Once reception is awake and the
  connection is idle, the rooms of the student's class are fetched quietly,
  one at a time.

### 8.4 Budgets, all checked by tests

| Budget | Limit |
| --- | --- |
| First load (section 8.2) | under 3 MB |
| Reception, on top of the first load | under 500 KB |
| Any one room, files not already loaded by the street or reception | under 400 KB |
| The whole building, every room visited | under 6 MB |
| All sounds | under 150 KB |
| Things drawn per frame while following the avatar | at most 350 draw calls (measured in the browser) |
| Character files in memory | at most 6 |

For comparison, Agensi Pemasaran's office today is 2,3 MB in one go
(measured), and it draws, **measured 9 Oct 2026** in the preview pane at
529 × 714:

| Agensi Pemasaran's office | Draw calls a frame |
| --- | --- |
| Following the avatar | 226 to 254, depending on the room |
| With the whole office in view | 611 |

So the limit of 350 while following the avatar leaves room above what six
furnished rooms cost today, and the limit of 150 for the whole view cannot be
met by drawing furniture: far rooms must be shells in that view.

The two outside scripts were measured the same day: 603.445 and 96.550 bytes
as files (684 KB together), of which about 144 KB travels over the network.

---

### 8.5 Packs (added 23 Dec 2026, because the office was slow to open)

Measured on the site before: 3,3 seconds to the first picture on a laptop, 80
files to walk inside, and every model sent uncompressed. Now:

- `kantor/tools/slim.js` takes out of the model files what nobody sees (27 of
  32 animations, tangents, unused picture places). Both offices use these files.
- `kantor/tools/pack.js` puts the models in packs: `jalan`, `nanti`, `gedung`,
  one per person, and `agensi-pemasaran/assets/semua.txt` for Agensi Pemasaran.
  The names end in `.txt` because hosting compresses text and not `.glb`.
- Every address ends in a mark of the content (`?v=…`), because the hosting lets
  browsers keep files for a year.
- The street opens as soon as the avatar is there; the inside of the building
  comes along quietly afterwards.
- Furniture with the same paint is drawn as one thing (`joined`), and the paint is
  the plain kind (`repaint`).
- Below 26 frames a second the picture is drawn with fewer dots before the
  office gives up at 18.

After changing a model, `map.js` or `office.js`: run `node kantor/tools/slim.js`,
then `node kantor/tools/pack.js`. The tests fail when that was forgotten. The `.glb`
files stay: they are the source, and the way out when a pack cannot be loaded.

## 9. Sounds

All from Kenney Interface Sounds (CC0), converted from OGG to small WAV files
(22 kHz, mono), because older iPhones cannot play OGG.

| When | Sound (Kenney file) | Already in Agensi Pemasaran |
| --- | --- | --- |
| Any button | `click_003` | yes |
| A pop-up appears (lab card, task board, progress board) | `maximize_006` | yes |
| A task is ticked; progress went up after a lab | `confirmation_001` | yes |
| The guest book is signed | `confirmation_004` | yes |
| A lab opens | `open_001` | new |
| Back to the office | `close_001` | new |
| Walking through the front door | `switch_002` | new |
| Something is refused or cannot load | `error_004` | new |

- **One switch for the whole building.** **Suara: nyala / mati** uses the
  same remembered setting as Agensi Pemasaran, so a student who turns sound
  off in one is not surprised in the other.
- **Silent until the first touch**, as phones require, and silent while a lab
  is open.
- **The conversion becomes a kept tool** (task 4). The picks above are by
  name only: nobody has listened to the four new ones yet.
- **As built (tasks 4 and 42):** the four already in use are played from
  `agensi-pemasaran/assets/sounds/`, not copied; the four new ones are in
  `kantor/assets/sounds/` as `buka`, `tutup`, `pintu` and `salah`. In the kit
  the opening and closing sounds are quiet, so they are played at full
  strength and the others at half. A room's card that is already showing
  does not make the pop-up sound a second time.

### Background music (added 9 Oct 2026, on request)

The office has a quiet tune in the background. It is **not a recording**: no
kit in `models/` has music, and a minute of recorded music would be several
times the 150 KB allowed for all sounds. So the tune is written as notes in
`kantor/music.js` (about 9 KB) and the page plays it itself with the
browser's own sound. That also means nothing to convert for old iPhones, and
a loop without a seam.

- **The tune**: 16 bars in C major, about 42 seconds, then round again. A
  plucked melody over a bass, soft chords and a light tick. It was written
  for this building; there is nothing to credit and nothing to license.
- **One switch.** It follows **Suara: nyala / mati**, with the click sounds
  to come. There is no separate switch for music.
- **When it plays**: after the student's first touch (phones require one),
  with sound on, while the office is what they are looking at. It is quiet
  while a lab is open and while the page is hidden, and it comes in softly
  again afterwards.
- **How loud**: well below a click. Measured from a rendering of the whole
  loop: peaks at 0,23 of full scale, so it cannot clip.
- **Only when wanted**: `music.js` is asked for after that first touch, and
  not at all with sound off.
- **Not in Agensi Pemasaran.** That game has its own sounds and no music.

---

## 10. Files and code

```
index.html            the menu, as today, plus: the card that starts the
                      office, the PAPAN TUGAS block, and a small starter
kantor/
  map.js              the building as data, and everything that can be worked
                      out without a screen: rooms, doors, furniture, which
                      files each room needs, path-finding, which rooms should
                      be awake, the progress readers. Runs in Node.
  office.js           the picture: Three.js, loading, walking, pop-ups, sounds
  tests.js            node kantor/tests.js
  labs.sha256         checksums of the nine labs' files
  assets/             models and sounds that only the building uses
  tools/sounds.html   turns chosen OGG files into WAV, repeatably
KANTOR.md             this document
```

- **`map.js` holds no drawing code**, for the same reason `engine.js` holds
  none: so that tests can run in Node. Room layouts, reachability and
  download budgets are all checked there, before any room is looked at.
- **Models already in `agensi-pemasaran/assets/` are used from there**, not
  copied. The addresses are then the same in both offices, so a phone
  downloads each file once.
- **Outside scripts**: Three.js and its GLTF loader, the same two files with
  the same integrity checks as Agensi Pemasaran, loaded only after the
  student asks for the office.
- **`CLAUDE.md` needs one more exception**, for the root page, in the same
  words as the one for `agensi-pemasaran/` (task 45).

---

## 11. Decisions

**Decided (9 Oct 2026): D1 to D7 all as recommended**, and yes to both of the
smaller ones. The table keeps the other way for the record.

| # | Decision | Decided (9 Oct 2026) | The other way, not taken |
| --- | --- | --- | --- |
| D1 | Where the office lives | In the root `index.html`, started by a card; the menu stays the page | A page of its own, `kantor/`, linked from the menu |
| D2 | What walking into a room does | Shows a lab card with one button, **Buka lab** | Opens the lab at once. Closer to the brief's wording, but the student never sees the room, and a mis-tap opens a lab |
| D3 | How a lab opens | In a frame with **← Kantor** | As a page of its own; back is the phone's Back button |
| D4 | The street | A scene of its own | Part of one big map, with the building's front cut away |
| D5 | Shared models | Used in place from `agensi-pemasaran/assets/` | Moved to one shared folder; cleaner, but it means changing Agensi Pemasaran |
| D6 | The login | A guest book kept on the device | A class code and a Google Sheet, as in Agensi Pemasaran; that is a later stage |
| D7 | The task board | A block in `index.html` that the lecturer edits | Read from a Google Sheet; a later stage |

Two smaller ones:

- **Trees and hedges. Decided (9 Oct 2026): yes.** The street gets a tree and
  a hedge from the Platformer Kit in `models/` (41 KB and 8 KB, with a
  texture of 11 KB, measured). They count toward the first load
  (section 8.2).
- **Choosing an avatar. Decided (9 Oct 2026): yes** to six small preview
  pictures (about 2 KB each, from the kit) in the guest book.

---

## 12. Risks

| Risk | What is done about it |
| --- | --- |
| A lab misbehaves inside a frame on some phone (scrolling, the keyboard, Copy semua teks, Export) | Every lab is tried in the frame on a real iPhone and a real Android phone (task 33); **Buka di halaman sendiri** is always there |
| The progress readers break when a lab's save changes | Each reader checks the save's version and answers "belum bisa dibaca"; fixtures in tests; the checksum test says which lab changed |
| Mobile data | Nothing 3D loads until asked; 3 MB limit; rooms on approach; the menu always works |
| Forty phones with sound on | One mute switch, remembered; silent until first touch |
| Weak phones | Shells for far rooms, 350 draw calls, the same slow-phone switch-off as Agensi Pemasaran, back to the menu with a message |
| Students think the board shows their whole record | The board says "di perangkat ini" on its first line |
| The building delays a student who only wants one lab | The menu is the page; the office is a choice |

---

## 13. Build plan

A checklist in order. Each task is sized to be finished and tested in one
session, and is done only when its **Test** passes. Unless a test says
otherwise it is checked with `node kantor/tests.js`. Tasks marked
**(needs you)** need your decision, your phones or your go-ahead.

### Slice 1 (first milestone)

**Tasks 1, 3, 5, 6, 9, 10, 11, 12, 15, 16, 21, 30 and 31**, built first, in
that order, one at a time, each with its test and its own commit.

Together they give the thinnest walk through the whole idea: the menu with
its card, the street, the front door, reception, one furnished room (**Laci
Kas Kecil**) and its lab opening in the frame and closing again.

What Slice 1 leaves for later, so nobody is surprised by it:

- The other eight rooms and the wing hall are there as shells only (task 5):
  floor, low walls, door and name. Their furniture is tasks 22 to 28 and 35.
- Reception's three objects stand in the room (task 16), but the guest book,
  the task board and the progress board behind them are tasks 17, 19 and 20.
- The lab card shows no progress yet (task 18), and rooms have no colleague
  (task 29).
- No cars, no kiosk, no sounds: tasks 13, 14 and 42.
- All models are loaded per scene, not yet per room (task 38).

Slice 1 is done when all thirteen tasks are ticked and the walk above works
in the preview.

**Built 9 Oct 2026.** All thirteen are ticked. Tried in the preview pane at
375 × 812, with the frames played by script:

| What | Result |
| --- | --- |
| Tests (`node kantor/tests.js`) | 71 pass |
| First load, by file size | 1,25 MB in 19 files (limit 3 MB) |
| Reception and corridor, on top of that | 343 KB (limit 500 KB) |
| Laci Kas Kecil, on top of that | 118 KB (limit 400 KB) |
| Draw calls on the street | 22 at most (limit 350) |
| Draw calls in the building, following the avatar | 81 at most (limit 350) |
| Draw calls with the whole office in view | 103 (limit 150) |
| Lab cards | all nine lab rooms show the menu's name and text |
| Labs in the frame | all nine open, read the progress saved on the device, and close by **← Kantor** and by Back with the avatar where it was |

Not tried yet: a real phone (tasks 33 and 46), and how fast it draws there.

**Since Slice 1 (all on 9 Oct 2026):** the wing's hall (35), background music
(42b), the guest book and the two boards (17 to 20), rooms that wake and rest
(8, 38), the whole-office view as a map of progress (41), the kiosk (14) and
the other seven rooms (22 to 28). Every room of the building is now
furnished. With all of it:

| What | Result |
| --- | --- |
| Tests (`node kantor/tests.js`) | 113 pass |
| First load, by file size | 1,45 MB (limit 3 MB) |
| Fetched on entering the building | 508 KB: reception, corridor and the four rooms near the front door |
| Any one room, its own files | 50 to 98 KB (limit 400 KB) |
| Draw calls following the avatar | 157 at most (limit 350) |
| Draw calls with the whole office in view | 83 (limit 150) |

**After that, still on 9 Oct 2026:** the way out and the way straight in
(34), slow phones and lost connections (40), rules and credits (45), the
eight sounds (4, 42, 32), shared files and the student's rooms first (36,
39), cars (13), colleagues (29) and the wording pass (44). Every task that
can be done at a desk is done. With all of it:

| What | Result |
| --- | --- |
| Tests (`node kantor/tests.js`) | 141 pass |
| First load, by file size | 1,56 MB (limit 3 MB); 1,94 MB once the seller and the cars have arrived |
| The whole building, every file once | 3,29 MB (limit 6 MB), 735 KB of it the three colleagues |
| Draw calls following the avatar | 163 at most (limit 350) |
| Draw calls with the whole office in view | 79 (limit 150) |

Left, and not for a desk: real phones (33, 46), listening (43), a class
trial (47), a link back inside Agensi Pemasaran (37) and publishing (48).

### A. Groundwork

- [x] **1. Test runner and "labs unchanged".** `kantor/tests.js` in the style
  of Agensi Pemasaran's, and `kantor/labs.sha256` with a checksum of each of
  the nine labs' `index.html`.
  **Test:** the test passes now; changing one byte of any lab makes it fail
  and name the lab.
- [x] **2. Decisions (needs you).** Go through D1–D7 in section 11 and write
  the answers into this document.
  **Test:** section 11 has a "Decided" line for each.
  **Done 9 Oct 2026:** all seven as recommended, plus trees and avatar
  pictures.
- [x] **3. Budgets as a test.** The limits of section 8.4 as numbers in
  `map.js`, and a test that adds up the files each load needs. Also measure
  Agensi Pemasaran's office as it is today (draw calls following the avatar
  and with the whole office in view) and write both numbers into section 8.4.
  **Test:** passes with the empty lists; fails when a 4 MB file is added to
  the first load; section 8.4 shows the two measured numbers with their date.
- [x] **4. Sound tool.** `kantor/tools/sounds.html`: pick OGG files from
  `models/`, get WAV files (22 kHz, mono, silence trimmed) into
  `kantor/assets/sounds/`.
  **Test:** converting `click_003`, `confirmation_001`, `confirmation_004`
  and `maximize_006` gives files of the same sizes as the four in
  `agensi-pemasaran/assets/sounds/` (358, 12.826, 21.628 and 16.796 bytes),
  which were made from those same four.
  **Done 9 Oct 2026.** The page needs something to write its files, so the
  tool is two files: `node kantor/tools/sounds.js` serves `sounds.html` and
  writes what the page hands back. Made again, the four sounds in use come
  out at exactly their sizes; they were made by decoding at 22 kHz mono and
  dropping the silence before the sound (samples up to 0,003). The four new
  ones are 4 to 27 KB.

### B. The building as data (`map.js`)

- [x] **5. Rooms and doors.** The street, reception, nine rooms and the wing
  hall as rectangles with doors, each room tied to a folder.
  **Test:** no two rooms overlap; every door opens onto the corridor, the
  pavement or reception; every entry in `DAFTAR LAB` has exactly one room and
  every room that opens a lab has an entry. One exception, named in the test:
  the wing, because Agensi Pemasaran is not in the menu yet.
- [x] **6. Walking.** The grid, the "may stand here" rule and path-finding,
  moved out of Agensi Pemasaran's page into plain functions.
  **Test:** a way exists from the street start to every door and every thing
  to tap; a spot inside a wall leads to the nearest reachable square; a
  walled-in start gives no way, without an error.
- [x] **7. Furniture format and the "no sealed corners" check.** The
  `[model, x, z, turn, y, size]` lists, with footprints from a table of model
  sizes read from the GLB files.
  **Test:** in every room at least 95% of open squares can be reached from
  its door; the test names the room and prints its grid when not.
  **Done 9 Oct 2026.** The format and the table of sizes came with Slice 1;
  now the check also draws the failing room (`#` in the way, `.` reached,
  `x` sealed off), and a test seals a room on purpose to see it fail.
- [x] **8. Which rooms are awake.** A function from the avatar's position to
  the state of every room (section 8.3).
  **Test:** at the front door reception and the rooms with a door within 8
  units are waking; in the middle of the corridor the rooms within 8 units
  are; a room more than 14 units away is resting.
  **Done 9 Oct 2026** (`wanted` in `map.js`). The first wording of this test
  said "at the front door only reception is waking". That cannot hold with
  the 8 units of section 8.3: four rooms have a door within 8 units of the
  front door. The numbers of section 8.3 were kept and the test corrected.

### C. The menu page and the switch

- [x] **9. The card.** **Masuk ke Kantor Lab Bisnis** at the top of the menu,
  the remembered choice, **Menu biasa**.
  **Test:** in the browser, with the office never started, the list of labs
  is the same as today's and no request for Three.js or a model is made.
- [x] **10. Loading.** Three.js and its loader with integrity checks, one
  store of models by address, a progress line.
  **Test:** with a wrong address the menu stays usable and says the office
  could not be loaded; with a wrong integrity value the same.
- [x] **11. The frame of the office.** Full-screen picture, a top strip (the
  student's name and class), and the buttons Menu biasa, Suara, Lihat seluruh
  kantor.
  **Test:** at 360 px wide every button is at least 44 px tall and nothing
  scrolls.

### D. Jalan

- [x] **12. The street.** Pavement and road as flat shapes, the building with
  its sign and door, small buildings behind, the avatar, tap to walk.
  **Test:** the avatar walks to the door and cannot step onto the road; the
  first load adds up to under 3 MB; draw calls under 350.
- [x] **13. Cars, after the fact.** One parked car, and later one that drives
  past, both loaded after the first frame.
  **Test:** with the network slowed, the student can walk before any car has
  arrived; the street's total stays under 3 MB.
  **Done 9 Oct 2026.** One model file serves both cars (a sedan, 168 KB, and
  the Car Kit's picture, 12 KB), to spare data. Traffic keeps left: the
  parked car faces east at the near kerb, the other passes westward on the
  far side every few seconds. In the preview: at the first frame no car file
  had been asked for and the avatar could already walk; the cars arrived a
  moment later; 23 draw calls on the street with them.
- [x] **14. The kiosk: Hitung Kios.** Till, bread stand, fridge, goods,
  awning, the seller, a "BEP?" board, the thing to tap.
  **Test:** reachable; under its room budget; the lab card shows Hitung Kios.
  **Done 9 Oct 2026.** The stall, the seller (arriving a moment after the
  rest), a "BEP?" board over the fridge, a parasol. The first load with the
  stall is 1,45 MB by file size.
- [x] **15. Through the door.** The fade from Jalan to Gedung; reception
  begins loading when the student first heads for the door.
  **Test:** the avatar arrives just inside the front door; with reception's
  models blocked, a shell is shown and walking still works.

### E. Resepsionis

- [x] **16. The room.** The desk and receptionist, a sofa, the three objects
  to tap (buku tamu, papan tugas, papan kemajuan), the corridor.
  **Test:** all three reachable; reception stays under 500 KB.
- [x] **17. Buku tamu.** Nama, NPM, kelas, avatar; kept on the device; filled
  in from a lab's save when one has a name; "Nanti saja".
  **Test:** a reload remembers; an empty name is refused with a plain
  message; no network request carries the name or NPM; no lab's save changes
  (checked by comparing every save before and after).
  **Done 9 Oct 2026.** In the preview: the book comes out on arrival, filled
  in from a lab's save; an empty name gets "Tulis namamu dulu." and nothing
  is saved; after signing, the strip shows name and class, the chosen
  avatar's file is the only thing fetched, no address asked for contains the
  name or NPM, every lab's save is as it was, and a reload remembers.
- [x] **18. Progress readers.** One reader per save shape (section 3), in
  `map.js`.
  **Test:** for each lab, three saved examples (new, half-way, finished) give
  the expected line; a damaged save and a save of another version give
  "belum bisa dibaca"; no reader changes its input.
  **Done 9 Oct 2026.** 27 examples (three per lab), nine damaged or foreign
  saves per lab, and the numbers of missions checked against each lab's page.
- [x] **19. Papan kemajuan.** The pop-up with one row per lab and **Ke sana**.
  **Test:** in the browser, with the examples of task 18 placed on the
  device, the rows match; **Ke sana** walks the avatar to the right door.
  **Done 9 Oct 2026.** In the preview, with two labs' saves on the device:
  the rows match, **Lihat semua lab** shows all nine, and **Ke sana** walks
  the avatar to the right lab, also to the kiosk out on the street.
- [x] **20. Papan tugas.** The `PAPAN TUGAS` block in `index.html`, the
  pop-up, ticks on the device, and the same list on the menu page.
  **Test:** only tasks of the student's class and of today's week are shown;
  a tick survives a reload; with 3D off the menu shows the same tasks.
  **Done 9 Oct 2026.** In the preview with three tasks put in by script: the
  board shows the class's two, soonest first; a tick survives a reload and is
  the same tick on the menu page; other classes' tasks are not shown.

### F. The rooms

One task per room. Each lays out the room from section 5 and gives it a sign,
a thing to tap and its files list.
**Test for each:** the "no sealed corners" check passes; the room's own files
stay under 400 KB; the lab card names the right lab; and you look at a
screenshot and say it is recognisable **(needs you)**.

- [x] **21. Laci Kas Kecil.** Built 9 Oct 2026: the three checks by test
  pass (no sealed corners, 118 KB of its own files, the till opens
  `kas-kecil/`). **Whether it is recognisable is still yours to say**, from
  the preview.
- [x] **22. Meja Sekretaris.** Built 9 Oct 2026: the desk, filing cabinets, a calendar and a trip map on boards, a copier of boxes, 78 KB of its own files. The checks by
  test pass; **whether it is recognisable is yours to say**.
- [x] **23. Lab Tiga Engine.** Built 9 Oct 2026: three screens (Search, Answer, Generative), a long table with laptops, 61 KB of its own files. The checks by
  test pass; **whether it is recognisable is yours to say**.
- [x] **24. Lab Analitik & Pre-Post.** Built 9 Oct 2026: charts Sebelum and Sesudah, two desks with double screens, 64 KB of its own files. The checks by
  test pass; **whether it is recognisable is yours to say**.
- [x] **25. Studio UMKM.** Built 9 Oct 2026: a backdrop, a camera on a tripod over a table of products, a content calendar, the partner's table, 75 KB of its own files. The checks by
  test pass; **whether it is recognisable is yours to say**.
- [x] **26. Ruang Rancang.** Built 9 Oct 2026: wireframes and sticky notes on the wall, one big table, a screen, 68 KB of its own files. The checks by
  test pass; **whether it is recognisable is yours to say**.
- [x] **27. Studio Kode.** Built 9 Oct 2026: two rows of desks with screens and keyboards, a bench under a 360 and a 1280 screen, 50 KB of its own files. The checks by
  test pass; **whether it is recognisable is yours to say**.
- [x] **28. Ruang Usaha.** Built 9 Oct 2026: a Business Model Canvas on a board, a round table, boxes of stock, 51 KB of its own files. The checks by
  test pass; **whether it is recognisable is yours to say**.
- [x] **29. The pool of colleagues.** Three figures lent to whichever rooms
  are awake.
  **Test:** walking the whole building never loads more than six character
  files; the three awake lab rooms nearest the avatar each have one
  colleague, the room the avatar stands in always among them, and no
  colleague is in two rooms.
  **Done 9 Oct 2026.** Each lab room of the building (the wing's hall too)
  has one seat for a colleague, on a chair that was already there. The three
  figures are fetched last of all, one at a time, only after every room near
  the avatar is furnished: 735 KB together, so the whole building is 3,29 MB
  (limit 6 MB). Walked in the browser through seven rooms: three colleagues
  in three different rooms each time, one always in the room being visited;
  six character files loaded (the avatar, the receptionist, the seller and
  the three colleagues); 163 draw calls at most following the avatar, 79 with
  the whole office in view.
  **The test's wording is corrected here, not loosened:** it said "every
  awake room has one colleague", but up to five rooms are awake at once and
  the plan gives three figures (six character files at most). Three
  colleagues cannot sit in five rooms, so the rule is now the nearest three.

### G. Opening a lab

- [x] **30. The lab card.** Name, the menu's line, progress, **Buka lab**,
  taken from `DAFTAR LAB` so there is one source.
  **Test:** each of the nine lab rooms shows the title and line the menu
  shows. (The wing is not in the menu; its card is task 35. Progress on the
  card waits for the readers of task 18.)
- [x] **31. The frame.** The lab in a frame under the **← Kantor** strip; the
  office paused; the phone's Back button closes it.
  **Test:** for each of the nine labs: it opens, shows the progress already
  on the device, and closing puts the avatar back where it was. The
  "labs unchanged" test still passes.
- [x] **32. Coming back.** The progress board is read again on return, with a
  sound when something went up.
  **Test:** a save changed by script while the lab is open shows on the board
  after closing.
  **Done 9 Oct 2026**, with task 42: the lab's card is made again on closing,
  and when the lab saved more progress than before, the "done" sound plays
  in place of the closing sound.
- [ ] **33. Labs in the frame on real phones (needs you).** All nine, on an
  iPhone and an Android phone: scrolling, typing, Copy semua teks, Export.
  **Test:** a table of nine labs by two phones, every cell "baik" or a note.
  9 Oct 2026: a link for phones on the same Wi-Fi is there for this and for
  task 46 (the configuration `lab-kelas-hp` in `.claude/launch.json`, port
  8766). While it runs, the repo folder can be read by that network.
- [x] **34. The way out, and a way straight in.** **Buka di halaman
  sendiri**, and an address that opens the office with one lab's card showing.
  **Test:** both work for a lab picked at random; old bookmarks to a lab's own
  page work as before.
  **Done 9 Oct 2026.** The address is the menu page's own, ending in
  `#kantor` (the office, on the street) or `#kantor=folder` (in that lab's
  room, with its card showing), for example `.../#kantor=kas-kecil`. It opens
  the office whatever was remembered. In the preview: `#kantor=kas-kecil`
  began at the till in Laci Kas Kecil, `#kantor=hitung-kios` at the kiosk on
  the street, and a folder that does not exist on the street. **Buka di
  halaman sendiri** on the strip opened Ruang Rancang as its own page, and
  Back brought the office up in that room with its card.

### H. Sayap Agensi Pemasaran

- [x] **35. The wing's hall.** The Kopi Senja sign, the counter, the door,
  the lab card.
  **Test:** **Buka lab** goes to `agensi-pemasaran/`; Back returns to the
  hall with the avatar at the wing's door.
  **Done 9 Oct 2026.** Tried in the preview: the page becomes
  `agensi-pemasaran/` (its own page, no frame), and Back brings the office
  up in the hall with the avatar at the door and the card showing. The hall
  adds 139 KB of its own files (limit 400 KB). With the hall furnished the
  whole-office view draws 139 things a frame, against the limit of 150: the
  next furnished room will pass it unless far rooms are drawn as shells in
  that view (task 41).
- [x] **36. Shared files.** Models both offices use are loaded from
  `agensi-pemasaran/assets/`.
  **Test:** no file exists in both `kantor/assets/` and
  `agensi-pemasaran/assets/`; after walking the building, opening the wing
  downloads only the files the building did not already have (checked in the
  browser's network list).
  **Done 9 Oct 2026, as far as it can be here.** A test shows that no file is
  kept twice, and that every shared model and kit picture is asked for at
  the very address Agensi Pemasaran asks for, so a browser that has one has
  the other. The second half of this test, the network list, cannot be read
  on the local test server, which tells the browser to keep nothing; it is
  to be looked at on the published site (task 48).
- [ ] **37. A link back (needs your go-ahead).** **← Kantor Lab Bisnis**
  inside Agensi Pemasaran. This changes that lab.
  **Test:** Agensi Pemasaran's own 95 tests still pass; the link returns to
  the wing's hall.

### I. Loading and limits

- [x] **38. Shells, waking, resting.** Section 8.3 in the picture.
  **Test:** on the street no room's file has been requested; walking to one
  room requests only that room's files; draw calls stay under 350 while
  walking the whole corridor; a blocked model leaves a shell and a working
  lab card.
  **Done 9 Oct 2026.** In the preview: on the street only the street's 19
  model files had been asked for; entering fetched reception and the four
  rooms near the front door (508 KB), the others as the avatar came near; a
  room with one model blocked stayed a shell with a working card, while the
  rooms beside it were furnished, and it was furnished on the next visit; at
  most 150 draw calls along the corridor and 157 anywhere.
  One difference from the first wording: walking to a room also wakes its
  neighbours within 8 units, not that room alone.
- [x] **39. The student's rooms first.** Quiet loading of the class's rooms
  once reception is awake.
  **Test:** after ten idle seconds in reception as a 5BDB student, that
  class's rooms are awake and no other room's files were requested.
  **Done 9 Oct 2026.** One difference from the first wording: the rooms are
  made ready (their models fetched), not awake, and the rooms near the front
  door wake by the 8-unit rule whatever the class. In the preview, after six
  seconds in reception: as a 5NB student Ruang Rancang and Studio Kode were
  ready; as a 5BDB student Lab Tiga Engine was, and Studio Kode's files had
  not been asked for; with no guest book nothing was fetched ahead.
- [x] **40. Slow phones and lost connections.** The switch-off below 18
  frames a second, back to the menu with a message; "Coba lagi" for models.
  **Test:** at 10 frames a second the menu appears with the message and the
  choice is remembered; turning the network off mid-walk breaks nothing.
  **Done 9 Oct 2026.** Each scene is judged once, over two seconds after a
  short warm-up. In the preview, with frames played at 10 a second: the menu
  came back with "Kantor 3D terlalu berat untuk HP ini…", and a reload did
  not open the office again; at 20 a second it stayed. A room whose model
  was blocked showed **Perabot belum termuat · Coba lagi**, which furnished
  it once the model could be fetched. With every fetch failing in the middle
  of a walk, the office went on with shells and working cards, without an
  error. A lost 3D picture closes the office to the menu.
- [x] **41. Lihat seluruh kantor.** The zoomed-out view with shells, names
  and progress on every room.
  **Test:** the numbers equal the progress board's; draw calls under 150 in
  this view.
  **Done 9 Oct 2026.** Each room's name shows "· 2 dari 6" and the like, from
  the same readers as the board. Only the walkway and the avatar's own room
  keep their furniture in this view: 83 draw calls in the building, 37 on the
  street.

### J. Sounds

- [x] **42. Sounds.** The eight of section 9, the shared mute switch.
  **Test:** each event plays its sound once (counted by script); all sound
  files together are under 150 KB; muting in the office mutes Agensi
  Pemasaran and the other way round.
  **Done 9 Oct 2026.** All sounds and the music together are 102 KB. Counted
  in the preview: a button 1 click; the front door 1; a pop-up 1; a refused
  guest book 1; a signed one 1; a ticked task 1 (none for unticking); a lab
  opening 1, closing 1, or the "done" sound when progress went up; and
  nothing at all with **Suara: mati**. The sounds are fetched only after the
  first touch. Not yet heard by anyone: that is task 43.
- [x] **42b. Background music (added on request, 9 Oct 2026).** A tune the
  page plays itself, from `kantor/music.js`; see section 9.
  **Test:** the tune's notes are checked (16 bars, in key, one melody note at
  a time, each bar starting on a note of its chord); a pretend sound device
  shows that notes are handed over just ahead of time, never late, and that
  the loop comes round; pause hands over nothing. In the browser: nothing is
  set up before a touch or with sound off; the music stops while a lab is
  open and while the page is hidden, and starts again after; a rendering of
  the loop does not clip and has no silent second.
  **Heard by the lecturer, 9 Oct 2026:** "the music is ok".
- [ ] **43. Listen (needs you).** On a phone, with sound on.
  **Test:** you say each of the eight suits its moment, or name a
  replacement.
  9 Oct 2026: the lecturer says the music is fine. The eight sounds were not
  named one by one, so this stays open.

### K. Words, phones, publishing

- [x] **44. Wording pass.** Every word on screen in one table, as in
  `agensi-pemasaran/GDD.md` section 11; plain Bahasa Indonesia; the same word
  for the same thing here, in the menu and in Agensi Pemasaran.
  **Test:** one term per thing; room names equal the labs' names in the menu.
  **Done 9 Oct 2026:** section 14. The tests read that section: every text
  the code can show is in its table and every line of the table is still in
  the code; none of the "not used" words is on screen; no sentence is longer
  than 15 words; the controls both offices have carry the very same words;
  a lab room has no name of its own, so its name can only be the menu's.
  The pass changed three things, listed in section 14.4.
  **Still yours:** whether the words read well to a student. A test can
  count words; it cannot tell whether a sentence is clear.
- [x] **45. Rules and credits.** The exception for the root page in
  `CLAUDE.md`; a credit table for every Kenney kit in the root `README.md`.
  **Test:** `CLAUDE.md` names the root page; the README names each kit used
  and where its files are.
  **Done 9 Oct 2026.** `CLAUDE.md` has a second exception, for the root page;
  the root `README.md` describes the office and credits the six Kenney kits.
- [ ] **46. Real phones (needs you).** The whole walk on a low-end Android
  phone and an older iPhone, on mobile data.
  **Test:** walking on the street within 8 seconds of tapping the card; at
  least 30 frames a second on the street and in reception; the menu is usable
  the moment the page opens.
- [x] **47. One class, one week (needs you).** A real class uses the building
  for a week's tasks.
  **Test:** a short list of what confused them, and for each a change here or
  a reason to leave it.
  **Reported by the lecturer, 9 Oct 2026:** a class has used it. Two things
  the students asked for, and "all of the game" is meant: the office, Agensi
  Pemasaran and the nine labs.

  | What the students said | The change |
  | --- | --- |
  | They want to know how the gamification works | **Cara bermain**: in the office (task 49), in Agensi Pemasaran (51) and in each lab (52) |
  | They want to be told why this or that happened | Back from a lab, the card says what changed or why nothing did (50); Agensi Pemasaran says why a week's results came out as they did (51); each lab says why points, levels and badges did or did not come (52) |

- [ ] **48. Publish (needs your go-ahead).** Commit and push, with
  `kantor/assets/`.
  **Test:** on the public site, a phone that has never been there sees the
  menu at once, can enter the building, and can open and close a lab.

### L. After the class trial (asked for by the students, 9 Oct 2026)

- [x] **49. Cara bermain in the office.** A button over the picture, always
  there, and a pop-up of six short parts: Berjalan, Lab, Nilai, Kemajuan,
  Tugas, Tersimpan di mana. The name is the one Agensi Pemasaran uses.
  **Test:** the six parts are there, each one or two short sentences; the
  button opens them; the office says plainly that it gives no marks itself.
  **Done 9 Oct 2026.** Seen at phone width: the three buttons are 44 px high,
  and the pop-up scrolls inside itself.
- [x] **50. Back from a lab: what changed, and why not.** The lab's card,
  made again when the lab closes, gets one line: "Sebelum kamu buka lab: …"
  with the line from before when something changed, and when nothing did,
  "Belum ada yang berubah." with what that lab counts as a step.
  **Test:** for every lab, with saves as the lab writes them: progress up,
  first visit, nothing changed, the lab emptied, a save that cannot be read;
  the sentence names the lab's own word for a step, and the lab's page uses
  that word. The line does not show when the card comes from walking in.
  **Done 9 Oct 2026.** Tried in the browser with Lab Tiga Engine: closed
  untouched, then closed after a save was written while it was open.
- [x] **51. Agensi Pemasaran: Cara bermain again, and why a week went as it
  did.**
  **Test (in `agensi-pemasaran/tests.js`, now 97):** the rules the page
  tells are the engine's own numbers; the step it names for a week is the
  step the engine takes, at every edge; the lines for a good week, a loss,
  an unlocked week, the top and the bottom of the scale, the end of the
  contract, and the week before.
  **Done 9 Oct 2026.** Cara bermain used to be four tips on walking, shown
  once. It now also gives the rules of the game (the week, the budget, how
  Kepuasan klien moves, next week's budget, winning and losing), and opens
  again from a button, with 3D on and off. Under a week's results, Aula
  Pasar says why Kepuasan klien moved, why next week's budget is what it
  is, and what changed against the week before.
  Three things to know. The page now holds the rules of GDD 8 (the client's
  mood and the budget), beside the names it already held; it still holds
  none of the market's hidden numbers, so why reach or clicks came out as
  they did stays what Lab Riset sells. When a week's numbers do not follow
  the rules (the stand-in data need not), no reason is made up. And
  `agensi-pemasaran/` is still not in git, so this change is on disk only.
- [x] **52. The nine labs: Cara bermain, and why.** One lab at a time. This
  changes the labs on purpose, so `labs.sha256` is recorded again after each.
  **Test:** for each lab, the numbers Cara bermain gives are compared with
  the lab's own code, and the lab's own new function is run with made-up
  states to see what it says.
  **Done 9 Oct 2026.** Every lab has a button **Cara bermain**. What each
  lab now says after the student acts, and what it said already:

  | Lab | Cara bermain covers | "Why", after acting |
  | --- | --- | --- |
  | Lab Tiga Engine | Marks and XP, levels, each badge's condition, locks | New: a box after a mission: mark against best mark, XP, level, the mission's badge and why not |
  | Ruang Rancang, Ruang Usaha, Meja Sekretaris | Marks and points, the weighted mark, levels, the badge of each mission (75 or more), locks | New: the same box, with the weighted mark |
  | Studio Kode | Base mark, penalties for runs and for the full hint, the bonus, levels, badges, locks | New: a box after each run naming each penalty and its reason |
  | Laci Kas Kecil | The three parts of the mark, deductions, the cap by warnings, grades, reputation, badges | New in the report: where each part of the mark comes from; every badge with its condition (these were in a tooltip a phone never shows). Each decision was explained already |
  | Hitung Kios | Stars, what counts as a mistake and a hint, repeating, locks | New at the end of a round: which star was lost for what |
  | Studio UMKM | Points, the cost of a hint, how the partner's numbers follow the week's points, badges, repeating a week, the final mark | New in the weekly report: for each number, up or down and where it turns. Each answer was explained already |
  | Lab Analitik & Pre-Post | The four stages, how the one score is built, what the lecturer marks | Nothing new: every deduction was already listed with its reason. It has no points, levels or badges |

  Two things found on the way and left as they are, for you to decide:
  in Studio Kode, opening the full hint also opens the next challenge
  (the lock looks only for a record, and the hint leaves one); in Studio
  UMKM, repeating a week replaces its result, where the other labs keep the
  best one. Both are now said as they are in Cara bermain or left unsaid,
  never said wrongly.

  **Later, 15 Oct 2026 (`PANDUAN.md`):** every lab, and Agensi Pemasaran,
  now loads one shared file by one line, `lab-kit/kit.js`. It gives each lab
  the same Cara bermain (steps, then the full rules this task wrote), a
  Kamus, a feedback card after each mission, and three parts after the lab's
  own report. The office's line under Nilai still holds: each lab's button
  Cara bermain opens the kit, with the lab's rules under Aturan lengkap. A
  room still opens the lab as it is; the lab loads the kit beside it, so
  `lab-kit/` goes wherever the labs go. The office loads nothing of the kit.

---

## 14. Words on screen

One word per thing, in the office, on the menu page and in Agensi Pemasaran.
English technical terms stay in English. `kantor/tests.js` reads the tables
of this section: change a word on screen and the table must change with it.

### 14.1 One word per thing

| Thing | The word | Not used |
| --- | --- | --- |
| The building, and the 3D view of it | kantor | gedung, bangunan |
| The figure the student moves | tokoh | avatar, karakter |
| How far the student is in a lab | kemajuan | progres, progress, perkembangan |
| The student's phone | HP | ponsel, handphone, smartphone, gawai |
| What the student uses, phone or laptop | perangkat | device |
| Sounds and the music, one switch | suara | bunyi, audio, musik |
| One of the exercises | lab | praktikum, laboratorium, modul |
| A room of the office | ruangan | kamar, bilik |
| The week's work from the lecturer | tugas | pekerjaan rumah |
| Where name and class are written | buku tamu | login, absen, daftar hadir |
| A board in reception | papan | dashboard |
| Fetching the office | memuat | loading, mengunduh, download |
| Trying once more | coba lagi | ulangi, retry |
| Opening a lab | buka lab | mulai lab, masuk lab |
| The plain page with the list of labs | menu | daftar lab |
| The student's class | kelas | rombel, kelompok |
| Touching the floor to walk | ketuk | klik, sentuh, tap |


### 14.2 Every text the office shows

A part in brackets is filled in while the office runs: (n) and (jumlah) are
numbers, the others say what they are. Two texts with " / " between them
take turns on one button.

| On screen | When | Where |
| --- | --- | --- |
| Kantor Lab Bisnis | The name of the office: heading of the card; top bar until the guest book is signed | Menu page, top bar |
| Sebagian besar lab di bawah juga bisa dibuka dari kantor 3D. Kamu mulai di jalan depan kantor, masuk lewat pintu, lalu berjalan ke ruangan lab. Ketuk lantai untuk berjalan. | What the office is and how to move | Menu page, the card |
| Masuk ke Kantor Lab Bisnis | The button that starts the office | Menu page, the card |
| Perlu internet dan sekitar 1,5 MB data saat pertama dibuka. Menu di bawah tetap bisa dipakai. | Before the office was asked for | Menu page, under the button |
| Memuat kantor 3D… (n) dari (jumlah) | While the first files arrive; on the menu page without the numbers | Menu page, office |
| Kantor 3D tidak bisa dimuat. Periksa internetmu, lalu coba lagi. Menu di bawah tetap bisa dipakai. | The office could not be fetched | Menu page, under the button |
| Kantor 3D terlalu berat untuk HP ini, jadi dimatikan. Pakai menu di bawah. | The office closed itself on a slow phone | Menu page, under the button |
| Tamu | Under the office's name until the guest book is signed | Top bar |
| Menu biasa | Closes the office and shows the menu page | Top bar |
| ← Website | Leaves for the lecturer's website | Top bar |
| Kembali ke website Bertliussaza | Read out for ← Website | Top bar |
| Teka-teki | Heading; the button that opens the Buku cap | Cara bermain, button over the picture |
| Lencana | Heading; the button that opens the badges | Button over the picture |
| Menghitung lencanamu… | While the badges are being counted | Lencana |
| Lencana belum bisa dimuat. Coba lagi saat ada internet. | The badges could not be fetched | Lencana |
| Lainnya / Lebih sedikit | On a phone, the other buttons wait behind this one | Button over the picture |
| Ketuk orang untuk mengobrol dan minta teka-teki. Cari siapa yang dimaksud, lalu kumpulkan capnya. | Under Teka-teki | Cara bermain |
| (n) dari (jumlah) orang sudah kamu temukan. Cap emas: (n). | How far the student is | Buku cap |
| Lihat seluruh kantor / Ikuti tokoh | The whole office in view, or the camera on the avatar | Button over the picture |
| Suara: mati / Suara: nyala | The switch for sounds and music | Button over the picture |
| Perabot belum termuat · Coba lagi | A room's furniture could not be fetched | Button over the picture |
| Cara bermain | Opens the pop-up of that name: how the office works | Button over the picture, pop-up |
| Berjalan | Heading | Cara bermain |
| Ketuk lantai untuk berjalan. Ketuk benda bertanda biru untuk membukanya. | Under Berjalan | Cara bermain |
| Lab | Heading | Cara bermain |
| Masuk ke sebuah ruangan, lalu pilih Buka lab. Lift di ujung koridor menuju lantai 2. | Under Lab | Cara bermain |
| Cerita | Heading; the button that opens the Buku cerita | Cara bermain, button over the picture |
| Tombol Cerita menunjukkan siapa yang menunggumu. Semua lab tetap bisa dibuka kapan saja. | Under Cerita | Cara bermain |
| Nilai | Heading | Cara bermain |
| Kantor tidak memberi nilai. Nilai datang dari tiap lab, dan aturannya ada di tombol Cara bermain di lab itu. | Under Nilai | Cara bermain |
| Kemajuan | Heading | Cara bermain |
| Papan kemajuan di resepsionis menampilkan kemajuanmu di semua lab. Angkanya dibaca dari tiap lab. | Under Kemajuan | Cara bermain |
| Tugas | Heading | Cara bermain |
| Papan tugas menampilkan tugas minggu ini dari dosen. Tanda yang kamu beri hanya catatan untukmu, bukan nilai. | Under Tugas | Cara bermain |
| Tersimpan di mana | Heading | Cara bermain |
| Semua tersimpan di perangkat ini. Kalau kamu masuk lewat buku tamu, dosen juga bisa melihatnya. | Under Tersimpan di mana | Cara bermain |
| Tutup | Read out for the ✕ of a pop-up | Every pop-up |
| Masuk | Over the front door | Street |
| Ke jalan | Over the same door, from inside | Reception |
| Ke sana | Walks the avatar to that lab's room | Both boards |
| Resepsionis | The room's name; small line over its pop-ups | Reception |
| Buku tamu | The book on the counter, and its pop-up | Reception |
| Tulis namamu, supaya papan di resepsionis menampilkan tugas dan kemajuan untuk mata kuliahmu. Isinya hanya disimpan di perangkat ini. | What the guest book is for | Buku tamu |
| Nama lengkap | Field | Buku tamu |
| NPM | Field | Buku tamu |
| Mata kuliah | Field | Buku tamu |
| Semua mata kuliah | The choice for "no class"; under the student's name when no class is chosen | Buku tamu, top bar |
| Pilih tokohmu | Over the six avatar pictures | Buku tamu |
| Tokoh (n) | Read out for each avatar picture | Buku tamu |
| Simpan | Signs the book | Buku tamu |
| Nanti saja / Batal | Closes the book unsigned; Batal when it was signed before | Buku tamu |
| Tulis namamu dulu. | Simpan with an empty name | Buku tamu |
| Nama terlalu panjang. Paling banyak 60 huruf. | A name too long | Buku tamu |
| NPM terlalu panjang. Paling banyak 20 angka. | An NPM too long | Buku tamu |
| Browser menolak menyimpan. Pakai tab biasa, jangan Private atau Incognito. | The device refused to keep the entry | Buku tamu |
| Selamat datang, (nama). | After signing | Buku tamu |
| Namamu sudah dicatat. Papan tugas dan papan kemajuan ada di sisi kanan resepsionis. | After signing | Buku tamu |
| Papan tugas | The board, and its pop-up | Reception |
| Tugas minggu ini untuk (kelas). Beri tanda kalau sudah kamu kerjakan. | A class is chosen and has tasks | Papan tugas |
| Tugas minggu ini, semua mata kuliah. Beri tanda kalau sudah kamu kerjakan. | No class chosen | Papan tugas |
| Belum ada tugas untuk minggu ini. | No task for this week | Papan tugas |
| Sudah dikerjakan: (lab) | Read out for a task's tick box | Papan tugas, menu page |
| sampai (tanggal) (bulan) | A task's last day. The months: Jan, Feb, Mar, Apr, Mei, Jun, Jul, Agu, Sep, Okt, Nov, Des | Papan tugas, menu page |
| Papan kemajuan | The board, and its pop-up | Reception |
| Kemajuanmu di perangkat ini, untuk (kelas). Di HP atau laptop lain, isinya bisa berbeda. | A class is chosen | Papan kemajuan |
| Kemajuanmu di perangkat ini. Di HP atau laptop lain, isinya bisa berbeda. | No class chosen, or after Lihat semua lab | Papan kemajuan |
| Lihat semua lab | Shows the labs of the other classes too | Papan kemajuan |
| (n) dari (jumlah) | Read out for a progress bar | Papan kemajuan |
| Buka lab | Opens the lab of the room | Lab card |
| Segera | A lab the menu marks as not open yet | Lab card |
| Kemajuanmu di perangkat ini: (kemajuan) | The student's progress in this lab, in the words below | Lab card |
| Dibuka di halaman sendiri. Tombol Kantor di atas membawamu kembali ke sini. | Only on the card of Agensi Pemasaran | Lab card |
| Sebelum kamu buka lab: (kemajuan). | Back from a lab that saved something new: the line from before | Lab card |
| Belum ada yang berubah. Satu misi dihitung setelah jawabanmu diperiksa. | Back from a lab with nothing new: Lab Tiga Engine, Ruang Rancang, Ruang Usaha | Lab card |
| Belum ada yang berubah. Satu tugas dihitung setelah jawabanmu diperiksa. | The same: Meja Sekretaris | Lab card |
| Belum ada yang berubah. Satu tantangan dihitung setelah kodemu mendapat nilai. | The same: Studio Kode | Lab card |
| Belum ada yang berubah. Yang dicatat adalah tahap yang sedang kamu buka. | The same: Lab Analitik & Pre-Post | Lab card |
| Belum ada yang berubah. Satu misi dihitung setelah kamu lanjut ke minggu berikutnya. | The same: Studio UMKM | Lab card |
| Belum ada yang berubah. Satu permintaan dihitung setelah kamu memutuskannya. | The same: Laci Kas Kecil | Lab card |
| Belum ada yang berubah. Satu ronde dihitung setelah kamu menyelesaikannya. | The same: Hitung Kios | Lab card |
| ← Kantor | Closes the lab and shows the office again | Strip over an open lab |
| Buka di halaman sendiri | A link to the lab's own page | Strip over an open lab |
| Bagian ini segera dibuka. | A thing to tap that has nothing behind it yet | Pop-up |
| Belum mulai | Nothing saved for this lab | Lab card, Papan kemajuan |
| (n) dari (jumlah) misi · (n) XP · (n) lencana | Lab Tiga Engine | Lab card, Papan kemajuan |
| (n) dari (jumlah) misi · (n) poin · (n) lencana | Ruang Rancang, Ruang Usaha | Lab card, Papan kemajuan |
| (n) dari (jumlah) tantangan · (n) poin · (n) lencana | Studio Kode | Lab card, Papan kemajuan |
| (n) dari (jumlah) tugas · (n) poin · (n) lencana | Meja Sekretaris | Lab card, Papan kemajuan |
| Tahap (n) dari 4 | Lab Analitik & Pre-Post | Lab card, Papan kemajuan |
| (n) dari 10 misi · (n) lencana | Studio UMKM | Lab card, Papan kemajuan |
| (n) dari (jumlah) permintaan · SP (n) | Laci Kas Kecil; SP is its own word, Surat Peringatan | Lab card, Papan kemajuan |
| Diberhentikan · (n) dari (jumlah) permintaan · SP (n) | Laci Kas Kecil, after the third SP | Lab card, Papan kemajuan |
| (n) dari 6 ronde · (n) dari 18 bintang | Hitung Kios | Lab card, Papan kemajuan |
| Belum bisa dibaca | What the lab saved cannot be read | Lab card, Papan kemajuan |
| Kios | The thing to tap | Hitung Kios |
| Meja tulis | The thing to tap | Lab Tiga Engine |
| Papan data | The thing to tap | Lab Analitik & Pre-Post |
| Meja mitra | The thing to tap | Studio UMKM |
| Meja rancang | The thing to tap | Ruang Rancang |
| Meja kode | The thing to tap | Studio Kode |
| Laci kas | The thing to tap | Laci Kas Kecil |
| Meja sekretaris | The thing to tap | Meja Sekretaris |
| Meja usaha | The thing to tap | Ruang Usaha |
| Pintu Agensi | The thing to tap | The wing's hall |
| Agensi Pemasaran | The name of the wing's hall and of its card | The wing's hall |
| Pemasaran Digital | The course, on the card | The wing's hall |
| Jadi agensi pemasaran digital untuk Kopi Senja selama 8 minggu. Semua agensi berebut pasar yang sama. | The card's text | The wing's hall |
| 8 minggu · lima keputusan tiap minggu · sendiri atau per tim | The card's small line | The wing's hall |
| KANTOR LAB BISNIS | Sign on the building | Street |
| BEP? | Board over the kiosk | Street |
| KOPI SENJA | The client's sign | The wing's hall |
| KAS KECIL | Sign, with "Rp" in a coin | Laci Kas Kecil |
| Rp | The coin on that sign | Laci Kas Kecil |
| TUGAS MINGGU INI | Heading drawn on the board | Reception |
| KEMAJUANKU | Heading drawn on the board | Reception |
| SEARCH | Screen on the wall | Lab Tiga Engine |
| ANSWER | Screen on the wall | Lab Tiga Engine |
| GENERATIVE | Screen on the wall | Lab Tiga Engine |
| SEBELUM | Chart on the wall | Lab Analitik & Pre-Post |
| SESUDAH | Chart on the wall | Lab Analitik & Pre-Post |
| KALENDER KONTEN | Sheet on the wall | Studio UMKM |
| BERANDA | Wireframe on the wall | Ruang Rancang |
| PRODUK | Wireframe on the wall | Ruang Rancang |
| CATATAN | Sticky notes on the wall | Ruang Rancang |
| 360 | Screen on the bench, the width of a phone | Studio Kode |
| 1280 | Screen on the bench, the width of a laptop | Studio Kode |
| KALENDER | Board | Meja Sekretaris |
| PETA DINAS | Board | Meja Sekretaris |
| BUSINESS MODEL CANVAS | Board | Ruang Usaha |
| Kelas | Field, only the first time | Buku tamu |
| PIN 6 angka | Field, when the database answers | Buku tamu |
| Daftar | Signs the book for the first time | Buku tamu |
| Sudah punya PIN? Masuk / Baru pertama kali? Daftar | Switches between the two forms | Buku tamu |
| Masuk sekali, dan kemajuanmu di semua lab tersimpan untuk dosen. Tanpa masuk, dosen tidak bisa melihatnya. | What the guest book is for, when the database answers | Buku tamu |
| Kamu masuk sebagai (nama). Kemajuanmu tersimpan untuk dosen. | Already signed in | Buku tamu |
| Keluar | Signs out on this device | Buku tamu |
| Kemajuanmu di semua lab sekarang tersimpan untuk dosen, dan bisa dilanjutkan di perangkat lain. | After signing in | Buku tamu |
| Perangkat ini dipakai (nama) | Somebody else's games are still on the device | Buku tamu |
| Kemajuan (nama) masih ada di perangkat ini. Kosongkan dulu supaya tidak tercatat atas namamu. Yang sudah tersimpan di akunnya tidak ikut terhapus. | The same | Buku tamu |
| Kosongkan dan masuk | The same | Buku tamu |
| Tidak tersambung. Periksa internetmu, lalu coba lagi. | The database could not be reached | Buku tamu |
| Lanjut | The next line of a scene, or on after signing in | Cerita, Buku tamu |
| Lewati | Skips the rest of a scene | Cerita |
| Masuk ke buku cerita: (barang). | The last line of a job that is done | Cerita |
| Bab selesai: (bab). | The last line of a bab | Cerita |
| Tamat. | The last line of the story | Cerita |
| (nama) menunggumu | Who asks for the next job | Strip below the picture, Buku cerita |
| Buku cerita | Every job of the story | Pop-up |
| Kios Bu Wati | Small line over Buku cerita | Pop-up |
| (n) dari (jumlah) pekerjaan selesai. Semua lab boleh dibuka kapan saja. | How far the story is | Buku cerita |
| Semua pekerjaan selesai. Kios Bu Wati tetap di tempatnya. | The story has ended | Buku cerita |
| Dilewati dulu / Lewati dulu | A job that was put off, and the button for it | Buku cerita |
| · sendiri atau bersama kelas | A job that can also be played in the lecturer's class | Buku cerita |
| Pekerjaan berikutnya | Walks to the next job | Buku cerita |
| Kemajuanmu di semua perangkat, untuk (kelas). | Signed in | Papan kemajuan |
| · di perangkat lain | After a lab's line that comes from another device | Papan kemajuan |
| Kemajuanmu di perangkat lain: (kemajuan) | The student is further on another device | Lab card |
| Ke lantai 2 / Ke lantai 1 | The lift | Koridor, lantai 2 |
| Meja klien | The thing to tap | Agensi Kata |
| Meja tim | The thing to tap | Studio Lintas |
| Papan mockup | The thing to tap | Revisi Mockup ke Wix |
| Meja prompt | The thing to tap | Website bareng Claude |
| Meja gambar | The thing to tap | Lab Denah Berskala |
| Mesin fotokopi | The thing to tap | Ruang Mesin |
| Meja indeks | The thing to tap | Misi Terindeks |
| Papan kasus | The thing to tap | Detektif Deploy |
| BRIEF KLIEN | Sheet on the wall | Agensi Kata |
| PERINGKAT | Chart on the wall | Agensi Kata |
| ARTIKEL | Screen on the wall | Studio Lintas |
| THREADS | Screen on the wall | Studio Lintas |
| AFILIASI | Screen on the wall | Studio Lintas |
| MOCKUP 1 | Sheet on the wall | Revisi Mockup ke Wix |
| MOCKUP 2 | Sheet on the wall | Revisi Mockup ke Wix |
| 6 PRINSIP | Sheet on the wall | Revisi Mockup ke Wix |
| PROMPT | Screen on the wall | Website bareng Claude |
| HASIL | Screen on the wall | Website bareng Claude |
| DENAH 1 : 50 | Board | Lab Denah Berskala |
| BIAYA PER LEMBAR | Board | Ruang Mesin |
| site: | Board | Misi Terindeks |
| TERINDEKS | Board | Misi Terindeks |
| PAPAN KASUS | Board | Detektif Deploy |

### 14.3 Names taken from elsewhere

The office has no name of its own for a lab or its room. Over a door, on the
card, on the strip over an open lab and on both boards it shows the name the
menu gives in `DAFTAR LAB`:

| Folder | Name |
| --- | --- |
| `copywriting-seo/` | Lab Tiga Engine |
| `analitik-prepost/` | Lab Analitik & Pre-Post |
| `pemasaran-digital/` | Studio UMKM |
| `perancangan-web/` | Ruang Rancang |
| `perancangan-web-lanjutan/` | Studio Kode |
| `kesekretariatan/` | Meja Sekretaris |
| `kas-kecil/` | Laci Kas Kecil |
| `kewirausahaan/` | Ruang Usaha |
| `hitung-kios/` | Hitung Kios |
| `agensi-kata/` | Agensi Kata |
| `lintas-platform/` | Studio Lintas |
| `revisi-wix/` | Revisi Mockup ke Wix |
| `website-claude/` | Website bareng Claude |
| `misi-terindeks/` | Misi Terindeks |
| `detektif-deploy/` | Detektif Deploy |
| `denah-berskala/` | Lab Denah Berskala |
| `mesin-kantor/` | Ruang Mesin |

The card's other lines (the course, the class, the description and the small
line) are the menu's too. The wing is not in the menu, so its name and card
are in `map.js`; they equal the title of Agensi Pemasaran's own page. A task
on Papan tugas is the lecturer's text from `PAPAN TUGAS`, and the name and
class in the top bar are what the student wrote in the guest book.

### 14.4 What the wording pass changed (9 Oct 2026)

| Was | Is now | Why |
| --- | --- | --- |
| Memuat kantor… | Memuat kantor 3D… | Agensi Pemasaran says "Memuat kantor 3D…" for the same thing, and the menu's other lines say "kantor 3D" |
| … di jalan depan gedung … | … di jalan depan kantor … | Everywhere else the building is "kantor" |
| (nothing) | Ketuk lantai untuk berjalan. | Nothing told a new student how to move. The words are Agensi Pemasaran's |

Left as it is, on purpose: the nine labs say "ketuk", "tekan" and "klik" for
the same touch, each in its own way. Stage 1 does not change a lab.

---

## 15. Story, sign-in and lantai 2 (added 23 Dec 2026, asked for by the lecturer)

This section goes over earlier ones where they differ (no accounts, nine labs,
two scenes).

**The story** (`cerita.js`). The student is a new magang. Bu Wati's kiosk in front
of the office may lose its place; every part of the office has one way to help.
Five bab, one for each mata kuliah; eighteen jobs, one for each game. The bab of
the student's own mata kuliah comes first.

- Nothing is locked. The lecturer decides what is played, not the story.
- A job is done after a few steps of its game (`cukup`), not the whole game, so
  that a game of a whole semester does not stop the story. The numbers come from
  the game's own save.
- A job can be put off (Lewati dulu), because Agensi Pemasaran needs a class.
- Finished bab show on the street: something new stands at the kiosk.
- A student who has played before does not get a scene for everything at once.

**Sign-in.** The guest book is the sign-in of Progres Lab (`progres/`): NPM and a
PIN of six digits. It is asked for once a visit and may be refused. Without the
database (offline, or the copy on GitHub) the book works as it did before.
Loaded with `data-lab="kantor"`, `progres.js` shows no strip of its own and keeps
the office's save (story and ticked tasks) as the entry `kantor`.

**Boards.** Signed in, Papan kemajuan shows the furthest progress of any device.

**Lantai 2.** A third scene over a lift at the west end of the corridor, with the
eight games that came later. It uses only models the ground floor has.

**The way back.** Every game opened as its own page has a link to its room,
`../#kantor=folder`. Agensi Pemasaran has it in its own top bar.

## 16. People and riddles (added 24 Dec 2026, asked for by the lecturer)

This section goes over section 5 (three nameless colleagues).

**People.** Twenty-one, each with a name, a task and three things to say
(`cerita.js`, `ORANG`). Two at the kiosk, two in reception, one in every lab room
(`map.js`, `FIGURES` and `colleague`; `folk()` lists them all). A room always has
the same person. The four nearest are drawn; a figure is fetched when the student
comes near, one at a time. Somebody who would look like the student's own figure
gets another look (`TWINS`). A tap on a person walks the student's figure up to them.

**Riddles** (`TEKA`). One round through everybody: whoever is found gives the next
riddle, and any person can be the start. A riddle is about a game and means the
person in that game's room; three mean somebody without a game. The student carries
one riddle at a time and answers by walking to a person and saying "Kamu
jawabannya!". There is no list to choose from.

- A wrong guess costs nothing but the gold cap, and brings a clue: another floor,
  or how near.
- Petunjuk gives one written clue, also at the price of the gold cap.
- The one who is found says in a sentence what the game teaches, and opens its lab.
- 3, 9, 15 and 21 caps bring a hat for the student's figure.
- Caps are not marks. The lecturer sees only how many ("5 dari 21 teka-teki").

Kept in the story's own note (`cap`, `teka`, `topi`), so it travels with the
account. The words of the riddles and their buttons are in `cerita.js` (`KATA`).
A new game needs a person in `ORANG` and `FIGURES`, and a riddle in `TEKA`.

## 17. Lencana (added 26 Dec 2026, asked for by the lecturer)

The button Lencana opens the badges over the picture. They are not caps: they
come from the marks in the games, and the title depends on what the student is
best at. The rules and the drawing are in `progres/lencana.js`; the same badges
are on the page `lencana/`. A button there walks to the room of the game.
Guide: `progres/README.md`, "Lencana".

**The title for the whole office.** Whoever has finished all games becomes
Direktur: Konten, Pemasaran, Digital, Operasional or Usaha, after the mata kuliah
with the highest marks, or Direktur Utama when all five are Master. Pak Wira and
Sinta say so once for each title (`cerita.js`, `angkat`; remembered in the story's
note as `gelar:…`). The title then stands on the top bar and over the figure.
