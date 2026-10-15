# Panduan — Design Document

Status: plan only, no code yet (9 Oct 2026). Written on the branch
`kantor-slice-1`.

Students asked for two things in every lab: how to play, and feedback that
explains their mistakes. This document plans one shared kit, `lab-kit/`, that
gives every lab the same four things with the same look:

- **Cara bermain**: an overlay on first open, skippable, opened again with "?".
- **Kamus**: the lab's words, each with a plain meaning.
- **Umpan balik**: a card after each mission. Why it was right or wrong, the
  reasoning, one tip. Never the answer key.
- **Rapor akhir**: what went well, the three biggest mistakes with what to do
  instead, reflection questions, and export.

This document is in English for the people building it. Every text a student
will see is given in plain, friendly Bahasa Indonesia and should be used as
written here. The name is **Cara bermain**, the one all ten places already use
(the request said "Cara main").

What this plan rests on: for every lab I read how it marks, what it shows
after a mission, its list of missions, its glossary if it has one, and its
report. I did not read every question of every mission. Each lab's task below
therefore starts by reading that lab's missions in full, and the exact
feedback texts are written then.

---

## 1. Where things stand today

Earlier on 9 Oct 2026 every lab, the office and Agensi Pemasaran got a
**Cara bermain** pop-up and a note that says why a result came out as it did
(KANTOR.md, tasks 49 to 52). Each was written inside its own page, in that
page's own style. So the students' two requests are answered once already.
What is still missing is what this plan adds:

| | Today | Still missing |
| --- | --- | --- |
| Cara bermain | In all ten, as a list of rules behind a menu button | Steps for a first-time student; opening by itself on first visit; "?"; one look |
| Kamus | Three labs have Panduan istilah, Lab Analitik has Panduan metrik, Hitung Kios has one per round; five have none | One Kamus in every lab, same place, same look |
| Umpan balik | Every lab says something after a mission, each in its own shape | One card; one tip; a rule about the answer key (decision P5) |
| Rapor akhir | Every lab has a report; only Studio UMKM names what to practise and asks for reflection | Strengths, three biggest mistakes, reflection questions, in every lab |
| Look | Ten different styles | One |

What each place has now:

| Place | Glossary today | Feedback after a mission today | Report today | Shows the right answer after checking? |
| --- | --- | --- | --- | --- |
| Agensi Pemasaran | None as a list; meanings in sentences on the result screen | "Kenapa begini" under a week's results | Hasil akhir, week table, Copy semua teks | No (there is no key; the market's numbers are hidden) |
| Lab Tiga Engine | None | Reason per question; engine checks with advice; "Yang baru terjadi" | Rapor saya: marks, tries, badges | Yes, in the two quiz missions |
| Ruang Rancang | Panduan istilah, 20 terms | Reason per item; "Yang baru terjadi" | Rapor saya: weighted mark, Copy laporan | Yes, at least in the matching missions |
| Ruang Usaha | Panduan istilah, 16 terms | Same | Same | Yes, at least in the matching missions |
| Meja Sekretaris | Panduan istilah, 18 terms | Same | Same | Yes, at least in the matching missions |
| Studio Kode | Buku acuan (code patterns, not a glossary) | Each failed check with "Cara memperbaiki"; "Yang baru terjadi" | Rapor saya: mark, runs, hints | No |
| Laci Kas Kecil | Buku aturan (the rules of the cash box) | Reasons after every decision; warning letters | Rapor with "Dari mana nilai ini" and badges | Yes: it says what the right decision was |
| Hitung Kios | "Istilah di ronde ini", 13 terms over six rounds | Messages after a wrong answer; a lesson and the reason for the stars at the end | Laporan: stars, mistakes and hints per round | Yes, after three wrong tries on one step |
| Studio UMKM | None | Reason per answer; "Kenapa angkanya begini" each week | Laporan akhir: three things to practise, three reflection questions | Yes: "Jawaban terkuat" |
| Lab Analitik & Pre-Post | Panduan metrik, 4 notes | Every finding and deduction with its reason | Stage 4 is the report | No (there is no key) |

---

## 2. Decisions this plan rests on

Each has a recommendation. P1 is decided. The others need the lecturer's yes
before the first task (task 1).

| | Question | Recommended | Why |
| --- | --- | --- | --- |
| P1 | The name | **Cara bermain** (decided 9 Oct 2026) | Already on screen in all ten places |
| P2 | How a lab loads the kit | One file, `lab-kit/kit.js`, with its styles inside. One line in the lab: `<script src="../lab-kit/kit.js"></script>` | One request, shared by all labs, kept by the browser after the first lab |
| P3 | Where a lab's words live | In the lab's own page, as one block of data (its steps, its Kamus, its feedback texts). The kit holds only the look, the behaviour and the few words every lab shares | A lecturer who edits a lab finds its words in that lab; the kit never needs to know a lab |
| P4 | The rule in `CLAUDE.md` | A new line: a lab may load `../lab-kit/kit.js` and nothing else, and must stay fully playable when that file cannot be loaded | Today the rule is "a single `index.html`, no dependencies" |
| P5 | "Never the answer key" | The card never has a place for the right answer. For what labs show today: remove it where a mission can be repeated for a better mark (Lab Tiga Engine's quizzes, the matching missions of the three alike labs, "Jawaban terkuat" in Studio UMKM). Keep it in Laci Kas Kecil and Hitung Kios | Repeating with the key in view gives 100 without learning. In Laci Kas Kecil a decision cannot be redone and the next week is shuffled, so naming the right decision is the lesson. In Hitung Kios the answer costs stars and the numbers change on a repeat. **This changes how five labs behave; it is yours to decide** |
| P6 | The report | Not a second report. Each lab keeps its own tables; the kit adds three parts to it (Yang sudah bagus, Tiga kesalahan terbesar, Pertanyaan refleksi) and gives the whole the shared look | Lecturers already collect the labs' reports |
| P7 | What the kit remembers | Its own small record per lab on the device (Cara bermain seen; which checks failed, how often). Not inside the lab's save | The lab's save keeps its shape, so Export and Import, old saved files and the office's progress boards go on working |
| P8 | Export | The lab's Export adds the kit's record as one extra field; Import accepts files without it. **Copy semua teks** comes first, download second | A report on a new phone should still know the mistakes; iPhones often cannot download |
| P9 | "?" | One round button, 48 px, fixed at the bottom right, above any bar a page has there. It opens a sheet with two tabs, **Cara bermain** and **Kamus**. The menu buttons "Cara bermain" stay and open the same sheet | One place on every lab; nothing moves in a lab's own menu |
| P10 | Agensi Pemasaran's own rule | Its test "the page must not load any script through a script tag" is changed on purpose to allow exactly `../lab-kit/kit.js` and still refuse every other file | That test exists so that the page never loads the engine or the hidden numbers. It must keep doing that |
| P11 | Where the tests live | A new `lab-kit/tests.js` for the kit and for every lab's use of it. Today's "labs:" tests move there from `kantor/tests.js`, lab by lab. `kantor/tests.js` keeps the checksums | They are tests of the labs, not of the office |
| P12 | Kantor Lab Bisnis | Not a user of the kit in this plan. Its own Cara bermain stays as it is | It is not a lab, has no missions, and its pop-up already has one look |

**Decided (15 Oct 2026).** Asked to continue the development without answers
to this table, P2 to P4 and P6 to P12 were taken as recommended. Any of them
can still be changed.

**P5 decided (15 Oct 2026): second try first.** The existing reasons in the
five quiz-style labs name the right answer (about 130 item reasons and 176
option notes), so the choice was what explanations may say, not only whether
an option is highlighted. After a student's first check: which items are
wrong, and one tip; no reason that names the answer, and no highlighted
right option. From the second check on: the full reasons, and the right
option highlighted, as the labs do today. Studio UMKM, where a step cannot
be checked twice, drops "Jawaban terkuat" and keeps the reason for the
answer the student chose. Laci Kas Kecil and Hitung Kios stay as decided in
the table above.

In the three alike labs I read how the matching missions show the right
answer; their other kinds of mission are read when each lab's task starts,
and P5 is applied to them in the same way.

Two oddities found on 9 Oct 2026 stay open and are not part of this plan
unless you say so: in Studio Kode, opening the full hint also opens the next
challenge; in Studio UMKM, repeating a week replaces its result where other
labs keep the best one.

---

## 3. The kit

### 3.1 Files

| File | What it is |
| --- | --- |
| `lab-kit/kit.js` | The kit: behaviour and styles in one file. No dependencies, no images, no fonts, no network. At most 25 KB |
| `lab-kit/contoh.html` | A tiny made-up lab that uses every part of the kit. The tests run it; a lecturer copies from it |
| `lab-kit/tests.js` | `node lab-kit/tests.js`, in the style of the two test files the repo has |
| `lab-kit/README.md` | In Bahasa Indonesia, for lecturers: how to write a lab's block of words |

### 3.2 One line, one block, three calls

The line that loads it, before the lab's own script:

```html
<script src="../lab-kit/kit.js"></script>
```

The block, in the lab's own page:

```js
var PANDUAN = {
  id: "labtigaengine",          // names the kit's record on this device
  nama: "Lab Tiga Engine",
  warna: "#7B2D7A",             // the lab's colour in the menu: one line of colour, nothing more
  sapaan: "kamu",               // "Anda" in Studio UMKM
  langkah: [                    // Cara bermain: 4 to 6 steps, one or two short sentences each
    { judul: "Pilih brand", teks: "Pilih satu brand. Semua misi memakai brand itu." }
  ],
  aturan: function () { return [ { judul: "Nilai dan XP", isi: ["…"] } ]; },   // the rules: what Cara bermain says today, built from the lab's own numbers when it opens
  kamus: [ { istilah: "Search intent", arti: "Tujuan orang saat mengetik di kolom pencarian.", contoh: "…" } ],
  refleksi: ["…", "…", "…"],
  teksRapor: function () { return "…"; }   // the lab's own report as plain text, for Copy semua teks
};
if (window.LabKit) LabKit.pasang(PANDUAN);
```

The three calls a lab makes:

| Call | When | What it gives the kit |
| --- | --- | --- |
| `LabKit.pasang(PANDUAN)` | Once, when the lab starts | The block above. The kit adds "?", and opens Cara bermain if this device has not seen it |
| `LabKit.umpan({...})` | After each mission is marked | `misi`, `judul`, `hasil` ("benar", "sebagian" or "salah"), `nilai` (a line such as "72 dari 100"), `butir` (each thing checked: `ok`, `apa`, `kenapa`, `bobot`, `saran`), `tips` (one), `berubah` (points, level, badge: today's "Yang baru terjadi" lines), `sekali` (an id, for a page that draws the same card again: it is recorded once), and where on the page to put the card |
| `LabKit.rapor({...})` | When the lab's report is shown | Where to put the three parts. The kit works them out from its record |

A lab that cannot find the kit (`window.LabKit` is missing) runs exactly as a
lab does today without these four things. Every call is guarded.

What stays in each lab: the functions written on 9 Oct 2026 that hold a lab's
rules (`whyLines`, `kenapaBintang`, `dariMana`, `kenapaMinggu`). They now feed
`berubah` and `butir`. Their tests stay as they are. What goes: each lab's own
`howTo()` and its own box and styles.

### 3.3 The four parts

**Cara bermain.** A sheet from the bottom on a phone, a centred panel on a
wide screen (at most 520 px). First the steps, one at a time, with **Lewati**,
**Kembali** and **Lanjut**; the last step says **Mulai**. Under the steps,
always reachable from a link **Aturan lengkap**, the rules. Opens by itself
the first time a device opens the lab, never again by itself; "?" opens it at
any time. Closing it by any route counts as seen.

**Kamus.** The second tab of the same sheet. The lab's terms in alphabetical
order, each with one plain sentence and, where it helps, one example from the
lab. A box **Cari istilah** filters the list. English technical terms stay in
English (CAC, ROAS, CTR, BEP, SERP).

**Umpan balik.** One card, placed where the lab's result is, never a pop-up
over it. From top to bottom:

1. One line with the result: **Benar**, **Sebagian benar** or **Belum tepat**,
   and the mark if the lab has one.
2. **Kenapa**: at most four of the things checked, the ones that cost most
   first; each says what was looked at and the reasoning. The rest fold behind
   **Lihat semua**.
3. **Tips**: exactly one, for the costliest thing that went wrong. When
   nothing went wrong, one tip for the next mission.
4. **Yang berubah**: points, level, badge, what opens next.

The card has no field for the right answer, so no lab can put it there by
accident.

**Rapor akhir.** Three parts added to the lab's own report:

1. **Yang sudah bagus**: up to three things the student got right most often.
2. **Tiga kesalahan terbesar**: the three things that cost most over all
   missions, each with how often it happened and **Lakukan ini**: what to do
   instead.
3. **Pertanyaan refleksi**: three questions from the lab's block.

Then **Copy semua teks** and, second, the lab's own download.

### 3.4 Words the kit itself shows

Every one of them is in `KATA` in `lab-kit/kit.js`, and `lab-kit/tests.js`
holds this table and `KATA` to each other. A part in braces is filled in.

| On screen | Where |
| --- | --- |
| Cara bermain | Tab and heading |
| Kamus | Tab and heading |
| Cara bermain dan Kamus | Read out for "?" |
| Langkah {n} dari {jumlah} | Over each step |
| Lewati / Kembali / Lanjut / Mulai | Buttons of the steps |
| Aturan lengkap | Link under the steps, and the heading of the rules |
| Kembali ke langkah | Button under the rules |
| Cari istilah | Box in Kamus |
| Istilah itu tidak ada di Kamus lab ini. | Kamus, nothing found |
| Lab ini belum punya Kamus. | Kamus of a lab without terms |
| Contoh: | Before a term's example |
| Umpan balik | Small line over the card |
| Benar / Sebagian benar / Belum tepat | The card's result |
| Kenapa | Part of the card |
| Lihat semua / Sembunyikan | Folding the card's list |
| Tips | Part of the card |
| Yang berubah | Part of the card |
| Rapor akhir | Heading |
| Yang sudah bagus | Part of the report |
| Belum ada yang tercatat. | Nothing went well yet |
| Tiga kesalahan terbesar | Part of the report |
| Lakukan ini: | Before what to do instead |
| Terjadi {n} kali. | Under each mistake |
| Belum ada kesalahan yang tercatat. | No mistake recorded |
| Pertanyaan refleksi | Part of the report |
| Copy semua teks | Report |
| Tersalin. Tempel ke WhatsApp, email, atau LMS. | After copying (the labs' own words) |
| Tekan lama di kotak teks, lalu pilih Select All dan Copy. | When the phone would not copy |
| Tutup | Read out for the cross; button under the rules |

In Studio UMKM nothing changes here: none of these words addresses the
student, so "kamu" and "Anda" never meet on one screen.

### 3.5 The look

- One set of colours, the one most labs already share: paper `#F1F2EC`, card
  `#FBFBF7`, ink `#17202B`, soft ink `#4A5563`, rule `#CDD1C2`, good `#1B6B4A`,
  bad `#A32020`. The lab's own colour appears once, as a 4 px line on the card.
- System fonts only. Text at least 16 px; small lines at least 14 px.
- Everything that can be tapped is at least 44 px high.
- Every class and variable of the kit starts with `lk-`, so that it cannot
  change a lab's own styles and a lab cannot change the kit's.
- A phone at 360 px wide is the first design. No horizontal scroll, the sheet
  scrolls inside itself, the page behind it does not move.
- Keyboard and screen readers: the sheet is a dialog with a name, focus goes
  in and comes back, Escape and the dark area close it.
- No animation when the phone asks for reduced motion.

### 3.6 Offline, failures, limits

- The kit makes no request of its own. Once a lab's page and `kit.js` are
  loaded, everything works with the phone offline.
- If `kit.js` cannot be loaded, the lab is playable and marks as before.
- If the device refuses to store (Private mode), Cara bermain opens on every
  visit and the report knows only this visit's mistakes. Nothing breaks.
- Limits, checked by tests: `kit.js` at most 25 KB; no image, font or outside
  address in it; a lab's page gets smaller or at most 4 KB larger than today.

---

## 4. Lab by lab

For each: the steps of Cara bermain as they should read, the terms of its
Kamus, what the card says after each mission, what the report gains, and a
verdict on how much is new.

### 4.1 Agensi Pemasaran (the first user)

**Verdict:** explains well since 9 Oct 2026. Needs the steps, a Kamus, the
card's shape, and the report's three parts.

**Cara bermain, steps:**

1. Timmu adalah agensi pemasaran. Klienmu Kopi Senja. Permainan berjalan 8 minggu.
2. Tiap minggu, buat lima keputusan: penawaran, riset, sudut pesan, budget iklan, dan segmen sasaran.
3. Kunci keputusan di Ruang Tim sebelum dosen menutup minggu itu.
4. Lihat hasilnya di Aula Pasar. Di sana tertulis kenapa angkamu naik atau turun.
5. Jaga Kepuasan klien. Tim dengan total profit tertinggi menang.

With 3D on, one step comes first: "Ketuk lantai untuk berjalan. Ketuk benda
bertanda biru untuk membuka keputusan." The rules stay as written on 9 Oct
2026, from `OPTIONS.rules`.

**Kamus (25 terms, from the 23 rows of `GDD.md` section 11):** Budget, Sisa budget,
Kepuasan klien, Kartu kejadian, Penawaran, Riset, Laporan, Sudut pesan, Budget
iklan, Channel, Segmen sasaran, Kunci keputusan, Reach, Klik, Konversi,
Pendapatan, HPP, Biaya pemasaran, CAC, ROAS, CTR, Balik modal, Profit,
Peringkat kelas, Masa percobaan.

**Umpan balik:** once a week, in Aula Pasar, never per decision. There is no
answer key here: which option is best depends on hidden numbers and on what
the other teams did, and Lab Riset sells that knowledge. The card uses only
the team's own results:

| Part | What it says |
| --- | --- |
| Result | Untung, rugi, or keputusan tidak dikunci |
| Kenapa | Profit as pendapatan minus HPP minus biaya pemasaran; ROAS against balik modal; how many teams chose the same segment; why Kepuasan klien moved; why next week's budget is what it is; what changed since last week |
| Tips (one) | Not locked: "Kunci keputusan sebelum minggu ditutup." ROAS under balik modal: "Biaya pemasaranmu belum kembali. Lihat channel dengan konversi paling sedikit di tabelmu." Crowded segment: "Segmenmu ramai minggu ini. Makin ramai, makin mahal." Two losses and no report bought: "Lab Riset menjual alasan di balik angka ini." |

**Rapor akhir:** the end panel gains Yang sudah bagus (weeks with profit, the
best ROAS), Tiga kesalahan terbesar (the three weeks that cost most, each with
its reason and what to do), and three questions:

- Keputusan mana yang paling mengubah profit timmu, dan dari mana kamu tahu?
- Kapan timmu membeli laporan riset, dan apakah itu mengubah keputusan?
- Kalau mengulang dari minggu 1, apa yang kamu lakukan berbeda?

### 4.2 Lab Tiga Engine (`copywriting-seo/`, 10 missions)

**Verdict:** explains well already. New: the steps, a Kamus (it has none), the
report's three parts. Decision P5 touches missions 1 and 10.

**Cara bermain, steps:**

1. Pilih satu brand. Semua misi memakai brand itu.
2. Kerjakan misi dari atas. Misi berikutnya terbuka setelah misi sebelumnya dinilai.
3. Di misi menulis, tekan Jalankan engine. Tiga engine menilai teksmu dengan cara berbeda.
4. Baca baris bertanda ×. Perbaiki yang bobotnya paling besar dulu, lalu jalankan lagi.
5. Kalau sudah puas, kunci nilainya. Yang dihitung nilai terbaikmu.
6. Mau mencoba teks apa pun tanpa nilai? Pakai Sandbox.

**Kamus (24):** Search intent, Informational, Navigational, Commercial,
Transactional, Keyword, Title tag, Meta description, SERP, Framework
copywriting, Call to action, Fluff, SEO, AEO, GEO, Snippet, FAQ, Schema
markup, Voice search, Zero-click, Citation, Entity, Share of voice, XP. The
four engines (CrawlBot, SnippetBot, VoiceBot, SynthEngine) are explained in
Cara bermain, not in Kamus.

**Umpan balik:**

| Mission | Kind | What the card says, and where it comes from |
| --- | --- | --- |
| 1. Baca search intent dulu | Quiz | Which intent each wrong answer mixed up, from the reason each question already has. Tip on telling commercial from transactional |
| 2. Title tag dan meta description | Two lines | The failed checks by weight (length, keyword, call to action, fluff), from the checks it already runs |
| 3. Pilih satu framework copywriting | Writing, CrawlBot | CrawlBot's failed checks by weight |
| 4. Dari ranking ke jawaban | Writing, SnippetBot | SnippetBot's failed checks; the before and after it already shows |
| 5. FAQ dan schema markup | FAQ | Which questions are not fit for a snippet and why |
| 6. Voice search dan zero-click | Writing, VoiceBot | VoiceBot's failed checks |
| 7. Jadi sumber yang dikutip AI | Writing, SynthEngine | SynthEngine's failed checks; the sentence it would quote |
| 8. Off-page: suaramu di luar website | Sharing 100 points | Which channel got too much or too little, in words, without the best split |
| 9. Audit tiga engine | Writing, all three | Which engine is under its pass mark and its costliest check |
| 10. Batas etika dan apa yang bisa diukur | Decisions | The reasoning behind each decision, from the reason it already has |

**Rapor akhir:** Rapor saya keeps its table. Added: the engine the student
writes best for; the three checks failed most often over all missions; and:

- Engine mana yang paling sulit kamu puaskan, dan kenapa?
- Kalimat mana di halaman finalmu yang paling layak dikutip AI?
- Apa yang kamu ubah dari teks pertama sampai teks terakhirmu?

### 4.3 Ruang Rancang (`perancangan-web/`, 8 missions)

**Verdict:** explains well. Its **Panduan istilah** becomes the Kamus with the
same 20 terms; only the look changes. P5 touches missions 1 and 5.

**Cara bermain, steps:**

1. Kamu merancang website untuk satu UMKM mitra, dari konsep sampai serah terima.
2. Tiap misi punya langkah kerja. Baca dulu, baru kerjakan.
3. Tekan Periksa jawaban. Baca alasannya di tiap butir yang belum tepat.
4. Misi boleh diulang. Yang dihitung nilai terbaikmu.
5. Tiap misi punya bobot. Nilai akhirmu ada di Rapor saya.

**Kamus (20, as today):** Domain, Hosting, Statis dan dinamis, HTTPS, Struktur
informasi, Wireframe, Rasio kontras, Hero, Tag semantik, Scope, Cascade dan
specificity, Box model, Mobile-first, DOM, CMS, Repeater, Title tag, Meta
description, Uji kebergunaan, Berita acara serah terima.

**Umpan balik:**

| Mission | Kind | What the card says |
| --- | --- | --- |
| 1. Konsep dan mekanisme kerja website | Matching | The reason each wrong item already has |
| 2. Merancang antarmuka yang terbaca | Order, palette, hero | Which block is out of order and why; the contrast that fails |
| 3. Menulis markah yang bersih | Marking faults | Which faults were missed, and what each breaks |
| 4. Menata tampilan dan perilaku | Cascade, box model, grid | The rule that decided each wrong answer |
| 5. Memilih alat yang tepat | Matching | The reason each wrong item already has |
| 6. Membangun situs multi-halaman | Building | The layer or setting that is wrong, and what it causes |
| 7. Mengerjakan proyek website mitra | Project decisions | The reasoning, with the two ethics questions kept for class |
| 8. Menguji, mengoptimasi, menyerahkan | Triage | Which finding was ranked wrongly and why |

**Rapor akhir:** keeps the weighted table and Copy laporan. Added: the three
parts, and:

- Misi mana yang nilainya paling jauh dari harapanmu, dan kenapa?
- Bagian mana dari website mitra yang paling sulit kamu jelaskan ke pemiliknya?
- Apa yang kamu periksa lebih dulu di website berikutnya?

### 4.4 Ruang Usaha (`kewirausahaan/`, 10 missions)

**Verdict:** as Ruang Rancang. **Panduan istilah** (16 terms) becomes the
Kamus. P5 touches missions 1, 2, 3 and 7.

**Cara bermain, steps:** the five of Ruang Rancang, with the first one as
"Kamu membangun satu usaha, dari ide sampai model bisnisnya."

**Kamus (16, as today):** Wirausaha, Intrapreneur, Aset dan liabilitas, Pola
pikir tumbuh, SCAMPER, MVP, Pra-pesan, Asumsi, Margin kontribusi, BEP, Payback
period, Biaya tetap dan variabel, STP, Bauran pemasaran, Business Model
Canvas, Business plan.

**Umpan balik:**

| Mission | Kind | What the card says |
| --- | --- | --- |
| 1. Konsep dasar dan karakter wirausaha | Matching | The reason each wrong item already has |
| 2. Berpikir perubahan dan kecerdasan finansial | Matching | Same |
| 3. Berpikir kritis dan kreatif | Matching | Same |
| 4. Menerapkan inovasi pada produk | Innovation | Which change does not serve the buyer, and why |
| 5. Peluang di balik masalah sehari-hari | Opportunity | Which problem is too small or too rare, and how that shows |
| 6. Menguji peluang usaha baru | Validation | Which evidence is weak (pre-orders, prototype, interviews) |
| 7. Etika, izin, dan aspek hukum | Matching | The reason each wrong item already has |
| 8. Studi kelayakan dan titik pulang pokok | Numbers | Which step of the BEP sum went wrong, never the result |
| 9. Strategi pemasaran yang selaras | Marketing | Which part does not fit the chosen segment |
| 10. Business Model Canvas | Canvas | Which blocks contradict each other |

**Rapor akhir:** as Ruang Rancang, with:

- Asumsi mana tentang usahamu yang ternyata belum terbukti?
- Angka mana yang paling menentukan usahamu layak atau tidak?
- Siapa orang pertama yang akan kamu ajak bicara sebelum membuka usaha ini?

### 4.5 Meja Sekretaris (`kesekretariatan/`, 7 tasks)

**Verdict:** as Ruang Rancang. It says "tugas" where the others say "misi",
and the kit's words fit both. **Panduan istilah** (18 terms) becomes the
Kamus. P5 touches tasks 1 and 4.

**Cara bermain, steps:** the five of Ruang Rancang, with the first one as
"Kamu sekretaris baru. Tujuh tugas menunggu di mejamu." and "misi" as "tugas".

**Kamus (18, as today):** Surat tugas, SPPD, Itinerary, Uang harian, Imprest,
Fluktuasi, Voucher kas kecil, Laporan pertanggungjawaban, Giro, RTGS, BI-FAST
dan kliring, Virtual account, Bank garansi, L/C, Safe deposit box, Asas jarak
terpendek, Asas rangkaian kerja, Asas penggunaan seluruh ruang.

**Umpan balik:**

| Task | Kind | What the card says |
| --- | --- | --- |
| 1. Memilih sumber informasi | Matching | The reason each wrong item already has |
| 2. Merencanakan perjalanan dinas | Order, documents, costs | Which step is out of order; which cost is counted wrongly |
| 3. Mengelola kas kecil | Grouping, method, sums | Which expense is in the wrong group; which sum is off, not its result |
| 4. Memilih layanan perbankan | Matching | The reason each wrong item already has |
| 5. Menata perabot dan peralatan kantor | Layout | Which principle of layout the placement breaks |
| 6. Menganalisis kebutuhan mesin kantor | Choice | Which need the chosen machine does not meet |
| 7. Menentukan dokumen bisnis | Documents | Which document is missing or out of order, and what goes wrong without it |

**Rapor akhir:** as Ruang Rancang, with:

- Tugas mana yang paling sering kamu ulang, dan apa yang akhirnya kamu pahami?
- Kesalahan mana yang paling mahal kalau terjadi di kantor sungguhan?
- Dokumen apa yang sekarang akan selalu kamu periksa dua kali?

### 4.6 Studio Kode (`perancangan-web-lanjutan/`, 10 challenges)

**Verdict:** explains best of all: every failed check already says how to fix
it, and since 9 Oct 2026 every penalty is named. New: the steps, a Kamus, the
shared look, the report's three parts. **Buku acuan** stays as it is: it is a
book of code patterns, not a glossary. It never shows the answer.

**Cara bermain, steps:**

1. Kamu menulis HTML dan CSS sendiri. Pratinjaunya langsung tampil.
2. Tekan Jalankan uji. Penguji memeriksa hasilnya, bukan cara menulismu.
3. Baca butir merah, lalu Cara memperbaiki di bawahnya. Perbaiki satu, uji lagi.
4. Tiga uji pertama gratis. Sesudah itu tiap uji mengurangi nilai.
5. Contoh potongan kode tidak mengurangi nilai. Petunjuk lengkap mengurangi 10.
6. Di tantangan terakhir kamu mengunduh situsmu dan menerbitkannya.

**Kamus (17):** DOCTYPE, Atribut lang, Meta viewport, Heading, Tag semantik,
Teks alt, Rasio kontras, Box model, Flexbox, Grid, Media query, Label
formulir, Butir uji, Nilai dasar, Denda, Uji, Pratinjau.

**Umpan balik:** after every run, in all ten challenges (1 to 8 code, 9
Bongkar situs mitra yang rusak, 10 Proyek akhir). Kenapa: the red checks by
weight, each with its "Cara memperbaiki". Tips: the one for the heaviest red
check; when all pass, what the same check looks for at 360 px. Yang berubah:
the lines of 9 Oct 2026 (penalties, points, badges).

**Rapor akhir:** keeps its table of marks, runs and hints. Added: the three
checks that stayed red longest, and:

- Butir uji mana yang paling lama merah, dan apa penyebab sebenarnya?
- Apa bedanya halaman yang "jalan di laptopmu" dengan halaman yang lolos uji?
- Bagian mana dari situsmu yang akan kamu perbaiki sesudah diterbitkan?

### 4.7 Laci Kas Kecil (`kas-kecil/`, one week of about 20 requests)

**Verdict:** explains well: every decision gets its reasons, every warning
letter its cause, and the report says where the mark comes from. New: the
steps, a Kamus beside **Buku aturan**, the card's shape, the three mistakes.
Under P5 it keeps saying what the right decision was.

**Cara bermain, steps:**

1. Kamu memegang kas kecil PT Maju Bersama selama satu minggu.
2. Orang datang membawa permintaan dan bukti. Periksa buktinya dulu.
3. Pilih bayar atau tolak. Kalau menolak, pilih alasannya.
4. Tiap sore, hitung isi laci. Rabu dan Jumat ada pemeriksaan.
5. Tiga surat peringatan berarti diberhentikan. Ragu? Buka Buku aturan.

**Kamus (14):** Kas kecil, Bukti kas keluar, Bukti sah, Batas pengeluaran,
Pecah bukti, Bukti ganda, Pinjaman dari kas, Pengeluaran pribadi, Kelompok
biaya, Tutup kas, Selisih, Pemeriksaan, Berita acara, Surat peringatan.

**Umpan balik:** after each request, by its kind:

| Kind of request | What the card says |
| --- | --- |
| Sah | Whether the amount and the group on the voucher match the proof |
| Pinjam | Why the cash box never lends, whoever asks |
| Bukti tidak sah | Which fault the proof has: a correction, a wrong name, older than 7 days |
| Pecah | Why two small proofs for one purchase are one large one |
| Batas | Why an amount over the limit needs another route |
| Tanpa bukti | Why there is no payment without proof |
| Pribadi | Why a private expense is not the office's |
| Ganda | Why this proof was paid before |
| Setuju | Why this expense lacks the approval it needs (its exact rule is read when the task starts) |

After Tutup kas and the two checks: which count was off, and by how much.

**Rapor akhir:** keeps everything it has. Added: Tiga kesalahan terbesar by
kind of request, each with how often and what to do, and:

- Permintaan mana yang paling sulit kamu tolak, dan kenapa?
- Kalau laci selisih, langkah apa yang kamu lakukan lebih dulu?
- Aturan mana di Buku aturan yang paling sering dilanggar orang kantor?

### 4.8 Hitung Kios (`hitung-kios/`, 6 rounds)

**Verdict:** explains reasonably. Its glossary exists but is cut up by round;
the Kamus joins it into one list. New: the card, and one small thing the lab
must start to note: on which step a mistake was made (today it counts only
the round's total). Under P5 it keeps giving the answer after three wrong
tries, at the cost of stars; the card itself never prints it.

**Cara bermain, steps:**

1. Kamu membantu Pak Darto menghitung kiosnya, ronde demi ronde.
2. Tiap ronde punya beberapa langkah. Pilih kartu angka yang cocok untuk rumusnya.
3. Lalu hitung hasilnya. Kalkulator ada di tombol atas.
4. Tombol Petunjuk membantu. Terlalu banyak petunjuk mengurangi bintang.
5. Ronde boleh diulang. Angkanya berbeda setiap kali.

**Kamus (13, the ones it has):** BEP, BEP kas, Biaya tetap, Biaya variabel,
Margin kontribusi, Kapasitas, Capex, Penyusutan, Bunga, Cicilan, Tenor, KUR,
Pinjol.

**Umpan balik:** at the end of each round (Pelanggan pertama, Harga promo,
Sewa naik, Beli alat, Pinjam bank, Pilih sumber dana). Kenapa: the steps where
a card or a sum was wrong, and what kind of slip it was (a wrong card, a zero
too many, rounding down where a customer cannot be a fraction). Tips: the
round's own lesson, which it already has. Yang berubah: the stars and their
reason, as written on 9 Oct 2026.

**Rapor akhir:** Laporan keeps its list of rounds. Added: the three steps with
most mistakes over all rounds, and:

- Angka mana yang paling mengubah BEP kios: harga, biaya tetap, atau biaya variabel?
- Kapan meminjam uang masih aman untuk kios ini, dan kapan tidak?
- Kalau kamu membuka kios sendiri, angka apa yang kamu hitung lebih dulu?

### 4.9 Studio UMKM (`pemasaran-digital/`, 10 weeks)

**Verdict:** its report is already the closest to what is asked: it names
three things to practise and asks three reflection questions. New: the steps,
a Kamus (it has none), the card's shape. It says "Anda" to the student and
keeps doing so. P5 removes "Jawaban terkuat" from every step.

**Cara bermain, steps:**

1. Pilih satu UMKM mitra. Anda menjadi tim pemasaran digitalnya selama satu semester.
2. Tiap minggu punya beberapa langkah. Baca bahan dan data mitra sebelum menjawab.
3. Kirim jawaban, lalu baca umpan baliknya. Alasannya ada di sana.
4. Di akhir minggu, baca laporan ke mitra. Angka akunnya mengikuti poin Anda.
5. Minggu ujian tidak punya petunjuk.

**Kamus (16):** STP, USP, Brand guideline, Company profile, Buyer persona,
Content pillar, Content calendar, Hook, Engagement rate, Jangkauan, Pengikut,
Konsistensi merek, SEO on-page, Lead magnet, Email marketing, Sub-CPMK.

**Umpan balik:** after each step of each week (Brief usaha dan merek; Menyusun
dan mendesain company profile; Buyer persona dan content pillar; Content
editorial dan content calendar; Evaluasi tengah semester; Produksi konten
visual dan video pendek; Strategi publikasi dan analitik; Konten website dan
e-commerce dasar; Kampanye email marketing; Evaluasi akhir semester). Kenapa:
the reason the chosen answer already carries. Tips: one, on what data to look
at before answering. Yang berubah: at the end of the week, the lines of 9 Oct
2026 on the partner's numbers.

**Rapor akhir:** keeps its three things to practise and its three questions.
Added: Yang sudah bagus (the strongest Sub-CPMK), and the shared look.

### 4.10 Lab Analitik & Pre-Post (`analitik-prepost/`, 4 stages)

**Verdict:** already explains every finding and every deduction, and has no
answer key. It has no missions, points or badges. New: the steps, a Kamus that
takes in **Panduan metrik**, the shared look, reflection questions.

**Cara bermain, steps:**

1. Isi angka sebelum dan sesudah perubahanmu. Belum punya data? Pakai Kasus latihan.
2. Tahap 2 membaca angkamu dan menunjukkan bagian yang lemah.
3. Tahap 3 menguji: bolehkah kenaikan itu kamu sebut hasil kerjamu?
4. Tahap 4 menyusun laporan. Salin, lalu kumpulkan.
5. Jujurlah soal faktor luar. Itu bagian dari laporan yang baik.

**Kamus (14):** Impresi, Klik, CTR, Engagement rate, Posisi rata-rata, Bounce
rate, Sesi, Pre-post, Periode, Penyebut, Poin persentase, Faktor luar,
Kelayakan klaim, Sub-CPMK.

**Umpan balik:** one card in stage 2 (the weak indicators and their likely
cause, as found today) and one in stage 3 (the deductions, heaviest first, as
listed today). Tips: for the heaviest deduction, what to change in the next
measurement.

**Rapor akhir:** stage 4 is the report. Added: the three things that weaken
the claim most, and:

- Perubahan mana yang paling mungkin menjadi penyebab, dan apa buktinya?
- Faktor luar apa yang tidak bisa kamu singkirkan?
- Kalau mengukur lagi bulan depan, apa yang kamu atur berbeda?

---

## 5. Risks

| Risk | What we do about it |
| --- | --- |
| A lab saved as one file, or copied elsewhere, has no kit beside it | The lab stays playable without it; a test loads every lab with the kit missing |
| The kit's styles and a lab's styles change each other | Every name starts with `lk-`; a test looks for any other name in the kit |
| Removing the shown answer (P5) surprises students mid-semester | It is a decision of its own, taken before the first lab; it can be said in class |
| The same explanation written twice, in the lab and in the kit | A lab's own Cara bermain and box are removed in the same task that connects it |
| The mistakes record grows without end | At most 200 entries per lab; the oldest go first |
| A sheet that scrolls badly on iPhone Safari | Tried on a real iPhone before the second lab is connected (task 14) |
| The office's progress boards stop reading a lab | No lab's save changes shape (P7); `kantor/tests.js` already checks the readers |
| Old exported files no longer import | Import accepts files without the kit's field (P8); a test imports one made today |

---

## 6. Build plan

One task at a time, each with its test, each committed on its own. A lab's
checksum in `kantor/labs.sha256` is recorded again on purpose, for that lab
only, and only after that lab's tests pass.

### A. Groundwork

- [x] **1. Decisions (needs you).** P2 to P12 in section 2, above all P5.
  **Test:** each is written into this document as "Decided", with its date.
  **Done 15 Oct 2026**, but for P5: the others were taken as recommended when
  the development was to continue; P5 is asked again before task 15.
- [x] **2. The rule.** `CLAUDE.md` gets the line of P4.
  **Test:** `CLAUDE.md` names `lab-kit/kit.js` and says the lab must stay
  playable without it.
  **Done 15 Oct 2026:** a third exception in `CLAUDE.md`; the test is the
  first of `lab-kit/tests.js`.
- [x] **3. One lab's checksum at a time.** `node kantor/tests.js --record-labs
  <folder>` records that lab only; without a folder it refuses and says how.
  **Test:** recording one lab leaves the other eight lines as they were; a
  folder that is not a lab is refused.
  **Done 15 Oct 2026.** `--record-labs` without a folder now refuses; the
  office's 161 tests pass.

### B. The kit

- [x] **4. The frame.** `lab-kit/kit.js` with `LabKit.pasang`, the "?" button,
  the sheet with its two tabs, the styles, and `lab-kit/tests.js`.
  **Test:** the file is at most 25 KB and names no image, font or outside
  address; every class in it starts with `lk-`; the sheet opens, closes by ✕,
  Escape and the dark area, and gives focus back.
  **Done 15 Oct 2026.** 24,5 KB, plain ASCII. The tests that need a real
  page are in `lab-kit/tests.html` (a file this plan did not list): open it
  through the local server; 13 pass.
- [x] **5. Cara bermain.** Steps with Lewati, Kembali, Lanjut and Mulai; the
  rules under Aturan lengkap; opens by itself once per device and lab.
  **Test:** a first visit opens it and a second does not; "?" opens it at any
  time; closing by any route counts as seen; with storage refused it opens
  every visit and nothing breaks.
  **Done 15 Oct 2026.** "Kembali ke langkah" returns to the step the rules
  were opened from.
- [x] **6. Kamus.** The list, in order, with Cari istilah.
  **Test:** terms come out in alphabetical order; the filter finds a term by
  any part of its name; nothing found shows the one sentence for that.
  **Done 15 Oct 2026.**
- [x] **7. Umpan balik.** The card, and the record of what went wrong.
  **Test:** the card shows at most four reasons, heaviest first, and exactly
  one tip; a call with a field for the right answer is refused; what failed is
  added to the record, with its count; the record never passes 200 entries.
  **Done 15 Oct 2026.** The same thing looked at in several missions counts
  as one mistake in the report (found while writing the tests: without it,
  "Terjadi 2 kali" could never be said).
- [x] **8. Rapor akhir.** The three parts and Copy semua teks.
  **Test:** from a made-up record, the three mistakes are the three that cost
  most, each with its count and its "Lakukan ini"; with nothing recorded the
  report says so; the copied text holds the lab's own report and the three
  parts.
  **Done 15 Oct 2026.** `LabKit.ekspor()` and `LabKit.impor()` are there for
  each lab's Export and Import.
- [x] **9. Without the kit.** `lab-kit/contoh.html` runs with `kit.js` missing.
  **Test:** the made-up lab marks a mission with the kit and without it, and
  gives the same mark.
  **Done 15 Oct 2026.** The test of Lab Contoh also checks that no text it
  hands the card names a right option; it found one (a topic called
  "Membaca untung dan rugi", where "rugi" was the answer) and it was renamed.
- [x] **10. Words.** `lab-kit/README.md`, and the table of section 3.4 held to
  the code.
  **Test:** every text the kit can show is in that table, and every line of
  the table is still in the kit.
  **Done 15 Oct 2026.** Section 3.4 now lists every word of `KATA`.

### C. Agensi Pemasaran, the first user

- [x] **11. Loading it.** One line in `agensi-pemasaran/index.html`; its test
  on script tags changed as P10 says.
  **Test:** the page loads `../lab-kit/kit.js` and no other file by a script
  tag; its 97 tests pass; the page stays under its 300 KB.
  **Done 15 Oct 2026.** Its tests are 100 now. The kit got one more field
  for this page, `sekali`: Agensi Pemasaran draws the whole screen again on
  every change, and a card drawn again with the same id is recorded once.
- [x] **12. Cara bermain and Kamus.** The steps and the 25 terms of section
  4.1; the rules still from `OPTIONS.rules`; its own pop-up removed.
  **Test:** the terms equal the words of `GDD.md` section 11; the rules still
  equal the engine's; with 3D on, the step on walking comes first.
  **Done 15 Oct 2026.** The steps say "Berjalan di kantor" first whenever 3D
  is on or still loading (the kit opens before the office has loaded). Its own
  pop-up is gone; without the kit, the buttons Cara bermain are not shown.
- [x] **13. Umpan balik and Rapor akhir.** The weekly card in Aula Pasar from
  `whyLines`, the tips of section 4.1, the end panel's three parts.
  **Test:** for a good week, a loss, an unlocked week and a crowded segment,
  the card's reasons and its one tip; no text of the card names an option the
  team did not choose; the end panel's three mistakes are the three weeks that
  cost most.
  **Done 15 Oct 2026**, with one difference: the report's three mistakes are
  three kinds of mistake over all weeks ("Keputusan dikunci, Terjadi 8 kali"),
  not the three worst weeks, as in every other lab. Without the kit, Aula Pasar
  lists its reasons as plain lines. Its Export jawaban does not carry the
  kit's record: the game's data lives on the class server, and the report is
  made again from it.
- [ ] **14. On real phones (needs you).** Agensi Pemasaran on an iPhone and an
  Android phone.
  **Test:** you say the sheet, the card and the report read well and scroll
  well, or name what does not.

### D. One lab per task

Each task: read the lab's missions in full; write its block (section 4);
connect the three calls; remove its own pop-up and box; move its tests from
`kantor/tests.js` to `lab-kit/tests.js`; look at it at phone width; then
record that lab's checksum.

Each task's **Test**, besides what is named with it: the lab's block has 4 to
6 steps, every sentence 15 words or fewer; its Kamus has the terms of section
4; the card after a mission has reasons and exactly one tip; no text handed to
the card contains the text of a right option; the lab gives the same marks as
before for saves made today; the lab runs with the kit missing; its page is
no more than 4 KB larger than today.

- [x] **15. Lab Tiga Engine.** Also: the two quiz missions as P5 decides.
  **Done 15 Oct 2026.** P5 as decided: in missions 1 and 10, the first check
  marks only the student's own answers and shows no reason for a wrong one;
  from the second check, the right answer and every reason, as before. The
  card takes each kind of mission's own checks (the quizzes' questions, the
  engines' checks named by engine, the FAQ's and the title's checks, the
  channels of mission 8), with a count like "(2/3)" left out of a check's
  name so that the report groups it.
- [x] **16. Ruang Rancang.** Also: Panduan istilah becomes the Kamus, with the
  same 20 terms.
  **Done 15 Oct 2026**, with tasks 17 and 18 in one change, since the three
  labs share their code. P5 as decided: a mission's first check marks only
  what the student chose; the right options, the items they missed, the
  correct order, and every reason that names an answer wait for the second
  check. The card takes the checks each mission shows with its mark. Panduan
  istilah and the Kamus are drawn from one list in each lab.
- [x] **17. Ruang Usaha.** Also: the same, 16 terms.
  **Done 15 Oct 2026**, with task 16.
- [x] **18. Meja Sekretaris.** Also: the same, 18 terms; "tugas" throughout.
  **Done 15 Oct 2026**, with task 16. Its Panduan istilah had one more line,
  a caution that transfer limits and fees change over time; it stays there,
  and is on the Kamus's two transfer terms too.
- [x] **19. Studio Kode.** Also: Buku acuan is untouched.
  **Done 15 Oct 2026**, before tasks 15 to 18. After every run the shared
  card lists the checks, red first by their points, and its tip is the fix
  for the heaviest red one; the penalties and points are under "Yang
  berubah". The lab's own list of checks, with every fix, stays under it.
  Without the kit, the lab's own box of 9 Oct 2026 shows instead.
- [x] **20. Laci Kas Kecil.** Also: the three mistakes are by kind of request.
  **Done 15 Oct 2026**, before tasks 15 to 19. The card after a request
  takes the place of the lab's own box (kept without the kit), and still
  names the right decision, as P5 keeps here. The test found a tenth kind of
  request the plan did not list, "Minta lebih dari nota" (asking for more
  than the receipt), and it has its name and advice too. A request left too
  long, and the cash counts at closing and at the checks, keep the lab's own
  boxes and are recorded for the report. The Kamus has 15 terms: the 14 of
  section 4.7 and Imprest, which Buku aturan names.
- [x] **21. Hitung Kios.** Also: the lab notes the step of each mistake; a
  save from today, without that note, still opens.
  **Done 15 Oct 2026**, before tasks 15 to 20 since it does not wait for P5.
  Each mistake still counts once toward the stars, as before; the lab now also
  notes its step and kind (a wrong card, a wrong sum, rounding down, a wrong
  choice, a wrong price, a funding choice that closes the kiosk). The card
  lists the steps with mistakes, costliest first; the reasons for the stars
  are under "Yang berubah". The round's own lesson stays where it was on the
  end screen, so the card's tip is the advice for the costliest slip. Its
  Kamus is its own glossary of 13 terms, now in one list.
- [x] **22. Studio UMKM.** Also: every new text says "Anda"; "Jawaban terkuat"
  as P5 decides.
  **Done 15 Oct 2026.** Each of the 37 steps now has a short name (`apa`,
  such as "Target pasar"), which the card and the report use; Panel dosen
  says so. P5: "Jawaban terkuat" is gone, and so are the three lines of the
  same kind in other steps ("Yang seharusnya masuk" when choosing several,
  "Urutan acuan" when ordering, "seharusnya: ..." when matching), from the
  card and from the lab's own box. The reason for the choice stays. Two
  reasons still give a number close to the answer: the healthy range of
  each content pillar, and the worked sum of the engagement-rate step. They
  are the reasons themselves, so they are left as they are; yours to decide.
  The tip is one per Sub-CPMK, on what to look at before answering (for the
  pillar step, the lab's own note on the ranges). "Yang berubah" says which
  Sub-CPMK the points go to, the cut for a hint, and, on a week's last step,
  that the report to the partner comes next. Two differences from section
  4.9. "Yang sudah bagus" names the steps done well, not the strongest
  Sub-CPMK: the Sub-CPMK bars just above already show that. The third
  reflection question is shortened to 14 words; it asks the same thing. The
  questions show once, in the kit's part; Copy semua teks gives the
  downloaded report plus the kit's parts, the first copy route for this
  report on an iPhone. Found and fixed on the way: on a phone the week map
  made the page 1,236 px wide; it now scrolls inside its own strip.
  "Simpan progres" said "kamu"; it says "Anda". Marks: the old and the new
  marking were run side by side on every step of the three partners, 4,440
  random answers, with the same marks. A test now runs every step with its
  strongest and weakest answer, with and without the kit.
- [x] **23. Lab Analitik & Pre-Post.** Also: Panduan metrik's four notes are
  in the Kamus.
  **Done 15 Oct 2026**, done before tasks 15 to 22 because it does not wait
  for P5. Two differences from section 4.10. Stage 2 gets no card: its
  findings are about the numbers of the student's content, not the student's
  mistakes, and they are already listed with their reasons. Stage 3's card is
  a checklist of the measurement's design (dates, overlap, length, changes
  noted, at most three changes, a denominator of 300): admitting an outside
  factor, two or three changes noted, and a small change all lower the score
  but are not mistakes, so they stay listed under the card and never reach
  "Tiga kesalahan terbesar". The card's result follows the score. Marks are
  the same with and without the kit (tried in the browser).

### E. After

- [x] **24. All ten together.** `README.md` and `KANTOR.md` say that labs load
  the kit; the office's sentence on Cara bermain still holds.
  **Test:** every lab of the menu loads the kit by the same one line; the
  office's tests pass; no lab still has a pop-up of its own for Cara bermain.
  **Done 15 Oct 2026.** `README.md` has a part on Lab Kit, and adding a lab
  now includes loading it. It also no longer says the labs are never
  changed: the office opens them without changing them. `KANTOR.md` says
  the same under task 52, and its row "the nine labs stay byte-for-byte"
  now adds "unless changed on purpose, recorded again one lab at a time".
  The office's test on Cara bermain no longer accepts a lab's own pop-up. A
  new test reads the menu: all nine labs, and Agensi Pemasaran, load the kit
  by the one line, with every call guarded, a button Cara bermain, the name
  and colour the menu gives them, and a record of their own on the device.
- [ ] **25. A class (needs you).** One class uses two labs for a week.
  **Test:** a short list of what they still did not understand, and for each a
  change or a reason to leave it.
- [ ] **26. Publish (needs your go-ahead).** With `lab-kit/`.
  **Test:** on the public site, a phone that has never been there opens a lab,
  sees Cara bermain once, and finds the Kamus under "?".
