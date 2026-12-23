/* Kantor Lab Bisnis: the building as data, and everything that can be worked
   out without a screen (see KANTOR.md, section 10).

   This file holds no drawing code, so that kantor/tests.js can check it in
   Node. kantor/office.js draws what is written here. */
var KantorMap = (function () {
  "use strict";

  var KB = 1024, MB = 1024 * 1024;

  /* ---- Limits (KANTOR.md, section 8.4) -----------------------------------
     Sizes are file sizes on disk, in bytes. The two outside scripts are
     counted at their full size, not at what travels over the network. */
  var LIMITS = {
    firstLoad: 3 * MB,      // everything needed before the student can walk on the street
    street: 3 * MB,         // the first load and what arrives a moment later (cars, the kiosk's seller)
    reception: 500 * KB,    // on top of the street
    room: 400 * KB,         // any one room: files not already loaded by the street or reception
    building: 6 * MB,       // every file, each counted once
    sounds: 150 * KB,
    calls: 350,             // things drawn per frame while following the avatar
    callsWhole: 150,        // and with the whole office in view
    characters: 11           // character files in memory
  };

  /* The two outside scripts, the same files with the same integrity checks as
     Agensi Pemasaran. bytes: the size of the file itself (measured in the
     browser, 9 Oct 2026; about 144 KB of it travels over the network). */
  var SCRIPTS = [
    { url: "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js",
      sri: "sha384-CI3ELBVUz9XQO+97x6nwMDPosPR5XvsxW2ua7N1Xeygeh1IxtgqtCkGfQY9WWdHu", bytes: 603445 },
    { url: "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js",
      sri: "sha384-fljlqkjWlmSFjkESkQvm77heIZpoWmXEOzlCA7kOpGUH+95Zk0yGfQieWM2q136E", bytes: 96550 }
  ];
  // The page's own files that the office needs, from the root of the repo.
  var PAGE = ["index.html", "kantor/map.js", "kantor/cerita.js", "kantor/office.js"];

  /* What the device remembers about sound. It is Agensi Pemasaran's own
     setting, so that one switch serves both offices (KANTOR.md, section 9). */
  var SOUND = { key: "agensi-pemasaran-suara", off: "mati", on: "nyala" };

  /* ---- The guest book (KANTOR.md, section 6.1) ------------------------------
     There are no accounts: the student writes a name, an NPM, a class and
     picks an avatar, and the device remembers it under GUEST.key. Nothing is
     sent anywhere, and nothing is written into a lab's own save.
     GUEST.later is remembered for the tab only: "Nanti saja" was chosen, so
     reception does not ask again during this visit.
     TICKS is where the task board keeps what the student ticked. Both keys are
     also written in the root index.html, which shows the tasks on the menu. */
  var GUEST = { key: "kantor-lab-bisnis-tamu", later: "kantor-lab-bisnis-tamu-nanti" };
  var TICKS = "kantor-lab-bisnis-tugas";
  // What the guest book holds, from its saved text: { nama, npm, kelas, avatar }, or null when nobody has signed.
  function guest(raw) {
    var g = null;
    try { g = JSON.parse(raw); } catch (e) { g = null; }
    if (!g || typeof g !== "object" || g.v !== 1 || typeof g.nama !== "string" || !g.nama.trim()) return null;
    return { nama: g.nama.trim(), npm: typeof g.npm === "string" ? g.npm.trim() : "", kelas: typeof g.kelas === "string" ? g.kelas : "",
             avatar: AVATARS.indexOf(g.avatar) >= 0 ? g.avatar : AVATAR };
  }
  /* Checks what the student wrote. classes: the classes of the menu.
     { ok: true, value: what to save } or { ok: false, error: what to tell the student } */
  function signGuest(entry, classes) {
    var nama = String(entry.nama || "").replace(/\s+/g, " ").trim(), npm = String(entry.npm || "").replace(/\s+/g, " ").trim();
    if (!nama) return { ok: false, error: "Tulis namamu dulu." };
    if (nama.length > 60) return { ok: false, error: "Nama terlalu panjang. Paling banyak 60 huruf." };
    if (npm.length > 20) return { ok: false, error: "NPM terlalu panjang. Paling banyak 20 angka." };
    return { ok: true, value: { v: 1, nama: nama, npm: npm, kelas: (classes || []).indexOf(entry.kelas) >= 0 ? entry.kelas : "",
                                avatar: AVATARS.indexOf(entry.avatar) >= 0 ? entry.avatar : AVATAR } };
  }

  /* The background music: not a recording but a tune the page plays itself
     (kantor/music.js). The file is asked for after the student's first touch,
     and only when sound is on. It counts as a sound file in the budget. */
  var MUSIC = "kantor/music.js";

  /* The eight sounds (KANTOR.md, section 9), all from Kenney's Interface
     Sounds, as small WAV files (22 kHz, mono) so that every phone can play
     them. Four are the files Agensi Pemasaran already ships, used in place;
     four were made for this building by kantor/tools/sounds.js. They are
     asked for after the student's first touch, and only when sound is on. */
  var SOUNDS = {
    klik:    "agensi-pemasaran/assets/sounds/click.wav",      // any button                          (click_003)
    kartu:   "agensi-pemasaran/assets/sounds/kartu.wav",      // a pop-up appears                    (maximize_006)
    selesai: "agensi-pemasaran/assets/sounds/selesai.wav",    // a task ticked; progress went up     (confirmation_001)
    tamu:    "agensi-pemasaran/assets/sounds/kunci.wav",      // the guest book is signed            (confirmation_004)
    buka:    "kantor/assets/sounds/buka.wav",                 // a lab opens                         (open_001)
    tutup:   "kantor/assets/sounds/tutup.wav",                // back to the office                  (close_001)
    pintu:   "kantor/assets/sounds/pintu.wav",                // through a door                      (switch_002)
    salah:   "kantor/assets/sounds/salah.wav"                 // refused, or something cannot load   (error_004)
  };

  /* The note left for this tab when the student goes to a lab that opens as
     its own page (the wing of Agensi Pemasaran): where they were, so that Back
     brings them there. It is used once, and not when it is older than `hours`. */
  var BACK = { key: "kantor-lab-bisnis-kembali", hours: 6 };

  /* ---- Progress readers (KANTOR.md, section 6.3) ---------------------------
     Each lab keeps its progress on the device under its own key, in its own
     shape. A reader takes what a lab has saved and says how far the student is:
       { state, done, total, line, nama, npm }
       state  "belum" (nothing yet), "jalan" (under way), "selesai" (finished),
              or "rusak" (it cannot be read: damaged, or of a version that the
              reader does not know)
       line   what the board and the lab's card say, in the lab's own words
     A reader only reads: it never changes what it is given, and nothing here
     writes to a lab's save. The numbers of missions and the like are facts
     about each lab; tests.js checks them against the lab's own page. */
  function told(state, done, total, parts, s) {
    return { state: state, done: done, total: total, line: state === "belum" ? "Belum mulai" : parts.filter(Boolean).join(" \u00b7 "),
             nama: typeof s.nama === "string" ? s.nama.trim() : "", npm: typeof s.npm === "string" ? s.npm.trim() : "" };
  }
  function howMany(list) { return Array.isArray(list) ? list.length : 0; }

  // Five labs share one shape: { v: 1, xp, badges: [...], m: { id: { score, attempts } } }, with ids like "m1" to "m10".
  function missions(prefix, total, thing, points) {
    return function (s) {
      if (s.v !== 1 || !s.m || typeof s.m !== "object") return null;
      var done = 0, sum = 0, any = false;
      for (var id in s.m) {
        var e = s.m[id];
        if (!e || typeof e !== "object") continue;
        any = true;
        if (typeof e.score === "number") sum += e.score;
      }
      for (var k = 1; k <= total; k++) {
        var m = s.m[prefix + k];
        if (m && (m.attempts >= 1 || m.score > 0)) done++;          // tried and scored; an entry that only holds a hint is not done
      }
      var started = any || !!s.nama || !!s.brand || !!s.mitra || !!s.usaha;
      return told(done >= total ? "selesai" : started ? "jalan" : "belum", done, total,
                  [done + " dari " + total + " " + thing, sum + " " + points, howMany(s.badges) ? howMany(s.badges) + " lencana" : ""], s);
    };
  }
  // Lab Analitik & Pre-Post: { v: 1, step: 1 to 4, nama, kasus, pre: { start }, ... }. The fourth stage is the report.
  function stages(s) {
    if (s.v !== 1 || typeof s.step !== "number" || s.step < 1) return null;
    var step = Math.min(4, Math.floor(s.step));
    var started = step > 1 || !!s.nama || !!s.kasus || !!s.kanal || !!(s.pre && s.pre.start);
    return told(step >= 4 ? "selesai" : started ? "jalan" : "belum", step >= 4 ? 4 : step - 1, 4, ["Tahap " + step + " dari 4"], s);
  }
  // Studio UMKM: { versi: 1, mitraId, skor: {...}, misiKe: 0 to 9, selesai, lencana: [...] }. It exists only once a partner is taken on.
  function umkm(s) {
    if (s.versi !== 1 || !s.mitraId || !s.skor || typeof s.skor !== "object" || typeof s.misiKe !== "number") return null;
    var done = s.selesai ? 10 : Math.max(0, Math.min(10, Math.floor(s.misiKe)));
    return told(s.selesai ? "selesai" : "jalan", done, 10, [done + " dari 10 misi", howMany(s.lencana) ? howMany(s.lencana) + " lencana" : ""], s);
  }
  // Laci Kas Kecil: { v: 2, tahap, ev: requests dealt with, plan: [the week's requests], sp: Surat Peringatan so far }.
  function kas(s) {
    if (s.v !== 2 || typeof s.tahap !== "string") return null;
    var total = howMany(s.plan) || 20, ev = typeof s.ev === "number" ? s.ev : 0;
    var done = s.tahap === "selesai" ? total : Math.max(0, Math.min(total, Math.floor(ev)));
    var sp = typeof s.sp === "number" && s.sp > 0 ? "SP " + s.sp : "";
    if (s.tahap === "dipecat") return told("jalan", done, total, ["Diberhentikan", done + " dari " + total + " permintaan", sp], s);
    var started = s.tahap !== "mulai" || done > 0 || !!s.nama;
    return told(s.tahap === "selesai" ? "selesai" : started ? "jalan" : "belum", done, total, [done + " dari " + total + " permintaan", sp], s);
  }
  // Hitung Kios: { v: 1, hasil: { r1: { bintang: 1 to 3 }, ... r6 } }.
  function kios(s) {
    if (s.v !== 1 || !s.hasil || typeof s.hasil !== "object") return null;
    var done = 0, stars = 0;
    for (var k = 1; k <= 6; k++) {
      var h = s.hasil["r" + k];
      if (h && typeof h === "object") { done++; stars += typeof h.bintang === "number" ? Math.max(0, Math.min(3, h.bintang)) : 0; }
    }
    return told(done >= 6 ? "selesai" : done > 0 || s.nama ? "jalan" : "belum", done, 6, [done + " dari 6 ronde", stars + " dari 18 bintang"], s);
  }
  // Where each lab keeps its progress, and how to read it.
  var PROGRESS = {
    "copywriting-seo/":          { key: "labtigaengine.v1",  total: 10, read: missions("m", 10, "misi", "XP"),
                                   counts: "Satu misi dihitung setelah jawabanmu diperiksa." },
    "analitik-prepost/":         { key: "labanalitik.v1",    total: 4,  read: stages,
                                   counts: "Yang dicatat adalah tahap yang sedang kamu buka." },
    "pemasaran-digital/":        { key: "studioumkm.v1",     total: 10, read: umkm,
                                   counts: "Satu misi dihitung setelah kamu lanjut ke minggu berikutnya." },
    "perancangan-web/":          { key: "ruangrancang.v1",   total: 8,  read: missions("r", 8, "misi", "poin"),
                                   counts: "Satu misi dihitung setelah jawabanmu diperiksa." },
    "perancangan-web-lanjutan/": { key: "studiokode.v1",     total: 10, read: missions("k", 10, "tantangan", "poin"),
                                   counts: "Satu tantangan dihitung setelah kodemu mendapat nilai." },
    "kesekretariatan/":          { key: "mejasekretaris.v1", total: 7,  read: missions("t", 7, "tugas", "poin"),
                                   counts: "Satu tugas dihitung setelah jawabanmu diperiksa." },
    "kas-kecil/":                { key: "laciKasKecil.v2",   total: 20, read: kas,
                                   counts: "Satu permintaan dihitung setelah kamu memutuskannya." },
    "kewirausahaan/":            { key: "ruangusaha.v1",     total: 10, read: missions("w", 10, "misi", "poin"),
                                   counts: "Satu misi dihitung setelah jawabanmu diperiksa." },
    "hitung-kios/":              { key: "hitungKios.v1",     total: 6,  read: kios,
                                   counts: "Satu ronde dihitung setelah kamu menyelesaikannya." }
  };
  /* How far the student is in a lab. raw is the text the lab keeps on the
     device (null when it keeps nothing). null when the lab has no reader. */
  function progress(lab, raw) {
    var p = PROGRESS[lab];
    if (!p) return null;
    if (raw === null || raw === undefined || raw === "") return told("belum", 0, p.total, [], {});
    var broken = { state: "rusak", done: 0, total: p.total, line: "Belum bisa dibaca", nama: "", npm: "" }, s, r;
    try { s = JSON.parse(raw); } catch (e) { return broken; }
    if (!s || typeof s !== "object" || Array.isArray(s)) return broken;
    try { r = p.read(s); } catch (e) { r = null; }
    return r || broken;
  }

  /* ---- Why this happened (asked for by the students, 9 Oct 2026) -----------
     Back from a lab, its card says what the visit changed: the line from
     before the lab was opened when it differs from the line now, and when
     nothing changed, what that lab counts as a step, so that "why did my
     progress not go up?" has an answer. before and after are what progress()
     gave when the lab was opened and when it was closed. "" when there is
     nothing to say. */
  function returned(lab, before, after) {
    var p = PROGRESS[lab];
    if (!p || !before || !after || after.state === "rusak") return "";
    if (before.line !== after.line) return "Sebelum kamu buka lab: " + before.line + ".";
    return "Belum ada yang berubah. " + p.counts;
  }

  /* ---- Cara bermain (asked for by the students, 9 Oct 2026) ---------------
     How the office works, on one pop-up: a heading and one or two short
     sentences each. The office gives no marks of its own; it only reads what
     each lab keeps. "Cara bermain" is what Agensi Pemasaran calls its own. */
  var HOW = [
    ["Berjalan", "Ketuk lantai untuk berjalan. Ketuk benda bertanda biru untuk membukanya."],
    ["Lab", "Masuk ke sebuah ruangan, lalu pilih Buka lab. Lift di ujung koridor menuju lantai 2."],
    ["Cerita", "Tombol Cerita menunjukkan siapa yang menunggumu. Semua lab tetap bisa dibuka kapan saja."],
    ["Teka-teki", "Ketuk orang untuk mengobrol dan minta teka-teki. Cari siapa yang dimaksud, lalu kumpulkan capnya."],
    ["Nilai", "Kantor tidak memberi nilai. Nilai datang dari tiap lab, dan aturannya ada di tombol Cara bermain di lab itu."],
    ["Kemajuan", "Papan kemajuan di resepsionis menampilkan kemajuanmu di semua lab. Angkanya dibaca dari tiap lab."],
    ["Tugas", "Papan tugas menampilkan tugas minggu ini dari dosen. Tanda yang kamu beri hanya catatan untukmu, bukan nilai."],
    ["Tersimpan di mana", "Semua tersimpan di perangkat ini. Kalau kamu masuk lewat buku tamu, dosen juga bisa melihatnya."]
  ];

  /* ---- Where files are ---------------------------------------------------
     Models that Agensi Pemasaran already ships are used from its folder, not
     copied: a phone then downloads each file once for both offices. Models
     that only this building uses are in kantor/assets/ and are named in OWN. */
  var SHARED = "agensi-pemasaran/assets/", HERE = "kantor/assets/";
  var OWN = ["city/building-e", "city/detail-awning-wide", "nature/tree", "nature/hedge", "market/fence",
             "car/sedan", "people/character-female-b", "people/character-female-d", "people/character-male-b", "people/character-male-d", "people/character-male-f"];
  function file(model) {
    return (OWN.indexOf(model) >= 0 ? HERE : SHARED) + model + ".glb";
  }
  /* A kit's picture file is fetched once, too. The City Kit, Mini Market and
     Mini Characters models kept here ask for a picture beside them; they are
     given the pictures that Agensi Pemasaran already ships (the same files). */
  function address(url) {
    return url.replace(HERE + "city/Textures/", SHARED + "city/Textures/").replace(HERE + "market/Textures/", SHARED + "Textures/")
              .replace(HERE + "people/Textures/", SHARED + "Textures/");
  }

  /* How big every model is: [west, bottom, north, east, top, south] of the
     box around it, as the file has it. Written by `node kantor/tools/sizes.js`
     from the model files; tests.js checks it against them. Models are placed
     and scaled by these numbers, here and in the picture, so that what blocks
     the way in the tests is what stands there on the screen. */
  var SIZES = /*SIZES*/{
    "bench": [0, 0, -0.2, 0.4, 0.47, 0],
    "benchCushion": [0, 0, -0.2, 0.4, 0.46, 0],
    "bookcaseClosedWide": [0, 0, -0.25, 0.8, 0.79, 0],
    "bookcaseOpen": [0, 0, -0.25, 0.4, 0.88, 0],
    "bookcaseOpenLow": [0, 0, -0.25, 0.4, 0.4, 0],
    "books": [0, 0, -0.0945, 0.1504, 0.1039, 0],
    "cabinetTelevision": [0, 0, -0.25, 0.8, 0.31, 0],
    "car/sedan": [-0.75, 0, -1.3, 0.75, 1.3, 1.25],
    "cardboardBoxClosed": [0, 0, -0.2125, 0.2125, 0.281, 0],
    "cash-register": [-0.4, 0, -0.4, 0.45, 0.5949, 0.45],
    "chairCushion": [0, 0, -0.2, 0.2, 0.46, 0],
    "chairDesk": [0, 0, -0.3143, 0.335, 0.6076, 0],
    "character-employee": [-0.3903, 0, -0.2109, 0.3903, 0.7234, 0.1905],
    "character-female-a": [-0.5494, 0, -0.2919, 0.5494, 0.7755, 0.2076],
    "character-female-c": [-0.3836, 0, -0.2919, 0.3836, 0.7755, 0.2076],
    "character-male-a": [-0.3836, 0, -0.1724, 0.3836, 0.6713, 0.1676],
    "character-male-c": [-0.3836, 0, -0.188, 0.3836, 0.7928, 0.2726],
    "character-male-e": [-0.3836, 0, -0.1724, 0.3836, 0.676, 0.1696],
    "city/building-e": [-0.82, 0, -0.5039, 0.82, 0.893, 0.5039],
    "city/detail-awning-wide": [-0.4, 0, 0.1, 0.4, 0.4, 0.2479],
    "city/detail-parasol-a": [-0.1732, 0, -0.2, 0.1732, 0.45, 0.2],
    "city/low-detail-building-d": [-0.25, 0, -0.25, 0.25, 1.75, 0.25],
    "city/low-detail-building-e": [-0.25, 0, -0.25, 0.25, 1.8, 0.25],
    "city/low-detail-building-f": [-0.25, 0, -0.25, 0.25, 2, 0.25],
    "city/low-detail-building-k": [-0.25, 0, -0.25, 0.25, 1.55, 0.25],
    "city/low-detail-building-n": [-0.25, 0, -0.25, 0.25, 0.7, 0.25],
    "city/low-detail-building-wide-a": [-0.5, 0, -0.25, 0.5, 1.1, 0.25],
    "computerKeyboard": [0, 0, -0.1182, 0.2822, 0.0276, 0],
    "computerScreen": [0, 0, -0.104, 0.3927, 0.2943, 0],
    "desk": [-0.01, 0, -0.38, 0.7245, 0.3844, 0.0123],
    "display-bread": [-0.35, 0, -0.3, 0.35, 0.5, 0.3],
    "food/bag": [-0.1101, 0, -0.2059, 0.1101, 0.5998, 0.2059],
    "food/croissant": [-0.173, 0, -0.2388, 0.173, 0.1936, 0.2388],
    "food/cup-coffee": [-0.1081, 0, -0.1644, 0.1081, 0.14, 0.1223],
    "food/cupcake": [-0.1776, 0, -0.1538, 0.1776, 0.4238, 0.1538],
    "food/donut-sprinkles": [-0.1225, 0, -0.1415, 0.1225, 0.095, 0.1415],
    "food/plate": [-0.4459, 0, -0.4459, 0.4459, 0.09, 0.4459],
    "freezers-standing": [-0.5, 0, -0.5, 0.5, 0.9, 0],
    "kitchenBar": [0, 0, -0.21, 0.43, 0.42, 0],
    "kitchenCoffeeMachine": [0, 0, -0.2402, 0.1895, 0.1775, 0],
    "lampRoundFloor": [-0.016, 0, -0.1478, 0.136, 0.86, 0.0278],
    "lampSquareFloor": [0, 0, -0.12, 0.12, 0.86, 0],
    "laptop": [0, 0, -0.2401, 0.264, 0.1618, 0],
    "loungeChair": [0, 0, -0.41, 0.49, 0.46, 0],
    "loungeSofa": [0, 0, -0.41, 0.98, 0.46, 0],
    "market/fence": [-0.5, 0, -0.075, 0.075, 0.379, 0.075],
    "nature/hedge": [-0.5, 0, 0.2, 0.5, 0.4, 0.5],
    "nature/tree": [-0.5387, 0, -0.551, 0.5502, 1.9309, 0.5577],
    "people/character-female-b": [-0.3836, 0, -0.2109, 0.3836, 0.7234, 0.2076],
    "people/character-female-d": [-0.3836, 0, -0.2919, 0.3836, 0.7755, 0.2076],
    "people/character-male-b": [-0.3836, 0, -0.1629, 0.3836, 0.6613, 0.2266],
    "people/character-male-d": [-0.3836, 0, -0.1724, 0.3836, 0.7218, 0.1676],
    "people/character-male-f": [-0.3836, 0, -0.1724, 0.3836, 0.6713, 0.1676],
    "pottedPlant": [-0.106, 0, -0.1207, 0.106, 0.654, 0.1207],
    "rugDoormat": [0, 0, -0.237, 0.4293, 0.01, 0],
    "rugRectangle": [0, 0, -0.92, 1.57, 0.01, 0],
    "rugRound": [0, 0, -0.92, 0.92, 0.01, 0],
    "rugRounded": [0, 0, -0.92, 1.57, 0.01, 0],
    "rugSquare": [0, 0, -0.92, 0.9043, 0.01, 0],
    "sideTableDrawers": [-0.01, 0, -0.21, 0.5245, 0.3844, 0.0123],
    "stoolBar": [0, 0, -0.2299, 0.2654, 0.435, 0],
    "tableCoffee": [-0.461, 0, -0.3, 0.2, 0.23, 0.1],
    "tableCross": [0, 0, -0.4474, 0.8521, 0.3474, 0],
    "tableRound": [0, -0.27, -0.8, 0.6928, 0.0967, 0],
    "televisionModern": [-0.3424, 0, -0.0642, 0.3424, 0.4548, 0.0642],
    "trashcan": [-0.1038, 0, -0.1116, 0.1038, 0.4279, 0.1225]
  }/*END-SIZES*/;

  // Under a tree it is the trunk that is in the way, not the crown (and under a parasol its pole): the part of the footprint that blocks.
  var SLIM = { "nature/tree": 0.2, "city/detail-parasol-a": 0.12 };

  var AVATAR = "character-female-a";     // the avatar until the student chooses one in the guest book; the biggest of the six files
  /* The six avatars of the guest book. Only the chosen one's model is ever
     downloaded; for choosing there is a small picture of each (64 × 64, from
     the kit). None of them is used for anybody else in the building. */
  var AVATARS = ["character-female-a", "people/character-female-b", "people/character-female-d",
                 "people/character-male-b", "people/character-male-d", "people/character-male-f"];
  function avatarPicture(name) { return HERE + "avatars/" + name.split("/").pop() + ".png"; }
  /* The people of the lab rooms (KANTOR.md, section 16): one in each, always the same
     one, on a chair that is already there: `colleague: [x, z, turn, animation, y]`.
     FIGURES says who (cerita.js, ORANG) and how they look. Only the nearest SHOWN are
     drawn, and a figure is fetched when the student comes near, one at a time.
     TWINS: how somebody looks when the student has chosen that very figure. */
  var FIGURES = {
    "copywriting-seo": ["tari", "people/character-female-d"],
    "analitik-prepost": ["nadia", "people/character-female-b"],
    "pemasaran-digital": ["bima", "character-male-e"],
    "perancangan-web": ["raka", "character-male-a"],
    "perancangan-web-lanjutan": ["galih", "people/character-male-f"],
    "sayap": ["seno", "people/character-male-b"],
    "kas-kecil": ["dewi", "people/character-female-d"],
    "kesekretariatan": ["lina", "people/character-female-b"],
    "kewirausahaan": ["yoga", "character-male-e"],
    "agensi-kata": ["putri", "people/character-female-b"],
    "lintas-platform": ["arif", "character-male-a"],
    "revisi-wix": ["maya", "people/character-female-d"],
    "website-claude": ["fajar", "character-male-e"],
    "denah-berskala": ["joko", "people/character-male-b"],
    "mesin-kantor": ["rizal", "people/character-male-f"],
    "misi-terindeks": ["intan", "character-female-c"],
    "detektif-deploy": ["surya", "character-male-c"]
  };
  var TWINS = { "people/character-female-b": "character-female-a", "people/character-female-d": "character-female-a", "people/character-male-b": "people/character-male-d",
                "people/character-male-d": "people/character-male-b", "people/character-male-f": "character-male-a" };
  var SHOWN = 4;
  var POOL = Object.keys(FIGURES).map(function (r) { return FIGURES[r][1]; }).filter(function (m, i, all) { return all.indexOf(m) === i; });
  var PERSON = 0.8, SPEED = 2.3;         // how tall a person is, and how fast the avatar walks

  /* ---- What each load needs ----------------------------------------------
     Model names per load. tests.js turns them into files (a model and the
     picture it uses) and adds them up against LIMITS. */
  function loads() {
    function unique(list) { return list.filter(function (m, i) { return list.indexOf(m) === i; }); }
    function of(sceneId, wanted) {
      return everything(sceneId).concat(persons(sceneId)).filter(function (p) { return wanted(p.zone); }).map(function (p) { return p.model; });
    }
    var out = { first: unique([AVATAR].concat(everything("jalan").filter(function (p) { return p.zone !== "nanti"; }).map(function (p) { return p.model; }))),
                later: unique(persons("jalan").map(function (p) { return p.model; }).concat(zoneModels("jalan", "nanti"))),
                reception: unique(of("gedung", function (z) { return z === null || z === "koridor" || z === "resepsionis"; })),
                pool: POOL.slice(), rooms: {}, sounds: [MUSIC].concat(Object.keys(SOUNDS).map(function (k) { return SOUNDS[k]; })) };
    SCENES.gedung.rooms.forEach(function (r) {
      if (r.id !== "resepsionis") out.rooms[r.id] = unique(of("gedung", function (z) { return z === r.id; }));
    });
    out.atas = unique(of("lantai2", function () { return true; }));
    return out;
  }

  /* ---- Packs --------------------------------------------------------------
     The models travel in a few packs (kantor/tools/pack.js makes them): the
     street, what comes to the street a moment later, everything inside the
     building, and one pack per person. packs() says which models are in which;
     MARKS is written by the tool and changes when a pack's content does. */
  var MARKS = /*MARKS*/{"jalan":"90ce3bf658","nanti":"6947265c17","gedung":"5108f41c4e","tokoh-character-employee":"80d69b41f0","tokoh-character-female-a":"d00866b0df","tokoh-character-female-c":"02ef636525","tokoh-character-male-a":"85bb9b9691","tokoh-character-male-c":"617f1cb6eb","tokoh-character-male-e":"60c98f5686","tokoh-character-female-b":"7be9599205","tokoh-character-female-d":"21fc585607","tokoh-character-male-b":"7987a588f9","tokoh-character-male-d":"c983daa723","tokoh-character-male-f":"28124ba57f"}/*END-MARKS*/;
  function person(m) { return /(^|\/)character-/.test(m); }
  function packs() {
    var l = loads(), out = { jalan: [], nanti: [], gedung: [] }, taken = {};
    function put(id, list) { list.forEach(function (m) { if (!taken[m] && !person(m)) { taken[m] = true; out[id].push(m); } }); }
    put("jalan", l.first); put("nanti", l.later); put("gedung", l.reception);
    Object.keys(l.rooms).forEach(function (r) { put("gedung", l.rooms[r]); });
    put("gedung", l.atas);
    allModels().concat(AVATARS, POOL).filter(person).forEach(function (m) { out["tokoh-" + m.split("/").pop()] = [m]; });
    return out;
  }
  var packIn = null;
  function packOf(model) {
    if (!packIn) {
      packIn = {};
      var all = packs();
      Object.keys(all).forEach(function (id) { all[id].forEach(function (m) { packIn[m] = id; }); });
    }
    return packIn[model] || null;
  }
  function packFile(id) { return "kantor/paket/" + id + ".txt?v=" + (MARKS[id] || ""); }

  /* ---- The two scenes (KANTOR.md, section 4) -----------------------------
     x runs west to east, z north to south, as in Agensi Pemasaran's office.
     The camera looks from the south-east, so the south side is the open one.

     JALAN, the street, where the student starts:

            −9                −2 (pintu)               5          9
             ┌── neighbours ──┬── KANTOR LAB BISNIS ──┬───────────┐
       −1.5  ├────────────────┴──────── ══ ───────────┼───────────┤
             │                trotoar                    Hitung   │
        1.5  ├───────────────────────────────────────── Kios ─────┤
             │                  jalan (nobody walks here)         │

     GEDUNG, inside. Rooms are 5 × 5, Resepsionis is 10 × 5, the corridor is
     2 deep and also runs over the wing:

          −17.5    −12.5     −7.5     −2.5      2.5      7.5     12.5
                     ┌────────┬────────┬────────┬────────┬────────┐  −6
                     │Lab Tiga│Lab     │Studio  │Ruang   │Studio  │
                     │Engine  │Analitik│UMKM    │Rancang │Kode    │
             ┌───────┴── ─────┴── ─────┴── ─────┴── ─────┴── ─────┤  −1
             │                     koridor                        │
             ├───── ─┬────────┬─────    ────────┬────────┬─ ──────┤   1
             │Sayap  │Laci Kas   Resepsionis      Meja   │Ruang   │
             │Agensi │Kecil   │                 │Sekre-  │Usaha   │
             └───────┴────────┴──── pintu ──────┴─taris──┴────────┘   6

     A room:
       id     the lab's folder without the slash, or a name of its own
       lab    the folder of the lab it opens (its name, colour and text come
              from DAFTAR LAB in the root index.html, never from here)
       rect   [west, north, east, south]
       doors  openings in its walls: side n, s, e or w; at = the middle of the
              opening, along that side; width; to = what is on the other side
       floor  the colour of its floor
       name, colour   only for a room that is not in DAFTAR LAB
     hall is the walkway all rooms of a scene hang on: the pavement, the
     corridor. exits lead to the other scene: at = the door, stand = where the
     avatar stands to use it, and where it arrives when it comes the other way.

     Furniture is written as in Agensi Pemasaran's office:
       things   [model, x, z, turn in degrees, y, size]
                size: a number is a plain scale; "h0.6" or "w1.2" makes the
                model that high or that wide
       people   [character, x, z, turn, animation, y]
       colleague  [x, z, turn, animation, y]: where one of the pool's three
                colleagues sits when this room is among the nearest
       signs    [picture, x, y, z, width, height, turn]: a flat picture drawn by
                the page, hung on a wall (a scene has such a list too)
       shapes   [west, east, bottom, top, north, south, colour]: plain boxes drawn
                by the page, for the few things no kit has a model for
       boards   { picture, x, z, w, h, base }: a standing board that faces south,
                w wide and h high, its lower edge at base; the picture on it is
                drawn by the page
       stations things to tap: { id, at, stand, label, height, pin, tap }. at =
                where it is, stand = where the avatar goes to use it, height = how
                tall it is, pin = how high its marker floats (just above it, if
                not given), tap = how wide
                and deep the place is that takes the tap (1.2 by 1.0 if not given;
                something tall and flat gets less depth, or it would also catch
                taps meant for the floor behind it)
     A room's things are measured from the middle of the room; the hall's, and
     a scene's `outside` (where nobody walks), in the scene's own coordinates.
     Every model is placed by the middle of its own footprint. */
  var TOP = 0.475;        // the top of a desk at size 1.25, for the things that stand on it
  var SCENES = {
    jalan: {
      id: "jalan", name: "Jalan", sky: 0xCDE0EA, ground: 0x9CB886, look: 4.4,
      hall: { id: "trotoar", rect: [-9, -1.5, 5, 1.5], floor: 0xC9C5BA, walls: false,
              things: [ ["nature/tree", -8.2, -0.75, 0, 0, "h2.5"], ["nature/hedge", -6.9, -1.25, 0, 0, "w1.1"], ["nature/hedge", -5.8, -1.25, 0, 0, "w1.1"],
                        ["nature/hedge", 2.3, -1.25, 0, 0, "w1.1"], ["nature/hedge", 3.4, -1.25, 0, 0, "w1.1"] ] },
      rooms: [
        /* Hitung Kios: a stall at the back of the pavement. From west to east a
           drinks fridge with the price board over it, the till with the seller
           behind it, a bread stand, and a small table under a parasol. */
        { id: "hitung-kios", lab: "hitung-kios/", rect: [5, -1.5, 9, 1.5], floor: 0xD9C7A8, walls: false, tag: [7, 1.75, -1.2],
          doors: [ { side: "w", at: 0, width: 3, to: "trotoar" } ],
          things: [ ["freezers-standing", -1.3, -1.1, 0, 0, 1.0], ["cash-register", -0.15, -0.75, 0, 0, 1.0], ["display-bread", 0.85, -1.05, 0, 0, 1.0],
                    ["food/bag", -0.72, -1.28, 10, 0, "h0.3"], ["city/detail-parasol-a", 1.6, -1.0, 0, 0, "h1.4"], ["tableRound", 1.6, -1.0, 0, 0, "w0.6"],
                    ["food/cup-coffee", 1.55, -0.95, 20, 0.28, "h0.11"] ],
          people: [ ["character-employee", -0.15, -1.3, 0, "idle", 0, "wati"], ["people/character-male-b", 1.5, 0.15, -25, "idle", 0, "darto"] ],
          // The price board stands over the fridge; the parasol is in the back corner, where it hides nothing from the camera.
          boards: [ { picture: "bep", x: -1.3, z: -1.44, w: 0.9, h: 0.45, base: 1.0 } ],
          stations: [ { id: "kios", lab: true, at: [-0.15, -0.75], stand: [-0.15, 0.1], label: "Kios", height: 0.75 } ] }
      ],
      // Where nobody walks: the office building (its door is 1 east of its middle,
      // so it stands at −3 to have the door at −2) with an awning over the door, a
      // neighbour on each side, small buildings behind the kiosk and far away, a tree.
      outside: [ ["city/building-e", -3, -3.7, 0, 0, "w6.6"], ["city/detail-awning-wide", -2, -1.77, 0, 1.2, "w1.5"],
                 ["city/low-detail-building-wide-a", -8.7, -3.4, 0, 0, "w3.6"], ["city/low-detail-building-k", 1.3, -3.3, 0, 0, "h3.4"],
                 ["city/low-detail-building-n", 3.2, -3.2, 0, 0, "h1.9"], ["city/low-detail-building-e", 6.2, -3.4, 0, 0, "h3.9"],
                 ["city/low-detail-building-wide-a", 8.4, -3.3, 0, 0, "w2.6"],
                 ["city/low-detail-building-d", -5.2, -9.5, 0, 0, "h5.0"], ["city/low-detail-building-f", 1.4, -9.8, 0, 0, "h5.6"],
                 ["city/low-detail-building-e", -12.4, -5.0, 0, 0, "h4.2"], ["city/low-detail-building-f", 11.4, -4.6, 0, 0, "h4.6"],
                 ["nature/tree", 10.0, -0.6, 0, 0, "h2.7"] ],
      /* Cars (Kenney's Car Kit), which arrive a moment after everything else so
         that they never keep a student waiting: one parked at the kerb, and one
         that drives past now and then on the far side of the road. Both are the
         same model, so one file serves. Traffic keeps left, as in Indonesia:
         the parked car faces east, the passing one drives west. */
      later: [ ["car/sedan", -6.8, 2.45, 90, 0, "w2.3"] ],
      traffic: { model: "car/sedan", z: 5.0, from: 19, to: -19, turn: -90, speed: 5, pause: 7, size: "w2.3" },
      // Flat shapes drawn by the page: [west, north, east, south, colour]. The road, its kerb and its middle line.
      flats: [ [-30, 1.5, 30, 6.3, 0x565B63], [-30, 1.5, 30, 1.66, 0xE9E5D8], [-30, 6.14, 30, 6.3, 0xE9E5D8],
               [-13.2, 3.82, -11.6, 3.98, 0xEDEAE0], [-10.0, 3.82, -8.4, 3.98, 0xEDEAE0], [-6.8, 3.82, -5.2, 3.98, 0xEDEAE0], [-3.6, 3.82, -2.0, 3.98, 0xEDEAE0],
               [-0.4, 3.82, 1.2, 3.98, 0xEDEAE0], [2.8, 3.82, 4.4, 3.98, 0xEDEAE0], [6.0, 3.82, 7.6, 3.98, 0xEDEAE0], [9.2, 3.82, 10.8, 3.98, 0xEDEAE0],
               [12.4, 3.82, 14.0, 3.98, 0xEDEAE0],
               [-30, -1.5, -9, 1.5, 0xC9C5BA], [9, -1.5, 30, 1.5, 0xC9C5BA] ],
      // Pictures drawn by the page: [picture, x, y, z, width, height, turn]
      // The building's sign, along the top of its tall part, above the upper window
      // (the wall is 0.24 behind the building's front edge; the sign hangs just in front of it).
      signs: [ ["kantor", -1.45, 3.17, -1.8, 3.0, 0.5, 0] ],
      start: [1.5, 0.5],
      exits: [ { id: "pintu", at: [-2, -1.5], stand: [-2, -1.05], to: "gedung", label: "Masuk", height: 0.95 } ]
    },
    gedung: {
      id: "gedung", name: "Gedung", sky: 0xD5D9CE, ground: 0xB9C4AE, look: 3.6,
      // The corridor's own furniture stands along its walls, between the doors.
      hall: { id: "koridor", rect: [-17.5, -1, 12.5, 1], floor: 0xCFC7B3,
              things: [ ["bench", -7.5, -0.74, 180, 0, 1.4], ["pottedPlant", -2.5, -0.72, 0, 0, 1.3], ["bench", 2.5, -0.74, 180, 0, 1.4],
                        ["pottedPlant", 7.5, -0.72, 0, 0, 1.3], ["trashcan", 4.4, 0.74, 0, 0, 1.0], ["pottedPlant", -16.9, -0.6, 0, 0, 1.5],
                        ["lampSquareFloor", 12.0, -0.72, 0, 0, 1.4], ["rugRectangle", -2.5, 0, 0, 0, 1.1] ],
              // The lift, on the outer wall over the wing: a frame, two doors and a small light.
              shapes: [ [-15.62, -14.38, 0, 1.12, -0.97, -0.93, 0x59616E], [-15.52, -15.01, 0, 1.03, -0.94, -0.9, 0xAEB7BD], [-14.99, -14.48, 0, 1.03, -0.94, -0.9, 0xAEB7BD],
                        [-15.08, -14.92, 1.05, 1.1, -0.94, -0.9, 0xF2C14E] ] },
      rooms: [
        { id: "copywriting-seo", lab: "copywriting-seo/", rect: [-12.5, -6, -7.5, -1], floor: 0xCDB9CE,
          doors: [ { side: "s", at: -10, width: 1, to: "koridor" } ],
          // Lab Tiga Engine, the writers' room: three screens on the wall, one for each engine, and a long table with laptops.
          signs: [ ["layar", -1.5, 0.82, -2.44, 1.25, 0.72, 0, { title: "SEARCH", colour: "#2547C8" }], ["layar", 0, 0.82, -2.44, 1.25, 0.72, 0, { title: "ANSWER", colour: "#1B6B4A" }],
                   ["layar", 1.5, 0.82, -2.44, 1.25, 0.72, 0, { title: "GENERATIVE", colour: "#7B2D7A" }] ],
          things: [ ["rugRectangle", 0, 0.25, 0, 0, 1.2], ["desk", -0.46, -0.6, 0, 0, 1.25], ["desk", 0.46, -0.6, 0, 0, 1.25],
                    ["laptop", -0.55, -0.6, 180, TOP, "w0.3"], ["laptop", 0.5, -0.62, 180, TOP, "w0.3"], ["books", 0.0, -0.55, 20, TOP, 1.6],
                    ["chairDesk", -0.5, -1.25, 0, 0, 1.1], ["chairDesk", 0.45, -1.25, 0, 0, 1.1],
                    ["bookcaseOpen", -2.2, 0.6, 90, 0, 1.4], ["bookcaseOpen", -2.2, 1.2, 90, 0, 1.4], ["pottedPlant", 2.15, 2.0, 0, 0, 1.4], ["lampSquareFloor", 2.2, -2.1, 0, 0, 1.4] ],
          colleague: [-0.5, -1.25, 0, "sit", 0.1],
          stations: [ { id: "meja-tulis", lab: true, at: [0, -0.6], stand: [0, 0.1], label: "Meja tulis", height: 0.7 } ] },
        { id: "analitik-prepost", lab: "analitik-prepost/", rect: [-7.5, -6, -2.5, -1], floor: 0xB4CCBF,
          doors: [ { side: "s", at: -5, width: 1, to: "koridor" } ],
          // Lab Analitik & Pre-Post, the data room: two charts on the wall, before and after, and two desks with double screens.
          signs: [ ["grafik", -1.1, 0.85, -2.44, 1.4, 0.8, 0, { title: "SEBELUM", bars: [0.5, 0.35, 0.45, 0.3], colour: "#8FA3B5" }],
                   ["grafik", 0.6, 0.85, -2.44, 1.4, 0.8, 0, { title: "SESUDAH", bars: [0.55, 0.7, 0.8, 0.95], colour: "#1B6B4A" }] ],
          things: [ ["rugSquare", -0.25, -1.3, 0, 0, 1.5], ["desk", -1.3, 0.3, 0, 0, 1.25], ["computerScreen", -1.5, 0.22, 12, TOP, 1.2], ["computerScreen", -1.1, 0.22, -12, TOP, 1.2],
                    ["chairDesk", -1.3, 0.95, 180, 0, 1.1], ["desk", 1.2, 0.3, 0, 0, 1.25], ["computerScreen", 1.0, 0.22, 12, TOP, 1.2], ["computerScreen", 1.4, 0.22, -12, TOP, 1.2],
                    ["chairDesk", 1.2, 0.95, 180, 0, 1.1], ["bookcaseClosedWide", 1.9, -2.25, 0, 0, 1.2], ["pottedPlant", -2.15, -2.05, 0, 0, 1.4] ],
          colleague: [1.2, 0.95, 180, "sit", 0.1],
          stations: [ { id: "papan-data", lab: true, at: [-0.25, -2.38], stand: [-0.25, -1.7], label: "Papan data", height: 1.3, tap: [2.9, 0.5] } ] },
        { id: "pemasaran-digital", lab: "pemasaran-digital/", rect: [-2.5, -6, 2.5, -1], floor: 0xB9C2DE,
          doors: [ { side: "s", at: 0, width: 1, to: "koridor" } ],
          // Studio UMKM, a small photo studio: a backdrop and a camera on a tripod over a table of products; a content
          // calendar on the wall; and a table where the UMKM partner is met.
          signs: [ ["polos", -1.25, 0.7, -2.44, 1.5, 1.1, 0, { colour: "#E9D8C0" }], ["kertas", 1.25, 0.88, -2.44, 1.3, 0.8, 0, { title: "KALENDER KONTEN", kind: "kalender" }] ],
          shapes: [ [-1.275, -1.225, 0, 0.5, -0.575, -0.525, 0x2B3440], [-1.38, -1.12, 0, 0.03, -0.68, -0.42, 0x2B3440],
                    [-1.37, -1.13, 0.5, 0.66, -0.63, -0.47, 0x2B3440], [-1.3, -1.2, 0.53, 0.63, -0.75, -0.63, 0x8FA3B5] ],
          things: [ ["rugRound", -1.25, -1.5, 0, 0, 1.9], ["tableRound", -1.25, -1.55, 0, 0, "w0.7"], ["food/cupcake", -1.38, -1.5, 0, 0.32, "h0.12"],
                    ["food/donut-sprinkles", -1.12, -1.6, 0, 0.32, "w0.14"], ["food/cup-coffee", -1.2, -1.38, 30, 0.32, "h0.11"],
                    ["lampSquareFloor", -2.2, -0.9, 0, 0, 1.5], ["lampSquareFloor", -0.3, -0.9, 0, 0, 1.5],
                    ["tableRound", 1.35, 0.4, 0, 0, "w0.75"], ["laptop", 1.35, 0.35, 200, 0.35, "w0.3"], ["chairCushion", 1.35, -0.3, 0, 0, "h0.62"], ["chairCushion", 2.05, 0.4, -90, 0, "h0.62"],
                    ["cardboardBoxClosed", 2.05, -1.9, 10, 0, 1.3], ["food/bag", 1.7, -2.0, -15, 0, "h0.34"], ["pottedPlant", -2.15, 2.0, 0, 0, 1.4] ],
          colleague: [1.35, -0.3, 0, "sit", 0.1],
          stations: [ { id: "meja-mitra", lab: true, at: [1.35, 0.4], stand: [0.55, 0.4], label: "Meja mitra", height: 0.6 } ] },
        { id: "perancangan-web", lab: "perancangan-web/", rect: [2.5, -6, 7.5, -1], floor: 0xAFC9CE,
          doors: [ { side: "s", at: 5, width: 1, to: "koridor" } ],
          // Ruang Rancang, the design studio: wireframes and a board of notes on the wall, and one big table to work at.
          signs: [ ["kertas", -1.45, 0.88, -2.44, 1.0, 0.75, 0, { title: "BERANDA", kind: "wireframe" }], ["kertas", -0.3, 0.88, -2.44, 1.0, 0.75, 0, { title: "PRODUK", kind: "wireframe2" }],
                   ["kertas", 1.2, 0.88, -2.44, 1.3, 0.8, 0, { title: "CATATAN", kind: "tempel" }] ],
          things: [ ["rugRounded", 0, 0.1, 0, 0, 1.5], ["tableCross", 0, 0.1, 0, 0, "w1.4"], ["laptop", -0.3, 0.05, 20, 0.58, "w0.3"], ["books", 0.35, 0.2, -15, 0.58, 1.6],
                    ["chairCushion", 0, -0.7, 0, 0, "h0.62"], ["chairCushion", -1.05, 0.1, 90, 0, "h0.62"], ["chairCushion", 1.05, 0.1, -90, 0, "h0.62"],
                    ["cabinetTelevision", -2.2, 1.5, 90, 0, 1.3], ["televisionModern", -2.22, 1.5, 90, 0.4, 1.4], ["bookcaseOpenLow", 2.2, -1.2, -90, 0, 1.4], ["pottedPlant", 2.15, 2.0, 0, 0, 1.4] ],
          colleague: [-1.05, 0.1, 90, "sit", 0.1],
          stations: [ { id: "meja-rancang", lab: true, at: [0, 0.1], stand: [0, 0.9], label: "Meja rancang", height: 0.75 } ] },
        { id: "perancangan-web-lanjutan", lab: "perancangan-web-lanjutan/", rect: [7.5, -6, 12.5, -1], floor: 0xA9BEC4,
          doors: [ { side: "s", at: 10, width: 1, to: "koridor" } ],
          // Studio Kode, the coding room: two rows of desks with screens and keyboards, and a test bench under a narrow
          // screen and a wide one (the 360 and 1280 pixels the lab tests a page at).
          signs: [ ["layar", 1.0, 0.85, -2.44, 0.42, 0.78, 0, { title: "360", colour: "#0A4652" }], ["layar", 1.85, 0.85, -2.44, 1.1, 0.7, 0, { title: "1280", colour: "#0A4652" }] ],
          things: [ ["rugSquare", 0.9, 0.3, 0, 0, 1.4],
                    ["desk", -1.5, -1.35, 0, 0, 1.25], ["desk", -0.58, -1.35, 0, 0, 1.25], ["computerScreen", -1.5, -1.43, 0, TOP, 1.2], ["computerScreen", -0.58, -1.43, 0, TOP, 1.2],
                    ["computerKeyboard", -1.5, -1.2, 0, TOP, "w0.35"], ["computerKeyboard", -0.58, -1.2, 0, TOP, "w0.35"], ["chairDesk", -1.5, -0.7, 180, 0, 1.1], ["chairDesk", -0.58, -0.7, 180, 0, 1.1],
                    ["desk", -1.5, 0.55, 0, 0, 1.25], ["desk", -0.58, 0.55, 0, 0, 1.25], ["computerScreen", -1.5, 0.47, 0, TOP, 1.2], ["computerScreen", -0.58, 0.47, 0, TOP, 1.2],
                    ["computerKeyboard", -1.5, 0.7, 0, TOP, "w0.35"], ["computerKeyboard", -0.58, 0.7, 0, TOP, "w0.35"], ["chairDesk", -1.5, 1.2, 180, 0, 1.1],
                    ["desk", 1.45, -1.9, 0, 0, 1.25], ["laptop", 1.45, -1.85, 180, TOP, "w0.3"], ["trashcan", 2.2, 0.4, 0, 0, 1.0], ["pottedPlant", 2.15, 2.0, 0, 0, 1.4] ],
          colleague: [-1.5, -0.7, 180, "sit", 0.1],
          stations: [ { id: "meja-kode", lab: true, at: [-0.58, 0.55], stand: [-0.58, 1.25], label: "Meja kode", height: 0.85 } ] },
        /* The wing of Agensi Pemasaran: in this map only its hall. On the outer
           west wall is the wing's door, with the sign of the game's client, Kopi
           Senja, above it; that door is the thing to tap. Along the north wall a
           coffee counter with stools; a bread stand; two chairs by a low table.
           The hall's own door (north, x = 1.5) opens onto the corridor.

           Agensi Pemasaran is not in DAFTAR LAB yet, so the words of its card are
           written here, in `card`, taken from the game's own page. When it joins
           the menu, the menu's entry is used and `card` must go (a test says so). */
        { id: "sayap", lab: "agensi-pemasaran/", wing: true, name: "Agensi Pemasaran", colour: 0x5C3519, rect: [-17.5, 1, -12.5, 6], floor: 0xCDBE9C,
          doors: [ { side: "n", at: -13.5, width: 1, to: "koridor" } ],
          card: { nm: "Agensi Pemasaran", mk: "Pemasaran Digital", kelas: "",
                  desc: "Simulasi kelas: timmu menjadi agensi pemasaran digital untuk Kopi Senja selama 8 minggu. Semua tim berebut pasar yang sama.",
                  meta: "8 minggu \u00b7 lima keputusan tiap minggu \u00b7 dimainkan per tim" },
          things: [ ["kitchenBar", -1.85, -2.22, 0, 0, 1.4], ["kitchenBar", -1.25, -2.22, 0, 0, 1.4], ["kitchenBar", -0.65, -2.22, 0, 0, 1.4],
                    ["kitchenCoffeeMachine", -1.85, -2.22, 0, 0.59], ["food/cup-coffee", -1.3, -2.15, 30, 0.59, "h0.11"],
                    ["food/plate", -0.65, -2.2, 0, 0.59, "w0.26"], ["food/croissant", -0.65, -2.2, 30, 0.61, "w0.2"],
                    ["stoolBar", -1.55, -1.7, 0, 0, 1.2], ["stoolBar", -0.95, -1.7, 0, 0, 1.2],
                    ["rugDoormat", -1.9, 0, 90, 0, 1.7], ["display-bread", -2.1, 1.75, 90, 0, 1.0],
                    ["rugRound", 1.3, 1.3, 0, 0, 1.6], ["tableCoffee", 1.15, 1.3, 90], ["food/cup-coffee", 1.15, 1.2, 40, 0.23, "h0.11"],
                    ["loungeChair", 1.95, 0.9, -90, 0, 1.1], ["loungeChair", 1.95, 1.7, -90, 0, 1.1], ["pottedPlant", 2.15, 2.25, 0, 0, 1.3] ],
          // The wing's door on the west wall: a frame, the door itself, its window and its knob.
          shapes: [ [-2.455, -2.425, 0, 1.1, -0.5, 0.5, 0xF2C14E], [-2.44, -2.4, 0, 1.03, -0.42, 0.42, 0x5C3519],
                    [-2.4, -2.392, 0.6, 0.9, -0.22, 0.22, 0xFBF3DE], [-2.4, -2.37, 0.47, 0.54, 0.27, 0.34, 0xF2C14E] ],
          signs: [ ["kopi", -2.42, 1.42, 0, 1.9, 0.56, 90] ],
          // The tap takes the whole door and the sign; the marker floats in front of the door, below the sign.
          colleague: [1.95, 0.9, -90, "sit", 0.1],
          stations: [ { id: "pintu-sayap", lab: true, at: [-2.36, 0], stand: [-1.75, 0], label: "Pintu Agensi", height: 1.5, pin: 0.74, tap: [0.6, 1.2] } ] },
        // The front office: both rooms open onto reception, not onto the corridor.
        /* Laci Kas Kecil: the cashier's window. The till in the middle, with the
           place to stand behind it (north) and a rail for the queue in front of it
           (south); behind the cashier a cabinet and drawers for the cash; a desk
           for the receipts on the west wall. Its door (east, z = −0.5) opens onto
           reception. */
        { id: "kas-kecil", lab: "kas-kecil/", rect: [-12.5, 1, -7.5, 6], floor: 0xDCCBA6,
          doors: [ { side: "e", at: 3, width: 1, to: "resepsionis" } ],
          things: [ ["rugRectangle", -0.25, 0.8, 0, 0, 1.0], ["cash-register", -0.3, -0.4, 0, 0, 1.0],
                    ["bookcaseClosedWide", -1.5, -2.3, 0, 0, 1.2], ["sideTableDrawers", -0.35, -2.3, 0, 0, 1.4], ["books", -0.35, -2.3, 10, 0.53, 1.8],
                    ["market/fence", -0.75, 1.55, 0, 0, 1.5], ["market/fence", 0.12, 1.55, 0, 0, 1.5],
                    ["desk", -2.15, 0.7, 90, 0, 1.25], ["laptop", -2.15, 0.5, 90, TOP, "w0.3"], ["books", -2.15, 0.98, 80, TOP, 1.6],
                    ["chairDesk", -1.55, 0.7, -90, 0, 1.1],
                    ["cardboardBoxClosed", 2.1, 1.3, 15, 0, 1.3], ["cardboardBoxClosed", 2.15, 0.85, -10, 0, 1.0], ["pottedPlant", 2.15, 2.15, 0, 0, 1.4],
                    ["trashcan", -2.2, -0.75, 0, 0, 1.0], ["lampSquareFloor", -2.25, -2.2, 0, 0, 1.4] ],
          boards: [ { picture: "kas", x: 1.05, z: -2.32, w: 1.5, h: 0.5, base: 0.85 } ],
          colleague: [-1.55, 0.7, -90, "sit", 0.1],
          stations: [ { id: "laci-kas", lab: true, at: [-0.3, -0.4], stand: [-0.3, -1.25], label: "Laci kas", height: 0.75 } ] },
        /* Reception, 10 wide. West of the opening onto the corridor: the desk, the
           receptionist behind it and the guest book on it. East of the opening, along
           the same low wall: the two boards. A sofa in the south-east corner. The
           doors to Laci Kas Kecil (west) and Meja Sekretaris (east) are at z = −0.5. */
        { id: "resepsionis", lab: null, name: "Resepsionis", rect: [-7.5, 1, 2.5, 6], floor: 0xD8D2C0,
          doors: [ { side: "n", at: -2.5, width: 3, to: "koridor" } ],
          things: [ ["rugRectangle", -2.75, -0.35, 0, 0, 1.25], ["desk", -3.2, -1.3, 0, 0, 1.25], ["desk", -2.28, -1.3, 0, 0, 1.25],
                    ["computerScreen", -3.2, -1.38, 0, TOP, 1.2], ["books", -1.98, -1.25, 15, TOP, 2.2],
                    ["pottedPlant", -4.55, -2.1, 0, 0, 1.5], ["lampRoundFloor", -1.85, -2.15, 0, 0, 1.2],
                    ["benchCushion", -4.62, 1.1, 90, 0, 1.4], ["benchCushion", -4.62, 1.66, 90, 0, 1.4],
                    ["loungeSofa", 4.3, 1.3, -90, 0, 1.3], ["tableCoffee", 3.4, 1.3, 90], ["pottedPlant", 4.5, 2.2, 0, 0, 1.3] ],
          people: [ ["character-female-c", -3.45, -1.9, 0, "idle", 0, "sinta"], ["people/character-male-d", 1.0, -1.75, 10, "idle", 0, "hadi"] ],
          boards: [ { picture: "tugas", x: 2.5, z: -2.3, w: 1.3, h: 0.85, base: 0.5 }, { picture: "kemajuan", x: 4.0, z: -2.3, w: 1.3, h: 0.85, base: 0.5 } ],
          stations: [ { id: "buku-tamu", at: [-1.98, -1.3], stand: [-1.98, -0.65], label: "Buku tamu", height: 0.62 },
                      { id: "papan-tugas", at: [2.5, -2.3], stand: [2.5, -1.5], label: "Papan tugas", height: 1.42, tap: [1.4, 0.4] },
                      { id: "papan-kemajuan", at: [4.0, -2.3], stand: [4.0, -1.5], label: "Papan kemajuan", height: 1.42, tap: [1.4, 0.4] } ] },
        { id: "kesekretariatan", lab: "kesekretariatan/", rect: [2.5, 1, 7.5, 6], floor: 0xE0CDA4,
          doors: [ { side: "w", at: 3, width: 1, to: "resepsionis" } ],
          // Meja Sekretaris, the secretary's office: the desk, filing cabinets, a calendar and a map of a business trip,
          // a copier (made of boxes), and two chairs for visitors.
          things: [ ["rugRectangle", 0.3, 0.55, 0, 0, 1.1], ["desk", 0.3, 0.2, 0, 0, 1.25], ["laptop", 0.15, 0.2, 180, TOP, "w0.3"], ["books", 0.6, 0.15, 15, TOP, 1.7],
                    ["chairDesk", 0.3, -0.45, 0, 0, 1.1], ["bookcaseClosedWide", -1.3, -2.3, 0, 0, 1.2], ["bookcaseClosedWide", -0.3, -2.3, 0, 0, 1.2],
                    ["chairCushion", -0.9, 1.6, 150, 0, "h0.62"], ["chairCushion", -0.2, 1.75, 180, 0, "h0.62"], ["pottedPlant", 2.15, 2.15, 0, 0, 1.4], ["lampRoundFloor", 2.2, -0.6, 0, 0, 1.2] ],
          boards: [ { picture: "kertas", opts: { title: "KALENDER", kind: "kalender" }, x: 0.95, z: -2.32, w: 0.95, h: 0.7, base: 0.6 },
                    { picture: "kertas", opts: { title: "PETA DINAS", kind: "peta" }, x: 2.0, z: -2.32, w: 0.9, h: 0.7, base: 0.6 } ],
          shapes: [ [1.6, 2.2, 0, 0.55, 0.75, 1.25, 0xE4E6DE], [1.58, 2.22, 0.55, 0.6, 0.73, 1.27, 0x59616E], [1.5, 1.62, 0.3, 0.33, 0.85, 1.15, 0xFBFBF7] ],
          colleague: [-0.9, 1.6, 150, "sit", 0.1],
          stations: [ { id: "meja-sekretaris", lab: true, at: [0.3, 0.2], stand: [0.3, 0.9], label: "Meja sekretaris", height: 0.7 } ] },
        { id: "kewirausahaan", lab: "kewirausahaan/", rect: [7.5, 1, 12.5, 6], floor: 0xD9BDB2,
          doors: [ { side: "n", at: 8.5, width: 1, to: "koridor" } ],
          // Ruang Usaha, the start-up corner: a Business Model Canvas on a board, a round table to plan at, boxes of stock.
          things: [ ["rugRound", 0.2, 0.4, 0, 0, 2.0], ["tableRound", 0.2, 0.4, 0, 0, "w0.9"], ["laptop", 0.1, 0.35, 30, 0.42, "w0.3"], ["food/cup-coffee", 0.45, 0.5, 0, 0.42, "h0.11"],
                    ["chairCushion", 0.2, -0.45, 0, 0, "h0.56"], ["chairCushion", -0.65, 0.4, 90, 0, "h0.56"], ["chairCushion", 1.05, 0.4, -90, 0, "h0.56"],
                    ["bookcaseOpen", 2.2, -0.9, -90, 0, 1.4], ["cardboardBoxClosed", 1.9, 1.8, 10, 0, 1.4], ["cardboardBoxClosed", 2.15, 1.3, -15, 0, 1.2],
                    ["cardboardBoxClosed", 1.95, 1.75, 30, 0.39, 1.0], ["cardboardBoxClosed", 1.4, 2.1, 0, 0, 1.1], ["pottedPlant", -2.15, 2.15, 0, 0, 1.4] ],
          boards: [ { picture: "kertas", opts: { title: "BUSINESS MODEL CANVAS", kind: "bmc" }, x: 0.9, z: -2.32, w: 1.9, h: 0.95, base: 0.42 } ],
          colleague: [1.05, 0.4, -90, "sit", 0.1],
          stations: [ { id: "meja-usaha", lab: true, at: [0.2, 0.4], stand: [0.2, 1.2], label: "Meja usaha", height: 0.65 } ] }
      ],
      outside: [], flats: [], signs: [],
      start: [-2.5, 5.55],
      exits: [ { id: "pintu", at: [-2.5, 6], stand: [-2.5, 5.55], to: "jalan", label: "Ke jalan", height: 0.3 },
               { id: "lift", at: [-15, -1], stand: [-15, -0.35], to: "lantai2", label: "Ke lantai 2", height: 1.1 } ]
    },
    /* Lantai 2, over the lift: the games that came after the building was drawn
       (23 Dec 2026). Built from the furniture the ground floor already uses, so
       that a phone downloads nothing more for it.

          −13     −10       −5        0        5       10
                   ┌────────┬────────┬────────┬────────┐  −6
           lift    │Agensi  │Studio  │Revisi  │Website │
         ┌── ══ ───┤Kata    │Lintas  │Wix     │Claude  │
         │        koridor                              │  −1 to 1
         └─────────┬────────┬────────┬────────┬────────┤
                   │Denah   │Ruang   │Misi    │Detektif│
                   │        │Mesin   │        │Deploy  │
                   └────────┴────────┴────────┴────────┘   6 */
    lantai2: {
      id: "lantai2", name: "Lantai 2", sky: 0xD5DDE2, ground: 0xAEBBC2, look: 3.6,
      hall: { id: "koridor2", rect: [-13, -1, 10, 1], floor: 0xC9CDC4,
              things: [ ["bench", -5, -0.74, 180, 0, 1.4], ["pottedPlant", 0, -0.72, 0, 0, 1.3], ["bench", 5, -0.74, 180, 0, 1.4], ["pottedPlant", -12.5, 0.55, 0, 0, 1.4],
                        ["trashcan", 0.1, 0.74, 0, 0, 1.0], ["rugRectangle", -2.5, 0, 0, 0, 1.1], ["lampSquareFloor", 9.5, 0.72, 0, 0, 1.4] ],
              shapes: [ [-12.12, -10.88, 0, 1.12, -0.97, -0.93, 0x59616E], [-12.02, -11.51, 0, 1.03, -0.94, -0.9, 0xAEB7BD], [-11.49, -10.98, 0, 1.03, -0.94, -0.9, 0xAEB7BD],
                        [-11.58, -11.42, 1.05, 1.1, -0.94, -0.9, 0xF2C14E] ] },
      rooms: [
        // Agensi Kata, where clients are pitched to: a long table, a wall with the brief and the ranking.
        { id: "agensi-kata", lab: "agensi-kata/", rect: [-10, -6, -5, -1], floor: 0xD3C0D4,
          doors: [ { side: "s", at: -7.5, width: 1, to: "koridor2" } ],
          signs: [ ["kertas", -1.3, 0.88, -2.44, 1.3, 0.8, 0, { title: "BRIEF KLIEN", kind: "tempel" }], ["grafik", 0.5, 0.85, -2.44, 1.4, 0.8, 0, { title: "PERINGKAT", bars: [0.95, 0.7, 0.55, 0.4], colour: "#7B2D7A" }] ],
          things: [ ["rugRectangle", 0, 0.1, 0, 0, 1.2], ["tableCross", 0, 0.1, 0, 0, "w1.4"], ["laptop", -0.3, 0.05, 20, 0.58, "w0.3"], ["laptop", 0.35, 0.15, 200, 0.58, "w0.3"],
                    ["chairCushion", -0.35, -0.7, 0, 0, "h0.62"], ["chairCushion", 0.35, -0.7, 0, 0, "h0.62"], ["chairCushion", -1.05, 0.1, 90, 0, "h0.62"], ["chairCushion", 1.05, 0.1, -90, 0, "h0.62"],
                    ["bookcaseOpen", 2.2, -1.2, -90, 0, 1.4], ["bookcaseOpen", -2.2, 1.0, 90, 0, 1.4], ["pottedPlant", 2.15, 2.0, 0, 0, 1.4] ],
          colleague: [-1.05, 0.1, 90, "sit", 0.1],
          stations: [ { id: "meja-klien", lab: true, at: [0, 0.1], stand: [0, 0.9], label: "Meja klien", height: 0.75 } ] },
        // Studio Lintas: one story on three screens.
        { id: "lintas-platform", lab: "lintas-platform/", rect: [-5, -6, 0, -1], floor: 0xC6BEDB,
          doors: [ { side: "s", at: -2.5, width: 1, to: "koridor2" } ],
          signs: [ ["layar", -1.5, 0.82, -2.44, 1.25, 0.72, 0, { title: "ARTIKEL", colour: "#1B6B4A" }], ["layar", 0, 0.82, -2.44, 1.25, 0.72, 0, { title: "THREADS", colour: "#17202B" }],
                   ["layar", 1.5, 0.82, -2.44, 1.25, 0.72, 0, { title: "AFILIASI", colour: "#B4700E" }] ],
          things: [ ["rugRound", 0, 0.3, 0, 0, 2.0], ["tableRound", 0, 0.3, 0, 0, "w0.9"], ["laptop", -0.1, 0.25, 30, 0.42, "w0.3"], ["food/cup-coffee", 0.25, 0.4, 0, 0.42, "h0.11"],
                    ["chairCushion", 0, -0.55, 0, 0, "h0.56"], ["chairCushion", -0.85, 0.3, 90, 0, "h0.56"], ["chairCushion", 0.85, 0.3, -90, 0, "h0.56"],
                    ["bookcaseOpenLow", -2.2, -0.9, 90, 0, 1.4], ["pottedPlant", 2.15, 2.0, 0, 0, 1.4], ["lampSquareFloor", 2.2, -1.4, 0, 0, 1.4] ],
          colleague: [0.85, 0.3, -90, "sit", 0.1],
          stations: [ { id: "meja-tim", lab: true, at: [0, 0.3], stand: [0, 1.15], label: "Meja tim", height: 0.65 } ] },
        // Revisi Mockup ke Wix: the first sketch and the better one side by side.
        { id: "revisi-wix", lab: "revisi-wix/", rect: [0, -6, 5, -1], floor: 0xB7D0CB,
          doors: [ { side: "s", at: 2.5, width: 1, to: "koridor2" } ],
          signs: [ ["kertas", -1.2, 0.88, -2.44, 1.1, 0.8, 0, { title: "MOCKUP 1", kind: "wireframe" }], ["kertas", 0.2, 0.88, -2.44, 1.1, 0.8, 0, { title: "MOCKUP 2", kind: "wireframe2" }],
                   ["kertas", 1.6, 0.88, -2.44, 1.1, 0.8, 0, { title: "6 PRINSIP", kind: "tempel" }] ],
          things: [ ["rugSquare", -0.25, -1.3, 0, 0, 1.5], ["desk", -1.3, 0.3, 0, 0, 1.25], ["computerScreen", -1.3, 0.22, 0, TOP, 1.2], ["computerKeyboard", -1.3, 0.45, 0, TOP, "w0.35"],
                    ["chairDesk", -1.3, 0.95, 180, 0, 1.1], ["desk", 1.2, 0.3, 0, 0, 1.25], ["computerScreen", 1.2, 0.22, 0, TOP, 1.2], ["computerKeyboard", 1.2, 0.45, 0, TOP, "w0.35"],
                    ["chairDesk", 1.2, 0.95, 180, 0, 1.1], ["pottedPlant", -2.15, -2.05, 0, 0, 1.4], ["bookcaseOpenLow", 2.2, -1.2, -90, 0, 1.4] ],
          colleague: [1.2, 0.95, 180, "sit", 0.1],
          stations: [ { id: "papan-mockup", lab: true, at: [0.2, -2.38], stand: [0.2, -1.7], label: "Papan mockup", height: 1.3, tap: [2.6, 0.5] } ] },
        // Website bareng Claude: rows of desks and the prompt on the wall.
        { id: "website-claude", lab: "website-claude/", rect: [5, -6, 10, -1], floor: 0xD9C6B4,
          doors: [ { side: "s", at: 7.5, width: 1, to: "koridor2" } ],
          signs: [ ["layar", -0.9, 0.85, -2.44, 1.5, 0.78, 0, { title: "PROMPT", colour: "#8C3A2B" }], ["layar", 0.95, 0.85, -2.44, 1.5, 0.78, 0, { title: "HASIL", colour: "#0F6070" }] ],
          things: [ ["rugSquare", 0.9, 0.3, 0, 0, 1.4], ["desk", -1.5, -1.35, 0, 0, 1.25], ["desk", -0.58, -1.35, 0, 0, 1.25], ["laptop", -1.5, -1.3, 0, TOP, "w0.3"], ["laptop", -0.58, -1.3, 0, TOP, "w0.3"],
                    ["chairDesk", -1.5, -0.7, 180, 0, 1.1], ["chairDesk", -0.58, -0.7, 180, 0, 1.1], ["desk", -1.5, 0.55, 0, 0, 1.25], ["desk", -0.58, 0.55, 0, 0, 1.25],
                    ["laptop", -1.5, 0.6, 0, TOP, "w0.3"], ["laptop", -0.58, 0.6, 0, TOP, "w0.3"], ["chairDesk", -1.5, 1.2, 180, 0, 1.1], ["loungeChair", 1.9, -0.6, -90, 0, 1.1], ["pottedPlant", 2.15, 2.0, 0, 0, 1.4] ],
          colleague: [-1.5, -0.7, 180, "sit", 0.1],
          stations: [ { id: "meja-prompt", lab: true, at: [-0.58, 0.55], stand: [-0.58, 1.25], label: "Meja prompt", height: 0.85 } ] },
        // Lab Denah Berskala: a drawing table, and the plan on a board.
        { id: "denah-berskala", lab: "denah-berskala/", rect: [-10, 1, -5, 6], floor: 0xDDD2B0,
          doors: [ { side: "n", at: -9, width: 1, to: "koridor2" } ],
          things: [ ["rugRounded", 0.2, 0.4, 0, 0, 1.4], ["tableCross", 0.2, 0.4, 0, 0, "w1.4"], ["books", 0.55, 0.5, -15, 0.58, 1.6], ["laptop", -0.1, 0.35, 20, 0.58, "w0.3"],
                    ["chairCushion", 0.2, -0.4, 0, 0, "h0.62"], ["chairCushion", 1.25, 0.4, -90, 0, "h0.62"], ["bookcaseClosedWide", 2.25, -0.9, -90, 0, 1.2],
                    ["cardboardBoxClosed", 2.1, 1.9, 10, 0, 1.3], ["pottedPlant", -2.15, 2.15, 0, 0, 1.4] ],
          boards: [ { picture: "kertas", opts: { title: "DENAH 1 : 50", kind: "peta" }, x: 0.9, z: -2.32, w: 1.7, h: 0.95, base: 0.42 } ],
          colleague: [1.25, 0.4, -90, "sit", 0.1],
          stations: [ { id: "meja-gambar", lab: true, at: [0.2, 0.4], stand: [0.2, 1.2], label: "Meja gambar", height: 0.75 } ] },
        // Ruang Mesin: two copiers (made of boxes) and the costs on a board.
        { id: "mesin-kantor", lab: "mesin-kantor/", rect: [-5, 1, 0, 6], floor: 0xD4C9BD,
          doors: [ { side: "n", at: -4, width: 1, to: "koridor2" } ],
          things: [ ["rugRectangle", 0.5, 0.95, 0, 0, 1.1], ["desk", -1.9, 0.9, 90, 0, 1.25], ["laptop", -1.9, 0.75, 90, TOP, "w0.3"], ["chairDesk", -1.3, 0.9, -90, 0, 1.1],
                    ["cardboardBoxClosed", 2.1, 1.5, 15, 0, 1.3], ["cardboardBoxClosed", 2.1, 1.95, -10, 0, 1.0], ["trashcan", 2.2, 0.6, 0, 0, 1.0], ["pottedPlant", -2.15, 2.15, 0, 0, 1.4] ],
          boards: [ { picture: "grafik", opts: { title: "BIAYA PER LEMBAR", bars: [0.9, 0.65, 0.5, 0.75], colour: "#8C5709" }, x: 1.2, z: -2.32, w: 1.5, h: 0.85, base: 0.5 } ],
          shapes: [ [0.0, 0.7, 0, 0.6, -0.45, 0.1, 0xE4E6DE], [-0.02, 0.72, 0.6, 0.66, -0.47, 0.12, 0x59616E], [-0.12, 0.02, 0.33, 0.36, -0.35, 0.0, 0xFBFBF7],
                    [1.1, 1.8, 0, 0.8, -0.45, 0.1, 0xCED6DA], [1.08, 1.82, 0.8, 0.86, -0.47, 0.12, 0x2B3440] ],
          colleague: [-1.3, 0.9, -90, "sit", 0.1],
          stations: [ { id: "mesin-fotokopi", lab: true, at: [0.35, -0.18], stand: [0.35, 0.6], label: "Mesin fotokopi", height: 0.7 } ] },
        // Misi Terindeks: the way to Google, and a desk for the student's own file.
        { id: "misi-terindeks", lab: "misi-terindeks/", rect: [0, 1, 5, 6], floor: 0xB9CBD6,
          doors: [ { side: "n", at: 1, width: 1, to: "koridor2" } ],
          things: [ ["rugSquare", 0.3, 0.9, 0, 0, 1.4], ["desk", -0.15, 0.3, 0, 0, 1.25], ["desk", 0.77, 0.3, 0, 0, 1.25], ["computerScreen", -0.15, 0.22, 0, TOP, 1.2], ["computerScreen", 0.77, 0.22, 0, TOP, 1.2],
                    ["computerKeyboard", -0.15, 0.45, 0, TOP, "w0.35"], ["computerKeyboard", 0.77, 0.45, 0, TOP, "w0.35"], ["chairDesk", 0.77, 0.95, 180, 0, 1.1],
                    ["bookcaseOpen", 2.2, 0.6, -90, 0, 1.4], ["pottedPlant", 2.15, 2.15, 0, 0, 1.4], ["lampRoundFloor", -2.2, 1.9, 0, 0, 1.2] ],
          boards: [ { picture: "layar", opts: { title: "site:", colour: "#0F6070" }, x: 0.6, z: -2.32, w: 1.2, h: 0.8, base: 0.5 },
                    { picture: "grafik", opts: { title: "TERINDEKS", bars: [0.15, 0.35, 0.6, 0.9], colour: "#1B6B4A" }, x: 1.85, z: -2.32, w: 1.0, h: 0.8, base: 0.5 } ],
          colleague: [0.77, 0.95, 180, "sit", 0.1],
          stations: [ { id: "meja-indeks", lab: true, at: [-0.15, 0.3], stand: [-0.15, 1.0], label: "Meja indeks", height: 0.85 } ] },
        // Detektif Deploy: the case board, and an armchair to think in.
        { id: "detektif-deploy", lab: "detektif-deploy/", rect: [5, 1, 10, 6], floor: 0xBFC3CF,
          doors: [ { side: "n", at: 6, width: 1, to: "koridor2" } ],
          things: [ ["rugRound", 0.4, 0.9, 0, 0, 1.8], ["tableCoffee", 0.4, 0.9, 0], ["laptop", 0.3, 0.85, 200, 0.23, "w0.3"], ["loungeChair", 1.75, 0.9, -90, 0, 1.1], ["chairCushion", 0.4, 1.75, 180, 0, "h0.56"],
                    ["bookcaseClosedWide", -2.25, 0.8, 90, 0, 1.2], ["lampRoundFloor", 2.2, -0.3, 0, 0, 1.2], ["pottedPlant", 2.15, 2.15, 0, 0, 1.4], ["cardboardBoxClosed", -2.05, 2.1, 10, 0, 1.2] ],
          boards: [ { picture: "kertas", opts: { title: "PAPAN KASUS", kind: "tempel" }, x: 0.9, z: -2.32, w: 1.9, h: 0.95, base: 0.42 } ],
          colleague: [1.75, 0.9, -90, "sit", 0.1],
          stations: [ { id: "papan-kasus", lab: true, at: [0.9, -2.32], stand: [0.9, -1.5], label: "Papan kasus", height: 1.4, tap: [2.0, 0.4] } ] }
      ],
      outside: [], flats: [], signs: [],
      start: [-11.5, -0.35],
      exits: [ { id: "lift", at: [-11.5, -1], stand: [-11.5, -0.35], to: "gedung", label: "Ke lantai 1", height: 1.1 } ]
    }
  };

  function scene(id) { return SCENES[id]; }
  // Every place one can be in: the hall first, then the rooms.
  function zones(sceneId) { var s = SCENES[sceneId]; return [s.hall].concat(s.rooms); }
  function inside(rect, x, z, margin) {
    margin = margin || 0;
    return x >= rect[0] + margin && x <= rect[2] - margin && z >= rect[1] + margin && z <= rect[3] - margin;
  }
  // The room with this id, in whichever scene it is (with .scene added).
  function room(id) {
    var found = null;
    Object.keys(SCENES).forEach(function (s) {
      zones(s).forEach(function (r) { if (r.id === id) { found = r; found.scene = s; } });
    });
    return found;
  }
  // The id of the room or hall a point is in, or null when it is in none.
  function zoneOf(sceneId, x, z) {
    var all = zones(sceneId);
    for (var i = all.length - 1; i >= 0; i--) if (inside(all[i].rect, x, z)) return all[i].id;
    return null;
  }
  /* The openings of a scene, each as a small box on its wall line:
       { room, to, x, z, alongX, half }  alongX: the wall runs west–east
     and beyond: the point just outside the room, 0.3 past the opening. */
  function openings(sceneId) {
    var out = [];
    SCENES[sceneId].rooms.forEach(function (r) {
      (r.doors || []).forEach(function (d) {
        var alongX = d.side === "n" || d.side === "s";
        var x = alongX ? d.at : (d.side === "w" ? r.rect[0] : r.rect[2]);
        var z = alongX ? (d.side === "n" ? r.rect[1] : r.rect[3]) : d.at;
        var out1 = { n: [0, -0.3], s: [0, 0.3], w: [-0.3, 0], e: [0.3, 0] }[d.side];
        out.push({ room: r.id, to: d.to, side: d.side, x: x, z: z, alongX: alongX, half: d.width / 2, beyond: [x + out1[0], z + out1[1]] });
      });
    });
    return out;
  }

  /* ---- Walls ---------------------------------------------------------------
     Worked out from the rooms, so that a wall can never disagree with them:
       { x0, z0, x1, z1, high }   a straight piece, west to east or north to south
     Only an outer wall on the north or west side is full height; every other
     wall is low, or it would hide the room behind it from the camera. The
     south side of the building, toward the camera, has no wall at all. Doors
     are gaps. A room with walls: false (the kiosk on the street) has none. */
  function walls(sceneId) {
    var s = SCENES[sceneId], gaps = openings(sceneId), pieces = [];
    function nothing(x, z) { return zoneOf(sceneId, x, z) === null; }
    // One side of a rectangle, cut into pieces of 1: kind(x, z) says what the piece is ("high", "low" or null).
    function side(alongX, at, from, to, kind) {
      for (var a = from; a < to - 1e-9; a += 1) {
        var b = Math.min(a + 1, to), mid = (a + b) / 2, k = alongX ? kind(mid, at) : kind(at, mid);
        if (!k) continue;
        // Take the doors out of this piece.
        var parts = [[a, b]];
        gaps.forEach(function (g) {
          if (g.alongX !== alongX || Math.abs((alongX ? g.z : g.x) - at) > 1e-9) return;
          var c = alongX ? g.x : g.z, next = [];
          parts.forEach(function (q) {
            if (c + g.half <= q[0] || c - g.half >= q[1]) { next.push(q); return; }
            if (q[0] < c - g.half) next.push([q[0], c - g.half]);
            if (q[1] > c + g.half) next.push([c + g.half, q[1]]);
          });
          parts = next;
        });
        parts.forEach(function (q) {
          pieces.push(alongX ? { x0: q[0], z0: at, x1: q[1], z1: at, high: k === "high" } : { x0: at, z0: q[0], x1: at, z1: q[1], high: k === "high" });
        });
      }
    }
    zones(sceneId).forEach(function (r) {
      if (r.walls === false) return;
      var x0 = r.rect[0], z0 = r.rect[1], x1 = r.rect[2], z1 = r.rect[3], hall = r === s.hall;
      // North: full height when it is an outer wall. A room draws it; the hall only where no room is beyond.
      side(true, z0, x0, x1, function (x, z) { return nothing(x, z - 0.5) ? "high" : hall ? null : "low"; });
      // West: the same.
      side(false, x0, z0, z1, function (x, z) { return nothing(x - 0.5, z) ? "high" : hall ? null : "low"; });
      // South: open when it is the outer side; low toward the hall. (A room south of the hall draws its own north side.)
      side(true, z1, x0, x1, function (x, z) { return nothing(x, z + 0.5) || hall ? null : "low"; });
      // East: low when it is the outer side. (Between two rooms, the eastern one draws its west side.)
      side(false, x1, z0, z1, function (x, z) { return nothing(x + 0.5, z) ? "low" : null; });
    });
    // Join pieces that continue each other, along each line.
    pieces.sort(function (p, q) {
      var px = p.z0 === p.z1, qx = q.z0 === q.z1;
      if (px !== qx) return px ? -1 : 1;
      return px ? (p.z0 - q.z0) || (p.x0 - q.x0) : (p.x0 - q.x0) || (p.z0 - q.z0);
    });
    var out = [];
    pieces.forEach(function (p) {
      var last = out[out.length - 1];
      if (last && last.high === p.high && (last.z0 === last.z1) === (p.z0 === p.z1) &&
          Math.abs(last.x1 - p.x0) < 1e-9 && Math.abs(last.z1 - p.z0) < 1e-9) { last.x1 = p.x1; last.z1 = p.z1; }
      else out.push(p);
    });
    return out;
  }
  var WALL = { high: 1.29, low: 0.39, thick: 0.1 };      // as tall as the wall model of Agensi Pemasaran's office, and its low walls

  /* ---- Furniture -----------------------------------------------------------
     everything(scene) lists what stands in a scene, each thing worked out:
       { zone, model, x, y, z, turn, scale, height, rect, block, lift: [x, y, z] }
     zone is the room's or hall's id, null for what stands outside, or "nanti"
     for what a scene brings in a moment after the rest (the cars).
     rect is the rectangle it covers and block the rectangle it blocks, both
     [west, east, north, south]. lift is what to take off the model's own
     coordinates so that it stands on the floor on the middle of its footprint. */
  function middle(rect) { return [(rect[0] + rect[2]) / 2, (rect[1] + rect[3]) / 2]; }
  function placed(t, origin, zone) {
    var b = SIZES[t[0]];
    if (!b) throw new Error("no size for the model " + t[0] + ": run node kantor/tools/sizes.js");
    var w = b[3] - b[0], h = b[4] - b[1], d = b[5] - b[2], size = t[5], scale = 1;
    if (typeof size === "number") scale = size;
    else if (typeof size === "string") scale = Number(size.slice(1)) / (size.charAt(0) === "h" ? h : Math.max(w, d));
    var turn = t[3] || 0, c = Math.abs(Math.cos(turn * Math.PI / 180)), sn = Math.abs(Math.sin(turn * Math.PI / 180));
    var hw = (w * c + d * sn) / 2 * scale, hd = (w * sn + d * c) / 2 * scale, x = t[1] + origin[0], z = t[2] + origin[1];
    var k = SLIM[t[0]] || 1;
    return { zone: zone, model: t[0], x: x, y: t[4] || 0, z: z, turn: turn, scale: scale, height: h * scale,
             rect: [x - hw, x + hw, z - hd, z + hd], block: [x - hw * k, x + hw * k, z - hd * k, z + hd * k],
             lift: [(b[0] + b[3]) / 2, b[1], (b[2] + b[5]) / 2] };
  }
  function everything(sceneId) {
    var s = SCENES[sceneId], out = [];
    (s.outside || []).forEach(function (t) { out.push(placed(t, [0, 0], null)); });
    (s.later || []).forEach(function (t) { out.push(placed(t, [0, 0], "nanti")); });          // what arrives a moment later
    zones(sceneId).forEach(function (r) {
      var o = r === s.hall ? [0, 0] : middle(r.rect);
      (r.things || []).forEach(function (t) { out.push(placed(t, o, r.id)); });
    });
    return out;
  }
  // The people of a scene: { zone, model, x, y, z, turn, clip }
  function persons(sceneId) {
    var s = SCENES[sceneId], out = [];
    zones(sceneId).forEach(function (r) {
      var o = r === s.hall ? [0, 0] : middle(r.rect);
      (r.people || []).forEach(function (p) {
        out.push({ zone: r.id, model: p[0], x: p[1] + o[0], z: p[2] + o[1], turn: p[3] || 0, clip: p[4] || "idle", y: p[5] || 0, who: p[6] || "" });
      });
    });
    return out;
  }
  // Everybody one can talk to in a scene, those with a place of their own and those of the lab rooms: { who, room, model, x, y, z, turn, clip, seat }
  function folk(sceneId) {
    var out = persons(sceneId).map(function (p) { return { who: p.who, room: p.zone, model: p.model, x: p.x, y: p.y, z: p.z, turn: p.turn, clip: p.clip, seat: false }; });
    SCENES[sceneId].rooms.forEach(function (r) {
      var c = r.colleague, f = FIGURES[r.id], o = middle(r.rect);
      if (c && f) out.push({ who: f[0], room: r.id, model: f[1], x: o[0] + c[0], y: c[4] || 0, z: o[1] + c[1], turn: c[2], clip: c[3] || "idle", seat: true });
    });
    return out;
  }
  // The name of every model the building uses, each once (this needs no sizes).
  function allModels() {
    var out = AVATARS.concat(POOL);
    Object.keys(SCENES).forEach(function (id) {
      var lists = [SCENES[id].outside || [], SCENES[id].later || [], SCENES[id].traffic ? [[SCENES[id].traffic.model]] : []];
      zones(id).forEach(function (r) { lists.push(r.things || [], r.people || []); });
      lists.forEach(function (l) { l.forEach(function (t) { if (out.indexOf(t[0]) < 0) out.push(t[0]); }); });
    });
    return out.sort();
  }
  // A scene's rooms, each with where its own coordinates start.
  function withOrigin(sceneId, each) {
    each(SCENES[sceneId].hall, [0, 0]);
    SCENES[sceneId].rooms.forEach(function (r) { each(r, middle(r.rect)); });
  }
  // The standing boards of a scene: { room, picture, x, z, w, h, base }
  function boards(sceneId) {
    var out = [];
    withOrigin(sceneId, function (r, o) {
      (r.boards || []).forEach(function (b) { out.push({ room: r.id, picture: b.picture, opts: b.opts, x: b.x + o[0], z: b.z + o[1], w: b.w, h: b.h, base: b.base }); });
    });
    return out;
  }
  // The pictures on the walls of a scene, the scene's own and its rooms': [picture, x, y, z, width, height, turn, what it shows, room]
  function signs(sceneId) {
    var out = (SCENES[sceneId].signs || []).slice();
    withOrigin(sceneId, function (r, o) {
      (r.signs || []).forEach(function (g) { out.push([g[0], g[1] + o[0], g[2], g[3] + o[1], g[4], g[5], g[6], g[7], r.id]); });
    });
    return out;
  }
  // The plain boxes of a scene's rooms: [west, east, bottom, top, north, south, colour, room]
  function shapes(sceneId) {
    var out = [];
    withOrigin(sceneId, function (r, o) {
      (r.shapes || []).forEach(function (b) { out.push([b[0] + o[0], b[1] + o[0], b[2], b[3], b[4] + o[1], b[5] + o[1], b[6], r.id]); });
    });
    return out;
  }
  // The things to tap of a scene: { room, id, at, stand, label, height, pin, tap }
  function stations(sceneId) {
    var out = [];
    withOrigin(sceneId, function (r, o) {
      (r.stations || []).forEach(function (t) {
        out.push({ room: r.id, id: t.id, lab: t.lab ? r.lab : null, at: [t.at[0] + o[0], t.at[1] + o[1]], stand: [t.stand[0] + o[0], t.stand[1] + o[1]],
                   label: t.label, height: t.height, pin: t.pin === undefined ? t.height + 0.2 : t.pin, tap: t.tap || [1.2, 1.0] });
      });
    });
    return out;
  }
  /* What is in the avatar's way: furniture that stands on the floor (rugs and
     things on desks are not in the way), boards, boxes that stand on the
     floor, and people who stand. has(zone) says whose furniture counts: a room
     whose furniture is not there (it is still a shell) blocks nothing. zone is
     a room's or hall's id, or null for what stands outside. */
  function blocksOf(sceneId, has) {
    var out = [];
    function counts(zone) { return !has || has(zone); }
    everything(sceneId).forEach(function (p) { if (!p.y && p.height > 0.15 && counts(p.zone)) out.push(p.block); });
    boards(sceneId).forEach(function (b) { if (counts(b.room)) out.push([b.x - b.w / 2, b.x + b.w / 2, b.z - 0.06, b.z + 0.06]); });
    shapes(sceneId).forEach(function (b) { if (!b[2] && b[3] > 0.15 && counts(b[7])) out.push([b[0], b[1], b[4], b[5]]); });
    persons(sceneId).forEach(function (p) { if (p.clip !== "sit" && counts(p.zone)) out.push([p.x - 0.2, p.x + 0.2, p.z - 0.2, p.z + 0.2]); });
    return out;
  }

  /* ---- Which rooms are awake (KANTOR.md, section 8.3) -----------------------
     A room's furniture is fetched and drawn only when the student comes near.
     wanted(scene, x, z, target) says, for the avatar at (x, z), what each room
     should be: "wake" (within NEAR of one of its doors, or the avatar is in it,
     or it is the target of Ke sana), "rest" (farther than FAR), or "keep" (in
     between: stay as it is, so that a room does not flicker at the edge).
     The hall is always "wake". Distances are straight lines to the doors. */
  var NEAR = 8, FAR = 14;
  function wanted(sceneId, x, z, target) {
    var s = SCENES[sceneId], gaps = openings(sceneId), out = {};
    out[s.hall.id] = "wake";
    s.rooms.forEach(function (r) {
      var d = Infinity;
      if (inside(r.rect, x, z) || r.id === target) d = 0;
      gaps.forEach(function (g) { if (g.room === r.id) d = Math.min(d, Math.sqrt((g.x - x) * (g.x - x) + (g.z - z) * (g.z - z))); });
      s.exits.forEach(function (e) { if (inside(r.rect, e.stand[0], e.stand[1])) d = Math.min(d, Math.sqrt((e.at[0] - x) * (e.at[0] - x) + (e.at[1] - z) * (e.at[1] - z))); });
      out[r.id] = d <= NEAR ? "wake" : d > FAR ? "rest" : "keep";
    });
    return out;
  }
  // The models one zone of a scene needs (null: what stands outside), each once.
  function zoneModels(sceneId, zone) {
    var out = [];
    everything(sceneId).concat(persons(sceneId)).forEach(function (p) { if (p.zone === zone && out.indexOf(p.model) < 0) out.push(p.model); });
    var t = SCENES[sceneId].traffic;
    if (zone === "nanti" && t && out.indexOf(t.model) < 0) out.push(t.model);
    return out;
  }

  /* ---- Walking -------------------------------------------------------------
     The rules are those of Agensi Pemasaran's office, as plain functions.

     The avatar is a circle of RADIUS. It may stand inside a room or the hall,
     that far from the walls, or in a door opening; never on furniture.
     floor(scene, blocks) cuts a scene into squares of CELL; a square is open
     when the avatar may stand on its middle. blocks are the rectangles that
     furniture takes up: [west, east, north, south].

     A way is the shortest chain of open squares (a breadth-first search),
     then straightened: every point the avatar can walk to in a straight line
     from an earlier one is dropped. */
  var RADIUS = 0.2, CELL = 0.2;

  function floor(sceneId, inTheWay) {
    var all = zones(sceneId), gaps = openings(sceneId);
    var blocks = inTheWay || blocksOf(sceneId);       // all of the scene's furniture, unless other rectangles are given
    var west = Infinity, north = Infinity, east = -Infinity, south = -Infinity;
    all.forEach(function (r) {
      west = Math.min(west, r.rect[0]); north = Math.min(north, r.rect[1]);
      east = Math.max(east, r.rect[2]); south = Math.max(south, r.rect[3]);
    });
    var cols = Math.round((east - west) / CELL), rows = Math.round((south - north) / CELL);

    function free(x, z) {
      var ok = false, i;
      for (i = 0; i < all.length && !ok; i++) ok = inside(all[i].rect, x, z, RADIUS);
      for (i = 0; i < gaps.length && !ok; i++) {
        var g = gaps[i], along = g.alongX ? x - g.x : z - g.z, across = g.alongX ? z - g.z : x - g.x;
        ok = Math.abs(along) <= g.half - RADIUS && Math.abs(across) <= RADIUS + 0.05;
      }
      if (!ok) return false;
      for (i = 0; i < blocks.length; i++) {
        var b = blocks[i];
        if (x > b[0] - RADIUS && x < b[1] + RADIUS && z > b[2] - RADIUS && z < b[3] + RADIUS) return false;
      }
      return true;
    }
    function cx(i) { return west + (i + 0.5) * CELL; }
    function cz(j) { return north + (j + 0.5) * CELL; }
    var open = new Uint8Array(cols * rows);
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) open[j * cols + i] = free(cx(i), cz(j)) ? 1 : 0;

    // The open square nearest to a point (within 4 units), or −1.
    function nearest(x, z) {
      var i0 = Math.max(0, Math.min(cols - 1, Math.floor((x - west) / CELL))), j0 = Math.max(0, Math.min(rows - 1, Math.floor((z - north) / CELL)));
      var best = -1, bestD = Infinity;
      for (var ring = 0; ring < 20 && best < 0; ring++) {
        for (var j = j0 - ring; j <= j0 + ring; j++) for (var i = i0 - ring; i <= i0 + ring; i++) {
          if (i < 0 || j < 0 || i >= cols || j >= rows || !open[j * cols + i]) continue;
          var d = (cx(i) - x) * (cx(i) - x) + (cz(j) - z) * (cz(j) - z);
          if (d < bestD) { bestD = d; best = j * cols + i; }
        }
      }
      return bestD <= 16 ? best : -1;
    }
    // May the avatar walk from one point to the other in a straight line?
    function clear(x0, z0, x1, z1) {
      var d = Math.sqrt((x1 - x0) * (x1 - x0) + (z1 - z0) * (z1 - z0)), n = Math.ceil(d / 0.08);
      for (var k = 1; k < n; k++) if (!free(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n)) return false;
      return true;
    }
    /* The points to walk through from (fromX, fromZ) to (x, z). When that spot
       cannot be reached (it is in a wall, on furniture, outside), the way ends
       at the reachable place nearest to it. No way at all: an empty list. */
    function route(fromX, fromZ, x, z) {
      x = Math.max(west + RADIUS + 0.02, Math.min(east - RADIUS - 0.02, x));
      z = Math.max(north + RADIUS + 0.02, Math.min(south - RADIUS - 0.02, z));
      var start = nearest(fromX, fromZ), goal = nearest(x, z);
      if (start < 0) return [];
      var from = new Int32Array(cols * rows).fill(-1), queue = [start], head = 0;
      from[start] = start;
      while (head < queue.length && (goal < 0 || from[goal] < 0)) {
        var c = queue[head++], ci = c % cols, cj = (c - ci) / cols;
        for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) {
          var ni = ci + di, nj = cj + dj, n = nj * cols + ni;
          if ((!di && !dj) || ni < 0 || nj < 0 || ni >= cols || nj >= rows || !open[n] || from[n] >= 0) continue;
          if (di && dj && (!open[cj * cols + ni] || !open[nj * cols + ci])) continue;   // no cutting corners
          from[n] = c;
          queue.push(n);
        }
      }
      var reached = goal >= 0 && from[goal] >= 0;
      if (!reached) {
        var best = start, bestD = Infinity;
        queue.forEach(function (k) {
          var dd = (cx(k % cols) - x) * (cx(k % cols) - x) + (cz(Math.floor(k / cols)) - z) * (cz(Math.floor(k / cols)) - z);
          if (dd < bestD) { bestD = dd; best = k; }
        });
        if (best === start) return [];
        goal = best;
      }
      var cells = [];
      for (var at = goal; at !== start; at = from[at]) cells.push(at);
      cells.reverse();
      var points = cells.map(function (k) { return [cx(k % cols), cz(Math.floor(k / cols))]; });
      if (reached && free(x, z)) points.push([x, z]);
      // Straighten.
      var out = [], hx = fromX, hz = fromZ, k = 0;
      while (k < points.length) {
        var far = k;
        for (var m = points.length - 1; m > k; m--) if (clear(hx, hz, points[m][0], points[m][1])) { far = m; break; }
        out.push(points[far]);
        hx = points[far][0]; hz = points[far][1];
        k = far + 1;
      }
      return out;
    }

    return { west: west, north: north, east: east, south: south, cols: cols, rows: rows, open: open,
             x: cx, z: cz, free: free, nearest: nearest, clear: clear, route: route };
  }

  var api = { FIGURES: FIGURES, TWINS: TWINS, SHOWN: SHOWN, folk: folk, LIMITS: LIMITS, SCRIPTS: SCRIPTS, PAGE: PAGE, OWN: OWN, file: file, address: address, loads: loads, packs: packs, packOf: packOf, packFile: packFile,
              SIZES: SIZES, AVATAR: AVATAR, PERSON: PERSON, SPEED: SPEED, everything: everything, persons: persons, placed: placed, blocks: blocksOf, middle: middle, allModels: allModels, boards: boards, stations: stations, TOP: TOP,
              SCENES: SCENES, scene: scene, zones: zones, room: room, zoneOf: zoneOf, inside: inside, openings: openings,
              RADIUS: RADIUS, CELL: CELL, floor: floor, SOUND: SOUND, walls: walls, WALL: WALL, signs: signs, shapes: shapes, BACK: BACK, MUSIC: MUSIC, SOUNDS: SOUNDS,
              PROGRESS: PROGRESS, progress: progress, returned: returned, HOW: HOW, NEAR: NEAR, FAR: FAR, wanted: wanted, zoneModels: zoneModels,
              AVATARS: AVATARS, avatarPicture: avatarPicture, POOL: POOL, GUEST: GUEST, TICKS: TICKS, guest: guest, signGuest: signGuest };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  return api;
})();
