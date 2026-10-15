/* Tests for the shared kit of the labs (see PANDUAN.md, section 6).

     node lab-kit/tests.js       one line per test; exit code 1 if any fails

   These tests read files; they never change one. */
(function () {
  "use strict";

  var fs = require("fs"), path = require("path");
  var ROOT = path.resolve(__dirname, "..");
  var results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name: name, ok: true });
    } catch (e) {
      results.push({ name: name, ok: false, reason: e && e.message ? e.message : String(e) });
    }
  }
  function equal(actual, expected, what) {
    var a = JSON.stringify(actual), b = JSON.stringify(expected);
    if (a !== b) throw new Error((what ? what + ": " : "") + "expected " + b + ", got " + a);
  }
  function ok(value, what) {
    if (!value) throw new Error(what);
  }
  function text(file) { return fs.readFileSync(path.join(ROOT, file), "utf8"); }

  /* ---- Task 2: the rule ------------------------------------------------------ */

  test("rules: CLAUDE.md lets a lab load the kit and nothing else, and says the lab must work without it", function () {
    var rules = text("CLAUDE.md");
    ok(/A third exception, for the shared kit/.test(rules), "CLAUDE.md has no rule for the kit");
    var kit = rules.slice(rules.indexOf("A third exception"));
    kit = kit.slice(0, kit.indexOf("\n\n"));
    ok(/`\.\.\/lab-kit\/kit\.js`, and nothing else/.test(kit), "the rule does not name the one file a lab may load");
    ok(/must stay fully playable, and give exactly\s+the same marks, when the kit cannot be loaded/.test(kit), "the rule does not say a lab must work, and mark the same, without the kit");
    ok(/never shows the answer\s+key/.test(kit), "the rule does not say the kit never shows the answer key");
    ok(/`node lab-kit\/tests\.js`/.test(kit), "the rule does not say what checks it");
    ok(/A lab's own\s+words stay in its own page/.test(kit), "the rule does not say where a lab's words live");
  });

  /* ---- Tasks 4 to 10: the kit ---------------------------------------------------
     What needs a real page (opening, closing, focus, the card on the page,
     Lab Contoh with and without the kit) is in lab-kit/tests.html, run in a
     browser. Here: what can be read or run without one. */

  var vm = require("vm");
  var KIT = text("lab-kit/kit.js"), LabKit = require("./kit.js"), K = LabKit._;

  test("kit: one file of at most 25 KB, plain ASCII, with no outside address, image, font or request", function () {
    var bytes = Buffer.byteLength(KIT);
    ok(bytes <= 25 * 1024, "kit.js is " + bytes + " bytes");
    ok(!/[^\x09\x0A\x0D\x20-\x7E]/.test(KIT), "kit.js has a character outside plain ASCII; write it as \\u escape");
    ok(!/https?:|\/\/[a-z0-9.-]+\.[a-z]{2,}|url\(|@import|\.(png|jpe?g|gif|webp|svg|woff2?|ttf|otf)\b/i.test(KIT), "kit.js names an outside address or a file");
    ok(!/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|\bimport\(/.test(KIT), "kit.js makes a request of its own");
  });
  test("kit: every class it uses and every style it adds starts with lk-, so a lab and the kit cannot change each other", function () {
    var classes = (K.CSS.match(/\.[a-zA-Z_][\w-]*/g) || []).map(function (c) { return c.slice(1); });
    ok(classes.length > 20, "classes found in the styles: " + classes.length);
    classes.forEach(function (c) { ok(/^lk-/.test(c), "a style for ." + c); });
    ok(/@keyframes lk-/.test(K.CSS) && !/@keyframes (?!lk-)/.test(K.CSS), "an animation without lk-");
    var used = [];
    KIT.replace(/\bel\("\w+", "([^"]*)"|\bbutton\("([^"]*)"/g, function (m, a, b) { used = used.concat((a !== undefined ? a : b).split(/\s+/).filter(Boolean)); });
    KIT.replace(/place\([^)]*, "([^"]+)"\)/g, function (m, cls) { used.push(cls); });
    ok(used.length > 20, "class names found in the code: " + used.length);
    used.forEach(function (c) { ok(/^lk-/.test(c), "the class " + c); });
    ok(/st\.id = "lk-css";/.test(KIT) && /"--lk-warna"/.test(KIT) && /"labkit\." \+ cfg\.id \+ "\.v1"/.test(KIT), "the style element, the colour or the stored key is named otherwise");
  });
  test("kit: it can be read without a page, and gives a lab the calls PANDUAN.md names", function () {
    ["pasang", "buka", "tutup", "umpan", "rapor", "ekspor", "impor"].forEach(function (f) { equal(typeof LabKit[f], "function", f); });
    equal(LabKit.umpan({ misi: "x", butir: [] }), null, "umpan before pasang");
    equal(LabKit.rapor({}), null, "rapor before pasang");
    var refused = false;
    try { LabKit.pasang({}); } catch (e) { refused = true; }
    ok(refused, "a lab without an id was accepted");
    ok(/if \(!rec\.dilihat\) buka\("cara"\);/.test(KIT), "Cara bermain does not open by itself on a first visit");
    ok(/if \(!rec\.dilihat\) \{ rec\.dilihat = true; save\(\); \}/.test(part(KIT, /function tutup\(\) \{[\s\S]*?\n  \}/)), "closing does not count as seen");
  });
  function part(src, re) { var m = re.exec(src); if (!m) throw new Error("not found in kit.js: " + re); return m[0]; }

  test("kit: what the device holds is read with care; anything unreadable is an empty record", function () {
    equal(K.bacaCatatan(null), K.kosong(), "nothing stored");
    equal(K.bacaCatatan("{"), K.kosong(), "broken text");
    equal(K.bacaCatatan(JSON.stringify({ v: 2, salah: {}, benar: {} })), K.kosong(), "another version");
    equal(K.bacaCatatan({ v: 1, salah: [], benar: null }), K.kosong(), "the wrong shape");
    var r = { v: 1, dilihat: 1, salah: { "m1|A": { apa: "A", n: 2, biaya: 4 } }, benar: {} };
    equal(K.bacaCatatan(JSON.stringify(r)), { v: 1, dilihat: true, salah: r.salah, benar: {}, sekali: [] }, "a record");
  });
  test("kit: Kamus in alphabetical order, whatever the case, and found by any part of a name", function () {
    var list = [{ istilah: "ROAS" }, { istilah: "biaya tetap" }, { istilah: "BEP" }, { istilah: "Channel" }];
    equal(K.urutKamus(list).map(function (t) { return t.istilah; }), ["BEP", "biaya tetap", "Channel", "ROAS"], "order");
    equal(K.cariKamus(list, "  AYA ").map(function (t) { return t.istilah; }), ["biaya tetap"], "a part, in other case, with spaces");
    equal(K.cariKamus(list, "").length, 4, "an empty search");
    equal(K.cariKamus(list, "zz"), [], "nothing found");
    equal(list[0].istilah, "ROAS", "the lab's own list was reordered");
  });
  test("kit: the card refuses any place for the answer, and takes only what PANDUAN.md lists", function () {
    var good = { misi: "m1", judul: "Misi 1", hasil: "sebagian", nilai: "50 dari 100", butir: [{ ok: false, apa: "A", kenapa: "K.", bobot: 2, saran: "S." }], tips: "T.", berubah: ["B."], sekali: "x", di: {}, sebelum: {} };
    equal(K.periksaUmpan(good), "", "a full, proper call");
    ["jawaban", "kunci", "benar", "answer", "solusi"].forEach(function (f) {
      var u = { misi: "m1", butir: [] }; u[f] = "x";
      ok(/never shows the answer key/.test(K.periksaUmpan(u)), "a field " + f + " was accepted");
      var v = { misi: "m1", butir: [{ ok: false, apa: "A" }] }; v.butir[0][f] = "x";
      ok(/never shows the answer key/.test(K.periksaUmpan(v)), "a butir with " + f + " was accepted");
    });
    ok(K.periksaUmpan({ hasil: "lulus" }) && K.periksaUmpan({ butir: {} }) && K.periksaUmpan({ butir: [{ ok: true }] }) && K.periksaUmpan({ tips: ["a", "b"] }) && K.periksaUmpan(null), "a wrong shape was accepted");
    ok(/umpan\(u\) \{\s*var why = periksaUmpan\(u\);\s*if \(why\) \{[^}]*return null; \}/.test(KIT), "umpan() does not stop at a refused call");
  });
  test("kit: the card's order, its result line and its one tip", function () {
    var b = [{ ok: true, apa: "a" }, { ok: false, apa: "b", bobot: 1, saran: "sb" }, { ok: false, apa: "c", bobot: 3, saran: "sc" }, { ok: false, apa: "d", bobot: 3 }, { ok: true, apa: "e" }];
    equal(K.urutKenapa(b).map(function (x) { return x.apa; }), ["c", "d", "b", "a", "e"], "costliest first, ties in the lab's order, then what went right");
    equal([K.hasilDari({ butir: b }), K.hasilDari({ butir: [b[0]] }), K.hasilDari({ butir: [b[1]] }), K.hasilDari({ hasil: "salah", butir: [b[0]] })], ["sebagian", "benar", "salah", "salah"], "results");
    equal(K.pilihTips({ butir: b }), "sc", "the costliest mistake's advice");
    equal(K.pilihTips({ butir: b, tips: "own" }), "own", "the lab's own tip comes first");
    equal(K.pilihTips({ butir: [b[0], b[3]] }), "", "no advice, no tip");
    equal([K.baris({ apa: "Hitung BEP.", kenapa: "Biaya tetap dulu." }), K.baris({ apa: "Hitung BEP" })], ["Hitung BEP. Biaya tetap dulu.", "Hitung BEP."], "a line of the card");
    ok(/if \(tip\) \{ card\.appendChild\(el\("h4", "", KATA\.tips\)\); card\.appendChild\(el\("p", "", tip\)\); \}/.test(KIT), "the card does not show exactly one tip");
    ok(/if \(i >= 4\) \{ li\.hidden = true; more\.push\(li\); \}/.test(KIT), "more than four reasons are shown at once");
  });
  test("kit: the record counts each mistake and what it cost, and never holds more than 200", function () {
    var rec = K.kosong();
    K.catat(rec, { misi: "m1", judul: "Misi 1", butir: [{ ok: false, apa: "A", bobot: 3, saran: "s1" }, { ok: true, apa: "B" }] }, 1);
    K.catat(rec, { misi: "m1", butir: [{ ok: false, apa: "A", bobot: 3 }, { ok: false, apa: "C" }] }, 2);
    equal(rec.salah["m1|A"], { apa: "A", misi: "m1", judul: "Misi 1", n: 2, biaya: 6, saran: "s1", t: 2 }, "a mistake made twice");
    equal([rec.salah["m1|C"].biaya, rec.benar["m1|B"].n], [1, 1], "no weight counts as 1; what went right");
    var big = K.kosong();
    for (var i = 0; i < 250; i++) K.catat(big, { misi: "m", butir: [{ ok: false, apa: "x" + i }] }, i);
    equal(Object.keys(big.salah).length, LabKit.MAX, "entries kept");
    ok(!big.salah["m|x0"] && !big.salah["m|x49"] && big.salah["m|x50"] && big.salah["m|x249"], "the oldest did not go first");
  });
  test("kit: a card drawn again with the same sekali id is recorded once", function () {
    var rec = K.kosong(), u = { misi: "minggu-1", sekali: "KELAS1:1", butir: [{ ok: false, apa: "Profit", bobot: 3 }] };
    equal([K.catatSekali(rec, u, 1), K.catatSekali(rec, u, 2), K.catatSekali(rec, u, 3)], [true, false, false], "recorded");
    equal(rec.salah["minggu-1|Profit"].n, 1, "counted");
    equal(K.catatSekali(rec, { misi: "minggu-2", sekali: "KELAS1:2", butir: [{ ok: false, apa: "Profit", bobot: 3 }] }, 4), true, "another week");
    equal(K.catatSekali(rec, { misi: "m", butir: [{ ok: false, apa: "X" }] }, 5) && K.catatSekali(rec, { misi: "m", butir: [{ ok: false, apa: "X" }] }, 6), true, "without sekali, every call is recorded");
    equal(rec.sekali, ["KELAS1:1", "KELAS1:2"], "the ids kept");
    equal(K.bacaCatatan({ v: 1, salah: {}, benar: {} }).sekali, [], "a record from before sekali");
    var big = K.kosong();
    for (var i = 0; i < 250; i++) K.catatSekali(big, { misi: "m", sekali: "id" + i, butir: [] }, i);
    equal([big.sekali.length, big.sekali[0]], [LabKit.MAX, "id50"], "the ids are capped, the oldest go");
    ok(/if \(catatSekali\(rec, u, Date\.now\(\)\)\) save\(\);/.test(KIT), "umpan() does not record through catatSekali");
  });
  test("kit: the report's three mistakes are those that cost most over all missions; what went well is right more often than wrong", function () {
    var rec = K.kosong();
    K.catat(rec, { misi: "m1", butir: [{ ok: false, apa: "Hitung BEP", bobot: 3, saran: "Mulai dari biaya tetap." }, { ok: true, apa: "Baca grafik" }, { ok: true, apa: "Satuan" }] }, 1);
    K.catat(rec, { misi: "m2", butir: [{ ok: false, apa: "Hitung BEP", bobot: 3, saran: "Biaya tetap dulu." }, { ok: false, apa: "Bulatkan", bobot: 1 }] }, 2);
    K.catat(rec, { misi: "m3", butir: [{ ok: false, apa: "Satuan", bobot: 2, saran: "Tulis satuannya." }, { ok: false, apa: "Nol", bobot: 1 }, { ok: true, apa: "Baca grafik" }] }, 3);
    equal(K.tigaTerbesar(rec).map(function (e) { return [e.apa, e.n, e.biaya, e.saran]; }),
      [["Hitung BEP", 2, 6, "Biaya tetap dulu."], ["Satuan", 1, 2, "Tulis satuannya."], ["Bulatkan", 1, 1, ""]], "the three, with the latest advice");
    equal(K.yangBagus(rec).map(function (e) { return e.apa; }), ["Baca grafik"], "what went well (Satuan was right once and wrong once)");
    var cfg = { teksRapor: function () { return "RAPOR LAB"; }, refleksi: ["Satu?", "Dua?"] };
    var t = K.teksRapor(cfg, rec).split("\n");
    equal(t.slice(0, 6), ["RAPOR LAB", "", "RAPOR AKHIR", "", "Yang sudah bagus", "- Baca grafik"], "the copied text begins with the lab's own report");
    ok(t.indexOf("1. Hitung BEP Terjadi 2 kali. Lakukan ini: Biaya tetap dulu.") > 0 && t.indexOf("3. Bulatkan Terjadi 1 kali.") > 0 && t.indexOf("2. Dua?") > 0, "the mistakes or the questions in the copied text");
    var none = K.teksRapor({}, K.kosong());
    ok(none.indexOf("Belum ada yang tercatat.") > 0 && none.indexOf("Belum ada kesalahan yang tercatat.") > 0 && none.indexOf("Pertanyaan refleksi") < 0, "an empty report");
  });
  test("kit: export and import: a file made before the kit changes nothing", function () {
    equal([LabKit.impor(undefined), LabKit.impor(null), LabKit.impor({ v: 1, brand: {}, m: {} }), LabKit.impor("teks")], [false, false, false, false], "files without a record");
    equal(LabKit.impor({ v: 1, dilihat: true, salah: {}, benar: {} }), true, "a record");
    equal(LabKit.ekspor(), { v: 1, dilihat: true, salah: {}, benar: {}, sekali: [] }, "what is exported");
  });

  /* Task 9: Lab Contoh, the made-up lab, works and marks the same without the kit. */
  var CONTOH = text("lab-kit/contoh.html");
  function labScript(page) { var all = page.match(/<script>([\s\S]*?)<\/script>/g); return all[all.length - 1].replace(/^<script>|<\/script>$/g, ""); }
  // The rule for every lab: the kit is loaded by one line, before the lab's own script, and every call is guarded.
  function usesKitProperly(page, what) {
    equal((page.match(/<script src="\.\.\/lab-kit\/kit\.js"><\/script>/g) || []).length, 1, what + ": the one line that loads the kit");
    ok(page.indexOf('<script src="../lab-kit/kit.js"></script>') < page.lastIndexOf("<script>"), what + ": the kit is loaded after the lab's own script");
    ok(!/<script[^>]+src="(?!\.\.\/lab-kit\/kit\.js")/.test(page), what + ": another file is loaded");
    labScript(page).split("\n").forEach(function (line) {
      if (/^\s*(\/\/|\/\*|\*)/.test(line) || line.indexOf("LabKit.") < 0) return;
      ok(/window\.LabKit/.test(line), what + ": a call of the kit that is not guarded: " + line.trim());
    });
  }
  test("contoh: Lab Contoh loads the kit by its one line, guards every call, and marks without it", function () {
    usesKitProperly(CONTOH, "contoh.html");
    var src = labScript(CONTOH), box = {};
    vm.runInNewContext(part(src, /var MISI = \[[\s\S]*?\n\];/) + "\n" + part(src, /function nilai\(m, pilihan\) \{[\s\S]*?\n\}/) + "\nthis.MISI = MISI; this.nilai = nilai;", box);
    ok(part(src, /function nilai\(m, pilihan\) \{[\s\S]*?\n\}/).indexOf("LabKit") < 0, "the mark depends on the kit");
    equal([box.nilai(box.MISI[0], [0, 1]), box.nilai(box.MISI[0], [0, 2]), box.nilai(box.MISI[0], [2, 0]), box.nilai(box.MISI[1], [2, 0])], [100, 50, 0, 100], "marks");
    // No text handed to the card names a right option.
    box.MISI.forEach(function (m) {
      m.soal.forEach(function (q) {
        var right = q.opsi[q.benar];
        [q.kenapa, q.saran, q.topik].forEach(function (t) { ok(t.toLowerCase().indexOf(right.toLowerCase()) < 0, m.id + ": the card would show the right answer \"" + right + "\": " + t); });
      });
    });
    ok(/LabKit\.umpan\(\{\n\s+misi: m\.id,[\s\S]*?di: el\("after-" \+ m\.id\)\n\s+\}\);/.test(src) && /if \(window\.LabKit\) LabKit\.rapor\(\{ di: el\("rapor"\) \}\);/.test(src), "Lab Contoh does not use the card or the report");
    ok(/else el\("bCara"\)\.hidden = true;/.test(src), "without the kit, the button Cara bermain is still shown");
  });
  test("contoh: the browser tests are there, and cover what needs a page", function () {
    var page = text("lab-kit/tests.html");
    ok(/<script src="kit\.js"><\/script>/.test(page), "tests.html does not load the kit");
    var names = (page.match(/\ntest\("[^"]+"/g) || []).map(function (t) { return t.slice(7, -1); });
    ok(names.length >= 13, "browser tests: " + names.length);
    ["first visit opens", "Escape and the dark area", "Tab stays inside", "Lewati, Lanjut, Kembali", "storage refused", "Kamus: in order", "at most four reasons", "place for the answer is refused", "three costliest", "export and import", "with the kit and without it"].forEach(function (n) {
      ok(names.some(function (x) { return x.indexOf(n) >= 0; }), "no browser test for: " + n);
    });
  });

  /* Task 10: the kit's words. */
  test("words: every text the kit shows is in KATA, and KATA is the table of PANDUAN.md section 3.4", function () {
    var doc = text("PANDUAN.md"), from = doc.indexOf("### 3.4 Words the kit itself shows"), to = doc.indexOf("\n### ", from + 5);
    ok(from > 0, "PANDUAN.md has no section 3.4");
    var rows = doc.slice(from, to).split("\n").filter(function (l) { return /^\| /.test(l) && !/^\| -/.test(l); }).slice(1).map(function (l) { return l.split("|")[1].trim(); });
    var table = [];
    rows.forEach(function (r) { r.split(" / ").forEach(function (t) { table.push(t.trim()); }); });
    var words = Object.keys(LabKit.KATA).map(function (k) { return LabKit.KATA[k]; });
    equal(words.slice().sort(), table.slice().sort(), "KATA against the table");
    // benar, sebagian and salah are shown by the card's result: KATA[res].
    ok(/el\("h3", res === "benar" \? "lk-ok" : res === "sebagian" \? "lk-part" : "lk-no", KATA\[res\]\)/.test(KIT), "the card's result is not one of KATA's three");
    Object.keys(LabKit.KATA).forEach(function (k) { ok(KIT.indexOf("KATA." + k) > 0 || ["benar", "sebagian", "salah"].indexOf(k) >= 0, "KATA." + k + " is never shown"); });
    // Nothing else a student can read is written in the code.
    (KIT.match(/\bel\("\w+", "[^"]*", "[^"]*"/g) || []).forEach(function (e) {
      ok(!/[A-Za-z]/.test(/"([^"]*)"$/.exec(e)[1].replace(/\\u[0-9a-fA-F]{4}/g, "")), "words written straight into el(): " + e);
    });
    (KIT.match(/\bbutton\("[^"]*", "[^"]*"/g) || []).forEach(function (b) { ok(/"(\?|\\u00d7)"$/.test(b), "a button with its own words: " + b); });
    words.forEach(function (w) { ok(w.split(/\s+/).length <= 15, "too long: " + w); });
  });
  test("words: the README tells a lecturer the one line, the block and the three calls, in Bahasa Indonesia", function () {
    var r = text("lab-kit/README.md");
    ok(r.indexOf('<script src="../lab-kit/kit.js"></script>') >= 0, "the one line");
    ["id", "nama", "warna", "langkah", "aturan", "kamus", "refleksi", "teksRapor"].forEach(function (f) { ok(new RegExp("`" + f + "`").test(r), "the field " + f); });
    ["LabKit.pasang", "LabKit.umpan", "LabKit.rapor", "LabKit.ekspor", "LabKit.impor"].forEach(function (f) { ok(r.indexOf(f) >= 0, "the call " + f); });
    ok(/jangan pernah/i.test(r) && /jawaban yang benar/.test(r), "the rule on the answer key");
    ok(/node lab-kit\/tests\.js/.test(r) && /tests\.html/.test(r), "how to run the tests");
  });

  /* ---- Report ------------------------------------------------------------ */

  var failed = results.filter(function (r) { return !r.ok; }).length;
  results.forEach(function (r) {
    console.log((r.ok ? "ok    " : "FAIL  ") + r.name + (r.ok ? "" : "\n      " + r.reason));
  });
  console.log("\n" + (results.length - failed) + " passed, " + failed + " failed");
  process.exitCode = failed ? 1 : 0;
})();
