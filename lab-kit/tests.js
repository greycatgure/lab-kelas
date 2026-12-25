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
    ok(!/<script[^>]+src="(?!\.\.\/lab-kit\/(?:kit|tema)\.js"|\.\.\/progres\/progres\.js")/.test(page), what + ": another file is loaded");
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
    ["first visit opens", "Escape and the dark area", "Tab stays inside", "Lewati, Lanjut, Kembali", "storage refused", "Kamus: in order", "at most four reasons", "place for the answer is refused", "three costliest", "export and import", "with the kit and without it", "every lab that loads the kit starts without an error"].forEach(function (n) {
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

  /* ---- Task 23: Lab Analitik & Pre-Post ----------------------------------------
     Moved here from kantor/tests.js with the lab: its rules now come from
     aturanAnalitik(), shown by the kit. */
  function labPart(page, re, what) { var m = re.exec(page); if (!m) throw new Error("not found in the lab's page: " + what); return m[0]; }
  function sentencesShort(list, what) {
    list.forEach(function (t) { String(t).split(/(?<=[.?!])\s+/).forEach(function (x) { ok(x.split(/\s+/).length <= 15, what + ": too long: " + x); }); });
  }
  // The lab's block, its rules and the functions given, run with what they need.
  function labBox(page, names, extra) {
    var src = names.map(function (n) {
      // a function on one line ends on that line; any other at the first "}" that starts a line
      return n.indexOf("var ") === 0 ? labPart(page, new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " = [\\[{][\\s\\S]*?\\n[\\]}];"), n) : labPart(page, new RegExp("function " + n + "\\([^)]*\\) \\{(?:[^\\n]*\\}(?=\\n)|[\\s\\S]*?\\n\\})"), n);
    }).join("\n");
    var box = extra || {};
    vm.runInNewContext(src + "\n" + names.map(function (n) { var k = n.replace(/^var /, ""); return "this." + k + " = " + k + ";"; }).join(" "), box);
    return box;
  }
  test("analitik: loads the kit by its one line, guards every call, and keeps no pop-up of its own", function () {
    var page = text("analitik-prepost/index.html");
    usesKitProperly(page, "analitik-prepost");
    ok(!/function howTo\(\)/.test(page), "its own Cara bermain is still there beside the kit's");
    ok(/if \(window\.LabKit\) \{ LabKit\.pasang\(PANDUAN\); el\("btnHow"\)\.onclick = caraBuka; \} else el\("btnHow"\)\.hidden = true;/.test(page), "the button Cara bermain does not open the kit, or shows without it");
  });
  test("analitik: Cara bermain's steps, its Kamus with Panduan metrik's four notes, and three questions", function () {
    var page = text("analitik-prepost/index.html"), box = labBox(page, ["var CONFOUND", "aturanAnalitik", "var PANDUAN"], { buildReport: function () { return ""; } });
    var P = box.PANDUAN;
    equal([P.id, P.nama, P.warna, P.langkah.length, P.refleksi.length], ["labanalitik", "Lab Analitik & Pre-Post", "#1B6B4A", 5, 3], "the block");
    sentencesShort(P.langkah.map(function (l) { return l.teks; }).concat(P.refleksi), "analitik");
    var terms = P.kamus.map(function (t) { return t.istilah; });
    ["Impresi", "Klik", "CTR", "Engagement rate", "Posisi rata-rata", "Bounce rate", "Sesi", "Pre-post", "Periode", "Penyebut", "Poin persentase", "Faktor luar", "Kelayakan klaim", "Sub-CPMK"].forEach(function (t) { ok(terms.indexOf(t) >= 0, "the Kamus has no " + t); });
    // Panduan metrik's four notes, in the Kamus too.
    var kamus = JSON.stringify(P.kamus);
    ok(/Sebutkan penyebut yang kamu pakai/.test(kamus) && /naik 0,8 poin persentase, atau 40% relatif/.test(kamus) && /Tinggi belum tentu buruk/.test(kamus) && /kadang di posisi 3, kadang di 20/.test(kamus), "a note of Panduan metrik is not in the Kamus");
    ok(/Engagement rate\.<\/b>/.test(page) && /function guide\(\)/.test(page), "Panduan metrik itself is gone");
  });
  test("analitik: the rules name each deduction with the number validity() takes", function () {
    var page = text("analitik-prepost/index.html"), val = labPart(page, /function validity\(c\) \{[\s\S]*?\n\}/, "validity");
    var box = labBox(page, ["var CONFOUND", "aturanAnalitik"]), rules = box.aturanAnalitik(), all = JSON.stringify(rules);
    equal(rules.filter(function (r) { return r.judul; }).map(function (r) { return r.judul; }), ["Empat tahap", "Skor kelayakan klaim", "Yang dinilai dosen", "Tersimpan di mana"], "parts");
    ok(/tidak punya poin, level, atau badge/.test(all), "it does not say that there are no points here");
    var list = rules[2].isi;
    [[40, /if \(!dPre \|\| !dPost\) hit\(40,/, "Tanggal periode belum lengkap"], [20, /if \(dPre < 7 \|\| dPost < 7\) hit\(20,/, "kurang dari 7 hari"],
     [15, /if \(gap > 0\.2\) hit\(15,/, "berbeda lebih dari 20%"], [25, /if \(overlap\(\)\) hit\(25,/, "bertumpuk"], [30, /if \(nch === 0\) hit\(30,/, "Tidak ada perubahan yang dicatat"],
     [20, /else if \(nch > 3\) hit\(20,/, "Lebih dari 3 perubahan sekaligus"], [15, /if \(small\) hit\(15,/, "penyebut di bawah 300"],
     [15, /if \(moved && tiny === moved\) hit\(15,/, "Semua perubahan di bawah 10%"]].forEach(function (d) {
      ok(d[1].test(val), "the lab no longer takes " + d[0] + " for: " + d[2]);
      ok(list.some(function (l) { return l.indexOf("−" + d[0] + " ") === 0 && l.indexOf(d[2]) > 0; }), "the rules do not give " + d[0] + " for: " + d[2]);
    });
    ok(/else if \(nch > 1\) hit\(8,/.test(val) && list.some(function (l) { return /Dua atau tiga perubahan: −8\./.test(l); }), "two or three changes");
    box.CONFOUND.forEach(function (c) { ok(list.indexOf("−" + c.w + " Faktor luar: " + c.t.charAt(0).toLowerCase() + c.t.slice(1) + ".") >= 0, "the outside factor " + c.k); });
    ok(/if \(score >= 80\) \{ label = "Kuat";/.test(val) && /else if \(score >= 60\) \{ label = "Sedang";/.test(val) && /else if \(score >= 35\) \{ label = "Lemah";/.test(val) && /Skor 80 ke atas: Kuat\. 60 ke atas: Sedang\. 35 ke atas: Lemah\. Di bawah itu: Tidak bisa disimpulkan\./.test(all), "the labels of the score");
    ok(/has\(c\.dPre && c\.dPost && val\.score >= 35\) \+ "<b>A3<\/b>/.test(page) && /Indikator A3 butuh skor kelayakan klaim 35 atau lebih/.test(all), "what the rubric asks of the score");
  });
  test("analitik: the card of stage 3 checks the measurement's design only; honesty is never counted as a mistake", function () {
    var page = text("analitik-prepost/index.html"), val = labPart(page, /function validity\(c\) \{[\s\S]*?\n\}/, "validity");
    var box = labBox(page, ["var CEK", "umpanKlaim"]);
    // Each check is a deduction of validity(), with its weight; outside factors, two or three changes and small changes are not checks.
    box.CEK.forEach(function (c) { ok(new RegExp("hit\\(" + c.w + ", \"(bad|warn|info)\", [\\s\\S]*?, \"" + c.k + "\"\\)").test(val), "the check " + c.k + " is not validity()'s deduction of " + c.w); });
    equal(box.CEK.map(function (c) { return c.k; }).sort(), ["banyak", "beda", "kosong", "pendek", "penyebut", "tanggal", "tumpuk"], "checks");
    ok(/hit\(CONFOUND\[j\]\.w, "warn", [\s\S]*?, "luar"\)/.test(val) && /, "beberapa"\)/.test(val) && /, "kecil"\)/.test(val), "the other deductions have no key");
    var K = LabKit._;
    var clean = box.umpanKlaim({ score: 100, label: "Kuat", advice: "Boleh ditulis.", pen: [] });
    equal([clean.butir.length, clean.butir.every(function (b) { return b.ok; }), clean.tips, K.hasilDari(clean), clean.sekali], [7, true, "Boleh ditulis.", "benar", "klaim:100:"], "a clean design");
    var u = box.umpanKlaim({ score: 45, label: "Lemah", advice: "x", pen: [
      { k: "pendek", w: 20, t: "Periode terpendek hanya 5 hari." }, { k: "luar", w: 25, t: "Faktor luar diakui: iklan." }, { k: "kosong", w: 30, t: "Belum ada perubahan." }] });
    equal(K.periksaUmpan(u), "", "the kit would refuse the card");
    equal(K.urutKenapa(u.butir).slice(0, 2).map(function (b) { return [b.apa, b.kenapa]; }), [["Perubahan dicatat", "Belum ada perubahan."], ["Tiap periode paling sedikit 7 hari", "Periode terpendek hanya 5 hari."]], "the faults, costliest first");
    equal([K.pilihTips(u), u.sekali, K.hasilDari(u)], ["Centang perubahan yang benar-benar kamu lakukan.", "klaim:45:Perubahan dicatat,Tiap periode paling sedikit 7 hari", "sebagian"], "the tip, the record's id, the result");
    ok(!JSON.stringify(u.butir).match(/iklan/), "an outside factor the student admitted is on the card as a fault");
    equal([K.hasilDari(box.umpanKlaim({ score: 25, label: "Tidak bisa disimpulkan", advice: "x", pen: [{ k: "luar", w: 25, t: "x" }, { k: "luar", w: 25, t: "y" }, { k: "kecil", w: 15, t: "z" }, { k: "beda", w: 15, t: "w" }] })),
           K.hasilDari(box.umpanKlaim({ score: 75, label: "Sedang", advice: "x", pen: [{ k: "luar", w: 25, t: "x" }] }))], ["salah", "sebagian"], "the result follows the score");
    var noDates = box.umpanKlaim({ score: 30, label: "Tidak bisa disimpulkan", advice: "x", pen: [{ k: "tanggal", w: 40, t: "Tanggal belum lengkap." }, { k: "kosong", w: 30, t: "x" }] });
    equal(noDates.butir.map(function (b) { return b.apa; }).indexOf("Tiap periode paling sedikit 7 hari"), -1, "lengths are checked without dates");
    ok(/var lain = val\.pen\.filter\(function \(p\) \{ return !CEK\.some\(function \(x\) \{ return x\.k === p\.k; \}\); \}\);/.test(page) && /<h3>Yang juga mengurangi skor<\/h3>/.test(page), "what else lowers the score is not listed under the card");
    ok(/<h3>Yang melemahkan klaimmu<\/h3>/.test(page) && /val\.pen\.map\(function \(p\) \{ return '<li class="' \+ p\.c \+ '">' \+ esc\(p\.t\) \+ " <b>\(\\u2212" \+ p\.w \+ "\)<\/b><\/li>"; \}\)/.test(page), "without the kit, stage 3 no longer lists every deduction");
  });
  test("analitik: the report gets its three parts, and Export and Import carry the kit's record", function () {
    var page = text("analitik-prepost/index.html");
    ok(/if \(window\.LabKit\) LabKit\.rapor\(\{ di: el\("stage"\) \}\);\n\}/.test(labPart(page, /function view4\(\) \{[\s\S]*?\n\}/, "view4")), "stage 4 does not show the report's three parts");
    ok(/var isi = JSON\.parse\(JSON\.stringify\(S\)\);\s*if \(window\.LabKit\) isi\.labkit = LabKit\.ekspor\(\);/.test(page), "Export does not carry the kit's record");
    ok(/if \(o\.labkit && window\.LabKit\) LabKit\.impor\(o\.labkit\);\s*delete o\.labkit;\s*S = o;/.test(page), "Import does not take the kit's record, or keeps it in the lab's own save");
    ok(/teksRapor: function \(\) \{ return buildReport\(\); \}/.test(page), "Copy semua teks does not hold the lab's own report");
  });

  /* ---- Task 21: Hitung Kios ------------------------------------------------------
     Moved here from kantor/tests.js with the lab. Its stars are counted as
     before; each mistake is now also noted with its step and kind, for the card. */
  test("kios: loads the kit by its one line, guards every call, and keeps no pop-up of its own", function () {
    var page = text("hitung-kios/index.html");
    usesKitProperly(page, "hitung-kios");
    ok(!/function howTo\(\)/.test(page), "its own Cara bermain is still there beside the kit's");
    ok(/if \(window\.LabKit\) \{ LabKit\.pasang\(PANDUAN\); el\("btnHow"\)\.onclick = caraBuka; \} else el\("btnHow"\)\.hidden = true;/.test(page), "the button Cara bermain does not open the kit, or shows without it");
  });
  test("kios: the rule for stars, as the lab has it and as its rules say it", function () {
    var page = text("hitung-kios/index.html"), end = labPart(page, /function akhirRonde\(\) \{[\s\S]*?\n\}/, "akhirRonde");
    var all = JSON.stringify(labBox(page, ["aturanKios"], { RONDE: [1, 2, 3, 4, 5, 6] }).aturanKios());
    ok(/var b = 3;\n  if \(A\.hint >= 2 \|\| A\.salah >= 3\) b--;\n  if \(A\.hint >= 3 \|\| A\.salah >= 6\) b--;\n  b = Math\.max\(1, b\);/.test(end), "the rule for stars changed");
    ok(/salah 3 kali, atau memakai 2 petunjuk di satu langkah/.test(all) && /salah 6 kali, atau memakai 3 petunjuk di satu langkah/.test(all) && /paling sedikit mendapat 1 bintang/.test(all) && /Ada 6 ronde, jadi paling banyak 18 bintang/.test(all), "the rules give another rule");
    ok(/bintang: Math\.max\(b, lama \? lama\.bintang : 0\)/.test(end) && /S\.buka = Math\.max\(S\.buka, A\.i \+ 2\);/.test(end), "the best round is no longer kept, or the next round no longer opens");
    ok(/A\.hintL\+\+; A\.hint = Math\.max\(A\.hint, A\.hintL\);/.test(page) && /A\.hint = Math\.max\(A\.hint, 3\); A\.hintDi\[A\.step\] = 3; \}/.test(page), "how hints are counted changed");
    ok(/judul: "Tersimpan di mana"/.test(all) || /Tersimpan di mana/.test(all), "the rules do not say where things are kept");
    // The reasons for the stars, still from kenapaBintang(), now on the card under Yang berubah.
    var box = { RONDE: [1, 2, 3, 4, 5, 6] };
    vm.runInNewContext(labPart(page, /function kenapaBintang\([\s\S]*?\n\}/, "kenapaBintang") + "\nthis.f = kenapaBintang;", box);
    for (var salah = 0; salah <= 8; salah++) for (var hint = 0; hint <= 3; hint++) {
      var b = 3; if (hint >= 2 || salah >= 3) b--; if (hint >= 3 || salah >= 6) b--; b = Math.max(1, b);
      equal(box.f(b, salah, hint, null, 0).filter(function (l) { return /^Satu bintang (lagi )?hilang/.test(l); }).length, 3 - b, "stars said to be lost with " + salah + " mistakes and " + hint + " hints");
    }
    ok(/if \(window\.LabKit\) \{ var u = umpanRonde\(A, b\); u\.berubah = kenapa; u\.di = el\("kartu-ronde"\); LabKit\.umpan\(u\); \}/.test(end), "the round's card does not carry the reasons for the stars");
    ok(end.indexOf("var kenapa = kenapaBintang(b, A.salah, A.hint, lama, A.i);") < end.indexOf('S.hasil["r" + A.i] = {'), "the reasons are made after the round is saved");
  });
  test("kios: every mistake counts as before, and is noted with its step and kind", function () {
    var page = text("hitung-kios/index.html");
    ok(!/A\.salah\+\+|A\.salah \+= 3/.test(page), "a mistake is counted without being noted");
    var sites = (page.match(/catatSalah\("(\w+)"(, 3)?\)/g) || []);
    equal(sites.map(function (x) { return /"(\w+)"/.exec(x)[1]; }).sort(), ["dana", "harga", "harga", "kartu", "pilihan"], "places that note a mistake");
    ok(/catatSalah\(L\.atas && L\.mentah && !isNaN\(v\) && Math\.abs\(v - L\.mentah\) < 0\.6 && v !== benar \? "bulat" : "hitung"\);/.test(page), "a wrong sum, and rounding down, are not noted");
    ok(/catatSalah\("dana", 3\);/.test(page), "the kiosk closing still counts three mistakes");
    var box = { A: { step: 1, salah: 0, slip: {} } };
    vm.runInNewContext(labPart(page, /function catatSalah\(jenis, n\) \{[\s\S]*?\n\}/, "catatSalah") + "\ncatatSalah('kartu'); catatSalah('kartu'); catatSalah('dana', 3); A.step = 2; catatSalah('bulat');", box);
    equal([box.A.salah, box.A.slip], [6, { 1: { kartu: 2, dana: 3 }, 2: { bulat: 1 } }], "counted and noted");
  });
  test("kios: the round's card says, step by step, what went wrong and how often, and never the answer", function () {
    var page = text("hitung-kios/index.html"), K = LabKit._;
    var RONDE = [{ judul: "Pelanggan pertama" }, { judul: "Harga promo" }];
    var box = labBox(page, ["var SLIP", "umpanRonde"], { RONDE: RONDE });
    var d = { judul: "Pelanggan pertama", langkah: [{ hasil: { lb: "Margin kontribusi" } }, { hasil: { lb: "BEP" } }] };
    var clean = box.umpanRonde({ i: 0, d: d, slip: {}, hintDi: {} }, 3);
    equal([clean.hasil, clean.nilai, clean.butir.map(function (b) { return [b.ok, b.apa]; }), clean.tips],
      ["benar", "3 bintang", [[true, "Menghitung Margin kontribusi"], [true, "Menghitung BEP"]], "Lanjut ke ronde 2: Harga promo."], "a clean round");
    var u = box.umpanRonde({ i: 0, d: d, slip: { 0: { kartu: 1 }, 1: { hitung: 2, bulat: 1 } }, hintDi: { 1: 2 } }, 2);
    equal(K.periksaUmpan(u), "", "the kit would refuse the card");
    equal(K.urutKenapa(u.butir).map(function (b) { return [b.apa, b.kenapa, b.bobot]; }),
      [["Menghitung BEP", "Salah hitung 2 kali, salah membulatkan 1 kali, 2 petunjuk.", 5], ["Menghitung Margin kontribusi", "Salah kartu 1 kali.", 1]], "the steps, costliest first");
    equal([u.hasil, K.pilihTips(u)], ["sebagian", "Hitung pelan-pelan, lalu periksa jumlah angka nolnya."], "the result and the tip");
    var last = box.umpanRonde({ i: 1, d: { judul: "Harga promo", langkah: [{}] }, slip: { 1: { dana: 3 } }, hintDi: {} }, 1);
    equal(last.butir.map(function (b) { return b.apa; }), ["Memilih jawaban di ronde Harga promo", "Uji akhir ronde Harga promo"], "a step without a result, and the round's last test");
    ok(!/[0-9]{2,}/.test(JSON.stringify(u.butir)), "a number that could be an answer is on the card");
  });
  test("kios: Cara bermain's steps, its Kamus from its own glossary, the report and Export", function () {
    var page = text("hitung-kios/index.html");
    var box = labBox(page, ["var KAMUS", "aturanKios", "var PANDUAN"], { RONDE: [1, 2, 3, 4, 5, 6], teksLaporan: function () { return ""; } }), P = box.PANDUAN;
    equal([P.id, P.warna, P.langkah.length, P.refleksi.length, P.kamus.length], ["hitungkios", "#6E2C21", 5, 3, 13], "the block");
    sentencesShort(P.langkah.map(function (l) { return l.teks; }).concat(P.refleksi), "kios");
    equal(P.kamus.map(function (t) { return t.istilah; }).sort(), Object.keys(box.KAMUS).map(function (k) { return box.KAMUS[k][0]; }).sort(), "the Kamus is the lab's own glossary");
    ok(P.kamus.every(function (t) { return /^[A-Z]/.test(t.arti); }), "a meaning does not begin with a capital");
    ok(/if \(window\.LabKit\) LabKit\.rapor\(\{ di: el\("sheet"\) \}\);/.test(labPart(page, /function laporan\(\) \{[\s\S]*?\n\}/, "laporan")) && /teksRapor: function \(\) \{ return teksLaporan\(\); \}/.test(page), "the report");
    ok(/if \(window\.LabKit\) isi\.labkit = LabKit\.ekspor\(\);/.test(page) && /if \(o\.labkit && window\.LabKit\) LabKit\.impor\(o\.labkit\); delete o\.labkit; S = o;/.test(page), "Export and Import");
  });

  /* ---- Task 20: Laci Kas Kecil ---------------------------------------------------
     Moved here from kantor/tests.js with the lab. It keeps saying what the
     right decision was (PANDUAN.md, P5): a decision cannot be redone. */
  test("kas: loads the kit by its one line, guards every call, and keeps no pop-up of its own", function () {
    var page = text("kas-kecil/index.html");
    usesKitProperly(page, "kas-kecil");
    ok(!/function howTo\(\)/.test(page), "its own Cara bermain is still there beside the kit's");
    ok(/if \(window\.LabKit\) \{ LabKit\.pasang\(PANDUAN\); el\("btnHow"\)\.onclick = caraBuka; \} else el\("btnHow"\)\.hidden = true;/.test(page), "the button Cara bermain does not open the kit, or shows without it");
  });
  test("kas: the rules give the numbers the lab marks with", function () {
    var page = text("kas-kecil/index.html"), skor = labPart(page, /function skor\(\) \{[\s\S]*?\n\}/, "skor"), rapor = labPart(page, /function rapor\(\) \{[\s\S]*?\n\}/, "rapor");
    var box = labBox(page, ["var BADGES", "aturanKas"]), all = JSON.stringify(box.aturanKas());
    equal(box.aturanKas().filter(function (r) { return r.judul; }).map(function (r) { return r.judul; }), ["Nilai akhir", "Potongan", "Predikat", "Reputasi", "Badge", "Tersimpan di mana"], "parts");
    ok(/\(S\.plan\.length \* 10\) \* 50\)/.test(skor) && /var maks = 4 \* 2 \+ 4 \+ 5;/.test(skor) && /\/ maks \* 30\)/.test(skor) && /S\.rep \/ 100 \* 20\)/.test(skor), "the three parts of the mark changed");
    ok(/keputusan 50, pembukuan 30, dan reputasi 20/.test(all) && /ada 17 hitungan/.test(all) && /0 sampai 100, dibagi 5/.test(all), "the rules give other parts");
    ok(/Math\.min\(30, Math\.round\(\(S\.ditanggung \|\| 0\) \/ 25000\)\)/.test(skor) && /var potSp = S\.sp \* 12;/.test(skor) && /1 poin tiap Rp25\.000, paling banyak 30 poin\. Tiap surat peringatan memotong 12 poin\./.test(all), "the deductions");
    ok(/poin \+= 5;\s*if \(v\.jumlah === e\.jumlah\) \{ poin \+= 3;/.test(page) && /if \(v\.kat === e\.kat\) \{ poin \+= 2;/.test(page) && /poin \+= 5;\s*if \(alasan === alasanBenar\) \{ poin \+= 5;/.test(page) &&
       /Bayar yang benar: 5, jumlah tepat 3, kelompok tepat 2\. Tolak yang benar: 5, alasan tepat 5\./.test(all), "what a request is worth");
    ok(/var batasNilai = S\.sp >= 2 \? 74 : S\.sp === 1 \? 89 : 100;/.test(rapor) && /Satu surat: nilai paling tinggi 89\. Dua surat: paling tinggi 74\. Tiga surat: kamu diberhentikan\./.test(all), "the cap by warnings");
    [[90, "A", "Pemegang Kas Teladan"], [75, "B", "Pemegang Kas Andal"], [60, "C", "Masih Perlu Teliti"]].forEach(function (g) {
      ok(new RegExp("t >= " + g[0] + " \\? \\{ h: \"" + g[1] + "\", nm: \"" + g[2] + "\"").test(rapor) && all.indexOf(g[1] + ", " + g[0] + " ke atas: " + g[2]) >= 0, "grade " + g[1]);
    });
    ok(/rep: 100, repSp: false/.test(page) && /ubahRep\(\+2\);/.test(page) && /ubahRep\(-18, /.test(page) && /ubahRep\(-15, /.test(page) && /ubahRep\(-5\);/.test(page) && /if \(S\.rep < 40 && !S\.repSp\)/.test(page) &&
       /Reputasi mulai dari 100\. Naik 2 tiap pembayaran yang benar\. Turun 18 kalau pengeluaran sah ditolak, 15 kalau orang yang harus dibayar menunggu terlalu lama, dan 5 kalau uang yang dibayar kurang\./.test(all), "reputation");
    equal(box.aturanKas()[6].isi.length, box.BADGES.length, "every badge with its condition");
  });
  test("kas: the report still says where the mark comes from, and why each badge did or did not come", function () {
    var page = text("kas-kecil/index.html"), rapor = labPart(page, /function rapor\(\) \{[\s\S]*?\n\}/, "rapor");
    ok(rapor.indexOf("var asal = dariMana(sk, batasNilai, dipecat);") > 0 && rapor.indexOf("var asal = dariMana(") < rapor.indexOf("sk.total = t;"), "the lines are worked out after the mark was capped");
    ok(/<h3>Dari mana nilai ini<\/h3>/.test(rapor) && /id="badgeWhy"/.test(rapor), "the report's own explanation is gone");
    ok(/if \(window\.LabKit\) LabKit\.rapor\(\{ di: el\("stage"\) \}\);/.test(rapor) && /teksRapor: function \(\) \{ return el\("repT"\) \? el\("repT"\)\.value : ""; \}/.test(page), "the kit's three parts, or the copied text");
    ok(/if \(window\.LabKit\) isi\.labkit = LabKit\.ekspor\(\);/.test(page) && /if \(o\.labkit && window\.LabKit\) LabKit\.impor\(o\.labkit\); delete o\.labkit; S = o;/.test(page), "Export and Import");
  });
  test("kas: the card after a request, by its kind; a wrong decision names the right one, as P5 keeps here", function () {
    var page = text("kas-kecil/index.html"), K = LabKit._;
    var box = labBox(page, ["var JENIS", "var SARAN", "umpanAksi", "hitunganLaci"], { S: { ev: 5 } });
    var kinds = (page.match(/tipe: "(\w+)"|e\.tipe = "(\w+)"/g) || []).map(function (t) { return /"(\w+)"/.exec(t)[1]; });
    kinds.forEach(function (t) { ok(box.JENIS[t] && box.SARAN[t], "no name or advice for the kind " + t); });
    equal(Object.keys(box.JENIS).sort(), Object.keys(box.SARAN).sort(), "names and advice");
    var e = { tipe: "sah", jumlah: 45000, kat: 1, pelajaran: "Bayar sesuai bukti." };
    var paid = box.umpanAksi(e, "bayar", "", "", { jumlah: 50000, kat: 1 }, true, 7, ["Jumlah di voucher Rp50.000, seharusnya Rp45.000.", "Kelompok tepat: Konsumsi dan rapat."]);
    equal(K.periksaUmpan(paid), "", "the kit would refuse the card");
    equal([paid.hasil, paid.nilai, paid.misi, paid.tips, paid.butir.map(function (b) { return [b.ok, b.apa]; })],
      ["sebagian", "+7 / 10", "ev4", "Bayar sesuai bukti.", [[true, "Pengeluaran sah"], [false, "Jumlah di voucher"], [true, "Kelompok biaya"]]], "paid, with the wrong amount");
    var wrong = box.umpanAksi({ tipe: "pinjam", pelajaran: "x" }, "bayar", "", "pinjam", { jumlah: 1, kat: 0 }, false, 0, ["Seharusnya ditolak: kas kecil tidak boleh dipinjam, oleh siapa pun."]);
    equal([wrong.hasil, wrong.butir.length, wrong.butir[0].apa, wrong.butir[0].kenapa, wrong.butir[0].saran],
      ["salah", 1, "Permintaan pinjam", "Seharusnya ditolak: kas kecil tidak boleh dipinjam, oleh siapa pun.", "Kas kecil tidak pernah dipinjamkan, siapa pun yang meminta."], "a loan paid out");
    var reason = box.umpanAksi({ tipe: "batas", pelajaran: "x" }, "tolak", "pecah", "batas", null, true, 5, ["Keputusan benar, alasan yang lebih tepat: Melebihi batas Rp500.000 per transaksi."]);
    equal(reason.butir.map(function (b) { return [b.ok, b.apa]; }), [[true, "Di atas batas"], [false, "Alasan menolak"]], "refused, for a weaker reason");
    equal(box.hitunganLaci(true, false).map(function (b) { return [b.ok, b.apa]; }), [[true, "Menghitung uang di laci"], [false, "Menjumlah bukti"]], "the cash count");
    var dec = labPart(page, /var alasanBenar = e\.benar === "cek"[\s\S]*?\n\}/, "the decision");
    ok(/if \(window\.LabKit\) \{ var u = umpanAksi\(e, aksi, alasan, alasanBenar, v, benarAksi, poin, catat\); u\.di = el\("kartu-aksi"\); LabKit\.umpan\(u\); \}/.test(dec), "the card is not shown after a decision");
    ok(/\(window\.LabKit \? '<div id="kartu-aksi"><\/div>' : '<div class="fb '/.test(dec), "without the kit, the lab's own box is not shown");
    equal((page.match(/if \(window\.LabKit\) LabKit\.umpan\(\{ misi: "(ev|tutup-|periksa-)/g) || []).length, 3, "a request left too long, or a cash count, is not recorded for the report");
  });
  test("kas: Cara bermain's steps, its Kamus beside Buku aturan, and three questions", function () {
    var page = text("kas-kecil/index.html"), box = labBox(page, ["var BADGES", "aturanKas", "var PANDUAN"], { el: function () { return null; } }), P = box.PANDUAN;
    equal([P.id, P.warna, P.langkah.length, P.refleksi.length], ["lacikaskecil", "#8C5709", 5, 3], "the block");
    sentencesShort(P.langkah.map(function (l) { return l.teks; }).concat(P.refleksi), "kas");
    var terms = P.kamus.map(function (t) { return t.istilah; });
    ["Kas kecil", "Bukti kas keluar", "Bukti sah", "Batas pengeluaran", "Pecah bukti", "Bukti ganda", "Pinjaman dari kas", "Pengeluaran pribadi", "Kelompok biaya", "Tutup kas", "Selisih", "Pemeriksaan", "Berita acara", "Surat peringatan"].forEach(function (t) { ok(terms.indexOf(t) >= 0, "the Kamus has no " + t); });
    ok(/Rp500\.000/.test(JSON.stringify(P.kamus)) && /Melebihi batas Rp500\.000 per transaksi/.test(page), "the limit in the Kamus is not the lab's");
    ok(/function bacaSop\(/.test(page) && /<button id="btnSop">Buku aturan<\/button>/.test(page), "Buku aturan is gone");
  });

  /* ---- Task 19: Studio Kode --------------------------------------------------------
     Moved here from kantor/tests.js with the lab. */
  /* Studio Kode marks code by running it: a base mark from the checks that
     pass, less a penalty for many runs and for the full hint. */
  function kode(page, S, TANTANGAN) {
    var src = [labPart(page, /var LEVELS = \[[\s\S]*?\n\];/, "LEVELS"), labPart(page, /var BADGES = \[[\s\S]*?\n\];/, "BADGES"),
               labPart(page, /function levelOf\(xp\) \{[\s\S]*?\n\}/, "levelOf"), labPart(page, /function inArr\([\s\S]*?\}/, "inArr"),
               labPart(page, /function nilaiDari\([\s\S]*?\n\}/, "nilaiDari"), labPart(page, /function sebelum\(t\) \{[\s\S]*?\n\}/, "sebelum"),
               labPart(page, /function whyLines\([\s\S]*?\n\}/, "whyLines")].join("\n");
    var box = { S: S, TANTANGAN: TANTANGAN };
    vm.runInNewContext(src + "\nthis.whyLines = whyLines; this.sebelum = sebelum; this.nilaiDari = nilaiDari; this.BADGES = BADGES;", box);
    return box;
  }
  test("kode: loads the kit by its one line, guards every call, and keeps no pop-up of its own", function () {
    var page = text("perancangan-web-lanjutan/index.html");
    usesKitProperly(page, "perancangan-web-lanjutan");
    ok(!/function howTo\(\)/.test(page), "its own Cara bermain is still there beside the kit's");
    ok(/if \(window\.LabKit\) \{ LabKit\.pasang\(PANDUAN\); el\("btnHow"\)\.onclick = caraBuka; \} else el\("btnHow"\)\.hidden = true;/.test(page), "the button Cara bermain does not open the kit, or shows without it");
    ok(/function acuan\(\)/.test(page) && /<button id="btnRef">Buku acuan<\/button>/.test(page), "Buku acuan is gone");
  });
  test("kode: the rules give the numbers the lab marks with", function () {
    var page = text("perancangan-web-lanjutan/index.html");
    var T = [];
    for (var i = 1; i <= 10; i++) T.push({ no: i, badge: "b" + i, kind: i === 9 ? "boss" : i === 10 ? "proyek" : "" });
    var box = labBox(page, ["var LEVELS", "var BADGES", "aturanKode"], { TANTANGAN: T }), rules = box.aturanKode(), all = JSON.stringify(rules);
    equal(rules.filter(function (r) { return r.judul; }).map(function (r) { return r.judul; }), ["Nilai dan poin", "Denda dan bonus", "Level", "Badge", "Tantangan terkunci", "Tersimpan di mana"], "parts");
    ok(/var denda = Math\.min\(18, Math\.max\(0, \(runs - 3\) \* 3\)\) \+ \(hint \? 10 : 0\);/.test(page), "the penalty is no longer worked out as the rules say");
    ok(/tiga uji pertama gratis\. Sesudah itu tiap uji mengurangi 3 poin, paling banyak 18\. Membuka petunjuk lengkap mengurangi 10 poin\./.test(all) && /Di Tantangan 1 sampai 8/.test(all), "the rules do not give the penalty's numbers");
    ok(/var bonus = \(n\.nilai >= 95 && menit <= 15\) \? 5 : 0;/.test(page) && /bonus 5 poin untuk nilai 95 atau lebih dalam 15 menit/.test(all) && /Tantangan 9 dan 10 tanpa denda/.test(all), "the bonus");
    ok(/if \(t\.badge && !gagal\.length\) award\(t\.badge\);/.test(page) && /if \(!gagal\.length && rec\.runs <= 2 && !rec\.hint\) award\("bersih"\);/.test(page) && /dalam dua uji, tanpa petunjuk lengkap/.test(all), "badges");
    equal(rules[4].isi.length, box.LEVELS.length, "every level");
    ok(/function terbuka\(i\) \{ return i === 0 \? true : !!S\.m\[TANTANGAN\[i - 1\]\.id\]; \}/.test(page), "a challenge no longer opens once the one before is tried");
  });
  test("kode: the card after a run lists the checks, red first by points, and its tip is the heaviest one's fix", function () {
    var page = text("perancangan-web-lanjutan/index.html"), K = LabKit._;
    var T = [{ id: "k1", no: 1, title: "Kerangka halaman" }, { id: "k2", no: 2, title: "Tag yang bermakna" }];
    var box = labBox(page, ["umpanUji"], { TANTANGAN: T, whyLines: function () { return ["Nilai kali ini 50."]; } });
    T[0].checks = [{ t: "Ada <!DOCTYPE html>", b: "Tulis <!DOCTYPE html> di baris pertama.", w2: 1 }, { t: "Ada meta viewport", b: "Tambahkan meta viewport.", w2: 2 },
                   { t: "Tepat satu <h1>", b: "Pakai satu h1 saja.", w2: 1 }, { t: "Diuji di layar lebar", b: "x", w2: 1 }];
    var u = box.umpanUji(T[0], { nilai: 50 }, {}, [true, false, false, "skip"]);
    equal(K.periksaUmpan(u), "", "the kit would refuse the card");
    equal([u.misi, u.judul, u.nilai, u.berubah], ["k1", "Tantangan 1", "50/100", ["Nilai kali ini 50."]], "the card's heading and what changed");
    equal(K.urutKenapa(u.butir).map(function (b) { return [b.ok, b.apa]; }), [[false, "Ada meta viewport"], [false, "Tepat satu <h1>"], [true, "Ada <!DOCTYPE html>"]], "red first by points; a skipped check is left out");
    equal([K.pilihTips(u), K.hasilDari(u)], ["Tambahkan meta viewport.", "sebagian"], "the tip and the result");
    var clean = box.umpanUji(T[0], { nilai: 100 }, {}, [true, true, true, true]);
    equal([clean.tips, K.hasilDari(clean)], ["Lanjut ke Tantangan 2: Tag yang bermakna.", "benar"], "everything passes");
    T[1].checks = [{ t: "x", b: "y" }];
    equal(box.umpanUji(T[1], { nilai: 100 }, {}, [true]).tips, "Unduh situsmu, lalu buka Cara menerbitkan situs.", "the last challenge");
    var why = labPart(page, /function whyBox\(t, r, b, hasil\) \{[\s\S]*?\n\}/, "whyBox");
    ok(/if \(window\.LabKit\) \{ var u = umpanUji\(t, r, b, hasil\); u\.sebelum = el\("after"\); LabKit\.umpan\(u\); return; \}/.test(why), "the card is not used with the kit, or the lab's own box is not kept without it");
  });
  test("kode: Cara bermain's steps, its Kamus, three questions, the report and Export", function () {
    var page = text("perancangan-web-lanjutan/index.html");
    var box = labBox(page, ["var PANDUAN"], { aturanKode: function () { return []; }, laporan: function () { return ""; } }), P = box.PANDUAN;
    equal([P.id, P.warna, P.langkah.length, P.refleksi.length, P.kamus.length], ["studiokode", "#0A4652", 6, 3, 17], "the block");
    sentencesShort(P.langkah.map(function (l) { return l.teks; }).concat(P.refleksi), "kode");
    ok(/4,5:1/.test(JSON.stringify(P.kamus)) && /r >= 4\.5/.test(page), "the contrast in the Kamus is not the one the tests use");
    ok(/if \(window\.LabKit\) LabKit\.rapor\(\{ di: el\("sheet"\) \}\);/.test(labPart(page, /function rapor\(\) \{[\s\S]*?\n\}/, "rapor")) && /teksRapor: function \(\) \{ return laporan\(\); \}/.test(page), "the report");
    ok(/if \(window\.LabKit\) isi\.labkit = LabKit\.ekspor\(\);/.test(page) && /if \(o\.labkit && window\.LabKit\) LabKit\.impor\(o\.labkit\);\s*delete o\.labkit;/.test(page), "Export and Import");
  });
  test("kode: says what just happened after a run: the mark, each penalty, points, badges", function () {
    var page = text("perancangan-web-lanjutan/index.html");
    var T = [{ id: "k1", no: 1, badge: "kerangka" }, { id: "k2", no: 2, badge: "semantik" }, { id: "k9", no: 9, kind: "boss", badge: "boss" }];
    // the first run, some checks failing, no penalty
    var S = { xp: 60, badges: [], m: { k1: { score: 60, runs: 1, at: 1 } } };
    equal(kode(page, S, T).whyLines(T[0], { nilai: 60, dasar: 60, denda: 0, runs: 1, hint: 0, gagal: 3, bersih: true }, { prev: 0, first: true, xp: 0, had: [] }),
      ["Nilai kali ini 60, tanpa denda.", "Kamu dapat 60 poin dari tantangan ini.", "Total poin: 60. Level: Anak Ketik. Kurang 100 poin lagi ke Perakit Halaman.",
       "Badge Kerangka Benar belum dapat. Syaratnya: semua butir uji lolos. Masih ada 3 butir merah.", "Tantangan 2 sekarang terbuka."], "the first run");
    // the fifth run with the full hint open: both penalties named, the best mark kept
    S = { xp: 60, badges: [], m: { k1: { score: 60, runs: 5, hint: 1, at: 1 } } };
    equal(kode(page, S, T).whyLines(T[0], { nilai: 59, dasar: 75, denda: 16, runs: 5, hint: 1, gagal: 2, bersih: true }, { prev: 60, first: false, xp: 60, had: [] }).slice(0, 4),
      ["Nilai kali ini 59: nilai dasar 75 dikurangi denda 16.", "Denda uji 6: ini uji ke-5. Tiga uji pertama gratis, lalu tiap uji mengurangi 3 poin, paling banyak 18.",
       "Denda petunjuk 10: petunjuk lengkap sudah dibuka.", "Nilai terbaikmu di tantangan ini 60, jadi poin tantangan ini tetap 60."], "penalties");
    // everything passes in two runs: the challenge's badge and the clean-pass badge
    S = { xp: 100, badges: ["kerangka", "bersih"], m: { k1: { score: 100, runs: 2, at: 1 } } };
    equal(kode(page, S, T).whyLines(T[0], { nilai: 100, dasar: 100, denda: 0, runs: 2, hint: 0, gagal: 0, bersih: true }, { prev: 60, first: false, xp: 60, had: [] }).slice(1),
      ["Lebih tinggi dari nilai terbaikmu (60). Poin tantangan ini naik menjadi 100.", "Total poin: 100. Level: Anak Ketik. Kurang 60 poin lagi ke Perakit Halaman.",
       "Badge baru: Kerangka Benar.", "Badge baru: Lolos Sekali Jalan."], "a clean pass");
    // everything passes, but only at the fourth run: why the clean-pass badge did not come
    S = { xp: 97, badges: ["kerangka"], m: { k1: { score: 97, runs: 4, at: 1 } } };
    equal(kode(page, S, T).whyLines(T[0], { nilai: 97, dasar: 100, denda: 3, runs: 4, hint: 0, gagal: 0, bersih: true }, { prev: 60, first: false, xp: 60, had: [] }).slice(-2),
      ["Badge baru: Kerangka Benar.", "Badge Lolos Sekali Jalan belum dapat. Syaratnya: semua butir lolos dalam dua uji, tanpa petunjuk lengkap."], "a pass that took too many runs");
    // the ninth challenge: the bonus, or why not
    S = { xp: 100, badges: ["boss"], m: { k9: { score: 100, runs: 0, at: 1 } } };
    equal(kode(page, S, T).whyLines(T[2], { nilai: 100, dasar: 96, denda: 0, bonus: 5, gagal: 0 }, { prev: 0, first: true, xp: 0, had: [] })[0], "Nilai kali ini 100, termasuk bonus kecepatan 5.", "the bonus");
    equal(kode(page, S, T).whyLines(T[2], { nilai: 90, dasar: 90, denda: 0, bonus: 0, gagal: 1 }, { prev: 100, first: false, xp: 100, had: ["boss"] })[0], "Nilai kali ini 90. Bonus kecepatan 5 hanya untuk nilai 95 atau lebih dalam 15 menit.", "no bonus");
    // Opening the full hint leaves a record without a run: the run after it is still the first.
    equal([kode(page, { xp: 0, badges: [], m: { k1: { score: 0, runs: 0, hint: 1 } } }, T).sebelum(T[0]).first, kode(page, { xp: 0, badges: [], m: { k1: { score: 0, runs: 2, hint: 1 } } }, T).sebelum(T[0]).first,
           kode(page, { xp: 0, badges: [], m: {} }, T).sebelum(T[0]).first, kode(page, { xp: 0, badges: [], m: { k9: { score: 40, runs: 0, at: 5 } } }, T).sebelum(T[2]).first], [true, false, true, false], "first run or not");
    // Each of the three ways of marking notes what was there before, and fills the box after the badges are given.
    equal((page.match(/\n      var b4 = sebelum\(t\);\n      S\.m\[t\.id\] = \{/g) || []).length, 3, "places where the state before a run is noted");
    equal((page.match(/el\("after"\)\.hidden = false; wireNext\(t\);\n      whyBox\(t, \{[^\n]*\}, b4, hasil\);/g) || []).length, 3, "places where the card is filled in");
    var boxFn = labPart(page, /function whyBox\([\s\S]*?\n\}/, "whyBox");
    ok(/if \(cur !== t\.id \|\| !S\.m\[t\.id\] \|\| !el\("after"\)\) return;/.test(boxFn) && /esc\(x\)/.test(boxFn), "where the box goes, or its lines are unescaped");
  });

  /* ---- Task 15: Lab Tiga Engine --------------------------------------------------
     Moved here from kantor/tests.js with the lab, and P5: on a quiz's first
     check only which answers are wrong; the right one and its reason after. */
  function labWhy(page, S, MISSIONS) {
    var src = [labPart(page, /var LEVELS = \[[\s\S]*?\n\];/, "LEVELS"), labPart(page, /var BADGES = \[[\s\S]*?\n\];/, "BADGES"),
               labPart(page, /function levelOf\(xp\) \{[\s\S]*?\n\}/, "levelOf"), labPart(page, /function whyLines\([\s\S]*?\n\}/, "whyLines")].join("\n");
    var box = { S: S, MISSIONS: MISSIONS, missionById: function (id) { return MISSIONS.filter(function (m) { return m.id === id; })[0] || null; } };
    vm.runInNewContext(src + "\nthis.whyLines = whyLines; this.BADGES = BADGES; this.LEVELS = LEVELS;", box);
    return box;
  }
  function awards(page) {
    var out = [], re = /if \(([^\n]*?)\) award\("(\w+)"\);/g, m;
    while ((m = re.exec(page))) out.push({ cond: m[1], id: m[2] });
    return out;
  }
  test("tiga: loads the kit by its one line, guards every call, and keeps no pop-up of its own", function () {
    var page = text("copywriting-seo/index.html");
    usesKitProperly(page, "copywriting-seo");
    ok(!/function howTo\(\)/.test(page), "its own Cara bermain is still there beside the kit's");
    ok(/if \(window\.LabKit\) \{ LabKit\.pasang\(PANDUAN\); el\("btnHow"\)\.onclick = caraBuka; \} else el\("btnHow"\)\.hidden = true;/.test(page), "the button Cara bermain does not open the kit, or shows without it");
  });
  test("tiga: the rules give every badge's condition as the code has it, and the levels", function () {
    var page = text("copywriting-seo/index.html");
    var box = labWhy(page, { xp: 0, badges: [], m: {} }, []), given = awards(page);
    equal(box.BADGES.length, 10, "badges");
    equal(given.map(function (a) { return a.id; }).sort(), box.BADGES.map(function (b) { return b.id; }).sort(), "a badge for every award(), and the other way round");
    given.forEach(function (a) {
      var b = box.BADGES.filter(function (x) { return x.id === a.id; })[0], mission = /m\.id === "(m\d+)"/.exec(a.cond);
      ok(/^Misi \d+ dengan .*\.$/.test(b.how), "the condition of " + b.id);
      if (mission) equal(b.at, mission[1], b.id + ": the mission it is given in");
      (a.cond.replace(/"m\d+"/g, "").match(/\d+/g) || []).forEach(function (n) { ok(b.how.indexOf(n) >= 0 || (n === "100" && /semua jawaban benar/.test(b.how)), b.id + ": the code asks for " + n + ", the sentence says: " + b.how); });
    });
    var order = (page.match(/\n  kind: "\w+"/g) || []).map(function (k) { return /"(\w+)"/.exec(k)[1]; });
    equal([order.length, order[1], order[4], order[7]], [10, "serp", "faq", "allocate"], "missions 2, 5 and 8");
    var rules = labBox(page, ["var LEVELS", "var BADGES", "aturanTigaEngine"], { MISSIONS: new Array(10) }).aturanTigaEngine(), all = JSON.stringify(rules);
    equal(rules.filter(function (r) { return r.judul; }).map(function (r) { return r.judul; }), ["Nilai dan XP", "Level", "Badge", "Misi terkunci", "Tersimpan di mana"], "parts");
    ok(/paling banyak 1000/.test(all) && /nilai terbaikmu, jadi XP tidak pernah turun/.test(all) && /sesudah pemeriksaan kedua/.test(all), "the rules on marks, or on the second check");
    var finish = labPart(page, /function finish\(id, score, data\) \{[\s\S]*?\n\}/, "finish");
    ok(/score: Math\.max\(prev, xp\)/.test(finish) && /for \(var k in S\.m\) S\.xp \+= S\.m\[k\]\.score;/.test(finish), "finish() no longer keeps the best mark and adds them up");
  });
  test("tiga: P5: a quiz's first check marks only what is wrong; the right answer and its reason come from the second", function () {
    var page = text("copywriting-seo/index.html"), quiz = labPart(page, /function wireQuiz\(m\) \{[\s\S]*?\n\}/, "wireQuiz");
    ok(/kedua = !!\(S\.m\[m\.id\] && S\.m\[m\.id\]\.attempts >= 1\);/.test(quiz), "the first check is not told from the others");
    ok(/if \(j === m\.qs\[i\]\.ans && \(kedua \|\| benar\)\) bs\[j\]\.classList\.add\("right"\);/.test(quiz), "the right option is marked on the first check");
    ok(/w\.hidden = !\(kedua \|\| benar\); w\.textContent = kedua \|\| benar \? m\.qs\[i\]\.why : "";/.test(quiz), "the reason of a wrong answer shows on the first check");
    ok(/kenapa: b \|\| kedua \? q\.why : undefined/.test(quiz), "the card shows a wrong answer's reason on the first check");
    // finish() counts the attempt after this check, so "kedua" is read before it.
    ok(quiz.indexOf("kedua = ") < quiz.indexOf("finish(m.id, sc"), "the first check is told after it was counted");
  });
  test("tiga: every kind of mission hands its checks to the card, and the card sits over the next mission's button", function () {
    var page = text("copywriting-seo/index.html");
    equal((page.match(/umpanTerakhir = \{/g) || []).length, 5, "missions that hand their checks to the card");
    equal((page.match(/finish\(m\.id, /g) || []).length, 5, "places that mark a mission");
    var box = labBox(page, ["pendek", "cekButir"]);
    equal(box.cekButir([{ w: 12, got: 1, t: "Ada call to action", why: "" }, { w: 18, got: 1 / 3, t: "Pertanyaan pakai bahasa orang bertanya (1/3)", why: "Sertakan kata tanya." }], "CrawlBot: "),
      [{ ok: true, apa: "CrawlBot: Ada call to action", bobot: 12, saran: undefined }, { ok: false, apa: "CrawlBot: Pertanyaan pakai bahasa orang bertanya", bobot: 18, saran: "Sertakan kata tanya." }], "checks as lines, without their count");
    equal(box.pendek(new Array(80).join("a")).length, 69, "a long question is shortened");
    var why = labPart(page, /function whyBox\([\s\S]*?\n\}/, "whyBox");
    ok(/if \(window\.LabKit && u\) \{/.test(why) && /if \(nb0 && nb0\.parentNode\) k\.sebelum = nb0\.parentNode; else k\.di = el\("stage"\);/.test(why) && /if \(window\.LabKit\) LabKit\.umpan\(k\);/.test(why), "the card's place");
    ok(/berubah: whyLines\(id, sc, prev, xpBefore, first, had\)/.test(why), "the card does not say what changed");
  });
  test("tiga: Cara bermain's steps, its Kamus, three questions, the report and Export", function () {
    var page = text("copywriting-seo/index.html");
    var P = labBox(page, ["var PANDUAN"], { aturanTigaEngine: function () { return []; }, teksRaporTigaEngine: function () { return ""; } }).PANDUAN;
    equal([P.id, P.warna, P.langkah.length, P.refleksi.length, P.kamus.length], ["labtigaengine", "#7B2D7A", 6, 3, 24], "the block");
    sentencesShort(P.langkah.map(function (l) { return l.teks; }).concat(P.refleksi), "tiga");
    ok(/if \(window\.LabKit\) LabKit\.rapor\(\{ di: el\("sheet"\) \}\);/.test(labPart(page, /function report\(\) \{[\s\S]*?\n\}/, "report")), "the report");
    ok(/if \(window\.LabKit\) isi\.labkit = LabKit\.ekspor\(\);/.test(page) && /if \(o\.labkit && window\.LabKit\) LabKit\.impor\(o\.labkit\);\s*delete o\.labkit;/.test(page), "Export and Import");
  });
  test("tiga: says what just happened after a mission, and why not", function () {
    var page = text("copywriting-seo/index.html");
    var MISSIONS = [{ id: "m1", no: 1 }, { id: "m2", no: 2 }, { id: "m3", no: 3 }];
    // first time, 100: XP, level, a new badge, the next mission
    var S = { xp: 100, badges: ["intent"], m: { m1: { score: 100 } } };
    equal(labWhy(page, S, MISSIONS).whyLines("m1", 100, 0, 0, true, []),
      ["Nilai kali ini 100, jadi kamu dapat 100 XP dari misi ini.", "Total XP: 100. Level: Anak Magang. Kurang 50 XP lagi ke Copywriter Junior.",
       "Badge baru: Baca Intent.", "Misi 2 sekarang terbuka."], "the first time");
    // again, lower: the best mark stays, and so does the badge
    equal(labWhy(page, S, MISSIONS).whyLines("m1", 40, 100, 100, false, ["intent"]),
      ["Nilai kali ini 40. Nilai terbaikmu di misi ini 100, jadi XP misi ini tetap 100.", "Total XP: 100. Level: Anak Magang. Kurang 50 XP lagi ke Copywriter Junior.",
       "Badge Baca Intent sudah kamu punya."], "a lower mark");
    // a second mission, low: no badge, and why; then again, higher: XP up and a level gained
    S = { xp: 128, badges: ["intent"], m: { m1: { score: 100 }, m2: { score: 28 } } };
    equal(labWhy(page, S, MISSIONS).whyLines("m2", 28, 0, 100, true, ["intent"])[2], "Badge Tukang SERP belum dapat. Syaratnya: Misi 2 dengan nilai 80 atau lebih.", "a badge not earned");
    S = { xp: 185, badges: ["intent", "serp"], m: { m1: { score: 100 }, m2: { score: 85 } } };
    equal(labWhy(page, S, MISSIONS).whyLines("m2", 85, 28, 128, false, ["intent"]),
      ["Nilai kali ini 85, lebih tinggi dari nilai terbaikmu (28). XP misi ini naik menjadi 85.", "Total XP: 185. Naik level: dari Anak Magang ke Copywriter Junior. Kurang 165 XP lagi ke SEO Specialist.",
       "Badge baru: Tukang SERP."], "a higher mark");
    // the top level: nothing further to reach
    S = { xp: 950, badges: [], m: { m3: { score: 90 } } };
    equal(labWhy(page, S, MISSIONS).whyLines("m3", 90, 0, 860, true, [])[1], "Total XP: 950. Naik level: dari GEO Architect ke Kepala Lab.", "the last level");
    // The box is filled in after the badges of the mission are given, and sits over the button to the next mission.
    ok(/setTimeout\(function \(\) \{ whyBox\(id, xp, prev, xpBefore, first, had\); \}, 0\);/.test(page), "the box is made before the mission's badges are given");
    var boxFn = labPart(page, /function whyBox\([\s\S]*?\n\}/, "whyBox");
    ok(/if \(cur !== id \|\| !S\.m\[id\]\) return;/.test(boxFn), "the box could show on another mission's page");
    ok(/var nb = el\("btnNext"\) \|\| el\("btnReport2"\), row = nb && nb\.parentNode;/.test(boxFn) && /row\.parentNode\.insertBefore\(box, row\)/.test(boxFn), "the box is not put over the button to the next mission");
    ok(/esc\(t\)/.test(boxFn), "the lines are put on the page unescaped");
  });

  /* ---- Tasks 16 to 18: Ruang Rancang, Ruang Usaha, Meja Sekretaris -------------------
     Moved here from kantor/tests.js with the labs, and P5: a mission's first
     check marks only what the student chose; the right answers, what was
     missed and the reasons come from the second. */
  /* Ruang Rancang, Ruang Usaha and Meja Sekretaris are built alike: every
     mission has a weight and one badge, given at 75 or more. Meja Sekretaris
     calls its missions "tugas". */
  [["perancangan-web/", "Misi", 8], ["kewirausahaan/", "Misi", 10], ["kesekretariatan/", "Tugas", 7]].forEach(function (c) {
    var lab = c[0], Word = c[1], word = c[1].toLowerCase(), count = c[2], name = lab.replace("/", "");
    function run(page, S, MISSIONS) {
      var src = [labPart(page, /var LEVELS = \[[\s\S]*?\n\];/, "LEVELS"), labPart(page, /var BADGES = \[[\s\S]*?\n\];/, "BADGES"), labPart(page, /var BADGE_MIN = \d+;/, "BADGE_MIN"),
                 labPart(page, /function levelOf\(xp\) \{[\s\S]*?\n\}/, "levelOf"), labPart(page, /function inArr\([\s\S]*?\}/, "inArr"),
                 labPart(page, /function nilaiAkhir\(\) \{[\s\S]*?\n\}/, "nilaiAkhir"), labPart(page, /function whyLines\([\s\S]*?\n\}/, "whyLines")].join("\n");
      var box = { S: S, MISSIONS: MISSIONS };
      vm.runInNewContext(src + "\nthis.whyLines = whyLines; this.BADGES = BADGES; this.LEVELS = LEVELS; this.BADGE_MIN = BADGE_MIN;", box);
      return box;
    }
    // The lab's own missions, as far as these tests need them: id, no, bobot, badge.
    function missions(page) {
      var out = [], re = /\n  id: "(\w+)", blok: \d+, no: (\d+), bobot: (\d+)[\s\S]*?\n  badge: "(\w+)"/g, m;
      while ((m = re.exec(page))) out.push({ id: m[1], no: Number(m[2]), bobot: Number(m[3]), badge: m[4] });
      return out;
    }
    test(name + ": has Cara bermain, and what it says is what the lab does", function () {
      var page = text(lab + "index.html"), M = missions(page);
      ok(/<button id="btnHow">Cara bermain<\/button>/.test(page), "no button for Cara bermain");
      var rules = labBox(page, ["var LEVELS", "var BADGES", "aturanLab"], { MISSIONS: missions(page), BADGE_MIN: Number(/var BADGE_MIN = (\d+);/.exec(page)[1]) }).aturanLab(), all = JSON.stringify(rules);
      equal(rules.filter(function (r) { return r.judul; }).map(function (r) { return r.judul; }), ["Nilai dan poin", "Nilai akhir terbobot", "Level", "Badge", Word + " terkunci", "Tersimpan di mana"], "parts");
      ok(/nilai 75 atau lebih/.test(all) && /sesudah pemeriksaan kedua/.test(all) && /jumlah semua bobot 100%/.test(all), "the mark for a badge, the second check, or the weights");
      equal(M.length, count, "missions read from the page");
      equal(M.reduce(function (t, m) { return t + m.bobot; }, 0), 100, "the weights add up to 100, as Cara bermain says");
      var box = run(page, { xp: 0, badges: [], m: {} }, M);
      equal(box.BADGES.map(function (b) { return b.id; }), M.map(function (m) { return m.badge; }).concat(["lengkap"]), "one badge for each mission, and one for all of them");
      // The mark for a badge: one number, used by done() and said by Cara bermain; no mission asks for another.
      equal(box.BADGE_MIN, 75, "the mark for a badge");
      ok(/if \(m\.badge && sc >= \((at|badgeAt) \|\| BADGE_MIN\)\) award\(m\.badge\);/.test(page), "done() does not use that number");
      (page.match(/\n\s+done\(m, [^\n]*/g) || []).forEach(function (call) { ok(/done\(m, sc, (data|\{[^{}]*\})\);/.test(call), "a mission sets its own mark for the badge:" + call); });
      var finish = labPart(page, /function finish\(id, score, data\) \{[\s\S]*?\n\}/, "finish");
      ok(/score: Math\.max\(prev, Math\.round\(score\)\)/.test(finish) && /for \(var k in S\.m\) S\.xp \+= S\.m\[k\]\.score;/.test(finish), "finish() no longer keeps the best mark and adds them up");
      ok(/=== MISSIONS\.length\) award\("lengkap"\);/.test(finish), "the badge for all missions is not given when all are done");
      ok(/function unlocked\(i\) \{ return i === 0 \? true : !!S\.m\[MISSIONS\[i - 1\]\.id\]; \}/.test(page), "a mission no longer opens once the one before is marked");
      ok(/if \(r\) t \+= r\.score \* m\.bobot \/ 100;/.test(labPart(page, /function nilaiAkhir\(\) \{[\s\S]*?\n\}/, "nilaiAkhir")), "the weighted mark is no longer mark times weight");
    });
    test(name + ": says what just happened after a " + word + ", and why not", function () {
      var page = text(lab + "index.html"), M = missions(page), a = M[0], b = M[1], z = M[M.length - 1];
      var L1 = "Level: " , S, lines, box;
      // the first time, under 75: points, the weighted mark, the badge not given and why, the next one opens
      S = { xp: 60, badges: [], m: {} }; S.m[a.id] = { score: 60 };
      box = run(page, S, M);
      var badge = function (id) { return box.BADGES.filter(function (x) { return x.id === id; })[0].t; };
      lines = box.whyLines(a, 60, { prev: 0, first: true, xp: 0, had: [] });
      equal(lines[0], "Nilai kali ini 60, jadi kamu dapat 60 poin dari " + word + " ini.", "the first time");
      equal(lines[1], "Total poin: 60. Level: " + box.LEVELS[0].t + ". Kurang " + (box.LEVELS[1].at - 60) + " poin lagi ke " + box.LEVELS[1].t + ".", "points and level");
      equal(lines[2], Word + " ini berbobot " + a.bobot + "%. Nilai akhir terbobotmu sekarang " + Math.round(60 * a.bobot / 100 * 10) / 10 + ".", "the weighted mark");
      equal(lines[3], "Badge " + badge(a.badge) + " belum dapat. Syaratnya: nilai 75 atau lebih di " + word + " ini.", "the badge not given");
      equal(lines[4], Word + " " + b.no + " sekarang terbuka.", "the next one");
      equal(lines.length, 5, "lines");
      // again, higher: the badge comes; again, lower: nothing is lost
      S = { xp: 88, badges: [a.badge], m: {} }; S.m[a.id] = { score: 88 };
      lines = run(page, S, M).whyLines(a, 88, { prev: 60, first: false, xp: 60, had: [] });
      equal([lines[0], lines[3], lines.length], ["Nilai kali ini 88, lebih tinggi dari nilai terbaikmu (60). Poin " + word + " ini naik menjadi 88.", "Badge baru: " + badge(a.badge) + ".", 4], "a higher mark");
      lines = run(page, S, M).whyLines(a, 50, { prev: 88, first: false, xp: 88, had: [a.badge] });
      equal([lines[0], lines[3]], ["Nilai kali ini 50. Nilai terbaikmu di " + word + " ini 88, jadi poin " + word + " ini tetap 88.", "Badge " + badge(a.badge) + " sudah kamu punya."], "a lower mark");
      // the last one: a level gained, and the badge for all of them
      S = { xp: 0, badges: M.map(function (m) { return m.badge; }).concat(["lengkap"]), m: {} };
      M.forEach(function (m) { S.m[m.id] = { score: 80 }; S.xp += 80; });
      lines = run(page, S, M).whyLines(z, 80, { prev: 0, first: true, xp: S.xp - 80, had: S.badges.slice(0, -2) });
      equal(lines.slice(3), ["Badge baru: " + badge(z.badge) + ".", "Badge baru: " + badge("lengkap") + ". Semua " + word + " sudah kamu kerjakan."], "the last one");
      ok(/^Total poin: \d+\. (Naik level: dari .+ ke .+\.|Level: .+\.)/.test(lines[1]), "the level line");
      // The box: made after the badge is given, over the button to the next one, and only on this mission's page.
      var done = labPart(page, /function done\(m, sc, data, \w+\) \{[\s\S]*?\n\}/, "done");
      ok(/var before = \{ prev: S\.m\[m\.id\] \? S\.m\[m\.id\]\.score : 0, first: !S\.m\[m\.id\], xp: S\.xp, had: S\.badges\.slice\(\) \};\n  finish\(/.test(done), "what was there before is not noted before finish()");
      ok(done.indexOf("award(m.badge);") < done.indexOf("whyBox(m, Math.round(sc), before);"), "the box is made before the badge is given");
      var boxFn = labPart(page, /function whyBox\([\s\S]*?\n\}/, "whyBox");
      ok(/if \(cur !== m\.id \|\| !S\.m\[m\.id\] \|\| !el\("after"\)\) return;/.test(boxFn) && /el\("after"\)\.parentNode\.insertBefore\(box, el\("after"\)\);/.test(boxFn) && /esc\(t\)/.test(boxFn), "where the box goes, or its lines are unescaped");
    });
  });

  [["perancangan-web/", "Misi", 20], ["kewirausahaan/", "Misi", 16], ["kesekretariatan/", "Tugas", 18]].forEach(function (c) {
    var lab = c[0], Word = c[1], terms = c[2], name = lab.replace("/", "");
    test(name + ": loads the kit by its one line, guards every call, and keeps no pop-up of its own", function () {
      var page = text(lab + "index.html");
      usesKitProperly(page, name);
      ok(!/function howTo\(\)/.test(page), "its own Cara bermain is still there beside the kit's");
      ok(/if \(window\.LabKit\) \{ LabKit\.pasang\(PANDUAN\); el\("btnHow"\)\.onclick = caraBuka; \} else el\("btnHow"\)\.hidden = true;/.test(page) && /el\("btnPanduan"\)\.onclick = kamusBuka;/.test(page), "Cara bermain or Panduan istilah does not open the kit");
    });
    test(name + ": P5: no place shows a right answer, a missed item or an answer's reason before the second check", function () {
      var page = text(lab + "index.html");
      ok(/function ungkap\(\) \{ var r = S\.m\[cur\]; return !!\(r && r\.attempts >= 1\); \}/.test(page), "the first check is not told from the others");
      ok(!/w\.hidden = false;/.test(page) && !/w0\.hidden = false;/.test(page), "a reason is shown without asking which check this is");
      // Lines that mark only what the student chose (each sits inside a test that the item was picked); every other mark must ask.
      var own = [/else if \(amb2\) bs\[i\]\.className = "miss";/, /if \(o\.val\) \{ good\+\+; b\.classList\.add\("right"\); \} else b\.classList\.add\("wrong"\);/,
                 /if \(m\.docs\[j\]\.ok\) \{ benar\+\+; chip\.classList\.add\("right"\); \}/, /if \(inArr\(vDok\._sel, t2\)\) bs\[b2\]\.classList\.add\(inArr\(c\.docs, t2\) \? "right" : "wrong"\);/];
      (page.match(/[^\n]*classList\.add\("(right|part|miss)"\)[^\n]*/g) || []).concat(page.match(/[^\n]*className = [^\n]*"(right|miss)"[^\n]*/g) || []).forEach(function (line) {
        ok(/ungkap\(\)|buka \|\||\(buka \|\|/.test(line) || own.some(function (re) { return re.test(line); }), "a right answer marked without asking which check this is: " + line.trim());
      });
      (page.match(/[^\n]*(Yang benar: |Urutan yang benar)[^\n]*/g) || []).forEach(function (line) { ok(/ungkap\(\)/.test(line), "the answer said in words on any check: " + line.trim()); });
    });
    test(name + ": the card: on the first check which are wrong and one tip; the reasons from the second", function () {
      var page = text(lab + "index.html"), K = LabKit._;
      var M = [{ id: "a1", no: 1, title: "Satu" }, { id: "a2", no: 2, title: "Dua" }];
      var cs = [{ w: 1, got: 1, t: "Butir 1", why: "" }, { w: 2, got: 0, t: "Butir 2", why: "Jawaban yang tepat adalah B, karena..." }, { w: 3, got: 0.5, t: "Urutan tahapan: 2 dari 5 tepat", why: "Urutan yang benar: ..." }];
      function card(attempts) {
        var box = labBox(page, ["kalimat", "umpanCek"], { MISSIONS: M, S: { m: { a1: { attempts: attempts } } }, lastCs: cs.slice(), whyLines: function () { return ["Poin naik."]; } });
        return box.umpanCek(M[0], 60, {});
      }
      var first = card(1), second = card(2);
      equal(K.periksaUmpan(first), "", "the kit would refuse the card");
      equal(first.hasil, "sebagian", "the result follows the mark");
      equal(first.butir.map(function (b) { return [b.ok, b.apa, b.kenapa]; }), [[true, Word + " 1: Butir 1", undefined], [false, Word + " 1: Butir 2", undefined], [false, Word + " 1: Urutan tahapan", undefined]], "the first check: no reason");
      equal(first.tips, "Pikirkan lagi butir yang bertanda ×, lalu periksa sekali lagi. Alasannya muncul sesudah pemeriksaan kedua.", "the first check's tip");
      equal(second.butir.map(function (b) { return b.kenapa; }), [undefined, "Jawaban yang tepat adalah B, karena...", "Urutan yang benar: ..."], "the second check: the reasons");
      equal(labBox(page, ["kalimat"]).kalimat("belum tepat"), "Belum tepat.", "a short reason as a sentence");
      equal([second.tips, second.berubah, second.nilai, second.judul], ["Baca alasan tiap butir yang bertanda × sebelum lanjut.", ["Poin naik."], "60 poin", Word + " 1"], "the second check's tip, and the card's lines");
      var right = labBox(page, ["kalimat", "umpanCek"], { MISSIONS: M, S: { m: { a1: { attempts: 1 } } }, lastCs: [cs[0]], whyLines: function () { return []; } }).umpanCek(M[0], 100, {});
      equal(right.tips, "Lanjut ke " + Word + " 2: Dua.", "all right: the next one");
      ok(/function scoreBox\(sc, cap, cs\) \{\n  lastCs = cs;/.test(page) && (page.match(/scoreBox\(sc, /g) || []).length === (page.match(/\n\s+done\(m, /g) || []).length + 1, "the card does not get the checks shown with every mark");
      ok(/lastCs = null;/.test(labPart(page, /function umpanCek\(m, sc, b\) \{[\s\S]*?\n\}/, "umpanCek")), "one mission's checks could reach another's card");
      var none = labBox(page, ["kalimat", "umpanCek"], { MISSIONS: M, S: { m: { a1: { attempts: 1 } } }, lastCs: null, whyLines: function () { return []; } }).umpanCek(M[0], 40, {});
      equal([none.hasil, none.butir.length, none.tips.indexOf("Pikirkan lagi") === 0], ["sebagian", 0, true], "a mark without checks still says it is not right yet");
    });
    test(name + ": Panduan istilah and the Kamus are one list; steps, questions, the report and Export", function () {
      var page = text(lab + "index.html");
      var box = labBox(page, ["var ISTILAH", "var PANDUAN"], { aturanLab: function () { return []; }, laporan: function () { return ""; } }), P = box.PANDUAN;
      equal([box.ISTILAH.length, P.kamus.length, P.langkah.length, P.refleksi.length], [terms, terms, 5, 3], "terms, steps and questions");
      ok(page.indexOf("var ISTILAH = [") < page.indexOf("var PANDUAN = {"), "the list of terms comes after the block that reads it: the page stops at load");
      ok(P.kamus.every(function (t) { return /^[A-Z0-9]/.test(t.arti); }), "a meaning does not begin with a capital");
      ok(/function panduan\(\) \{\n  var html = "<h2>[^<]+<\/h2>", kel = "";\n  ISTILAH\.forEach/.test(page), "Panduan istilah is not drawn from the same list as the Kamus");
      sentencesShort(P.langkah.map(function (l) { return l.teks; }).concat(P.refleksi), name);
      ok(/if \(window\.LabKit\) LabKit\.rapor\(\{ di: el\("sheet"\) \}\);\n\}/.test(labPart(page, /function rapor\(\) \{[\s\S]*?\n\}/, "rapor")) && /teksRapor: function \(\) \{ return laporan\(\); \}/.test(page), "the report");
      ok(/if \(window\.LabKit\) isi\.labkit = LabKit\.ekspor\(\);/.test(page) && /if \(o\.labkit && window\.LabKit\) LabKit\.impor\(o\.labkit\);\s*delete o\.labkit;/.test(page), "Export and Import");
    });
  });
  test("kesekretariatan: the caution on transfer limits is still in Panduan istilah and on the transfer terms", function () {
    var page = text("kesekretariatan/index.html");
    ok(/<p class="hint">Batas nominal dan biaya setiap layanan transfer berubah dari waktu ke waktu\./.test(page), "Panduan istilah lost its caution");
    ok((page.match(/Batas nominal dan biayanya berubah dari waktu ke waktu; periksa ketentuan yang berlaku\./g) || []).length === 2, "the Kamus's transfer terms lost the caution");
  });

  /* ---- Task 22: Studio UMKM --------------------------------------------------------
     Partly moved here from kantor/tests.js with the lab. Studio UMKM moves the
     partner's numbers by the week's share of points. It says "Anda" to the
     student, and so do its new texts. Its functions are written function x(){,
     with no space, so it has its own reader. */
  var UMKM = "pemasaran-digital/index.html";
  function umkmFn(page, name) { return labPart(page, new RegExp("function " + name + "\\([^)]*\\)\\{[\\s\\S]*?\\n\\}"), name); }
  function umkmConst(page, name) { return labPart(page, new RegExp("const " + name + " = [\\[{][\\s\\S]*?\\n[\\]}];"), name); }
  // The lab's own data and marking, with a made-up page: answer() sets what the student chose.
  function umkmLab(page, withKit) {
    var a = page.indexOf("const BOBOT"), z = page.indexOf("let S = null;");
    ok(a > 0 && z > a, "the lab's data is not where it was");
    var src = [page.slice(a, z), "let S = null;", labPart(page, /const mitra = \(\)=>[^\n]*/, "mitra"), labPart(page, /const esc = [^\n]*/, "esc"),
      umkmConst(page, "LATIHAN"), umkmConst(page, "TIPS")].concat(["langkahAktif", "periksa", "umpanLangkah", "tandai", "pesanKosong"].map(function (n) { return umkmFn(page, n); }));
    var A = {}, el = {}, label = { classList: { add: function () {} } }, box = { cards: [] };
    box.window = box;
    if (withKit) box.LabKit = { umpan: function (u) { box.cards.push(u); } };
    box.answer = function (x) { A = x; el = { umpan: { innerHTML: "" }, btnPeriksa: {}, btnLanjut: { scrollIntoView: function () {} }, kartuLangkah: {}, inAngka: { value: String(x.v) } }; };
    box.ownBox = function () { return el.umpan.innerHTML; };
    box.document = {
      querySelector: function (s) {
        if (s === "input[name=o]:checked") return { value: String(A.i), closest: function () { return label; } };
        var g = /^input\[name=g(\d+)\]:checked$/.exec(s);
        return g ? { value: String(A.g[+g[1]]) } : label;
      },
      querySelectorAll: function (s) {
        if (s === "input[name=o]:checked") return A.pick.map(function (i) { return { value: String(i) }; });
        if (s === ".pasangan select") return A.sel.map(function (v, i) { return { value: String(v), dataset: { i: String(i) } }; });
        if (s === "#alok input[type=range]") return Object.keys(A.v).map(function (k) { return { value: String(A.v[k]), dataset: { k: k } }; });
        return [];
      },
      getElementById: function (id) { return el[id]; }
    };
    vm.createContext(box);
    vm.runInContext(src.join("\n") + "\nthis.run = function (st) { S = st; const l = langkahAktif(); if (l.urutan && !S._urut) S._urut = l.urutan.map((t,i)=>({t,i})); periksa(l); return S; };" +
      " this.step = function (st) { S = st; return langkahAktif(); }; this.MISI = MISI; this.MITRA = MITRA; this.BOBOT = BOBOT; this.LATIHAN = LATIHAN; this.TIPS = TIPS;", box);
    var run = box.run;
    box.run = function (st) { if (A.urut) st._urut = A.urut.map(function (x) { return { t: x.t, i: x.i }; }); return run(st); };
    box.state = function (mitraId, mk, lk, hint) {
      var skor = {}; Object.keys(box.BOBOT).forEach(function (k) { skor[k] = { p: 0, m: 0 }; });
      return { mitraId: mitraId, misiKe: mk, langkahKe: lk, skor: skor, riwayat: [], _petunjuk: !!hint };
    };
    return box;
  }
  // The strongest and the weakest answer of a step, and the texts that would name the strongest.
  function umkmAnswers(l) {
    function by(list, f) { return list.map(function (o, i) { return i; }).sort(function (x, y) { return f(list[y]) - f(list[x]); }); }
    if (l.tipe === "single") { var s = by(l.opsi, function (o) { return o.pts; }); return { strong: { i: s[0] }, weak: { i: s[s.length - 1] }, key: [l.opsi[s[0]].t] }; }
    if (l.tipe === "multi") {
      var good = by(l.opsi, function (o) { return o.ok ? 1 : 0; }), bad = good.slice().reverse();
      return { strong: { pick: good.slice(0, l.jml) }, weak: { pick: bad.slice(0, l.jml) }, key: good.filter(function (i) { return l.opsi[i].ok && bad.slice(0, l.jml).indexOf(i) < 0; }).map(function (i) { return l.opsi[i].t; }) };
    }
    if (l.tipe === "urut") return { strong: { urut: l.urutan.map(function (t, i) { return { t: t, i: i }; }) }, weak: { urut: l.urutan.map(function (t, i) { return { t: t, i: i }; }).reverse() }, key: ["Urutan acuan"] };
    if (l.tipe === "pasangan") return { strong: { sel: l.baris.map(function (b) { return b.benar; }) }, weak: { sel: l.baris.map(function (b) { return (b.benar + 1) % b.opsi.length; }) }, key: l.baris.map(function (b) { return b.opsi[b.benar]; }) };
    if (l.tipe === "alokasi") {
      var v = {}, left = 100;
      l.kunci.forEach(function (k) { v[k] = l.rentang[k][0]; left -= v[k]; });
      l.kunci.forEach(function (k) { var d = Math.min(left, l.rentang[k][1] - v[k]); v[k] += d; left -= d; });
      var w = {}; l.kunci.forEach(function (k, i) { w[k] = i ? 0 : 100; });
      return { strong: { v: v }, weak: { v: w }, key: [] };
    }
    if (l.tipe === "angka") return { strong: { v: l.jawab }, weak: { v: l.jawab + 10 }, key: [] };
    if (l.tipe === "gabung") {
      var top = l.grup.map(function (g) { return by(g.opsi, function (o) { return o.pts; }); });
      return { strong: { g: top.map(function (s) { return s[0]; }) }, weak: { g: top.map(function (s) { return s[s.length - 1]; }) }, key: l.grup.map(function (g, i) { return g.opsi[top[i][0]].t; }) };
    }
    throw new Error("a kind of step the test does not know: " + l.tipe);
  }

  test("umkm: loads the kit by its one line, guards every call, and keeps no pop-up of its own", function () {
    var page = text(UMKM);
    usesKitProperly(page, "pemasaran-digital");
    ok(!/function caraBermain\(/.test(page) && !/id="caraIsi"/.test(page), "its own Cara bermain is still there beside the kit's");
    ok(/<button class="btn btn-kecil" id="btnCara">Cara bermain<\/button>/.test(page), "no button for Cara bermain");
    ok(/if\(window\.LabKit\)\{ LabKit\.pasang\(PANDUAN\); document\.getElementById\("btnCara"\)\.onclick=\(\)=>LabKit\.buka\("cara"\); \}\nelse document\.getElementById\("btnCara"\)\.hidden=true;/.test(page),
      "the button Cara bermain does not open the kit, or shows without it");
  });
  test("umkm: the rules give the numbers the lab marks with, and say Anda", function () {
    var page = text(UMKM), week = umkmFn(page, "layarHasilMinggu"), box = {};
    vm.runInNewContext(umkmFn(page, "aturanUmkm") + "\nthis.f = aturanUmkm;", box);
    var rules = box.f(), all = JSON.stringify(rules);
    equal(rules.map(function (r) { return r.judul; }), ["Poin", "Umpan balik", "Akun mitra", "Lencana", "Mengulang minggu", "Nilai simulasi", "Tersimpan di mana"], "parts");
    ok(!/\b[Kk]amu\b/.test(all) && /\bAnda\b/.test(all), "this lab says Anda; its rules do not");
    // The rules of the week, as the lab has them, and as the rules say them.
    ok(/S\.metrik\.er \+ \(rasio-0\.55\)\*0\.9/.test(week) && /S\.metrik\.pesanan \+ \(rasio-0\.4\)\*9/.test(week) && /S\.metrik\.konsistensi \+ \(rasio-0\.5\)\*28/.test(week), "how the partner's numbers move changed");
    ok(/S\.metrik\.pengikut \+= Math\.round\(basis\*\(0\.3\+1\.5\*rasio\)\);/.test(week), "followers no longer always grow");
    ok(/di atas 55%/.test(all) && /di atas 40%/.test(all) && /di atas 50%/.test(all) && /Pengikut selalu bertambah/.test(all), "the rules give other limits");
    ok(/if\(rasio>=0\.8\)\{ const nm="Lencana "\+mi\.judul;/.test(week) && /Syaratnya: 80% poin minggu itu atau lebih/.test(all), "the badge of a week");
    ok(/if\(S\._petunjuk\)\{ dapat=dapat\*0\.75;/.test(page) && /\(!mi\.ujian && l\.petunjuk\)/.test(page) && /memotong 25% poin langkah itu\. Di minggu ujian tidak ada petunjuk/.test(all), "the cost of a hint");
    ok(/function huruf\(n\)\{ return n>=86\?"A":n>=76\?"B\+":n>=71\?"B":n>=66\?"C\+":n>=56\?"C":n>=41\?"D":"E"; \}/.test(page) && /A mulai 86, B\+ mulai 76, B mulai 71, C\+ mulai 66, C mulai 56, D mulai 41, dan E di bawah itu/.test(all), "the grades");
    ok(/total \+= pct\*BOBOT\[k\]\/100;/.test(page), "the final mark is no longer share times weight");
    ok(/r\.forEach\(x=>\{ if\(S\.skor\[x\.sub\]\)\{S\.skor\[x\.sub\]\.p-=x\.dapat; S\.skor\[x\.sub\]\.m-=x\.maks;\} \}\);/.test(page) && /Yang dihitung hasil yang baru, bukan yang terbaik\./.test(all), "repeating a week");
    ok(/Jawaban terkuat tidak disebut, karena minggu bisa diulang\./.test(all), "the rules do not say why the card names no answer");
  });
  test("umkm: the weekly report says why the partner's numbers moved", function () {
    var page = text(UMKM), week = umkmFn(page, "layarHasilMinggu"), box = {};
    vm.runInNewContext(umkmFn(page, "kenapaMinggu") + "\nthis.f = kenapaMinggu;", box);
    var before = { er: 1.2, pesanan: 4, konsistensi: 35 };
    equal(box.f(0.6, "Brief", before, { er: 1.2, pesanan: 6, konsistensi: 38 }),
      ["Minggu ini Anda mendapat 60% poin. Angka akun mitra bergerak mengikuti persentase itu.", "Pengikut selalu bertambah. Makin tinggi persentase poin, makin banyak tambahannya.",
       "Engagement rate tetap. Batasnya 55% poin: di atas itu naik, di bawah itu turun.", "Pesanan per minggu naik. Batasnya 40% poin.", "Konsistensi merek naik. Batasnya 50% poin.",
       "Lencana Brief belum dapat. Syaratnya: 80% poin minggu ini atau lebih."], "a middling week");
    equal(box.f(0.8, "Brief", before, { er: 1.4, pesanan: 8, konsistensi: 43 }).slice(-1), ["Lencana Brief didapat, karena poin minggu ini 80% atau lebih."], "a good week");
    equal(box.f(0.2, "Brief", before, { er: 0.9, pesanan: 2, konsistensi: 27 }).slice(2, 5).map(function (l) { return l.split(".")[0]; }), ["Engagement rate turun", "Pesanan per minggu turun", "Konsistensi merek turun"], "a poor week");
    // Up or down is read from the numbers themselves, so it cannot disagree with the table under it.
    ok(/kenapaMinggu\(rasio, mi\.judul, lama, S\.metrik\)\.map\(x=>`<li>\$\{esc\(x\)\}<\/li>`\)/.test(week), "the report does not show the lines, or shows them unescaped");
    ok(week.indexOf("const lama={...S.metrik};") < week.indexOf("S.metrik.pengikut +="), "the numbers from before the week are not kept");
    ok(/\$\{window\.LabKit\?`<small>Aturan lengkapnya ada di tombol Cara bermain\.<\/small>`:""\}/.test(week), "without the kit, the report points to a button that is hidden");
  });
  test("umkm: P5: no step names its strongest answer, on the card or in the lab's own box; the reason for the choice stays; marks as before", function () {
    var page = text(UMKM), kit = umkmLab(page, true), own = umkmLab(page, false), steps = 0;
    ["Jawaban terkuat: ", "Yang seharusnya masuk", "Urutan acuan", "seharusnya: \"+"].forEach(function (t) { ok(page.indexOf(t) < 0, "the page still names the answer: " + t); });
    kit.MITRA.forEach(function (m) {
      kit.MISI.forEach(function (mi, mk) {
        mi.langkah.forEach(function (_, lk) {
          var l = kit.step(kit.state(m.id, mk, lk)), ans = umkmAnswers(l), where = m.id + ", minggu " + mi.minggu + ", langkah " + (lk + 1);
          steps++;
          ["strong", "weak"].forEach(function (kind) {
            kit.answer(ans[kind]); own.answer(ans[kind]);
            var n = kit.cards.length, a = kit.run(kit.state(m.id, mk, lk)), b = own.run(own.state(m.id, mk, lk)), card = kit.cards[n], box = own.ownBox();
            equal(JSON.stringify(a.riwayat), JSON.stringify(b.riwayat), where + ": the mark with the kit and without it");
            equal(kit.cards.length, n + 1, where + ": one card");
            equal(K.periksaUmpan(card), "", where + ": the kit would refuse the card");
            var r = a.riwayat[0], whole = JSON.stringify(card);
            if (kind === "strong") equal([card.hasil, r.dapat, card.butir.every(function (x) { return x.ok; })], ["benar", r.maks, true], where + ": the strongest answer");
            else {
              ok(card.hasil !== "benar" && card.butir.some(function (x) { return !x.ok; }), where + ": a weak answer is not marked down");
              ans.key.forEach(function (t) { ok(whole.indexOf(t) < 0 && box.indexOf(t) < 0, where + ": names the strongest answer: " + t); });
            }
            if (l.tipe === "single") equal(card.butir[0].kenapa, l.opsi[ans[kind].i].fb, where + ": the reason for the choice");
          });
        });
      });
    });
    equal(steps, kit.MITRA.length * 37, "every step of every partner");
  });
  test("umkm: the card after a step: what it looked at, its one tip, and what changed", function () {
    var page = text(UMKM), kit = umkmLab(page, true);
    function card(mk, lk, ans, hint) { kit.answer(ans); kit.run(kit.state("pempek", mk, lk, hint)); return kit.cards[kit.cards.length - 1]; }
    var l = kit.step(kit.state("pempek", 0, 0)), weak = umkmAnswers(l).weak, c = card(0, 0, weak);
    equal([c.misi, c.judul, c.butir[0].apa, c.butir[0].saran, c.tips, c.berubah], ["m0", "Minggu 1 · langkah 1", "Target pasar", kit.LATIHAN["1.1"], kit.TIPS["1.1"], ["Poin langkah ini masuk ke Sub-CPMK 1.1."]], "a weak answer in week 1");
    ok(/ dari 6 poin$/.test(c.nilai), "the points: " + c.nilai);
    c = card(0, 2, umkmAnswers(kit.step(kit.state("pempek", 0, 2))).weak);
    ok(c.butir.every(function (b) { return b.apa.indexOf("Isi company profile: ") === 0; }) && c.berubah.slice(-1)[0] === "Ini langkah terakhir minggu ini. Sesudah Lanjut, laporan ke mitra menunjukkan angka akunnya.", "each choice of several, and the last step of a week");
    c = card(2, 2, umkmAnswers(kit.step(kit.state("pempek", 2, 2))).weak);
    ok(c.tips.indexOf("Rentang ini berasal dari perilaku audiens mitra") === 0 && c.butir[0].apa === "Porsi content pillar: Edukasi", "sharing the pillars: the tip is the lab's note on the ranges");
    c = card(0, 0, umkmAnswers(l).strong, true);
    ok(c.hasil === "benar" && c.berubah[1].indexOf("Poin dipotong 25% karena petunjuk dibuka.") === 0, "with a hint: right is still right, and the cut is under what changed");
    c = card(4, 0, umkmAnswers(kit.step(kit.state("pempek", 4, 0))).weak);
    equal([c.judul, c.tips, c.berubah[0]], ["Minggu 8 · langkah 1", kit.TIPS["1.1"], "Poin langkah ini masuk ke Sub-CPMK 1.1."], "an exam step counts for its own Sub-CPMK");
  });
  test("umkm: Cara bermain's steps, its Kamus, three questions, the report and Export", function () {
    var page = text(UMKM), box = {};
    vm.runInNewContext([umkmConst(page, "KAMUS"), umkmConst(page, "REFLEKSI"), umkmConst(page, "LATIHAN"), umkmConst(page, "TIPS"),
      labPart(page, /var PANDUAN = \{[\s\S]*?\n\};/, "PANDUAN")].join("\n") + "\nthis.P = PANDUAN; this.REFLEKSI = REFLEKSI; this.LATIHAN = LATIHAN; this.TIPS = TIPS;",
      Object.assign(box, { aturanUmkm: function () { return []; }, S: null, teksLaporan: function () { return "x"; } }));
    var P = box.P, menu = /path: "pemasaran-digital\/",[\s\S]*?c: "(#\w+)"/.exec(text("index.html"));
    equal([P.id, P.warna, P.langkah.length, P.refleksi.length, P.kamus.length], ["studioumkm", menu && menu[1], 5, 3, 16], "the block");
    equal(P.kamus.map(function (t) { return t.istilah; }), ["STP", "USP", "Brand guideline", "Company profile", "Buyer persona", "Content pillar", "Content calendar", "Hook",
      "Engagement rate", "Jangkauan", "Pengikut", "Konsistensi merek", "SEO on-page", "Lead magnet", "Email marketing", "Sub-CPMK"], "the Kamus of PANDUAN.md section 4.9");
    var words = JSON.stringify([P.langkah, P.kamus, P.refleksi, box.TIPS, box.LATIHAN]);
    ok(!/\b[Kk]amu\b/.test(words) && !/\w+mu\b/.test(words.replace(/\b(ilmu|temu|bertemu|semua|jamu|tamu|ramu|kamus|Kamus)\b/g, "")), "this lab says Anda; a new text says kamu");
    sentencesShort(P.langkah.map(function (l) { return l.teks; }).concat(P.refleksi, Object.keys(box.TIPS).map(function (k) { return box.TIPS[k]; })), "umkm");
    equal(P.teksRapor(), "", "no report text before the semester ends");
    // Every step has a short name, and every Sub-CPMK it counts for has advice and a tip.
    var lab = umkmLab(page, false);
    lab.MISI.forEach(function (mi) {
      var names = mi.langkah.map(function (l) { return l.apa; });
      ok(names.every(function (n) { return typeof n === "string" && n.length >= 3 && n.length <= 30; }) && names.length === names.filter(function (n, i) { return names.indexOf(n) === i; }).length, "minggu " + mi.minggu + ": a step has no short name, or two have the same");
      mi.langkah.forEach(function (l) { var sub = l.sub || mi.sub; ok(box.LATIHAN[sub] && box.TIPS[sub], "minggu " + mi.minggu + ": no advice or tip for Sub-CPMK " + sub); });
    });
    equal(Object.keys(box.LATIHAN).sort(), Object.keys(lab.BOBOT).sort(), "advice for every Sub-CPMK of the weights");
    // The report: the lab's own, then the kit's three parts; the questions are shown once.
    var rep = umkmFn(page, "layarLaporan");
    ok(/esc\(LATIHAN\[k\]\)/.test(rep) && !/const saran=\{/.test(page), "the three things to practise do not come from LATIHAN");
    ok(/if\(window\.LabKit\) LabKit\.rapor\(\{ di: app \}\);/.test(rep) && /teksRapor: function\(\)\{ return S && S\.selesai \? teksLaporan\(\) : ""; \}/.test(page), "the kit's report, or its copied text");
    ok(/\$\{window\.LabKit\?"":`<h3 style="margin-top:1rem">Refleksi untuk dikumpulkan<\/h3>\n    <ol>\$\{REFLEKSI\.map\(/.test(rep), "the questions twice with the kit, or not at all without it");
    ok(/const t=teksLaporan\(\);/.test(rep), "Unduh laporan and Copy semua teks give different texts");
    ok(/const isi=JSON\.parse\(JSON\.stringify\(S\)\);\n  if\(window\.LabKit\) isi\.labkit = LabKit\.ekspor\(\);/.test(page) && /JSON\.stringify\(isi,null,2\), false\);/.test(page), "Simpan progres does not carry the kit's record");
    equal((page.match(/if\(d\.labkit && window\.LabKit\) LabKit\.impor\(d\.labkit\); delete d\.labkit;\n\s+S=d;/g) || []).length, 2, "Muat progres, from text and from a file, does not take the kit's record back");
  });

  /* ---- Task 24: all ten together --------------------------------------------------- */
  test("all ten: every lab of the menu, and Agensi Pemasaran, loads the kit by the same one line, with its own block of words", function () {
    var menu = text("index.html"), from = menu.indexOf("var LABS = ["), to = menu.indexOf("\n];", from);
    var labs = vm.runInNewContext("(" + menu.slice(from + "var LABS = ".length, to + 2) + ")").filter(function (l) { return !l.soon; })
      // the menu writes its names as HTML
      .map(function (l) { return { path: l.path, nm: l.nm.replace(/&amp;/g, "&"), c: l.c }; }).concat([{ path: "agensi-pemasaran/", nm: "Agensi Pemasaran", c: "#2547C8" }]);
    equal(labs.length, 10, "ten labs");
    var ids = [];
    labs.forEach(function (l) {
      var page = text(l.path + "index.html"), what = l.path.replace(/\/$/, "");
      usesKitProperly(page, what);
      ok(/LabKit\.pasang\(PANDUAN\)/.test(page) && /<button[^>]*>Cara bermain<\/button>/.test(page), what + ": the kit is not set up, or there is no button Cara bermain");
      ok(!/<h2[^>]*>Cara bermain<\/h2>/.test(page), what + ": a pop-up of its own for Cara bermain is still there");
      var b = /id: "(\w+)", nama: "([^"]+)", warna: "(#[0-9A-Fa-f]{6})"/.exec(page);
      ok(b, what + ": no block of words with id, nama and warna");
      if (!b) return;
      ids.push(b[1]);
      equal([b[2], b[3]], [l.nm, l.c], what + ": the name and colour the menu gives it");
    });
    equal(ids.filter(function (id, i) { return ids.indexOf(id) === i; }).length, 10, "two labs share a record on the device: " + ids.join(", "));
  });
  test("all ten: README.md and KANTOR.md say that the labs load the kit", function () {
    var r = text("README.md"), k = text("KANTOR.md");
    ok(/## Lab Kit/.test(r) && r.indexOf("`lab-kit/kit.js`") >= 0 && /node lab-kit\/tests\.js/.test(r) && /PANDUAN\.md/.test(r), "README.md has no part on the kit");
    ok(/## Menambah lab baru[\s\S]*lab-kit\/README\.md/.test(r), "README.md: adding a lab does not say how to load the kit");
    ok(k.indexOf("`lab-kit/kit.js`") >= 0 && /PANDUAN\.md/.test(k), "KANTOR.md does not say that the labs load the kit");
  });

  /* ---- Tema: one look and one menu for every game ------------------------------- */
  var GAMES = fs.readdirSync(ROOT).filter(function (d) { return fs.existsSync(path.join(ROOT, d, "index.html")) && ["kantor", "lab-kit", "progres"].indexOf(d) < 0; });
  test("tema: every game has its one line, first thing in the page, with its name", function () {
    ok(GAMES.length >= 19, "games found: " + GAMES.length);
    GAMES.forEach(function (d) {
      var p = text(d + "/index.html");
      ok(/\n<body>\n<script src="\.\.\/lab-kit\/tema\.js" data-nama="[^"]{3,24}"( data-beranda="1")?><\/script>\n/.test(p), d + ": the line is missing or not first (lab-kit/README.md, Tema)");
      equal((p.match(/lab-kit\/tema\.js"/g) || []).length, 1, d + ": lines that load the look");
      ok(!/D3 (Administrasi|Teknik)|\bSTr [A-Z]|Politeknik|Polsri/.test(p), d + ": a program or the campus is named");
    });
  });
  test("tema: every game but the recap page has Cara bermain and Kamus from the kit", function () {
    GAMES.filter(function (d) { return ["website-ke-google", "lencana"].indexOf(d) < 0; }).forEach(function (d) {
      var p = text(d + "/index.html");
      ok(p.indexOf('<script src="../lab-kit/kit.js"></script>') > 0 && /window\.LabKit\)[^\n]*LabKit\.pasang\(PANDUAN\)/.test(p) && /kamus: /.test(p), d);
    });
  });
  test("tema: it asks nothing from outside, its fonts are there and light, and it never touches a save", function () {
    var t = text("lab-kit/tema.js"), kb = ["archivo-black", "inter"].reduce(function (n, f) { ok(t.indexOf("font/" + f + ".woff2") > 0, f); return n + fs.statSync(path.join(ROOT, "lab-kit/font/" + f + ".woff2")).size; }, 0) / 1024;
    ok(kb < 80, "fonts: " + Math.round(kb) + " KB"); ok(fs.existsSync(path.join(ROOT, "lab-kit/font/LICENSE.txt")), "the fonts' licence");
    // One part may: it asks once for this page's own scripts afresh, and notes that under a name of its own.
    var i = t.indexOf("  /* On 23 Dec 2026"), j = t.indexOf("  root.Tema = {"), segar = t.slice(i, j); ok(i > 0 && j > i, "the part that refreshes scripts");
    ok(/"lab-segar\." \+ LAB/.test(segar) && /u\.indexOf\(asal \+ "\/"\) === 0/.test(segar) && (segar.match(/localStorage/g) || []).length === 2, "it asks for more than its own scripts");
    ok(!/https?:|localStorage|sessionStorage|fetch\(|XMLHttpRequest/.test(t.slice(0, i) + t.slice(j)), "it reaches outside, or into a save");
  });

  /* ---- Report ------------------------------------------------------------ */

  var failed = results.filter(function (r) { return !r.ok; }).length;
  results.forEach(function (r) {
    console.log((r.ok ? "ok    " : "FAIL  ") + r.name + (r.ok ? "" : "\n      " + r.reason));
  });
  console.log("\n" + (results.length - failed) + " passed, " + failed + " failed");
  process.exitCode = failed ? 1 : 0;
})();
