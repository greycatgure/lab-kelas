/* Tests for Kantor Lab Bisnis (see KANTOR.md, section 13).

     node kantor/tests.js                 one line per test; exit code 1 if any fails
     node kantor/tests.js --record-labs   write labs.sha256 again, after a lab was
                                          changed on purpose

   These tests read files; they never change one (except labs.sha256 with
   --record-labs). */
(function () {
  "use strict";

  var fs = require("fs"), path = require("path"), crypto = require("crypto"), vm = require("vm");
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
  function read(file) { return fs.readFileSync(path.join(ROOT, file)); }
  function text(file) { return read(file).toString("utf8"); }

  /* ---- Task 1: the labs are unchanged ------------------------------------
     Stage 1 opens the existing labs as they are. labs.sha256 holds a checksum
     of every lab's index.html, in the format of `shasum -a 256`. */

  var SUMS = "kantor/labs.sha256";

  // The labs of the menu: the LABS list in the root index.html (DAFTAR LAB).
  function menuLabs() {
    var page = text("index.html"), from = page.indexOf("var LABS = ["), to = page.indexOf("\n];", from);
    if (from < 0 || to < 0) throw new Error("DAFTAR LAB was not found in index.html");
    return vm.runInNewContext("(" + page.slice(from + "var LABS = ".length, to + 2) + ")");
  }
  function sha(buffer) { return crypto.createHash("sha256").update(buffer).digest("hex"); }
  function recorded() {
    return text(SUMS).split("\n").filter(function (l) { return l.trim(); }).map(function (l) {
      var m = /^([0-9a-f]{64})\s+(\S.*)$/.exec(l);
      if (!m) throw new Error("a line in labs.sha256 cannot be read: " + l);
      return { sum: m[1], file: m[2] };
    });
  }
  // The labs whose file differs from its recorded checksum. reader(file) gives the file's bytes.
  function changedLabs(reader) {
    return recorded().filter(function (r) { return sha(reader(r.file)) !== r.sum; })
                     .map(function (r) { return r.file.replace(/\/index\.html$/, ""); });
  }

  if (process.argv.indexOf("--record-labs") >= 0) {
    fs.writeFileSync(path.join(ROOT, SUMS), menuLabs().map(function (l) {
      var file = l.path + "index.html";
      return sha(read(file)) + "  " + file + "\n";
    }).join(""));
    console.log("labs.sha256 written for " + menuLabs().length + " labs.");
    return;
  }

  test("labs: every lab of the menu has a recorded checksum, and no other file has one", function () {
    equal(recorded().map(function (r) { return r.file; }).sort(),
          menuLabs().map(function (l) { return l.path + "index.html"; }).sort(), "files in labs.sha256");
  });
  test("labs: a lab's folder holds its index.html and nothing else", function () {
    menuLabs().forEach(function (l) {
      equal(fs.readdirSync(path.join(ROOT, l.path)).filter(function (f) { return f !== ".DS_Store"; }), ["index.html"], l.path);
    });
  });
  test("labs: unchanged since they were recorded", function () {
    var changed = changedLabs(read);
    ok(!changed.length, "changed: " + changed.join(", ") + ". If that was on purpose, run: node kantor/tests.js --record-labs");
  });
  test("labs: one changed byte in any lab is noticed, and the lab is named", function () {
    recorded().forEach(function (r) {
      var changed = changedLabs(function (file) {
        var bytes = Buffer.from(read(file));
        if (file === r.file) bytes[Math.floor(bytes.length / 2)] ^= 1;
        return bytes;
      });
      equal(changed, [r.file.replace(/\/index\.html$/, "")], "with one byte of " + r.file + " changed");
    });
  });

  /* ---- Task 3: budgets (KANTOR.md, section 8.4) ---------------------------
     map.js says which models each load needs. Here they are turned into files
     (a model, and the picture file it uses) and added up against the limits. */

  var KantorMap = require("./map.js"), Glb = require("./tools/glb.js");

  // The files a list of models needs, each once.
  function filesOf(models) {
    var out = [];
    models.forEach(function (m) {
      var file = KantorMap.file(m);
      [file].concat(Glb.images(path.join(ROOT, file)).map(function (uri) {
        var at = path.posix.normalize(path.posix.dirname(file) + "/" + uri);
        return KantorMap.address ? KantorMap.address(at) : at;
      })).forEach(function (f) { if (out.indexOf(f) < 0) out.push(f); });
    });
    return out;
  }
  // The files of every load, by name: { first: [...], later: [...], reception: [...], rooms: { id: [...] }, sounds: [...] }
  function loadFiles() {
    var l = KantorMap.loads(), rooms = {};
    Object.keys(l.rooms).forEach(function (id) { rooms[id] = filesOf(l.rooms[id]); });
    return { first: KantorMap.PAGE.concat(filesOf(l.first), l.sounds), later: filesOf(l.later),
             reception: filesOf(l.reception), rooms: rooms, sounds: l.sounds };
  }
  /* Adds up what each load downloads and compares it with the limits.
     files: as loadFiles() gives them; sizeOf(file): its size in bytes.
     A file that an earlier load has already fetched is not counted again. */
  function budget(files, sizeOf) {
    var L = KantorMap.LIMITS, problems = [], seen = {};
    function fresh(list) {
      var sum = 0;
      list.forEach(function (f) { if (!seen[f]) { seen[f] = true; sum += sizeOf(f); } });
      return sum;
    }
    function check(what, bytes, limit) {
      if (bytes >= limit) problems.push(what + " is " + Math.round(bytes / 1024) + " KB, the limit is " + Math.round(limit / 1024) + " KB");
    }
    var scripts = KantorMap.SCRIPTS.reduce(function (s, x) { return s + x.bytes; }, 0);
    var out = { first: scripts + fresh(files.first) };
    out.street = out.first + fresh(files.later);
    out.reception = fresh(files.reception);
    out.rooms = {};
    // What a room adds to the street and reception; a file two rooms share counts for both.
    var base = Object.keys(seen);
    Object.keys(files.rooms).forEach(function (id) {
      out.rooms[id] = files.rooms[id].reduce(function (s, f) { return base.indexOf(f) < 0 ? s + sizeOf(f) : s; }, 0);
      check("room " + id, out.rooms[id], L.room);
    });
    out.building = out.street + out.reception;
    Object.keys(files.rooms).forEach(function (id) { out.building += fresh(files.rooms[id]); });
    out.sounds = files.sounds.reduce(function (s, f) { return s + sizeOf(f); }, 0);
    check("the first load", out.first, L.firstLoad);
    check("the street", out.street, L.street);
    check("reception", out.reception, L.reception);
    check("the whole building", out.building, L.building);
    check("the sounds", out.sounds, L.sounds);
    out.problems = problems;
    return out;
  }
  function diskSize(file) { return fs.statSync(path.join(ROOT, file)).size; }

  test("budget: the limits of section 8.4", function () {
    var L = KantorMap.LIMITS, MB = 1024 * 1024;
    equal([L.firstLoad, L.street, L.reception, L.room, L.building, L.sounds], [3 * MB, 3 * MB, 500 * 1024, 400 * 1024, 6 * MB, 150 * 1024], "sizes");
    equal([L.calls, L.callsWhole, L.characters], [350, 150, 6], "draw calls and characters");
  });
  test("budget: the outside scripts are the two that Agensi Pemasaran uses, with the same integrity checks", function () {
    var agensi = text("agensi-pemasaran/index.html");
    equal(KantorMap.SCRIPTS.length, 2, "scripts");
    KantorMap.SCRIPTS.forEach(function (s) {
      ok(agensi.indexOf('"' + s.url + '"') >= 0, "not in Agensi Pemasaran: " + s.url);
      ok(agensi.indexOf('"' + s.sri + '"') >= 0, "another integrity value than Agensi Pemasaran for " + s.url);
      ok(/^sha384-[A-Za-z0-9+\/]{64}$/.test(s.sri), "integrity value of " + s.url);
    });
  });
  test("budget: every file a load needs exists", function () {
    var f = loadFiles();
    f.first.concat(f.later, f.reception, [].concat.apply([], Object.keys(f.rooms).map(function (id) { return f.rooms[id]; })))
      .forEach(function (file) { ok(fs.existsSync(path.join(ROOT, file)), "missing: " + file); });
  });
  test("budget: every load is under its limit", function () {
    var b = budget(loadFiles(), diskSize);
    ok(!b.problems.length, b.problems.join("; "));
  });
  test("budget: a 4 MB file added to the first load is noticed", function () {
    var f = loadFiles();
    f.first.push("a-file-that-is-too-big.glb");
    var b = budget(f, function (file) { return file === "a-file-that-is-too-big.glb" ? 4 * 1024 * 1024 : diskSize(file); });
    ok(b.problems.some(function (p) { return p.indexOf("the first load is") === 0; }), "problems: " + JSON.stringify(b.problems));
  });
  test("budget: a file that reception has already fetched does not count against a room, a new one does", function () {
    var sizes = { "a.glb": 300 * 1024, "b.glb": 300 * 1024, "c.glb": 150 * 1024 };
    var b = budget({ first: [], later: [], reception: ["a.glb"], rooms: { satu: ["a.glb", "b.glb"], dua: ["b.glb", "c.glb"] }, sounds: [] },
                   function (f) { return sizes[f]; });
    equal([b.reception, b.rooms.satu, b.rooms.dua], [300 * 1024, 300 * 1024, 450 * 1024], "reception, room satu, room dua");
    equal(b.problems, ["room dua is 450 KB, the limit is 400 KB"], "problems");
    equal(b.building - b.first, 750 * 1024, "the whole building counts each file once");
  });

  /* ---- Task 5: rooms and doors (KANTOR.md, section 4) ---------------------- */

  var SCENE_IDS = Object.keys(KantorMap.SCENES);
  function allRooms() {
    return [].concat.apply([], SCENE_IDS.map(function (s) { return KantorMap.SCENES[s].rooms; }));
  }
  function overlap(a, b) {
    return Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1e-9 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1e-9;
  }

  test("map: two scenes, the street and the building", function () {
    equal(SCENE_IDS, ["jalan", "gedung"], "scenes");
    equal([KantorMap.SCENES.jalan.hall.id, KantorMap.SCENES.gedung.hall.id], ["trotoar", "koridor"], "their walkways");
  });
  test("map: rooms are 5 × 5, Resepsionis is 10 × 5, the corridor is 2 deep, the building 25 wide and 12 deep plus the wing", function () {
    var g = KantorMap.SCENES.gedung;
    g.rooms.forEach(function (r) {
      equal([r.rect[2] - r.rect[0], r.rect[3] - r.rect[1]], r.id === "resepsionis" ? [10, 5] : [5, 5], r.id);
    });
    equal(g.hall.rect[3] - g.hall.rect[1], 2, "depth of the corridor");
    var noWing = g.rooms.filter(function (r) { return !r.wing; });
    equal([Math.min.apply(null, noWing.map(function (r) { return r.rect[0]; })), Math.max.apply(null, noWing.map(function (r) { return r.rect[2]; })),
           Math.min.apply(null, noWing.map(function (r) { return r.rect[1]; })), Math.max.apply(null, noWing.map(function (r) { return r.rect[3]; }))],
          [-12.5, 12.5, -6, 6], "the building without the wing");
    equal(g.rooms.filter(function (r) { return r.wing; }).map(function (r) { return r.rect; }), [[-17.5, 1, -12.5, 6]], "the wing, on the west");
  });
  test("map: room ids are unique, and a rectangle is written west, north, east, south", function () {
    var ids = [];
    SCENE_IDS.forEach(function (s) { KantorMap.zones(s).forEach(function (r) {
      ok(ids.indexOf(r.id) < 0, "two places are called " + r.id);
      ids.push(r.id);
      ok(r.rect[0] < r.rect[2] && r.rect[1] < r.rect[3], "rectangle of " + r.id);
    }); });
  });
  test("map: no two rooms overlap, and no room overlaps its scene's walkway", function () {
    SCENE_IDS.forEach(function (s) {
      var all = KantorMap.zones(s);
      for (var i = 0; i < all.length; i++) for (var j = i + 1; j < all.length; j++) {
        ok(!overlap(all[i].rect, all[j].rect), all[i].id + " overlaps " + all[j].id);
      }
    });
  });
  test("map: every door is in its room's wall and opens onto the corridor, the pavement or reception", function () {
    var seen = 0;
    SCENE_IDS.forEach(function (s) {
      KantorMap.openings(s).forEach(function (o) {
        var r = KantorMap.room(o.room), from = o.alongX ? r.rect[0] : r.rect[1], to = o.alongX ? r.rect[2] : r.rect[3], at = o.alongX ? o.x : o.z;
        ok(at - o.half >= from - 1e-9 && at + o.half <= to + 1e-9, "the door of " + o.room + " is wider than its wall");
        ok(["koridor", "trotoar", "resepsionis"].indexOf(o.to) >= 0, "the door of " + o.room + " leads to " + o.to);
        equal(KantorMap.zoneOf(s, o.beyond[0], o.beyond[1]), o.to, "what is behind the door of " + o.room);
        ok(o.to !== o.room, o.room + " opens onto itself");
        seen++;
      });
    });
    ok(allRooms().every(function (r) { return r.doors && r.doors.length >= 1; }), "a room without a door");
    equal(seen, 11, "doors: ten rooms on the corridor or reception, and the kiosk on the pavement");
  });
  test("map: every lab of DAFTAR LAB has exactly one room", function () {
    menuLabs().forEach(function (l) {
      equal(allRooms().filter(function (r) { return r.lab === l.path; }).length, 1, "rooms for " + l.path);
    });
  });
  test("map: every room that opens a lab is in DAFTAR LAB, except the wing of Agensi Pemasaran (not in the menu yet)", function () {
    var menu = menuLabs().map(function (l) { return l.path; });
    var notInMenu = allRooms().filter(function (r) { return r.lab && menu.indexOf(r.lab) < 0; });
    equal(notInMenu.map(function (r) { return [r.id, r.lab, !!r.wing]; }), [["sayap", "agensi-pemasaran/", true]], "rooms whose lab is not in the menu");
    allRooms().forEach(function (r) {
      if (r.lab) ok(fs.existsSync(path.join(ROOT, r.lab, "index.html")), "no lab at " + r.lab);
    });
    equal(allRooms().filter(function (r) { return !r.lab; }).map(function (r) { return r.id; }), ["resepsionis"], "rooms that open no lab");
    equal(allRooms().length, 11, "rooms: nine labs, the wing and reception");
  });
  test("map: Hitung Kios is on the street, every other room is in the building", function () {
    equal(KantorMap.SCENES.jalan.rooms.map(function (r) { return r.id; }), ["hitung-kios"], "on the street");
    equal(KantorMap.room("hitung-kios").scene, "jalan", "scene of the kiosk");
    equal(KantorMap.room("kas-kecil").scene, "gedung", "scene of Laci Kas Kecil");
  });
  test("map: the street's door leads into the building and the front door leads back; one stands inside to use them", function () {
    SCENE_IDS.forEach(function (s) {
      var sc = KantorMap.SCENES[s];
      equal(sc.exits.length, 1, "exits of " + s);
      var e = sc.exits[0], other = KantorMap.SCENES[e.to];
      ok(other && other.exits[0].to === s, s + " leads to " + e.to + ", which does not lead back");
      ok(KantorMap.zoneOf(s, e.stand[0], e.stand[1]), "the place to stand at the door of " + s + " is outside");
      ok(KantorMap.zoneOf(s, sc.start[0], sc.start[1]), "the start of " + s + " is outside");
    });
    equal(KantorMap.zoneOf("jalan", KantorMap.SCENES.jalan.start[0], KantorMap.SCENES.jalan.start[1]), "trotoar", "students start on the pavement");
    equal(KantorMap.zoneOf("gedung", KantorMap.SCENES.gedung.exits[0].stand[0], KantorMap.SCENES.gedung.exits[0].stand[1]), "resepsionis", "the front door is in reception");
  });
  test("map: zoneOf", function () {
    equal([KantorMap.zoneOf("gedung", 0, 0), KantorMap.zoneOf("gedung", -10, 3.5), KantorMap.zoneOf("gedung", -15, 3), KantorMap.zoneOf("gedung", -15, -3),
           KantorMap.zoneOf("jalan", 7, 0), KantorMap.zoneOf("jalan", 0, 3)],
          ["koridor", "kas-kecil", "sayap", null, "hitung-kios", null], "places");
  });

  /* ---- Report ------------------------------------------------------------ */

  var failed = results.filter(function (r) { return !r.ok; }).length;
  results.forEach(function (r) {
    console.log((r.ok ? "ok    " : "FAIL  ") + r.name + (r.ok ? "" : "\n      " + r.reason));
  });
  console.log("\n" + (results.length - failed) + " passed, " + failed + " failed");
  process.exitCode = failed ? 1 : 0;
})();
