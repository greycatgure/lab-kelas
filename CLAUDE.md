# Lab Kelas

Browser-based class labs and simulations for students at Politeknik Negeri
Sriwijaya. Plain HTML, CSS and JavaScript — no build step, no dependencies.

One exception: `agensi-pemasaran/` has a 3D office (chosen on 8 Oct 2026). For
it, that lab may load two outside scripts, Three.js and its GLTF loader, each
with an integrity check, and the files in its own `assets/` folder: models and
sounds by Kenney (CC0), only the ones in use, under 2,5 MB in all. The lab must
stay fully playable when any of that cannot be loaded. `tests.js` checks all of
this. Sounds can be turned off by the student.

A second exception: the root menu page can open **Kantor Lab Bisnis**, a 3D
office that leads to every lab (decided on 9 Oct 2026; design in `KANTOR.md`,
code in `kantor/`). The menu itself stays plain: nothing of the office is
loaded until the student presses its button. Then the page may load the same
two outside scripts (each with an integrity check), the files in `kantor/`,
and models by Kenney (CC0) from `kantor/assets/` and, shared and not copied,
from `agensi-pemasaran/assets/`. The menu must keep working when any of that
cannot be loaded, and the labs are opened as they are, unchanged. The limits
(first load under 3 MB, and so on) are numbers in `kantor/map.js`;
`node kantor/tests.js` checks all of this. Sound and music can be turned off
by the student. The office ties the games together with a story (`kantor/cerita.js`,
KANTOR.md section 15): a new game also needs a room in `kantor/map.js`, and a job, a person and a riddle in
`cerita.js` (KANTOR.md section 16). After changing anything in `kantor/`, run `node kantor/tools/pack.js`.

A third exception, for the shared kit (decided on 15 Oct 2026; plan in
`PANDUAN.md`): a lab may load one file from outside its folder,
`../lab-kit/kit.js`, and nothing else. The kit gives every lab the same
Cara bermain, Kamus, Umpan balik and Rapor akhir, with one look. A lab's own
words stay in its own page. A lab must stay fully playable, and give exactly
the same marks, when the kit cannot be loaded. The kit never shows the answer
key. `node lab-kit/tests.js` checks all of this.

A fourth exception, for saving progress (decided on 23 Dec 2026; guide in
`progres/README.md`): a lab may load `../progres/progres.js`, by one line just
before `</body>`. It saves the student's progress in the MySQL database on the
hosting. Every new lab joins in this way. A lab must stay fully playable, and
keep its own save on the device, without it. The database login lives on the
hosting outside the public folder, never in this repo. `node progres/tests.js`
checks this.

`progres.js` itself loads `progres/lencana.js`, the badges (26 Dec 2026): a Master
title per lab and per mata kuliah that follows the student's strongest skill. A new
game needs a row in its `ATURAN` and a measure in `UKUR` (`progres/README.md`,
"Lencana"). Badges are shown on `lencana/` and in the office.

A fifth exception, for the shared look (decided on 23 Dec 2026): every game loads
`../lab-kit/tema.js`, by one line right after `<body>`. It gives all games the
same colours, fonts, buttons, cards, top bar ("← Kantor", the name, Menu) and one
menu. Do not give a game a look, a bar or a menu of its own; a style only one game
needs goes in the "one game each" part of `tema.js`. A game must stay fully
playable without it. `node lab-kit/tests.js` checks this.
The menu page and Kantor Lab Bisnis have the same look (24 Dec 2026), written in
their own styles: `index.html` and `CSS` in `kantor/office.js`. The menu page may
load the two font files in `lab-kit/font/`.

## Structure

- Each lab lives in its own folder with a single `index.html`
  (e.g. `hitung-kios/index.html`).
- Every lab is linked from the root menu page, `index.html`. To add one, add an
  entry to `LABS_LAIN` there (in the `DAFTAR LAB` block; `LABS` itself is for
  labs that have a room in Kantor Lab Bisnis) and a row to the table in
  `README.md`. The menu groups the cards by `mk` (mata kuliah). No class codes,
  program names or campus name on any page.

## Language

- All student-facing text is in plain, easy Bahasa Indonesia: short sentences,
  everyday words.
- Keep word choice consistent. Once a term is used for something, use the same
  term everywhere in that lab, and match the terms other labs already use
  (e.g. "misi", "Export jawaban", "Copy semua teks").
- Keep English technical terms as they are — CAC, ROAS, CTR, budget, and the
  like. Do not force a translation.

## Phones first

- Students play on their own phones, including iPhones. Every lab must work
  well on a small touch screen: design for a narrow width first, with no
  horizontal page scroll, tap targets big enough for a thumb, and readable
  text sizes.
- Check changes at phone width, and keep iPhone Safari in mind: file downloads
  often fail there, so always offer a copy-text route next to any download.

## Graphics

- Keep graphics light. Prefer CSS and small inline SVG over image files, heavy
  libraries, or large animations. Pages must load fast on mobile data and run
  smoothly on low-end phones.

## Student results

- Progress in every lab is saved to the database through Progres Lab
  (`progres/`). Agensi Kata keeps its class play in the same database
  (`agensi-kata/api.php`). Agensi Pemasaran and Ruang Mesin keep their class
  results in a Google Sheet.
- Progress is also kept on the student's device (`localStorage`) so a lab can
  be resumed; keep that working, and keep the export/import buttons.
