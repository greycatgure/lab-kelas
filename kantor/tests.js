/* Tests for Kantor Lab Bisnis (see KANTOR.md, section 13).

     node kantor/tests.js                          one line per test; exit code 1 if any fails
     node kantor/tests.js --record-labs <folder>   write that one lab's line of labs.sha256
                                                   again, after it was changed on purpose
                                                   and its own tests pass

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

  /* The text of labs.sha256 with one lab's checksum replaced, every other line
     as it was. Labs are recorded again one at a time, each after its own change
     was made on purpose and its own tests pass (PANDUAN.md, section 6).
     sums: the file's text now; folder: a lab of the menu, e.g. "kas-kecil". */
  function recordOne(sums, folder, sum) {
    folder = String(folder || "").replace(/\/+$/, "");
    if (!folder) throw new Error("Name the one lab that was changed on purpose, e.g.: node kantor/tests.js --record-labs kas-kecil");
    var file = folder + "/index.html";
    if (!menuLabs().some(function (l) { return l.path === folder + "/"; })) throw new Error(folder + " is not a lab of the menu; nothing was written");
    var found = false, lines = sums.split("\n").filter(function (l) { return l.trim(); }).map(function (l) {
      var m = /^([0-9a-f]{64})\s+(\S.*)$/.exec(l);
      if (!m) throw new Error("a line in labs.sha256 cannot be read: " + l);
      if (m[2] !== file) return l;
      found = true;
      return sum + "  " + file;
    });
    if (!found) throw new Error(file + " has no line in labs.sha256; nothing was written");
    return lines.join("\n") + "\n";
  }

  var recordAt = process.argv.indexOf("--record-labs");
  if (recordAt >= 0) {
    var folder = process.argv[recordAt + 1] || "", next;
    try {
      recordOne(text(SUMS), folder, new Array(65).join("0"));          // refuses a folder that is not a lab before anything is read
      next = recordOne(text(SUMS), folder, sha(read(String(folder).replace(/\/+$/, "") + "/index.html")));
    } catch (e) { console.error(e.message); process.exitCode = 1; return; }
    fs.writeFileSync(path.join(ROOT, SUMS), next);
    console.log("labs.sha256: " + folder.replace(/\/+$/, "") + " recorded again; the other lines are as they were.");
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
    ok(!changed.length, "changed: " + changed.join(", ") + ". If that was on purpose and the lab's own tests pass, run for each: node kantor/tests.js --record-labs <folder>");
  });
  test("labs: recording again writes one lab's line only, and refuses anything that is not a lab", function () {
    var now = text(SUMS), sum = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    var after = recordOne(now, "kas-kecil", sum).split("\n"), before = now.split("\n");
    equal(after.length, before.length, "lines");
    var differ = before.filter(function (l, i) { return l !== after[i]; });
    equal(differ.length, 1, "lines that changed");
    ok(after.indexOf(sum + "  kas-kecil/index.html") >= 0, "the lab's new line");
    equal(recordOne(now, "kas-kecil/", sum), recordOne(now, "kas-kecil", sum), "a folder named with its slash");
    ["", "kantor", "lab-kit", "agensi-pemasaran", "../kas-kecil", "kas"].forEach(function (f) {
      var refused = false;
      try { recordOne(now, f, sum); } catch (e) { refused = true; }
      ok(refused, "recording " + JSON.stringify(f) + " was not refused");
    });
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
             reception: filesOf(l.reception), rooms: rooms, sounds: l.sounds, pool: filesOf(l.pool || []) };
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
    out.pool = fresh(files.pool || []);                 // the colleagues, fetched last of all
    out.building += out.pool;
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
    // When Agensi Pemasaran joins the menu this fails, on purpose: take `card` out of the wing in map.js then, so the menu is the one source.
    equal(notInMenu.map(function (r) { return [r.id, r.lab, !!r.wing]; }), [["sayap", "agensi-pemasaran/", true]], "rooms whose lab is not in the menu");
    equal(allRooms().filter(function (r) { return r.card; }).map(function (r) { return r.id; }), notInMenu.map(function (r) { return r.id; }), "rooms that carry their own card text");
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

  /* ---- Task 6: walking ----------------------------------------------------- */

  // Walks a way and says what is wrong with it, or "" when it is fine.
  function wrongWay(f, from, way, to, within) {
    if (!way.length) return "no way";
    var at = from;
    for (var i = 0; i < way.length; i++) {
      if (!f.free(way[i][0], way[i][1])) return "point " + i + " is not a place to stand";
      if (!f.clear(at[0], at[1], way[i][0], way[i][1])) return "the walk to point " + i + " goes through something";
      at = way[i];
    }
    var d = Math.sqrt((at[0] - to[0]) * (at[0] - to[0]) + (at[1] - to[1]) * (at[1] - to[1]));
    return d <= (within || 0.001) ? "" : "it ends " + d.toFixed(2) + " from the place asked for";
  }
  function wayLength(from, way) {
    var sum = 0, at = from;
    way.forEach(function (p) { sum += Math.sqrt((p[0] - at[0]) * (p[0] - at[0]) + (p[1] - at[1]) * (p[1] - at[1])); at = p; });
    return sum;
  }
  function middle(rect) { return [(rect[0] + rect[2]) / 2, (rect[1] + rect[3]) / 2]; }

  test("walk: the avatar's size and the size of a square", function () {
    equal([KantorMap.RADIUS, KantorMap.CELL], [0.2, 0.2], "radius, square");
    var f = KantorMap.floor("gedung", []);
    equal([f.west, f.north, f.east, f.south, f.cols, f.rows], [-17.5, -6, 12.5, 6, 150, 60], "the building as squares");
  });
  test("walk: one may stand in a room, in the corridor and in a door opening, not in a wall or outside", function () {
    var f = KantorMap.floor("gedung", []);
    equal([f.free(0, 0), f.free(-10, 3.5), f.free(-10, -1), f.free(-7.5, 3), f.free(-2.5, 1)], [true, true, true, true, true],
          "corridor, Laci Kas Kecil, the door of Lab Tiga Engine, the door from Laci Kas Kecil to reception, reception's opening");
    equal([f.free(-7.5, -3), f.free(-9, -1), f.free(-7.5, 4.5), f.free(-15, -3), f.free(-10, 5.9), f.free(20, 0)], [false, false, false, false, false, false],
          "a wall between rooms, a wall beside a door, the wall south of a door, outside, too near the edge, far away");
  });
  test("walk: from the street's start there is a way to the building's door and into the kiosk; nobody can stand on the road", function () {
    var s = KantorMap.SCENES.jalan, f = KantorMap.floor("jalan");
    equal(wrongWay(f, s.start, f.route(s.start[0], s.start[1], s.exits[0].stand[0], s.exits[0].stand[1]), s.exits[0].stand), "", "to the door");
    var kiosk = middle(KantorMap.room("hitung-kios").rect);
    equal(wrongWay(f, s.start, f.route(s.start[0], s.start[1], kiosk[0], kiosk[1]), kiosk), "", "into the kiosk");
    for (var x = -9; x <= 9; x += 0.25) for (var z = 1.5; z <= 6; z += 0.25) ok(!f.free(x, z), "one can stand on the road at " + x + ", " + z);
    var way = f.route(s.start[0], s.start[1], 0, 4);
    ok(way.length && way[way.length - 1][1] <= 1.3 + 1e-9, "a tap on the road leads onto the road: " + JSON.stringify(way));
  });
  test("walk: from the front door there is a way into every room, to both sides of every door, and back", function () {
    var s = KantorMap.SCENES.gedung, f = KantorMap.floor("gedung"), door = s.exits[0].stand, targets = [];
    KantorMap.openings("gedung").forEach(function (o) {
      targets.push(["outside the door of " + o.room, o.beyond]);
      targets.push(["inside the door of " + o.room, [2 * o.x - o.beyond[0], 2 * o.z - o.beyond[1]]]);
    });
    equal(targets.length, 2 * 10, "places to reach");
    targets.forEach(function (t) {
      equal(wrongWay(f, door, f.route(door[0], door[1], t[1][0], t[1][1]), t[1]), "", "to " + t[0]);
      equal(wrongWay(f, t[1], f.route(t[1][0], t[1][1], door[0], door[1]), door), "", "back from " + t[0]);
    });
  });
  test("walk: no way through a wall without a door", function () {
    var f = KantorMap.floor("gedung", []), from = [-10, 3.5], to = [-10, 0];     // Laci Kas Kecil, and the corridor right behind its north wall
    var way = f.route(from[0], from[1], to[0], to[1]);
    equal(wrongWay(f, from, way, to), "", "the way round");
    ok(wayLength(from, way) > 10, "3.5 apart through the wall, but the way round is " + wayLength(from, way).toFixed(1));
    ok(way.some(function (p) { return KantorMap.zoneOf("gedung", p[0], p[1]) === "resepsionis"; }), "the way does not go through reception");
  });
  test("walk: a spot inside a wall, or outside, leads to the nearest place one can reach", function () {
    var f = KantorMap.floor("gedung", []), from = KantorMap.SCENES.gedung.exits[0].stand;
    [[[-7.5, -3], 0.4], [[2.5, -3.2], 0.4], [[-15, -3], 2.4], [[0, 9], 3.4], [[40, 40], 60]].forEach(function (c) {
      var way = f.route(from[0], from[1], c[0][0], c[0][1]);
      equal(wrongWay(f, from, way, c[0], c[1]), "", "to " + JSON.stringify(c[0]));
    });
    // Nearest means nearest: a spot in the wall between two rooms ends beside that wall, not across the building.
    var way = f.route(from[0], from[1], -7.5, -3), end = way[way.length - 1];
    ok(Math.abs(end[0] + 7.5) < 0.35 && Math.abs(end[1] + 3) < 0.2, "ends at " + JSON.stringify(end));
  });
  test("walk: furniture is in the way, and a place it seals off is not reached", function () {
    var from = [0, 0], to = [8, 0];
    var open = KantorMap.floor("gedung", []), table = KantorMap.floor("gedung", [[3.5, 4.5, -0.5, 0.5]]), barrier = KantorMap.floor("gedung", [[3.9, 4.1, -1, 1]]);
    equal(open.route(0, 0, 8, 0), [[8, 0]], "an empty corridor: straight there");
    var round = table.route(0, 0, 8, 0);
    equal(wrongWay(table, from, round, to), "", "round a table");
    ok(round.length > 1 && !table.free(4, 0) && wayLength(from, round) > 8, "the way round a table is longer: " + JSON.stringify(round));
    // With the corridor shut, the nearest place to (8, 0) that can still be reached is a corner of Meja Sekretaris.
    var stopped = barrier.route(0, 0, 8, 0), end = stopped[stopped.length - 1];
    equal(wrongWay(barrier, from, stopped, to, 1.6), "", "a barrier across the corridor");
    equal(KantorMap.zoneOf("gedung", end[0], end[1]), "kesekretariatan", "where that way ends");
    // A cupboard in a doorway: the way to the room behind it ends in front of the door.
    var shut = KantorMap.floor("gedung", [[-10.5, -9.5, -1.15, -0.85]]), way = shut.route(0, 0, -10, -2), last = way[way.length - 1];
    equal(wrongWay(shut, from, way, [-10, -2], 1.6), "", "a cupboard in the doorway of Lab Tiga Engine");
    ok(KantorMap.zoneOf("gedung", last[0], last[1]) === "koridor" && Math.abs(last[0] + 10) < 0.6, "it ends at " + JSON.stringify(last));
    for (var x = -12.3; x < -7.6; x += 0.2) for (var z = -5.8; z < -1.3; z += 0.2) {
      var w = shut.route(0, 0, x, z), e = w[w.length - 1];
      ok(KantorMap.zoneOf("gedung", e[0], e[1]) !== "copywriting-seo", "the shut room was entered, at " + JSON.stringify(e));
    }
  });
  test("walk: a walled-in start gives no way, without an error", function () {
    // Furniture on all four sides of one square in the corridor.
    var f = KantorMap.floor("gedung", [[3.95, 4.05, -0.6, 0.4], [4.75, 4.85, -0.6, 0.4], [3.95, 4.85, -0.55, -0.45], [3.95, 4.85, 0.25, 0.35]]);
    var open = 0;
    for (var x = 3.8; x < 5.0; x += 0.2) for (var z = -0.7; z < 0.5; z += 0.2) if (f.free(x, z)) open++;
    ok(f.free(4.4, -0.1) && open === 1, "one open square in the middle of the furniture, found " + open);
    equal(f.route(4.4, -0.1, 0, 0), [], "walled in");
    equal(f.route(100, 100, 0, 0), [], "a start far outside the map");
    equal(wayLength([0, 0], KantorMap.floor("gedung", []).route(0, 0, 0, 0)), 0, "already there: nowhere to walk");
  });
  test("walk: the longest walk from the front door is to Studio Kode, about 17 units", function () {
    var s = KantorMap.SCENES.gedung, f = KantorMap.floor("gedung"), door = s.exits[0].stand, walks = {}, longest = ["", 0];
    s.rooms.forEach(function (r) {
      var o = KantorMap.openings("gedung").filter(function (x) { return x.room === r.id; })[0];
      var inside1 = [2 * o.x - o.beyond[0], 2 * o.z - o.beyond[1]];
      walks[r.id] = wayLength(door, f.route(door[0], door[1], inside1[0], inside1[1]));
      if (walks[r.id] > longest[1]) longest = [r.id, walks[r.id]];
    });
    equal(longest[0], "perancangan-web-lanjutan", "the longest walk");
    ok(longest[1] > 16.5 && longest[1] < 17.5, "its length: " + longest[1].toFixed(1));
    ok(walks["kas-kecil"] < 6.5, "Laci Kas Kecil is next to reception: " + walks["kas-kecil"].toFixed(1));
  });

  /* ---- Task 9: the menu page and its card ----------------------------------
     The page's own scripts are run here with a pretend page around them: what
     they draw into #labs, and which files they ask for. */

  // storage: what the device remembers. Gives { labs: the HTML drawn, asked: files asked for, click(): press the button, pesan }.
  function runMenu(html, storage, tugas, hash) {
    var scripts = [], re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/g, m;
    if (tugas) {
      if (html.indexOf("var TUGAS = [\n];") < 0) throw new Error("the empty TUGAS list was not found in index.html");
      html = html.replace("var TUGAS = [\n];", "var TUGAS = " + JSON.stringify(tugas) + ";");
    }
    while ((m = re.exec(html))) scripts.push(m[2]);
    var nodes = {}, asked = [];
    function node(id) { return nodes[id] || (nodes[id] = { id: id, innerHTML: "", textContent: "", style: {} }); }
    var context = {
      document: { getElementById: node,
                  createElement: function (tag) { return { tagName: tag.toUpperCase() }; },
                  head: { appendChild: function (n) { asked.push(n.src || n.href || n.tagName); } } },
      localStorage: { getItem: function (k) { return storage.hasOwnProperty(k) ? storage[k] : null; }, setItem: function (k, v) { storage[k] = String(v); } },
      location: { hash: hash || "" },
      Promise: Promise, console: console
    };
    context.window = context;
    vm.runInNewContext(scripts.join("\n;\n"), context);
    return { labs: node("labs").innerHTML, asked: asked, pesan: function () { return node("kantor-pesan").textContent; },
             click: function () { node("kantor-masuk").onclick(); }, page: context, node: node, storage: storage };
  }
  var MENU = text("index.html");

  test("menu: the page still draws one card per lab, in the order of DAFTAR LAB, each a link to its folder", function () {
    var page = runMenu(MENU, {}), labs = menuLabs();
    var links = page.labs.match(/<a class="lab"[^>]*href="[^"]*"/g) || [];
    equal(links.map(function (l) { return /href="([^"]*)"/.exec(l)[1]; }), labs.map(function (l) { return l.path; }), "links");
    equal((page.labs.match(/<h2>[^<]*<\/h2>/g) || []).map(function (h) { return h.slice(4, -5); }), labs.map(function (l) { return l.nm; }), "names");
    equal((page.labs.match(/Buka lab &rarr;/g) || []).length, labs.length, "Buka lab");
  });
  test("menu: the card is above the list and has the button Masuk ke Kantor Lab Bisnis", function () {
    var card = MENU.indexOf('id="kantor-masuk"'), list = MENU.indexOf('<div id="labs">');
    ok(card > 0 && card < list, "the button is not above the list");
    ok(/<button type="button" id="kantor-masuk">Masuk ke Kantor Lab Bisnis<\/button>/.test(MENU), "the button's text");
  });
  test("menu: with the office never started, the page asks for no file at all", function () {
    equal(runMenu(MENU, {}).asked, [], "files asked for");
    equal(runMenu(MENU, { "kantor-lab-bisnis": "tidak" }).asked, [], "after Menu biasa was chosen");
    ok(!/<script[^>]*\ssrc=/.test(MENU) && !/<link\s/.test(MENU) && !/<img\s/.test(MENU) && !/@import|url\(/.test(MENU), "the page loads a file by itself");
    ["three", ".glb", "cdnjs", "jsdelivr", "GLTF"].forEach(function (w) { ok(MENU.indexOf(w) < 0, "the menu page names " + w); });
  });
  test("menu: pressing the button asks for kantor/map.js first, and nothing else before it has arrived", function () {
    var page = runMenu(MENU, {});
    page.click();
    equal(page.asked, ["kantor/map.js"], "files asked for");
    equal(page.pesan(), "Memuat kantor 3D…", "what the card says meanwhile");
    page.click();
    equal(page.asked, ["kantor/map.js"], "a second press while loading");
  });
  test("menu: the choice is remembered: after the office was entered, the page starts it by itself", function () {
    equal(runMenu(MENU, { "kantor-lab-bisnis": "ya" }).asked, ["kantor/map.js"], "files asked for");
  });
  test("menu: the files the page asks for are the office's files in the budget", function () {
    var m = /var BERKAS = (\[[^\]]*\]);/.exec(MENU);
    ok(m, "BERKAS was not found in index.html");
    equal(["index.html"].concat(JSON.parse(m[1])), KantorMap.PAGE, "files");
  });

  /* ---- Task 10: loading -----------------------------------------------------
     What only a browser can show (a wrong address, a wrong integrity value) is
     checked in the browser; here, what can be read from the files. */

  var OFFICE = text("kantor/office.js");

  test("loading: the office takes its two outside addresses from map.js and from nowhere else", function () {
    ok(!/https?:\/\//.test(OFFICE), "office.js names a web address itself");
    ok(!/https?:\/\//.test(MENU.replace(/<meta[^>]*>/g, "")), "the menu page names a web address");
    equal((text("kantor/map.js").match(/https:\/\/[^"]+/g) || []).length, 2, "web addresses in map.js");
  });
  test("loading: an outside script is loaded with its integrity value, and models go through one store", function () {
    ok(/s\.integrity = sri;/.test(OFFICE) && /s\.crossOrigin = "anonymous";/.test(OFFICE), "integrity or crossOrigin is not set on the script");
    equal((OFFICE.match(/loader\.load\(/g) || []).length, 1, "places where a model file is asked for");
    ok(/if \(!store\[url\]\)/.test(OFFICE), "the store is not asked first");
  });
  test("loading: the hook for checks by script exists on a developer's machine only", function () {
    ok(/if \(\/\^\(localhost\|127\\\.0\\\.0\\\.1\)\$\/\.test\(location\.hostname\)\) \{\s*window\.kantorOffice =/.test(OFFICE), "window.kantorOffice is set without asking where the page runs");
    equal((OFFICE.match(/window\.kantorOffice\b/g) || []).length, 1, "places where window.kantorOffice is set");
  });

  /* ---- Task 11: the frame of the office ------------------------------------- */

  test("frame: the buttons Menu biasa, Lihat seluruh kantor and Suara, and the strip with the visitor's name", function () {
    ['button("Menu biasa"', 'button("Lihat seluruh kantor"', '"Suara: mati" : "Suara: nyala"', '"Ikuti tokoh" : "Lihat seluruh kantor"', 'el("div", "kt-top")'].forEach(function (w) {
      ok(OFFICE.indexOf(w) >= 0, "not found in office.js: " + w);
    });
    ok(/\.kt-btn\{[^}]*min-height:44px/.test(OFFICE), "a button may be lower than 44 px");
  });
  test("frame: the sound switch is the one Agensi Pemasaran remembers", function () {
    var agensi = text("agensi-pemasaran/index.html");
    ok(agensi.indexOf('var KEY_SOUND = "' + KantorMap.SOUND.key + '";') >= 0, "another key than Agensi Pemasaran");
    ok(agensi.indexOf('localStorage.getItem(KEY_SOUND) === "' + KantorMap.SOUND.off + '"') >= 0, "another word for off");
    ok(agensi.indexOf('muted() ? "' + KantorMap.SOUND.on + '" : "' + KantorMap.SOUND.off + '"') >= 0, "another word for on");
  });

  /* ---- Task 12: the street --------------------------------------------------- */

  function filesUnder(dir) {
    var out = [];
    (function walk(d) {
      fs.readdirSync(path.join(ROOT, d)).forEach(function (f) {
        if (f === ".DS_Store") return;
        if (fs.statSync(path.join(ROOT, d, f)).isDirectory()) walk(d + "/" + f); else out.push(d + "/" + f);
      });
    })(dir);
    return out.sort();
  }

  test("models: the table of sizes in map.js is what the model files say, for exactly the models in use", function () {
    equal(KantorMap.SIZES, require("./tools/sizes.js").sizes(), "SIZES (run: node kantor/tools/sizes.js)");
  });
  test("models: kantor/assets holds the building's own models and their pictures, all in use, and nothing else", function () {
    var needed = [];
    KantorMap.OWN.forEach(function (m) { filesOf([m]).forEach(function (f) { if (f.indexOf("kantor/assets/") === 0 && needed.indexOf(f) < 0) needed.push(f); }); });
    KantorMap.AVATARS.forEach(function (a) { needed.push(KantorMap.avatarPicture(a)); });          // the small pictures for choosing an avatar
    Object.keys(KantorMap.SOUNDS).forEach(function (k) { if (KantorMap.SOUNDS[k].indexOf("kantor/assets/") === 0) needed.push(KantorMap.SOUNDS[k]); });   // the sounds made for this building
    equal(filesUnder("kantor/assets"), needed.sort(), "files in kantor/assets");
    KantorMap.OWN.forEach(function (m) { ok(KantorMap.allModels().indexOf(m) >= 0, "kept in kantor/assets but used nowhere: " + m); });
  });
  test("models: no file is kept twice, here and in Agensi Pemasaran's folder", function () {
    var theirs = filesUnder("agensi-pemasaran/assets").map(function (f) { return f.slice("agensi-pemasaran/assets/".length); });
    filesUnder("kantor/assets").forEach(function (f) {
      ok(theirs.indexOf(f.slice("kantor/assets/".length)) < 0, "kept in both folders: " + f.slice("kantor/assets/".length));
    });
    KantorMap.allModels().forEach(function (m) {
      if (KantorMap.OWN.indexOf(m) < 0) ok(fs.existsSync(path.join(ROOT, "agensi-pemasaran/assets", m + ".glb")), "not in Agensi Pemasaran's folder, and not named in OWN: " + m);
    });
  });
  test("models: the City Kit models kept here use the City Kit picture Agensi Pemasaran ships; the tree has its own", function () {
    equal(KantorMap.address("kantor/assets/city/Textures/colormap.png"), "agensi-pemasaran/assets/city/Textures/colormap.png", "the City Kit picture");
    equal(KantorMap.address("kantor/assets/nature/Textures/colormap.png"), "kantor/assets/nature/Textures/colormap.png", "the Platformer Kit picture");
    equal(KantorMap.address("agensi-pemasaran/assets/desk.glb"), "agensi-pemasaran/assets/desk.glb", "any other file");
    equal(filesOf(["city/building-e"]), ["kantor/assets/city/building-e.glb", "agensi-pemasaran/assets/city/Textures/colormap.png"], "files of the office building");
  });
  test("models: a thing is placed by the middle of its footprint, scaled by number, height or width, and turned", function () {
    var s = KantorMap.SIZES["city/low-detail-building-wide-a"];                  // 1 wide, 1.1 high, 0.5 deep
    equal([s[3] - s[0], s[4] - s[1], s[5] - s[2]], [1, 1.1, 0.5], "the model");
    var M = KantorMap, saved = M.SCENES.jalan.outside;
    try {
      M.SCENES.jalan.outside = [["city/low-detail-building-wide-a", 2, 3, 0, 0, 2], ["city/low-detail-building-wide-a", 2, 3, 90, 0, "h2.2"],
                                ["city/low-detail-building-wide-a", 0, 0, 0, 1, "w3"]];
      var e = M.everything("jalan").slice(0, 3);
      equal([e[0].scale, e[0].height, e[0].rect], [2, 2.2, [1, 3, 2.5, 3.5]], "a plain scale");
      equal([e[1].scale, e[1].height], [2, 2.2], "made 2.2 high");
      equal(e[1].rect.map(function (v) { return Math.round(v * 1000) / 1000; }), [1.5, 2.5, 2, 4], "turned a quarter: wide becomes deep");
      equal([e[2].scale, e[2].rect, e[2].y], [3, [-1.5, 1.5, -0.75, 0.75], 1], "made 3 wide, 1 above the floor");
      equal(e[0].lift, [0, 0, 0], "this model is already on its middle");
    } finally { M.SCENES.jalan.outside = saved; }
    var hedge = M.everything("jalan").filter(function (x) { return x.model === "nature/hedge"; })[0];
    equal(hedge.lift, [0, 0, 0.35], "a hedge is not on its middle in the file, so it is moved");
  });
  test("street: furniture on the floor is in the way; things overhead are not, and under a tree only the trunk is", function () {
    var all = KantorMap.everything("jalan"), b = KantorMap.blocks("jalan");
    var onFloor = all.filter(function (p) { return !p.y && p.height > 0.15; });
    equal(b.length, onFloor.length + KantorMap.boards("jalan").length + KantorMap.persons("jalan").length, "blocks: furniture on the floor, boards and people");
    ok(all.some(function (p) { return p.model === "city/detail-awning-wide" && p.y > 1; }), "the awning is not overhead");
    var tree = all.filter(function (p) { return p.model === "nature/tree" && p.zone === "trotoar"; })[0];
    ok(tree.block[1] - tree.block[0] < 0.4 && tree.rect[1] - tree.rect[0] > 1.2, "the tree blocks " + (tree.block[1] - tree.block[0]).toFixed(2) + " of its " + (tree.rect[1] - tree.rect[0]).toFixed(2));
  });
  test("street: the buildings stand where nobody walks, and the pavement's own things leave the door and the start free", function () {
    var s = KantorMap.SCENES.jalan, f = KantorMap.floor("jalan");
    KantorMap.everything("jalan").forEach(function (p) {
      if (p.zone !== null || p.y) return;
      KantorMap.zones("jalan").forEach(function (z) {
        ok(!overlap([p.block[0], p.block[2], p.block[1], p.block[3]], z.rect), p.model + " stands on " + z.id);
      });
    });
    ok(f.free(s.start[0], s.start[1]), "something stands on the start");
    ok(f.free(s.exits[0].stand[0], s.exits[0].stand[1]), "something stands in front of the door");
    // Of the squares that are open on an empty pavement, how many are still open with the trees and hedges?
    function count(a) { var n = 0; for (var i = 0; i < a.length; i++) n += a[i]; return n; }
    var share = count(f.open) / count(KantorMap.floor("jalan", []).open);
    ok(share > 0.85 && share < 1, Math.round(100 * share) + "% of the pavement is left free by its furniture");
  });
  test("street: the office building is wide enough for its sign and its door is in front of it", function () {
    var s = KantorMap.SCENES.jalan, b = KantorMap.everything("jalan").filter(function (p) { return p.model === "city/building-e"; })[0], sign = s.signs[0], door = s.exits[0];
    ok(b && b.height > 3 && b.height < 4.2, "the building is " + (b && b.height.toFixed(1)) + " high next to a person of " + KantorMap.PERSON);
    ok(door.at[0] > b.rect[0] + 0.5 && door.at[0] < b.rect[1] - 0.5, "the door is beside the building");
    ok(Math.abs(b.rect[3] - s.hall.rect[1]) < 0.3, "the building's front is " + (s.hall.rect[1] - b.rect[3]).toFixed(2) + " behind the pavement");
    ok(sign[1] - sign[4] / 2 > b.rect[0] && sign[1] + sign[4] / 2 < b.rect[1] && Math.abs(sign[3] - b.rect[3]) < 0.3, "the sign is not on the building's front");
    ok(sign[2] + sign[5] / 2 < b.height, "the sign is higher than the building");
  });
  test("street: the first load is the page, the scripts, the avatar and the street's models, well under 3 MB", function () {
    var l = KantorMap.loads();
    equal(l.first.slice().sort(), ["cash-register", "character-female-a", "city/building-e", "city/detail-awning-wide", "city/detail-parasol-a", "city/low-detail-building-d",
          "city/low-detail-building-e", "city/low-detail-building-f", "city/low-detail-building-k", "city/low-detail-building-n", "city/low-detail-building-wide-a",
          "display-bread", "food/bag", "food/cup-coffee", "freezers-standing", "nature/hedge", "nature/tree", "tableRound"], "models of the first load: the street and the kiosk's stall");
    equal(l.later, ["character-employee", "car/sedan"], "arriving a moment later: the kiosk's seller and the cars");
    ok(l.first.indexOf("car/sedan") < 0, "a car is in the first load");
    var b = budget(loadFiles(), diskSize);
    ok(b.first > 1024 * 1024 && b.first < 1.8 * 1024 * 1024, "the first load is " + Math.round(b.first / 1024) + " KB");
    ok(b.street < 2.2 * 1024 * 1024, "the street with the seller and the cars is " + Math.round(b.street / 1024) + " KB");
  });

  /* ---- Task 15: through the door; the building as shells -------------------- */

  function onWall(w, x, z) {
    return x >= Math.min(w.x0, w.x1) - 1e-9 && x <= Math.max(w.x0, w.x1) + 1e-9 && z >= Math.min(w.z0, w.z1) - 1e-9 && z <= Math.max(w.z0, w.z1) + 1e-9;
  }
  function inOpening(sceneId, x, z) {
    return KantorMap.openings(sceneId).some(function (o) {
      return o.alongX ? Math.abs(z - o.z) < 1e-9 && Math.abs(x - o.x) <= o.half + 1e-9 : Math.abs(x - o.x) < 1e-9 && Math.abs(z - o.z) <= o.half + 1e-9;
    });
  }

  test("walls: every wall is a straight piece on the edge of a room or of the corridor", function () {
    var w = KantorMap.walls("gedung");
    ok(w.length > 20 && w.length < 40, w.length + " pieces of wall");
    w.forEach(function (p) {
      ok(p.x0 === p.x1 || p.z0 === p.z1, "a wall that is not straight: " + JSON.stringify(p));
      ok(p.x1 >= p.x0 && p.z1 >= p.z0 && (p.x1 > p.x0 || p.z1 > p.z0), "a wall written backwards, or without length: " + JSON.stringify(p));
      // Every bit of it lies on the edge of some room or of the corridor.
      for (var t = 0.02; t < 1; t += 0.04) {
        var x = p.x0 + (p.x1 - p.x0) * t, z = p.z0 + (p.z1 - p.z0) * t;
        ok(KantorMap.zones("gedung").some(function (r) {
          return p.x0 === p.x1 ? (x === r.rect[0] || x === r.rect[2]) && z >= r.rect[1] && z <= r.rect[3]
                               : (z === r.rect[1] || z === r.rect[3]) && x >= r.rect[0] && x <= r.rect[2];
        }), "a wall that is on no edge: " + JSON.stringify(p));
      }
    });
  });
  test("walls: only outer walls on the north and west are full height, and the south side has none", function () {
    var w = KantorMap.walls("gedung"), high = w.filter(function (p) { return p.high; });
    high.forEach(function (p) {
      var mx = (p.x0 + p.x1) / 2, mz = (p.z0 + p.z1) / 2, alongX = p.z0 === p.z1;
      ok(KantorMap.zoneOf("gedung", alongX ? mx : mx - 0.5, alongX ? mz - 0.5 : mz) === null, "a full-height wall with a room behind it: " + JSON.stringify(p));
    });
    // The north side of the five north rooms, their west end, the corridor's bit over the wing, and the west side of corridor and wing.
    equal(high.map(function (p) { return [p.x0, p.z0, p.x1, p.z1]; }).sort(), [[-12.5, -6, -12.5, -1], [-12.5, -6, 12.5, -6], [-17.5, -1, -12.5, -1], [-17.5, -1, -17.5, 6]].sort(), "full-height walls");
    ok(!w.some(function (p) { return p.z0 === 6 && p.z1 === 6; }), "a wall on the south side, toward the camera");
    ok(w.some(function (p) { return !p.high && p.x0 === 12.5 && p.x1 === 12.5; }), "no low wall on the east side");
  });
  test("walls: a door is a gap, and there is a wall or a door everywhere between two places", function () {
    var w = KantorMap.walls("gedung"), s = KantorMap.SCENES.gedung;
    KantorMap.openings("gedung").forEach(function (o) {
      for (var a = -o.half + 0.05; a < o.half; a += 0.1) {
        var x = o.alongX ? o.x + a : o.x, z = o.alongX ? o.z : o.z + a;
        ok(!w.some(function (p) { return onWall(p, x, z); }), "a wall in the door of " + o.room);
      }
    });
    // Walk round every room: each point of its edge is wall, door, or the open south side.
    s.rooms.forEach(function (r) {
      for (var t = 0.03; t < 5; t += 0.1) {
        [[r.rect[0] + t * (r.rect[2] - r.rect[0]) / 5, r.rect[1]], [r.rect[0] + t * (r.rect[2] - r.rect[0]) / 5, r.rect[3]], [r.rect[0], r.rect[1] + t], [r.rect[2], r.rect[1] + t]].forEach(function (p) {
          var wall = w.some(function (q) { return onWall(q, p[0], p[1]); }), door = inOpening("gedung", p[0], p[1]), openSouth = p[1] === 6;
          equal([wall, door, openSouth].filter(Boolean).length, 1, "the edge of " + r.id + " at " + p[0].toFixed(2) + ", " + p[1].toFixed(2) + " (wall " + wall + ", door " + door + ")");
        });
      }
    });
  });
  test("walls: nobody can stand in a wall, and the street has none", function () {
    var f = KantorMap.floor("gedung", []);
    KantorMap.walls("gedung").forEach(function (p) {
      for (var t = 0.1; t < 1; t += 0.2) ok(!f.free(p.x0 + (p.x1 - p.x0) * t, p.z0 + (p.z1 - p.z0) * t), "one can stand in the wall " + JSON.stringify(p));
    });
    equal(KantorMap.walls("jalan"), [], "walls on the street");
    equal([KantorMap.WALL.high, KantorMap.WALL.low], [1.29, 0.39], "heights");
  });
  test("door: the two doors lead to each other, and each arrives inside, facing in", function () {
    var j = KantorMap.SCENES.jalan.exits[0], g = KantorMap.SCENES.gedung.exits[0];
    equal([j.to, g.to, j.label, g.label], ["gedung", "jalan", "Masuk", "Ke jalan"], "where they lead and what they are called");
    equal(KantorMap.zoneOf("gedung", g.stand[0], g.stand[1]), "resepsionis", "coming in, the avatar stands in reception");
    ok(g.at[1] - g.stand[1] > 0.3 && g.at[1] - g.stand[1] < 0.6 && g.at[0] === g.stand[0], "just inside the front door");
    ok(KantorMap.floor("gedung").free(g.stand[0], g.stand[1]) && KantorMap.floor("jalan").free(j.stand[0], j.stand[1]), "something stands where one arrives");
    equal(KantorMap.SCENES.gedung.start, g.stand, "the building is entered at its front door");
  });
  test("door: every room and the wing have a name and a colour for their door", function () {
    var menu = menuLabs();
    KantorMap.SCENES.gedung.rooms.concat(KantorMap.SCENES.jalan.rooms).forEach(function (r) {
      var lab = menu.filter(function (l) { return l.path === r.lab; })[0];
      ok(lab ? /^#[0-9A-Fa-f]{6}$/.test(lab.c) && lab.nm : r.name && (r.colour !== undefined || r.id === "resepsionis"), "no name or colour for " + r.id);
    });
  });

  /* ---- Task 16: reception --------------------------------------------------- */

  // How much of each place can be reached on foot from the front door: { id: [squares reached, squares open] }
  function reachable(sceneId) {
    var s = KantorMap.SCENES[sceneId], f = KantorMap.floor(sceneId), start = f.nearest(s.start[0], s.start[1]);
    var seen = new Uint8Array(f.cols * f.rows), queue = [start], head = 0, out = {};
    seen[start] = 1;
    while (head < queue.length) {
      var c = queue[head++], ci = c % f.cols, cj = (c - ci) / f.cols;
      for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) {
        var ni = ci + di, nj = cj + dj, n = nj * f.cols + ni;
        if ((!di && !dj) || ni < 0 || nj < 0 || ni >= f.cols || nj >= f.rows || !f.open[n] || seen[n]) continue;
        if (di && dj && (!f.open[cj * f.cols + ni] || !f.open[nj * f.cols + ci])) continue;
        seen[n] = 1;
        queue.push(n);
      }
    }
    for (var k = 0; k < f.open.length; k++) {
      if (!f.open[k]) continue;
      var id = KantorMap.zoneOf(sceneId, f.x(k % f.cols), f.z(Math.floor(k / f.cols)));
      out[id] = out[id] || [0, 0];
      out[id][1]++;
      if (seen[k]) out[id][0]++;
    }
    return out;
  }
  // A room as squares, for a failing test to show: # in the way, . reached from the front door, x open but sealed off.
  function drawRoom(sceneId, zoneId) {
    var s = KantorMap.SCENES[sceneId], f = KantorMap.floor(sceneId), r = KantorMap.room(zoneId).rect, start = f.nearest(s.start[0], s.start[1]);
    var seen = new Uint8Array(f.cols * f.rows), queue = [start], head = 0, lines = [];
    seen[start] = 1;
    while (head < queue.length) {
      var c = queue[head++], ci = c % f.cols, cj = (c - ci) / f.cols;
      for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) {
        var ni = ci + di, nj = cj + dj, n = nj * f.cols + ni;
        if ((!di && !dj) || ni < 0 || nj < 0 || ni >= f.cols || nj >= f.rows || !f.open[n] || seen[n]) continue;
        if (di && dj && (!f.open[cj * f.cols + ni] || !f.open[nj * f.cols + ci])) continue;
        seen[n] = 1; queue.push(n);
      }
    }
    for (var j = 0; j < f.rows; j++) {
      if (f.z(j) < r[1] || f.z(j) > r[3]) continue;
      var line = "      ";
      for (var i = 0; i < f.cols; i++) { if (f.x(i) < r[0] || f.x(i) > r[2]) continue; var k = j * f.cols + i; line += !f.open[k] ? "#" : seen[k] ? "." : "x"; }
      lines.push(line);
    }
    return lines.join("\n");
  }
  // Checks a room's things to tap: each can be walked to from the front door, and one stands next to it.
  function checkStations(roomId, ids) {
    var r = KantorMap.room(roomId), s = KantorMap.SCENES[r.scene], f = KantorMap.floor(r.scene), door = s.start;
    var list = KantorMap.stations(r.scene).filter(function (t) { return t.room === roomId; });
    equal(list.map(function (t) { return t.id; }), ids, "things to tap in " + roomId);
    list.forEach(function (t) {
      ok(KantorMap.inside(r.rect, t.at[0], t.at[1]) && KantorMap.inside(r.rect, t.stand[0], t.stand[1], KantorMap.RADIUS), t.id + " is not in its room");
      ok(f.free(t.stand[0], t.stand[1]), "something stands where one uses " + t.id);
      equal(wrongWay(f, door, f.route(door[0], door[1], t.stand[0], t.stand[1]), t.stand), "", "the way to " + t.id);
      var d = Math.sqrt(Math.pow(t.at[0] - t.stand[0], 2) + Math.pow(t.at[1] - t.stand[1], 2));
      ok(d > 0.4 && d < 1.2, t.id + ": one stands " + d.toFixed(2) + " away from it");
      ok(t.label && t.height > 0.2, t.id + " has no label or height");
    });
  }

  test("reception: the guest book, the task board and the progress board can each be walked to from the front door", function () {
    checkStations("resepsionis", ["buku-tamu", "papan-tugas", "papan-kemajuan"]);
    equal(KantorMap.stations("gedung").filter(function (t) { return t.room === "resepsionis"; }).map(function (t) { return t.label; }),
          ["Buku tamu", "Papan tugas", "Papan kemajuan"], "their names");
  });
  test("reception: a desk with the guest book on it, a receptionist behind it, a sofa, two boards", function () {
    var all = KantorMap.everything("gedung").filter(function (p) { return p.zone === "resepsionis"; }), names = all.map(function (p) { return p.model; });
    ["desk", "books", "loungeSofa"].forEach(function (m) { ok(names.indexOf(m) >= 0, "no " + m + " in reception"); });
    var book = all.filter(function (p) { return p.model === "books"; })[0], desks = all.filter(function (p) { return p.model === "desk"; });
    ok(desks.some(function (d) { return book.x > d.rect[0] && book.x < d.rect[1] && book.z > d.rect[2] && book.z < d.rect[3] && Math.abs(book.y - d.height) < 0.02; }), "the guest book is not on a desk");
    var who = KantorMap.persons("gedung").filter(function (p) { return p.zone === "resepsionis"; });
    equal(who.length, 1, "people in reception");
    ok(desks.some(function (d) { return who[0].z < d.rect[2] && who[0].x > d.rect[0] && who[0].x < d.rect[1]; }), "the receptionist is not behind the desk");
    equal(KantorMap.boards("gedung").filter(function (b) { return b.room === "resepsionis"; }).map(function (b) { return b.picture; }), ["tugas", "kemajuan"], "its boards");
  });
  test("furniture: everything stands inside its own room or the corridor, clear of every door", function () {
    var f = KantorMap.floor("gedung");
    KantorMap.everything("gedung").forEach(function (p) {
      if (p.zone === null) return;
      var r = KantorMap.room(p.zone).rect;
      ok(p.rect[0] >= r[0] - 0.02 && p.rect[1] <= r[2] + 0.02 && p.rect[2] >= r[1] - 0.02 && p.rect[3] <= r[3] + 0.02, p.model + " sticks out of " + p.zone + ": " + JSON.stringify(p.rect.map(function (v) { return Math.round(v * 100) / 100; })));
    });
    KantorMap.openings("gedung").forEach(function (o) {
      [o.beyond, [o.x, o.z], [2 * o.x - o.beyond[0], 2 * o.z - o.beyond[1]]].forEach(function (p) { ok(f.free(p[0], p[1]), "something stands in the door of " + o.room); });
    });
  });
  test("furniture: no sealed corners: from the front door one reaches at least 95% of the open floor of every room and of the corridor", function () {
    var got = reachable("gedung");
    KantorMap.zones("gedung").forEach(function (z) {
      var r = got[z.id];
      ok(r && r[1] > 100, "no open floor in " + z.id);
      ok(r[0] / r[1] >= 0.95, z.id + ": only " + Math.round(100 * r[0] / r[1]) + "% of its open floor can be reached\n" + drawRoom("gedung", z.id));
    });
    var street = reachable("jalan");
    KantorMap.zones("jalan").forEach(function (z) { ok(street[z.id][0] / street[z.id][1] >= 0.95, z.id + " on the street: sealed corners"); });
  });
  test("furniture: it leaves most of the floor free (at least 60% of every room, 80% of the corridor)", function () {
    var withIt = reachable("gedung"), f0 = KantorMap.floor("gedung", []), empty = {};
    for (var k = 0; k < f0.open.length; k++) if (f0.open[k]) { var id = KantorMap.zoneOf("gedung", f0.x(k % f0.cols), f0.z(Math.floor(k / f0.cols))); empty[id] = (empty[id] || 0) + 1; }
    KantorMap.zones("gedung").forEach(function (z) {
      var share = withIt[z.id][1] / empty[z.id];
      ok(share >= (z.id === "koridor" ? 0.8 : 0.6), z.id + ": furniture leaves " + Math.round(100 * share) + "% of the floor");
    });
  });
  test("reception: with the corridor's furniture it adds less than 500 KB to the street's load", function () {
    var l = KantorMap.loads(), b = budget(loadFiles(), diskSize);
    ok(l.reception.indexOf("character-female-c") >= 0 && l.reception.indexOf("bench") >= 0, "reception's load misses the receptionist or the corridor's bench");
    ok(b.reception > 250 * 1024 && b.reception < 500 * 1024, "reception adds " + Math.round(b.reception / 1024) + " KB");
    ok(!b.problems.length, b.problems.join("; "));
  });

  /* ---- Task 21: Laci Kas Kecil ----------------------------------------------- */

  test("kas kecil: the till can be walked to from the front door, and one stands behind it", function () {
    checkStations("kas-kecil", ["laci-kas"]);
    var t = KantorMap.stations("gedung").filter(function (x) { return x.id === "laci-kas"; })[0];
    equal([t.lab, t.label], ["kas-kecil/", "Laci kas"], "the lab it opens, and its name");
    var till = KantorMap.everything("gedung").filter(function (p) { return p.zone === "kas-kecil" && p.model === "cash-register"; })[0];
    ok(till && t.at[0] > till.rect[0] && t.at[0] < till.rect[1] && t.at[1] > till.rect[2] && t.at[1] < till.rect[3], "the thing to tap is not the till");
    ok(t.stand[1] < till.rect[2], "the cashier does not stand behind the till");
  });
  test("kas kecil: a till, a cabinet and drawers for the cash, a rail for the queue, a desk, and its sign", function () {
    var names = KantorMap.everything("gedung").filter(function (p) { return p.zone === "kas-kecil"; }).map(function (p) { return p.model; });
    ["cash-register", "bookcaseClosedWide", "sideTableDrawers", "market/fence", "desk"].forEach(function (m) { ok(names.indexOf(m) >= 0, "no " + m); });
    equal(KantorMap.boards("gedung").filter(function (b) { return b.room === "kas-kecil"; }).map(function (b) { return b.picture; }), ["kas"], "its sign");
    ok(OFFICE.indexOf('g.fillText("KAS KECIL"') >= 0, "the sign does not say KAS KECIL");
  });
  test("kas kecil: no sealed corners, and the queue has room in front of the till", function () {
    var got = reachable("gedung")["kas-kecil"], f = KantorMap.floor("gedung"), o = KantorMap.middle(KantorMap.room("kas-kecil").rect);
    ok(got[0] / got[1] >= 0.95, "only " + Math.round(100 * got[0] / got[1]) + "% of its open floor can be reached");
    ok(f.free(o[0] - 0.3, o[1] + 0.6) && f.free(o[0] - 0.3, o[1] + 1.0), "no room to queue in front of the till");
  });
  test("kas kecil: the room's own files stay under 400 KB, and the fence uses the picture Agensi Pemasaran ships", function () {
    var b = budget(loadFiles(), diskSize);
    ok(b.rooms["kas-kecil"] > 50 * 1024 && b.rooms["kas-kecil"] < 400 * 1024, "the room adds " + Math.round(b.rooms["kas-kecil"] / 1024) + " KB");
    equal(filesOf(["market/fence"]), ["kantor/assets/market/fence.glb", "agensi-pemasaran/assets/Textures/colormap.png"], "files of the fence");
    ok(!b.problems.length, b.problems.join("; "));
  });

  /* ---- Task 30: the lab card -------------------------------------------------- */

  // A file's code without its comments.
  function code(file) {
    return text(file).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'\\])\/\/[^\n]*/g, "$1");
  }
  function decoded(html) {
    return html.replace(/&amp;/g, "&").replace(/&middot;/g, "\u00b7").replace(/&rarr;/g, "\u2192").replace(/&mdash;/g, "\u2014").replace(/&nbsp;/g, "\u00a0");
  }

  test("lab card: the labs' names and texts are written in DAFTAR LAB and nowhere in the office's code", function () {
    // The one exception is the card of the wing: Agensi Pemasaran is not in the menu yet, so its words are in map.js.
    var office = code("kantor/office.js"), map = code("kantor/map.js").replace(/card: \{[^}]*\},/, "");
    ok(map.length < code("kantor/map.js").length, "the wing's card was not found in map.js");
    menuLabs().forEach(function (l) {
      [decoded(l.nm), l.nm, l.desc.slice(0, 40), l.mk].forEach(function (words) {
        ok(office.indexOf(words) < 0, "office.js has its own copy of: " + words);
        ok(map.indexOf(words) < 0, "map.js has its own copy of: " + words);
      });
    });
  });
  test("lab card: built from the menu's entry: mata kuliah and class, name, description, details, and Buka lab", function () {
    ["lab.mk", "lab.kelas", "plain(lab.nm)", "plain(lab.desc)", "plain(lab.meta)", 'label: "Buka lab"', "lab.soon"].forEach(function (w) {
      ok(OFFICE.indexOf(w) >= 0, "the card does not use " + w);
    });
  });
  test("lab card: every lab room has a thing or a doorway that shows it, and each room knows its lab", function () {
    var menu = menuLabs().map(function (l) { return l.path; });
    allRooms().forEach(function (r) {
      if (!r.lab || r.wing) return;
      ok(menu.indexOf(r.lab) >= 0, r.id + " opens " + r.lab + ", which the menu does not have");
    });
    KantorMap.stations("gedung").concat(KantorMap.stations("jalan")).forEach(function (t) {
      if (t.lab) equal(t.lab, KantorMap.room(t.room).lab, "the lab opened by " + t.id);
    });
  });

  /* ---- Task 31: a lab in the frame -------------------------------------------- */

  test("frame: the lab's own page is opened as it is, under a strip with the way back", function () {
    ok(/frame\.src = lab\.path;/.test(OFFICE), "the frame does not open the lab's own address");
    ok(OFFICE.indexOf('button("\\u2190 Kantor"') >= 0, "no button ← Kantor");
    ok(/\.kt-labbar\{[^}]*height:44px/.test(OFFICE), "the strip is not 44 px");
    ok(!/sandbox/.test(code("kantor/office.js")), "the frame is sandboxed: the lab could not read its saved progress");
    ok(!/postMessage|contentWindow|contentDocument/.test(code("kantor/office.js")), "the office reaches into the lab");
  });
  test("frame: the office stands still while a lab is open, and Back closes the lab", function () {
    ok(/if \(document\.hidden \|\| paused\) return;/.test(OFFICE), "the office keeps drawing behind an open lab");
    ok(/history\.pushState\(\{ kantorLab: lab\.path \}, ""\)/.test(OFFICE) && /addEventListener\("popstate", wentBack\)/.test(OFFICE), "Back is not handled");
    ok(/removeEventListener\("popstate", wentBack\)/.test(OFFICE), "the office keeps listening after it has closed");
  });
  test("frame: after all this, the nine labs are still unchanged", function () {
    equal(changedLabs(read), [], "changed labs");
  });

  /* ---- Task 35: the wing of Agensi Pemasaran --------------------------------- */

  test("wing: its door can be walked to from the front door, and it opens Agensi Pemasaran", function () {
    checkStations("sayap", ["pintu-sayap"]);
    var t = KantorMap.stations("gedung").filter(function (x) { return x.id === "pintu-sayap"; })[0], r = KantorMap.room("sayap");
    equal([t.lab, t.label], ["agensi-pemasaran/", "Pintu Agensi"], "the lab it opens, and its name");
    ok(Math.abs(t.at[0] - r.rect[0]) < 0.15 && t.stand[0] > t.at[0], "the door is not on the hall's west wall, with the place to stand in front of it");
    ok(KantorMap.walls("gedung").some(function (w) { return w.high && w.x0 === r.rect[0] && w.x1 === r.rect[0] && w.z0 <= t.at[1] && w.z1 >= t.at[1]; }), "the wall behind the door is not full height");
  });
  test("wing: the hall has the Kopi Senja sign above the door, the door itself, and a counter", function () {
    var r = KantorMap.room("sayap"), t = KantorMap.stations("gedung").filter(function (x) { return x.id === "pintu-sayap"; })[0];
    var sign = KantorMap.signs("gedung").filter(function (g) { return g[0] === "kopi"; })[0];
    ok(sign && Math.abs(sign[1] - t.at[0]) < 0.1 && Math.abs(sign[3] - t.at[1]) < 0.1 && sign[6] === 90, "no Kopi Senja sign over the door, facing into the hall");
    var door = KantorMap.shapes("gedung").filter(function (b) { return b[4] <= t.at[1] && b[5] >= t.at[1] && b[3] > 1; });
    ok(door.length >= 2 && door.every(function (b) { return b[0] > r.rect[0] && b[1] < r.rect[0] + 0.2 && b[3] < sign[2] - sign[5] / 2 + 0.05; }), "no door on the wall under the sign");
    ok(/kopi: function[\s\S]{0,700}g\.fillText\("KOPI SENJA"/.test(OFFICE), "the sign does not say KOPI SENJA");
    var names = KantorMap.everything("gedung").filter(function (p) { return p.zone === "sayap"; }).map(function (p) { return p.model; });
    ok(names.filter(function (m) { return m === "kitchenBar"; }).length >= 2 && names.indexOf("kitchenCoffeeMachine") >= 0, "no counter with a coffee machine");
  });
  test("wing: its card says what the game's own page says, in the menu's shape", function () {
    var c = KantorMap.room("sayap").card, agensi = text("agensi-pemasaran/index.html");
    equal(Object.keys(c).sort(), ["desc", "kelas", "meta", "mk", "nm"], "what the card holds");
    ok(agensi.indexOf("<title>" + c.nm + " — " + c.mk + "</title>") >= 0, "the game's page is not called " + c.nm + " — " + c.mk);
    var said = /<meta name="description" content="([^"]*)">/.exec(agensi)[1];
    ok(c.desc.indexOf(said) === 0, "the card does not start with the game's own description: " + said);
    ok(fs.existsSync(path.join(ROOT, KantorMap.room("sayap").lab, "index.html")), "the page it opens does not exist");
  });
  test("wing: Agensi Pemasaran opens as its own page, not in the frame, and a note says where to come back to", function () {
    ok(/if \(room\.wing\) \{ leaveFor\(room\); return; \}/.test(OFFICE), "the wing is opened like the other labs");
    ok(/sessionStorage\.setItem\(M\.BACK\.key,[\s\S]{0,400}location\.href = room\.lab;/.test(OFFICE), "no note is left before leaving, or the page is not opened");
    ok(/sessionStorage\.removeItem\(M\.BACK\.key\)/.test(OFFICE), "the note is never taken away");
    equal([KantorMap.BACK.key, KantorMap.BACK.hours], ["kantor-lab-bisnis-kembali", 6], "the note");
    ok(!/localStorage\.setItem\(M\.BACK/.test(OFFICE), "the note outlives the tab");
  });
  test("wing: no sealed corners, and the hall's own files stay under 400 KB", function () {
    var got = reachable("gedung").sayap, b = budget(loadFiles(), diskSize);
    ok(got[0] / got[1] >= 0.95, "only " + Math.round(100 * got[0] / got[1]) + "% of its open floor can be reached");
    ok(b.rooms.sayap > 50 * 1024 && b.rooms.sayap < 400 * 1024, "the hall adds " + Math.round(b.rooms.sayap / 1024) + " KB");
    ok(!b.problems.length, b.problems.join("; "));
  });

  /* ---- Background music (KANTOR.md section 9, task 42b) ----------------------- */

  var Music = require("./music.js");

  // A pretend AudioContext: it plays nothing, and remembers what it was asked to play.
  function FakeAudio() {
    var self = this;
    this.currentTime = 0; this.sampleRate = 22050; this.destination = { name: "speaker" }; this.started = []; this.gains = [];
    function param(v) {
      return { value: v, events: [],
               setValueAtTime: function (x, t) { this.events.push(["set", x, t]); },
               linearRampToValueAtTime: function (x, t) { this.events.push(["line", x, t]); },
               exponentialRampToValueAtTime: function (x, t) { if (!(x > 0)) throw new Error("a fade to exactly zero, which browsers refuse"); this.events.push(["exp", x, t]); },
               setTargetAtTime: function (x, t) { this.events.push(["target", x, t]); },
               cancelScheduledValues: function (t) { this.events.push(["cancel", t]); } };
    }
    function begin(kind, node, t) {
      if (t < self.currentTime) throw new Error("a note handed over for a moment that has passed");
      self.started.push({ kind: kind, t: t, asked: self.currentTime, freq: node.frequency ? node.frequency.value : 0, wave: node.type });
    }
    this.createGain = function () { var g = { gain: param(1), connect: function (to) { this.to = to; } }; self.gains.push(g); return g; };
    this.createOscillator = function () { return { frequency: param(440), connect: function () {}, start: function (t) { begin("note", this, t); }, stop: function () {} }; };
    this.createBiquadFilter = function () { return { frequency: param(350), connect: function () {} }; };
    this.createBuffer = function (channels, length) { var d = new Float32Array(length); return { getChannelData: function () { return d; } }; };
    this.createBufferSource = function () { return { connect: function () {}, start: function (t) { begin("tick", this, t); } }; };
  }
  // Lets time pass in small steps, as the page's timer would.
  function runMusic(ctx, player, seconds) {
    for (var end = ctx.currentTime + seconds; ctx.currentTime < end; ) { ctx.currentTime += 0.15; player.schedule(); }
  }
  var MELODY_NOTES = Music.MELODY.reduce(function (n, bar) { return n + bar.length; }, 0);

  test("music: the tune is 16 bars of 8 steps, about 42 seconds, and every bar has a chord", function () {
    equal([Music.BARS.length, Music.PER_BAR, Music.STEPS, Music.MELODY.length], [16, 8, 128, 16], "bars, steps in a bar, steps, bars of melody");
    var seconds = Music.STEPS * Music.STEP;
    ok(seconds > 38 && seconds < 46, "the loop is " + seconds.toFixed(1) + " seconds");
    Music.BARS.forEach(function (name, bar) {
      [].concat(name).forEach(function (n) { ok(Music.CHORDS[n] && Music.CHORDS[n].keys.length === 3, "bar " + (bar + 1) + " names a chord that is not written: " + n); });
    });
  });
  test("music: the melody stays in C major, in a comfortable range, one note at a time, inside its bar", function () {
    Music.MELODY.forEach(function (bar, b) {
      var free = 0;
      bar.forEach(function (m) {
        ok([0, 2, 4, 5, 7, 9, 11].indexOf(m[1] % 12) >= 0, "bar " + (b + 1) + ": note " + m[1] + " is not in C major");
        ok(m[1] >= 67 && m[1] <= 81, "bar " + (b + 1) + ": note " + m[1] + " is out of range");
        ok(m[0] >= free && m[2] >= 1 && m[0] + m[2] <= Music.PER_BAR, "bar " + (b + 1) + ": a note overlaps another or runs out of the bar");
        free = m[0] + m[2];
      });
      ok(bar.length >= 2 && bar[0][0] === 0, "bar " + (b + 1) + " does not begin with a note");
    });
  });
  test("music: each bar's first melody note belongs to the bar's chord, and the bass plays the chord's root", function () {
    Music.BARS.forEach(function (name, b) {
      var chord = Music.CHORDS[[].concat(name)[0]], first = Music.MELODY[b][0][1];
      ok(chord.keys.some(function (k) { return k % 12 === first % 12; }), "bar " + (b + 1) + " begins on " + first + ", which is not in its chord");
      var bass = Music.at(b * Music.PER_BAR).filter(function (n) { return n.voice === "bas"; });
      equal(bass.map(function (n) { return n.note; }), [chord.bass], "bass on the first beat of bar " + (b + 1));
      ok(chord.keys.some(function (k) { return k % 12 === chord.bass % 12; }) && chord.bass >= 45 && chord.bass <= 55, "the bass of bar " + (b + 1) + " is not the chord's root, or too low for a phone's speaker");
    });
  });
  test("music: at() gives the notes of a step, loops, and never asks for many at once", function () {
    equal(Music.at(Music.STEPS), Music.at(0), "the step after the last is the first");
    equal(Music.at(-1), Music.at(Music.STEPS - 1), "the step before the first is the last");
    var all = 0, most = 0, voices = {};
    for (var k = 0; k < Music.STEPS; k++) { all += Music.at(k).length; most = Math.max(most, Music.at(k).length); Music.at(k).forEach(function (n) { voices[n.voice] = (voices[n.voice] || 0) + 1; }); }
    equal(voices, { bas: 48, melodi: MELODY_NOTES, kunci: 96, tik: 32 }, "notes per voice in one loop");
    ok(most <= 6 && all < 300, most + " at once, " + all + " in a loop");
    equal(Math.round(Music.hertz(69)), 440, "A is 440 Hz");
    equal(Math.round(Music.hertz(60) * 10) / 10, 261.6, "middle C");
  });
  test("music: the player hands notes over a little ahead, never for a moment that has passed, and the loop comes round", function () {
    var ctx = new FakeAudio(), p = new Music.Player(ctx);
    equal(ctx.started.length, 0, "notes before start()");
    p.start();
    try {
      runMusic(ctx, p, 2 * Music.STEPS * Music.STEP + 2);          // two loops; a note for the past would have thrown
      var first = ctx.started[0].t;
      ok(first >= Music.AHEAD && first < Music.AHEAD + 0.2, "the first note is at " + first);
      ok(ctx.started.every(function (n) { return n.t - n.asked >= 0 && n.t - n.asked <= Music.AHEAD + 1e-9; }), "a note was handed over more than " + Music.AHEAD + " s ahead");
      var sines = ctx.started.filter(function (n) { return n.wave === "sine"; }), loop = Music.STEPS * Music.STEP;
      var inFirst = sines.filter(function (n) { return n.t < first + loop - 1e-6; }), inSecond = sines.filter(function (n) { return n.t >= first + loop - 1e-6 && n.t < first + 2 * loop - 1e-6; });
      equal([inFirst.length, inSecond.length], [MELODY_NOTES, MELODY_NOTES], "melody notes in the first and the second loop");
      equal(inSecond.map(function (n) { return Math.round(n.freq); }), inFirst.map(function (n) { return Math.round(n.freq); }), "the second loop plays the same notes");
      equal(Math.round(inFirst[0].freq), Math.round(Music.hertz(Music.MELODY[0][0][1])), "it begins with the first note of the melody");
      ctx.started.forEach(function (n, i) { if (i) ok(n.t >= ctx.started[i - 1].t - 1e-9, "notes handed over out of order"); });
      ok(ctx.started.every(function (n) { var k = (n.t - first) / Music.STEP; return Math.abs(k - Math.round(k)) < 1e-6; }), "a note that is off the beat");
    } finally { p.stop(); }
  });
  test("music: it comes in softly, is never louder than its level, and pause makes it quiet at once", function () {
    var ctx = new FakeAudio(), p = new Music.Player(ctx), master = ctx.gains[0];
    equal([master.gain.value, master.to.name], [0, "speaker"], "silent until started, and connected to the speaker");
    p.start();
    try {
      var ramps = master.gain.events.filter(function (e) { return e[0] === "line" || e[0] === "set"; });
      equal(ramps.map(function (e) { return e[1]; }), [0, Music.LEVEL], "from silence up to its level");
      ok(Music.LEVEL > 0.05 && Music.LEVEL <= 0.2, "its level is " + Music.LEVEL);
      runMusic(ctx, p, 3);
      var before = ctx.started.length;
      p.pause();
      equal(master.gain.events[master.gain.events.length - 1].slice(0, 2), ["target", 0], "the last thing asked of the volume");
      runMusic(ctx, p, 3);
      equal(ctx.started.length, before, "notes handed over while paused");
      equal(p.state().playing, false, "playing");
      // Starting again: nothing new before the notes handed over earlier have passed, unheard.
      var when = ctx.currentTime;
      p.start();
      ok(ctx.started.slice(before).every(function (n) { return n.t >= when + Music.AHEAD; }), "it starts again on top of what was handed over before the pause");
      p.start();
      equal(p.state().playing, true, "playing again; a second start() changes nothing");
    } finally { p.stop(); }
  });
  test("music: it is a tune the page plays, not a recording: one small file, counted as sound, and no audio file of it anywhere in kantor/", function () {
    equal(KantorMap.loads().sounds[0], "kantor/music.js", "the first of the sound files");
    equal(KantorMap.MUSIC, "kantor/music.js", "the music's file");
    ok(diskSize("kantor/music.js") < 20 * 1024, "music.js is " + Math.round(diskSize("kantor/music.js") / 1024) + " KB");
    var b = budget(loadFiles(), diskSize);
    ok(b.sounds > 0 && b.sounds < KantorMap.LIMITS.sounds && !b.problems.length, "sounds: " + Math.round(b.sounds / 1024) + " KB; " + b.problems.join("; "));
    var own = Object.keys(KantorMap.SOUNDS).map(function (k) { return KantorMap.SOUNDS[k]; }).filter(function (f) { return f.indexOf("kantor/") === 0; }).sort();
    equal(filesUnder("kantor").filter(function (f) { return /\.(wav|mp3|ogg|m4a|aac|flac)$/i.test(f); }), own, "audio files in kantor/: the short sounds, and no music");
  });
  test("music: it waits for a touch, follows the Suara switch, and is quiet while a lab is open or the page is hidden", function () {
    ok(/function wantsMusic\(\) \{ return !!root && !muted\(\) && !labEl && !document\.hidden; \}/.test(OFFICE), "the rule for when music plays");
    equal((OFFICE.match(/new AC\(\)/g) || []).length, 1, "places where sound is switched on");
    ok(/function touched\(\) \{\s*if \(!root \|\| muted\(\)\) return;[\s\S]{0,400}new AC\(\)/.test(OFFICE), "sound is switched on without a touch, or with sound off");
    ok(/root\.addEventListener\(type, touched, true\)/.test(OFFICE), "touches in the office are not listened for");
    equal((OFFICE.match(/ownScript\(M\.MUSIC\)/g) || []).length, 1, "places where music.js is asked for");
    ok(MENU.indexOf("music") < 0, "the menu page asks for the music itself");
    ["tune();\n    });", "prev = performance.now();\n    tune();", 'document.addEventListener("visibilitychange", tune)', "endMusic();"].forEach(function (w) {
      ok(OFFICE.indexOf(w) >= 0, "the music is not told about: " + w.replace(/\s+/g, " "));
    });
    ok(/paused = true;[\s\S]{0,220}tune\(\);/.test(/function openLab\(room, lab\) \{[\s\S]*?\n  \}\n/.exec(OFFICE)[0]), "the music is not told that a lab has opened");
  });

  /* ---- Task 7: the check shows the room when it fails ------------------------- */

  test("furniture: a sealed corner is found, and the failing room is drawn", function () {
    var room = KantorMap.room("kas-kecil"), saved = room.things;
    try {
      // A row of cupboards right across the room, wall to wall: everything south of it is cut off.
      room.things = [-2.1, -1.2, -0.3, 0.6, 1.5, 2.1].map(function (x) { return ["bookcaseClosedWide", x, 1.0, 0, 0, 1.2]; });
      var got = reachable("gedung")["kas-kecil"], picture = drawRoom("gedung", "kas-kecil");
      ok(got[0] / got[1] < 0.95, "the sealed-off strip was not noticed: " + got[0] + " of " + got[1]);
      ok(picture.indexOf("x") >= 0 && picture.indexOf("#") >= 0 && picture.indexOf(".") >= 0, "the drawing does not show sealed squares, furniture and free floor");
      equal(picture.split("\n").length, 25, "rows in the drawing of a room 5 deep");
    } finally { room.things = saved; }
    ok(drawRoom("gedung", "kas-kecil").indexOf("x") < 0, "the room as built has a sealed square");
  });

  /* ---- Task 18: progress readers ---------------------------------------------- */

  function frozen(o) {
    if (o && typeof o === "object") { Object.keys(o).forEach(function (k) { frozen(o[k]); }); Object.freeze(o); }
    return o;
  }
  // For every lab: a save as the lab first writes it, one half-way, one finished; and what the reader must say of each.
  var SAVES = {
    "copywriting-seo/": [
      [{ v: 1, brand: null, xp: 0, badges: [], m: {}, art: {}, log: [], started: 1 }, "belum", 0, "Belum mulai"],
      [{ v: 1, brand: { nama: "Sepatu" }, xp: 190, badges: ["intent", "serp"], m: { m1: { score: 80, attempts: 1 }, m2: { score: 60, attempts: 3 }, m3: { score: 50, attempts: 1 }, m4: { score: 0, attempts: 1 } }, art: {}, log: [] }, "jalan", 4, "4 dari 10 misi · 190 XP · 2 lencana"],
      [{ v: 1, brand: {}, xp: 900, badges: ["a", "b", "c", "d", "e", "f"], m: { m1: { score: 90, attempts: 1 }, m2: { score: 90, attempts: 1 }, m3: { score: 90, attempts: 1 }, m4: { score: 90, attempts: 1 }, m5: { score: 90, attempts: 1 }, m6: { score: 90, attempts: 1 }, m7: { score: 90, attempts: 1 }, m8: { score: 90, attempts: 1 }, m9: { score: 90, attempts: 1 }, m10: { score: 90, attempts: 2 } } }, "selesai", 10, "10 dari 10 misi · 900 XP · 6 lencana"]
    ],
    "analitik-prepost/": [
      [{ v: 1, nama: "", npm: "", kasus: "", kanal: "", pre: { start: "", end: "" }, post: { start: "", end: "" }, changes: {}, confound: {}, catatan: "", step: 1 }, "belum", 0, "Belum mulai"],
      [{ v: 1, nama: "Sari", npm: "0612", kasus: "blog", kanal: "gsc", pre: { start: "2026-09-01", end: "2026-09-14" }, post: { start: "", end: "" }, changes: {}, confound: {}, catatan: "", step: 3 }, "jalan", 2, "Tahap 3 dari 4"],
      [{ v: 1, nama: "Sari", npm: "0612", kasus: "blog", kanal: "gsc", pre: { start: "a", end: "b" }, post: { start: "c", end: "d" }, changes: {}, confound: {}, catatan: "x", step: 4 }, "selesai", 4, "Tahap 4 dari 4"]
    ],
    "pemasaran-digital/": [
      [{ versi: 1, nama: "Sari", kelas: "3NF", mitraId: "pempek", misiKe: 0, langkahKe: 0, skor: { a: { p: 0, m: 0 } }, riwayat: [], lencana: [], feed: [], selesai: false }, "jalan", 0, "0 dari 10 misi"],
      [{ versi: 1, nama: "Sari", kelas: "3NF", mitraId: "kopi", misiKe: 4, langkahKe: 2, skor: { a: { p: 8, m: 10 } }, riwayat: [], lencana: ["x", "y"], selesai: false }, "jalan", 4, "4 dari 10 misi · 2 lencana"],
      [{ versi: 1, nama: "Sari", kelas: "3NF", mitraId: "songket", misiKe: 9, langkahKe: 0, skor: { a: { p: 9, m: 10 } }, riwayat: [], lencana: ["x", "y", "z"], selesai: true }, "selesai", 10, "10 dari 10 misi · 3 lencana"]
    ],
    "perancangan-web/": [
      [{ v: 1, nama: "", npm: "", mitra: "", xp: 0, badges: [], m: {}, cur: null }, "belum", 0, "Belum mulai"],
      [{ v: 1, nama: "Budi", npm: "0613", mitra: "Toko", xp: 150, badges: ["konsep"], m: { r1: { score: 80, attempts: 1 }, r2: { score: 70, attempts: 2 } }, cur: "r3" }, "jalan", 2, "2 dari 8 misi · 150 poin · 1 lencana"],
      [{ v: 1, nama: "Budi", npm: "0613", mitra: "Toko", xp: 640, badges: [], m: { r1: { score: 80, attempts: 1 }, r2: { score: 80, attempts: 1 }, r3: { score: 80, attempts: 1 }, r4: { score: 80, attempts: 1 }, r5: { score: 80, attempts: 1 }, r6: { score: 80, attempts: 1 }, r7: { score: 80, attempts: 1 }, r8: { score: 80, attempts: 1 } }, cur: null }, "selesai", 8, "8 dari 8 misi · 640 poin"]
    ],
    "perancangan-web-lanjutan/": [
      [{ v: 1, nama: "", npm: "", xp: 0, badges: [], m: {}, cur: null }, "belum", 0, "Belum mulai"],
      // k3 was only opened for a hint, and k10 only begun: neither is done.
      [{ v: 1, nama: "Budi", npm: "0613", xp: 170, badges: ["kerangka"], m: { k1: { score: 90, runs: 2, hint: 0 }, k2: { score: 80, runs: 5, hint: 1 }, k3: { score: 0, runs: 0, hint: 1, data: {} }, k10: { score: 0, runs: 0, hint: 0, data: { pecah: 1 } } }, cur: "k3" }, "jalan", 2, "2 dari 10 tantangan · 170 poin · 1 lencana"],
      [{ v: 1, nama: "Budi", npm: "0613", xp: 800, badges: [], m: { k1: { score: 80 }, k2: { score: 80 }, k3: { score: 80 }, k4: { score: 80 }, k5: { score: 80 }, k6: { score: 80 }, k7: { score: 80 }, k8: { score: 80 }, k9: { score: 80 }, k10: { score: 80 } }, cur: null }, "selesai", 10, "10 dari 10 tantangan · 800 poin"]
    ],
    "kesekretariatan/": [
      [{ v: 1, nama: "", npm: "", xp: 0, badges: [], m: {}, cur: null }, "belum", 0, "Belum mulai"],
      [{ v: 1, nama: "Rina", npm: "0614", xp: 255, badges: ["sumber", "dinas"], m: { t1: { score: 90, attempts: 1 }, t2: { score: 85, attempts: 1 }, t3: { score: 80, attempts: 2 } }, cur: "t4" }, "jalan", 3, "3 dari 7 tugas · 255 poin · 2 lencana"],
      [{ v: 1, nama: "Rina", npm: "0614", xp: 630, badges: ["lengkap"], m: { t1: { score: 90, attempts: 1 }, t2: { score: 90, attempts: 1 }, t3: { score: 90, attempts: 1 }, t4: { score: 90, attempts: 1 }, t5: { score: 90, attempts: 1 }, t6: { score: 90, attempts: 1 }, t7: { score: 90, attempts: 1 } }, cur: null }, "selesai", 7, "7 dari 7 tugas · 630 poin · 1 lencana"]
    ],
    "kas-kecil/": [
      [{ v: 2, nama: "", npm: "", mode: "kerja", seed: 0, plan: [], ev: 0, tahap: "mulai", laci: {}, voucher: [], log: [], sp: 0, spAlasan: [], rep: 100, badges: [], minggu: 1 }, "belum", 0, "Belum mulai"],
      [{ v: 2, nama: "Rina", npm: "0614", mode: "kerja", seed: 7, plan: new Array(20).fill({ hari: 0 }), ev: 9, tahap: "hari", laci: {}, sp: 1, spAlasan: ["x"], rep: 80 }, "jalan", 9, "9 dari 20 permintaan · SP 1"],
      [{ v: 2, nama: "Rina", npm: "0614", mode: "kerja", seed: 7, plan: new Array(20).fill({ hari: 0 }), ev: 20, tahap: "selesai", laci: {}, sp: 0, rep: 100 }, "selesai", 20, "20 dari 20 permintaan"]
    ],
    "kewirausahaan/": [
      [{ v: 1, nama: "", npm: "", usaha: "", xp: 0, badges: [], m: {}, cur: null }, "belum", 0, "Belum mulai"],
      [{ v: 1, nama: "Doni", npm: "0615", usaha: "Servis laptop", xp: 0, badges: [], m: {}, cur: "w1" }, "jalan", 0, "0 dari 10 misi · 0 poin"],
      [{ v: 1, nama: "Doni", npm: "0615", usaha: "Servis laptop", xp: 850, badges: ["konsep", "mindset"], m: { w1: { score: 85, attempts: 1 }, w2: { score: 85, attempts: 1 }, w3: { score: 85, attempts: 1 }, w4: { score: 85, attempts: 1 }, w5: { score: 85, attempts: 1 }, w6: { score: 85, attempts: 1 }, w7: { score: 85, attempts: 1 }, w8: { score: 85, attempts: 1 }, w9: { score: 85, attempts: 1 }, w10: { score: 85, attempts: 1 } }, cur: null }, "selesai", 10, "10 dari 10 misi · 850 poin · 2 lencana"]
    ],
    "hitung-kios/": [
      [{ v: 1, nama: "", npm: "", seed: 12345, hasil: {}, buka: 1 }, "belum", 0, "Belum mulai"],
      [{ v: 1, nama: "Doni", npm: "0615", seed: 12345, hasil: { r1: { bintang: 3, salah: 0, hint: 0, terakhir: 3 }, r2: { bintang: 2, salah: 2, hint: 1, terakhir: 1 } }, buka: 3 }, "jalan", 2, "2 dari 6 ronde · 5 dari 18 bintang"],
      [{ v: 1, nama: "Doni", npm: "0615", seed: 12345, hasil: { r1: { bintang: 3 }, r2: { bintang: 3 }, r3: { bintang: 2 }, r4: { bintang: 3 }, r5: { bintang: 1 }, r6: { bintang: 3 } }, buka: 6 }, "selesai", 6, "6 dari 6 ronde · 15 dari 18 bintang"]
    ]
  };

  test("progress: every lab of the menu has a reader, under the key the lab itself saves to", function () {
    equal(Object.keys(KantorMap.PROGRESS).sort(), menuLabs().map(function (l) { return l.path; }).sort(), "labs with a reader");
    equal(Object.keys(SAVES).sort(), Object.keys(KantorMap.PROGRESS).sort(), "labs with saved examples in this test");
    Object.keys(KantorMap.PROGRESS).forEach(function (lab) {
      ok(new RegExp("(KEY|KUNCI) = \"" + KantorMap.PROGRESS[lab].key.replace(/\./g, "\\.") + "\"").test(text(lab + "index.html")), lab + " does not save under " + KantorMap.PROGRESS[lab].key);
    });
    equal(KantorMap.progress("agensi-pemasaran/", null), null, "a lab without a reader");
  });
  test("progress: the numbers of missions, stages and rounds are those of the labs' own pages", function () {
    function ids(lab, prefix) {
      var found = {}, re = new RegExp("\\bid: ?\"" + prefix + "(\\d+)\"", "g"), m, page = text(lab + "index.html");
      while ((m = re.exec(page))) found[m[1]] = true;
      return Object.keys(found).map(Number).sort(function (a, b) { return a - b; });
    }
    [["copywriting-seo/", "m"], ["perancangan-web/", "r"], ["perancangan-web-lanjutan/", "k"], ["kesekretariatan/", "t"], ["kewirausahaan/", "w"]].forEach(function (c) {
      var n = KantorMap.PROGRESS[c[0]].total, want = [];
      for (var k = 1; k <= n; k++) want.push(k);
      equal(ids(c[0], c[1]), want, "ids of " + c[0]);
    });
    var analitik = text("analitik-prepost/index.html");
    ok(analitik.indexOf('data-s="4"') >= 0 && analitik.indexOf('data-s="5"') < 0, "Lab Analitik does not have four stages");
    equal((text("kas-kecil/index.html").match(/orang ke-' \+ \(\(S\.ev % 4\) \+ 1\) \+ " dari 4 hari ini/g) || []).length, 1, "Laci Kas Kecil: four people a day");
    menuLabs().forEach(function (l) {
      var said = /^(\d+) (misi|tantangan|tugas|tahap|ronde|permintaan)/.exec(l.meta);
      ok(said && Number(said[1]) === KantorMap.PROGRESS[l.path].total, l.path + ": the menu says " + l.meta + ", the reader counts " + KantorMap.PROGRESS[l.path].total);
    });
  });
  test("progress: a new, a half-way and a finished save of every lab are read as they should be", function () {
    Object.keys(SAVES).forEach(function (lab) {
      SAVES[lab].forEach(function (c, i) {
        var got = KantorMap.progress(lab, JSON.stringify(c[0]));
        equal([got.state, got.done, got.total, got.line], [c[1], c[2], KantorMap.PROGRESS[lab].total, c[3]], lab + ", example " + (i + 1));
        ok(got.done >= 0 && got.done <= got.total, lab + ": " + got.done + " of " + got.total);
      });
      equal(SAVES[lab].map(function (c) { return c[1]; })[2], "selesai", lab + ": the last example is a finished one");
    });
  });
  test("progress: nothing saved is 'Belum mulai'; a damaged save, or one of another version, is 'Belum bisa dibaca'", function () {
    Object.keys(KantorMap.PROGRESS).forEach(function (lab) {
      var total = KantorMap.PROGRESS[lab].total;
      [null, undefined, ""].forEach(function (raw) { equal(KantorMap.progress(lab, raw), { state: "belum", done: 0, total: total, line: "Belum mulai", nama: "", npm: "" }, lab + " with nothing saved"); });
      var other = JSON.parse(JSON.stringify(SAVES[lab][1][0]));
      if ("versi" in other) other.versi = 9; else other.v = 9;
      ["{", "tidak", "null", "42", "[]", "\"teks\"", "{}", JSON.stringify(other), JSON.stringify({ v: SAVES[lab][1][0].v, versi: SAVES[lab][1][0].versi })].forEach(function (raw) {
        equal(KantorMap.progress(lab, raw), { state: "rusak", done: 0, total: total, line: "Belum bisa dibaca", nama: "", npm: "" }, lab + " with " + raw.slice(0, 30));
      });
    });
  });
  test("progress: a reader gives the name and NPM a lab holds, and never changes what it reads", function () {
    equal([KantorMap.progress("kas-kecil/", JSON.stringify(SAVES["kas-kecil/"][1][0])).nama, KantorMap.progress("kas-kecil/", JSON.stringify(SAVES["kas-kecil/"][1][0])).npm], ["Rina", "0614"], "name and NPM in Laci Kas Kecil");
    equal(KantorMap.progress("pemasaran-digital/", JSON.stringify(SAVES["pemasaran-digital/"][1][0])).nama, "Sari", "name in Studio UMKM");
    equal(KantorMap.progress("copywriting-seo/", JSON.stringify(SAVES["copywriting-seo/"][1][0])).nama, "", "Lab Tiga Engine asks for no name");
    Object.keys(SAVES).forEach(function (lab) {
      SAVES[lab].forEach(function (c) {
        var before = JSON.stringify(c[0]);
        KantorMap.PROGRESS[lab].read(frozen(JSON.parse(before)));          // changing a frozen save would throw
        equal(JSON.stringify(c[0]), before, lab + ": the example itself");
      });
    });
    ok(!/localStorage|sessionStorage/.test(code("kantor/map.js")), "map.js touches the device's storage");
  });
  test("progress: odd saves do not break a reader", function () {
    equal(KantorMap.progress("hitung-kios/", JSON.stringify({ v: 1, hasil: { r1: { bintang: 9 }, r2: null, r9: { bintang: 3 }, x: 1 } })).line, "1 dari 6 ronde · 3 dari 18 bintang", "stars are capped, unknown rounds ignored");
    equal(KantorMap.progress("kas-kecil/", JSON.stringify({ v: 2, tahap: "dipecat", ev: 14, plan: new Array(20).fill(0), sp: 3, nama: "A" })).line, "Diberhentikan · 14 dari 20 permintaan · SP 3", "dismissed");
    equal(KantorMap.progress("kas-kecil/", JSON.stringify({ v: 2, tahap: "hari", ev: 99, plan: new Array(20).fill(0) })).done, 20, "more requests than the week has");
    equal(KantorMap.progress("analitik-prepost/", JSON.stringify({ v: 1, step: 7 })).line, "Tahap 4 dari 4", "a stage beyond the last");
    equal(KantorMap.progress("pemasaran-digital/", JSON.stringify({ versi: 1, mitraId: "kopi", skor: {}, misiKe: 25 })).done, 10, "a mission beyond the last");
    equal(KantorMap.progress("copywriting-seo/", JSON.stringify({ v: 1, m: { m1: null, m2: "x", m3: { score: "banyak" }, m99: { score: 50, attempts: 1 } } })).line, "0 dari 10 misi · 50 XP", "entries that are not missions");
  });

  /* ---- Task 17: the guest book -------------------------------------------------- */

  var CLASSES = menuLabs().map(function (l) { return decoded(l.kelas); }).filter(function (k, i, all) { return k && all.indexOf(k) === i; });

  test("guest book: an empty name is refused with a plain message; a good entry is tidied and kept", function () {
    equal(KantorMap.signGuest({ nama: "", npm: "0612", kelas: "", avatar: KantorMap.AVATAR }, CLASSES), { ok: false, error: "Tulis namamu dulu." }, "no name");
    equal(KantorMap.signGuest({ nama: "   ", npm: "", kelas: "" }, CLASSES).ok, false, "a name of spaces");
    equal(KantorMap.signGuest({ nama: new Array(62).join("a") }, CLASSES).error, "Nama terlalu panjang. Paling banyak 60 huruf.", "a very long name");
    equal(KantorMap.signGuest({ nama: "Sari", npm: new Array(22).join("1") }, CLASSES).error, "NPM terlalu panjang. Paling banyak 20 angka.", "a very long NPM");
    equal(KantorMap.signGuest({ nama: "  Sari   Dewi ", npm: " 0612 ", kelas: CLASSES[0], avatar: KantorMap.AVATARS[3] }, CLASSES),
          { ok: true, value: { v: 1, nama: "Sari Dewi", npm: "0612", kelas: CLASSES[0], avatar: KantorMap.AVATARS[3] } }, "a good entry");
    equal(KantorMap.signGuest({ nama: "Sari", kelas: "kelas lain", avatar: "character-female-c" }, CLASSES).value,
          { v: 1, nama: "Sari", npm: "", kelas: "", avatar: KantorMap.AVATAR }, "a class the menu does not have, an avatar that is not one of the six");
    ok(CLASSES.length === 5 && CLASSES[0] === "5BDB · STr Bisnis Digital", "the classes of the menu: " + JSON.stringify(CLASSES));
  });
  test("guest book: what is saved is read back; anything else means nobody has signed", function () {
    var saved = JSON.stringify(KantorMap.signGuest({ nama: "Sari", npm: "0612", kelas: CLASSES[1], avatar: KantorMap.AVATARS[2] }, CLASSES).value);
    equal(KantorMap.guest(saved), { nama: "Sari", npm: "0612", kelas: CLASSES[1], avatar: KantorMap.AVATARS[2] }, "a saved entry");
    [null, undefined, "", "{", "null", "[]", "42", JSON.stringify({ v: 2, nama: "Sari" }), JSON.stringify({ v: 1, nama: "  " }), JSON.stringify({ v: 1 })].forEach(function (raw) {
      equal(KantorMap.guest(raw), null, "from " + raw);
    });
    equal(KantorMap.guest(JSON.stringify({ v: 1, nama: "Sari", avatar: "tidak-ada" })).avatar, KantorMap.AVATAR, "an avatar that no longer exists");
  });
  test("guest book: six avatars, each with its model and a small picture, none of them anybody else in the building", function () {
    equal(KantorMap.AVATARS.length, 6, "avatars");
    equal(KantorMap.AVATARS[0], KantorMap.AVATAR, "the first is the one a visitor has before choosing");
    var others = [];
    SCENE_IDS.forEach(function (id) { KantorMap.persons(id).forEach(function (p) { others.push(p.model); }); });
    var biggest = 0;
    KantorMap.AVATARS.forEach(function (a) {
      ok(fs.existsSync(path.join(ROOT, KantorMap.file(a))), "no model for " + a);
      ok(diskSize(KantorMap.avatarPicture(a)) < 3 * 1024, "the picture of " + a + " is not small");
      ok(others.indexOf(a) < 0, a + " is also somebody who works in the building");
      equal(filesOf([a])[1], "agensi-pemasaran/assets/Textures/colormap.png", "the picture file used by " + a);
      biggest = Math.max(biggest, diskSize(KantorMap.file(a)));
    });
    equal(diskSize(KantorMap.file(KantorMap.AVATAR)), biggest, "the first load is counted with the biggest avatar");
  });
  test("guest book: the office writes only its own three notes on the device, never a lab's save, and sends nothing", function () {
    var office = code("kantor/office.js");
    equal((office.match(/localStorage\.setItem\(([^,]+),/g) || []).map(function (c) { return c.slice(21, -1); }).sort(), ["M.GUEST.key", "M.SOUND.key", "M.TICKS"], "what the office saves under");
    equal((office.match(/sessionStorage\.setItem\(([^,]+),/g) || []).map(function (c) { return c.slice(23, -1); }).filter(function (k, i, all) { return all.indexOf(k) === i; }).sort(),
          ["M.BACK.key", "M.GUEST.later"], "what it notes for the tab");
    ok(!/localStorage\.(removeItem|clear)/.test(office), "the office deletes something from the device");
    var keys = Object.keys(KantorMap.PROGRESS).map(function (l) { return KantorMap.PROGRESS[l].key; });
    [KantorMap.GUEST.key, KantorMap.TICKS, KantorMap.SOUND.key].forEach(function (k) { ok(keys.indexOf(k) < 0, k + " is a lab's own key"); });
    ok(!/XMLHttpRequest|sendBeacon|WebSocket|EventSource|\.submit\(/.test(office), "the office can send something over the network");
    // The one thing it fetches by hand is a sound file, by its address in map.js, and it sends nothing along.
    equal(office.match(/\bfetch\([^)]*\)/g), ["fetch(M.SOUNDS[name])"], "what the office fetches");
    ok(MENU.indexOf('KUNCI_TAMU = "' + KantorMap.GUEST.key + '"') >= 0 && MENU.indexOf('KUNCI_TUGAS = "' + KantorMap.TICKS + '"') >= 0, "the menu page and map.js name the notes differently");
  });
  test("guest book: reception brings it out once a visit, at the top of the screen, with Simpan and Nanti saja", function () {
    ok(/if \(id === "resepsionis" && !sheet && !guest\(\)\)/.test(OFFICE) && /if \(!asked\) guestBook\(\);/.test(OFFICE), "reception does not ask an unsigned visitor");
    ok(/function guestBook\(\) \{[\s\S]{0,200}sessionStorage\.setItem\(M\.GUEST\.later, "1"\)/.test(OFFICE), "it would be brought out again and again");
    ['popup({ top: true, kicker: "Resepsionis", title: "Buku tamu"', 'label: g ? "Batal" : "Nanti saja"', 'label: "Simpan"', 'if (t.id === "buku-tamu") { guestBook(); return; }'].forEach(function (w) {
      ok(OFFICE.indexOf(w) >= 0, "not found in office.js: " + w);
    });
    ok(/\.kt-f input,\.kt-f select\{[^}]*min-height:44px[^}]*font-size:16px/.test(OFFICE), "the fields are small, or an iPhone would zoom in on them");
  });

  /* ---- Tasks 19 and 20: the progress board and the task board ---------------------- */

  var TASKS = [
    { kelas: "5BDB", mulai: "2026-10-12", sampai: "2026-10-18", lab: "copywriting-seo/", teks: "Selesaikan Misi 4 dan 5. Kumpulkan lewat Export jawaban." },
    { kelas: "5BDB", mulai: "2026-10-12", sampai: "2026-10-14", lab: "analitik-prepost/", teks: "Isi tahap 1 dengan data <asli>." },
    { kelas: "D3 Teknik Komputer", mulai: "2026-10-01", sampai: "2026-10-31", lab: "hitung-kios/", teks: "Ronde 1 sampai 3." },
    { kelas: "", mulai: "2026-10-15", sampai: "2026-10-15", lab: "kas-kecil/", teks: "Untuk semua kelas, satu hari saja." },
    { kelas: "5BDB", mulai: "2026-10-12", sampai: "2026-10-18", lab: "tidak-ada/", teks: "Lab yang tidak ada di menu." },
    { kelas: "5NB", mulai: "2026-11-01", sampai: "2026-11-07", lab: "perancangan-web/", teks: "Bulan depan." }
  ];
  function labsOf(list) { return list.map(function (t) { return t.lab; }); }

  test("tasks: the menu ships without tasks, and then shows no task list", function () {
    var page = runMenu(MENU, {});
    equal(page.page.TUGAS, [], "TUGAS in index.html");
    equal(page.node("tugas").innerHTML, "", "the task list on the menu");
    equal(page.page.tugasUntuk("", "2026-10-15"), [], "tasks");
  });
  test("tasks: a task shows from its first day to its last, for its class, soonest deadline first", function () {
    var f = runMenu(MENU, {}, TASKS).page.tugasUntuk, bdb = "5BDB · STr Bisnis Digital";
    equal(labsOf(f(bdb, "2026-10-12")), ["analitik-prepost/", "copywriting-seo/"], "5BDB on the first day");
    equal(labsOf(f(bdb, "2026-10-14")), ["analitik-prepost/", "copywriting-seo/"], "on the last day of the shorter task");
    equal(labsOf(f(bdb, "2026-10-15")), ["kas-kecil/", "copywriting-seo/"], "the day after, with the task for every class");
    equal(labsOf(f(bdb, "2026-10-18")), ["copywriting-seo/"], "on the last day");
    equal(labsOf(f(bdb, "2026-10-19")), [], "the day after the last");
    equal(labsOf(f(bdb, "2026-10-11")), [], "the day before the first");
    equal(labsOf(f("D3 Teknik Komputer", "2026-10-13")), ["hitung-kios/"], "another class, written in full");
    equal(labsOf(f("5NB · D3 Administrasi Bisnis", "2026-10-13")), [], "a class with nothing this week");
    equal(labsOf(f("D3 Administrasi Bisnis", "2026-10-13")), [], "a class whose name is only the end of another's");
    equal(labsOf(f("", "2026-10-13")), ["analitik-prepost/", "copywriting-seo/", "hitung-kios/"], "no class chosen: every class's tasks");
    ok(labsOf(f("", "2026-10-13")).indexOf("tidak-ada/") < 0, "a task for a lab the menu does not have is shown");
  });
  test("tasks: each has the lab's name from the menu, a deadline in words, and an id that stays the same", function () {
    var f = runMenu(MENU, {}, TASKS).page.tugasUntuk, a = f("5BDB · STr Bisnis Digital", "2026-10-13"), again = f("", "2026-10-13");
    equal([a[1].nama, a[1].teks, a[1].batas, a[1].kelas, a[1].sampai], ["Lab Tiga Engine", TASKS[0].teks, "sampai 18 Okt", "5BDB", "2026-10-18"], "the task for Lab Tiga Engine");
    equal(a[0].nama, "Lab Analitik &amp; Pre-Post", "the name as the menu writes it");
    ok(/^t[0-9a-z]+$/.test(a[0].id) && a[0].id !== a[1].id, "ids: " + a[0].id + ", " + a[1].id);
    equal([again[0].id, again[1].id], [a[0].id, a[1].id], "the same tasks asked for another way");
    equal(f("", "2026-01-05").length + f("", "2026-08-09").length, 0, "other months");
  });
  test("tasks: the menu page lists them for the class in the guest book, with what was ticked; ticking is kept on the device", function () {
    var realDate = Date, storage = {};
    storage[KantorMap.GUEST.key] = JSON.stringify({ v: 1, nama: "Sari", npm: "", kelas: "5BDB · STr Bisnis Digital", avatar: KantorMap.AVATAR });
    var page = runMenu(MENU, storage, [{ kelas: "5BDB", mulai: "2000-01-01", sampai: "2999-12-31", lab: "copywriting-seo/", teks: "Selesaikan <b>Misi 4</b> & 5." },
                                       { kelas: "5NB", mulai: "2000-01-01", sampai: "2999-12-31", lab: "perancangan-web/", teks: "Untuk kelas lain." }]);
    var html = page.node("tugas").innerHTML, id = page.page.tugasUntuk("5BDB")[0].id;
    ok(html.indexOf("Tugas minggu ini &middot; 5BDB · STr Bisnis Digital") >= 0, "the heading: " + html.slice(0, 120));
    ok(html.indexOf('<a href="copywriting-seo/">Lab Tiga Engine</a>') >= 0 && html.indexOf("sampai 31 Des") >= 0, "the lab's link or the deadline is missing");
    ok(html.indexOf("Selesaikan &lt;b&gt;Misi 4&lt;/b&gt; &amp; 5.") >= 0, "the text is not shown safely");
    ok(html.indexOf("Untuk kelas lain") < 0, "another class's task is shown");
    ok(html.indexOf('data-id="' + id + '"') >= 0 && html.indexOf(" checked") < 0, "the box to tick");
    page.node("tugas").onchange({ target: { checked: true, getAttribute: function () { return id; } } });
    equal(JSON.parse(page.storage[KantorMap.TICKS]), (function () { var o = {}; o[id] = true; return o; })(), "what the device keeps after a tick");
    page.page.gambarTugas();
    ok(page.node("tugas").innerHTML.indexOf(" checked") >= 0, "the tick is not shown when the list is drawn again");
    page.node("tugas").onchange({ target: { checked: false, getAttribute: function () { return id; } } });
    equal(JSON.parse(page.storage[KantorMap.TICKS]), {}, "after taking the tick away");
    equal(runMenu(MENU, storage, TASKS).asked, [], "with tasks on the menu, the page still asks for no file");
    ok(Date === realDate, "the clock");
  });
  test("tasks: whatever the lecturer has written in TUGAS is well formed", function () {
    var menu = menuLabs().map(function (l) { return l.path; });
    runMenu(MENU, {}).page.TUGAS.forEach(function (t, i) {
      ok(menu.indexOf(t.lab) >= 0, "task " + (i + 1) + " names a lab the menu does not have: " + t.lab);
      ok(/^\d{4}-\d{2}-\d{2}$/.test(t.mulai) && /^\d{4}-\d{2}-\d{2}$/.test(t.sampai) && t.mulai <= t.sampai, "task " + (i + 1) + ": dates " + t.mulai + " to " + t.sampai);
      ok(typeof t.teks === "string" && t.teks.trim(), "task " + (i + 1) + " has no text");
    });
  });
  test("boards: the office is handed the menu's tasks, shows each lab's progress, and can walk the avatar to a lab", function () {
    ok(MENU.indexOf("KantorOffice.start({ labs: LABS, tugas: tugasUntuk, ke: tujuan, tutup: tutup })") >= 0, "the office is not given the tasks");
    ['if (t.id === "papan-tugas") { taskBoard(); return; }', 'if (t.id === "papan-kemajuan") { progressBoard(false); return; }', 'button("Ke sana", function () { goTo(room.id); })',
     '"Kemajuanmu di perangkat ini"', '"Belum ada tugas untuk minggu ini."', 'label: "Lihat semua lab"', '"Kemajuanmu di perangkat ini: " + progressOf(room.lab).line'].forEach(function (w) {
      ok(OFFICE.indexOf(w) >= 0, "not found in office.js: " + w);
    });
    ok(/if \(wanted\) goTo\(wanted\); else entered\(zone\);/.test(OFFICE), "Ke sana stops at the door to the other scene");
    equal(KantorMap.stations("gedung").filter(function (t) { return t.room === "resepsionis"; }).map(function (t) { return t.id; }), ["buku-tamu", "papan-tugas", "papan-kemajuan"], "reception's three");
  });

  /* ---- Tasks 8, 38 and 41: rooms that wake and rest ----------------------------- */

  function wantedAt(sceneId, x, z, target) {
    var w = KantorMap.wanted(sceneId, x, z, target), out = { wake: [], keep: [], rest: [] };
    Object.keys(w).forEach(function (id) { out[w[id]].push(id); });
    Object.keys(out).forEach(function (k) { out[k].sort(); });
    return out;
  }

  test("awake: near is within 8 units of a door, far is beyond 14, and in between a room stays as it is", function () {
    equal([KantorMap.NEAR, KantorMap.FAR], [8, 14], "near and far");
    var door = KantorMap.SCENES.gedung.exits[0].stand, at = wantedAt("gedung", door[0], door[1]);
    // The plan's first wording said "only reception" here. With doors 5 wide apart, four rooms have a door within 8 units of the front door.
    equal(at.wake, ["analitik-prepost", "kas-kecil", "kesekretariatan", "koridor", "pemasaran-digital", "resepsionis"], "awake at the front door");
    equal(at.rest, ["perancangan-web-lanjutan"], "resting at the front door: the one room more than 14 units away");
    equal(at.keep, ["copywriting-seo", "kewirausahaan", "perancangan-web", "sayap"], "in between");
  });
  test("awake: in the middle of the corridor the rooms within 8 units wake; at its ends the far rooms rest", function () {
    var mid = wantedAt("gedung", 0, 0);
    equal(mid.wake, ["analitik-prepost", "kesekretariatan", "koridor", "pemasaran-digital", "perancangan-web", "resepsionis"], "awake in the middle of the corridor");
    equal(mid.rest, [], "nothing is more than 14 units from the middle");
    var west = wantedAt("gedung", -16, 0), east = wantedAt("gedung", 11, 0);
    ok(west.wake.indexOf("sayap") >= 0 && west.wake.indexOf("copywriting-seo") >= 0, "awake at the west end: " + west.wake);
    ok(west.rest.indexOf("perancangan-web-lanjutan") >= 0 && west.rest.indexOf("kewirausahaan") >= 0 && west.rest.indexOf("resepsionis") < 0, "resting at the west end: " + west.rest);
    ok(east.rest.indexOf("sayap") >= 0 && east.rest.indexOf("copywriting-seo") >= 0 && east.wake.indexOf("perancangan-web-lanjutan") >= 0, "at the east end: " + JSON.stringify(east));
  });
  test("awake: the room the avatar is in, the room it is being taken to, and the walkway are always awake", function () {
    equal(KantorMap.wanted("gedung", -15, 3.5)["sayap"], "wake", "inside the wing");
    equal(KantorMap.wanted("gedung", 11, 0)["sayap"], "rest", "the wing from the far end");
    equal(KantorMap.wanted("gedung", 11, 0, "sayap")["sayap"], "wake", "the wing as the target of Ke sana");
    SCENE_IDS.forEach(function (id) { equal(KantorMap.wanted(id, 99, 99)[KantorMap.SCENES[id].hall.id], "wake", "the walkway of " + id); });
    var start = KantorMap.SCENES.jalan.start;
    equal(KantorMap.wanted("jalan", start[0], start[1])["hitung-kios"], "wake", "the kiosk from where students start");
  });
  test("awake: only furniture that is there is in the way: a room still a shell can be walked straight through", function () {
    var all = KantorMap.blocks("gedung"), none = KantorMap.blocks("gedung", function () { return false; });
    var hallOnly = KantorMap.blocks("gedung", function (z) { return z === "koridor"; });
    ok(all.length > 60 && none.length === 0 && hallOnly.length > 3 && hallOnly.length < 12, "blocks: " + all.length + " in all, " + none.length + " with nothing there, " + hallOnly.length + " for the corridor");
    var t = KantorMap.stations("gedung").filter(function (x) { return x.id === "laci-kas"; })[0];
    ok(!KantorMap.floor("gedung").free(t.at[0], t.at[1]) && KantorMap.floor("gedung", hallOnly).free(t.at[0], t.at[1]), "the till is in the way only when Laci Kas Kecil is furnished");
    equal(KantorMap.zoneModels("gedung", "koridor").sort(), ["bench", "lampSquareFloor", "pottedPlant", "rugRectangle", "trashcan"], "what the corridor needs");
    equal(KantorMap.zoneModels("jalan", "hitung-kios").indexOf("character-employee") >= 0, true, "the kiosk needs its seller");
    ok(KantorMap.zoneModels("jalan", null).indexOf("city/building-e") >= 0 && KantorMap.zoneModels("gedung", null).length === 0, "what stands outside");
  });
  test("awake: the office keeps furniture per room, asks ahead before a door, and shows shells in the whole view", function () {
    ["function furnishZone(st, key)", "function rouse(st, x, z)", "function prefetch(id)", "prefetch(exit.to);", 'zn.state = "failed"',
     'zn.group.visible = zn.state === "awake" && (!whole || key === "luar" || key === "nanti" || key === hall || key === zone);',
     "M.blocks(st.id, function (z) { return has(st, z); })", '" dari " + p.total'].forEach(function (w) {
      ok(OFFICE.indexOf(w) >= 0, "not found in office.js: " + w);
    });
    ok(!/fetchScene|st\.furnished/.test(OFFICE), "the whole building is still furnished in one go");
  });

  /* ---- Tasks 14 and 22 to 28: the kiosk and the other seven rooms ------------------ */

  var THINGS_TO_TAP = { "hitung-kios": ["kios", "Kios"], "copywriting-seo": ["meja-tulis", "Meja tulis"], "analitik-prepost": ["papan-data", "Papan data"],
                        "pemasaran-digital": ["meja-mitra", "Meja mitra"], "perancangan-web": ["meja-rancang", "Meja rancang"], "perancangan-web-lanjutan": ["meja-kode", "Meja kode"],
                        "kesekretariatan": ["meja-sekretaris", "Meja sekretaris"], "kas-kecil": ["laci-kas", "Laci kas"], "kewirausahaan": ["meja-usaha", "Meja usaha"], "sayap": ["pintu-sayap", "Pintu Agensi"] };

  test("rooms: every lab's room has one thing to tap, which can be walked to and opens that room's lab", function () {
    allRooms().forEach(function (r) {
      if (!r.lab) return;
      var want = THINGS_TO_TAP[r.id];
      ok(want, "no thing to tap is expected for " + r.id);
      checkStations(r.id, [want[0]]);
      var t = KantorMap.stations(KantorMap.room(r.id).scene).filter(function (x) { return x.room === r.id; })[0];
      equal([t.lab, t.label], [r.lab, want[1]], "the thing to tap in " + r.id);
    });
    equal(Object.keys(THINGS_TO_TAP).length, allRooms().filter(function (r) { return r.lab; }).length, "rooms with a lab");
  });
  test("rooms: every room is furnished, with a picture or a board that says what it is", function () {
    allRooms().forEach(function (r) {
      var sc = KantorMap.room(r.id).scene, n = KantorMap.everything(sc).filter(function (p) { return p.zone === r.id; }).length;
      ok(n >= 7, r.id + " has only " + n + " things");
      var marks = KantorMap.signs(sc).filter(function (g) { return g[8] === r.id; }).length + KantorMap.boards(sc).filter(function (b) { return b.room === r.id; }).length;
      ok(marks >= 1, r.id + " has no picture or board");
    });
  });
  test("rooms: every picture on a wall or a board is one the page can draw, and hangs inside its room", function () {
    var kinds = {};
    SCENE_IDS.forEach(function (id) {
      KantorMap.signs(id).forEach(function (g) {
        kinds[g[0] + (g[7] && g[7].kind ? ":" + g[7].kind : "")] = true;
        if (g[8]) {
          // A picture turned a quarter hangs on a west or east wall: its width then runs north to south.
          var r = KantorMap.room(g[8]).rect, hx = g[6] === 90 ? 0 : g[4] / 2, hz = g[6] === 90 ? g[4] / 2 : 0;
          ok(g[1] - hx >= r[0] - 0.01 && g[1] + hx <= r[2] + 0.01 && g[3] - hz >= r[1] - 0.01 && g[3] + hz <= r[3] + 0.01, "a picture of " + g[8] + " hangs outside the room");
        }
        ok(g[2] + g[5] / 2 <= 3.6 && g[2] - g[5] / 2 > 0.1, "a picture at an odd height in " + (g[8] || id));
        // On a room's north wall, a picture fits under the top of the wall.
        if (g[8] && g[6] === 0) ok(g[2] + g[5] / 2 <= KantorMap.WALL.high + 1e-9, "a picture sticks out above the wall in " + g[8]);
      });
      KantorMap.boards(id).forEach(function (b) { kinds[b.picture + (b.opts && b.opts.kind ? ":" + b.opts.kind : "")] = true; });
    });
    Object.keys(kinds).forEach(function (k) {
      var kind = k.split(":");
      ok(new RegExp("\\n    " + kind[0] + ": function \\(g, w, h").test(OFFICE), "the page cannot draw: " + kind[0]);
      if (kind[1]) ok(OFFICE.indexOf('o.kind === "' + kind[1] + '"') >= 0, "the page cannot draw a sheet of the kind: " + kind[1]);
    });
    ok(Object.keys(kinds).length >= 14, "kinds of pictures: " + Object.keys(kinds).sort().join(", "));
  });
  test("rooms: boxes that stand on the floor are in the way (a camera's tripod, a copier); the wing's door on the wall is not", function () {
    var f = KantorMap.floor("gedung"), copier = KantorMap.shapes("gedung").filter(function (b) { return b[7] === "kesekretariatan" && !b[2] && b[3] > 0.5; })[0];
    ok(copier && !f.free((copier[0] + copier[1]) / 2, (copier[4] + copier[5]) / 2), "one can stand in the copier");
    var leg = KantorMap.shapes("gedung").filter(function (b) { return b[7] === "pemasaran-digital" && !b[2] && b[3] > 0.4; })[0];
    ok(leg && !f.free((leg[0] + leg[1]) / 2, (leg[4] + leg[5]) / 2), "one can stand in the camera's tripod");
    var t = KantorMap.stations("gedung").filter(function (x) { return x.id === "pintu-sayap"; })[0];
    ok(f.free(t.stand[0], t.stand[1]), "the wing's door blocks the place in front of it");
  });
  test("rooms: on the street, the kiosk is a stall with a till, a seller behind it, a price board, and room to stand in front", function () {
    var all = KantorMap.everything("jalan").filter(function (p) { return p.zone === "hitung-kios"; }), names = all.map(function (p) { return p.model; });
    ["cash-register", "display-bread", "freezers-standing", "city/detail-parasol-a"].forEach(function (m) { ok(names.indexOf(m) >= 0, "no " + m + " at the kiosk"); });
    var till = all.filter(function (p) { return p.model === "cash-register"; })[0], seller = KantorMap.persons("jalan")[0];
    ok(seller && seller.model === "character-employee" && seller.z < till.rect[2] && seller.x > till.rect[0] && seller.x < till.rect[1], "the seller is not behind the till");
    equal(KantorMap.boards("jalan").map(function (b) { return b.picture; }), ["bep"], "the price board");
    ok(OFFICE.indexOf('g.fillText("BEP?"') >= 0, "the board does not ask BEP?");
    var got = reachable("jalan")["hitung-kios"];
    ok(got[0] / got[1] >= 0.95, "sealed corners at the kiosk: " + got[0] + " of " + got[1] + "\n" + drawRoom("jalan", "hitung-kios"));
  });
  test("rooms: each room's own files stay under 400 KB, and the whole building under 6 MB", function () {
    var b = budget(loadFiles(), diskSize), sizes = Object.keys(b.rooms).map(function (id) { return id + " " + Math.round(b.rooms[id] / 1024); });
    ok(!b.problems.length, b.problems.join("; "));
    Object.keys(b.rooms).forEach(function (id) { ok(b.rooms[id] > 20 * 1024, id + " adds almost nothing: " + sizes.join(", ")); });
    ok(b.building < 5 * 1024 * 1024, "the whole building is " + Math.round(b.building / 1024) + " KB: " + sizes.join(", "));
    ok(b.pool > 600 * 1024 && b.pool < 800 * 1024, "the three colleagues are " + Math.round(b.pool / 1024) + " KB");
  });

  /* ---- Through the wing's door: the two offices join up ------------------------- */

  test("wing: leaving is a walk through its door: to the door, a reach for it, dark, and only then the other page", function () {
    var leave = /function leaveFor\(room\) \{[\s\S]*?\n  \}\n/.exec(OFFICE)[0];
    ok(/if \(t\) walkTo\(t\.stand\[0\], t\.stand\[1\], through\); else through\(\);/.test(leave), "the avatar does not walk to the door first");
    ok(leave.indexOf('avatar.play("interact-right")') >= 0 && leave.indexOf('cover.style.opacity = "1"') >= 0, "no reach for the door, or the picture does not go dark");
    ok(leave.indexOf('cover.style.opacity = "1"') < leave.indexOf("location.href = room.lab") && /setTimeout\(function \(\) \{ if \(root === mine\) location\.href = room\.lab; \}, \d{3}\)/.test(leave), "the page changes before the picture is dark");
    ok(/if \(busy \|\| !avatar\) return;/.test(leave) && leave.indexOf("busy = true;") >= 0, "a second press could leave twice");
  });
  test("wing: coming back, the office starts dark and comes in at the hall; a page the browser kept comes in again too", function () {
    ok(/if \(noteWaiting\(\)\) dark\(true\);/.test(OFFICE), "the office does not start dark when it is being come back to");
    ok(/comeBack\(\)[^\n]*\n\s*msg\.textContent = "";\s*dark\(false\);/.test(OFFICE), "the office does not come in after loading");
    var again = /function shownAgain\(e\) \{[\s\S]*?\n  \}\n/.exec(OFFICE)[0];
    ok(again.indexOf("busy = false;") >= 0 && again.indexOf("dark(false);") >= 0, "a page the browser kept would stay dark and deaf to taps");
    ok(/\.kt-cover\{[^}]*transition:opacity \.25s/.test(OFFICE), "the picture has no fade");
  });
  test("wing: Agensi Pemasaran comes in from the same dark, only when arrived at through the door, and never stays dark", function () {
    var page = text("agensi-pemasaran/index.html"), at = page.indexOf('sessionStorage.getItem("' + KantorMap.BACK.key + '")');
    ok(at > 0 && at < page.indexOf('<div id="app">'), "Agensi Pemasaran does not look for the office's note before it draws");
    var part = page.slice(page.indexOf("<body>"), page.indexOf('<div id="app">'));
    ok(/if \(!note \|\| !\(Date\.now\(\) - note\.at < 15000\)\) return;/.test(part), "it would come in from dark however it was opened");
    ok(part.indexOf("background:#17202B") >= 0 && OFFICE.indexOf(".kt-cover{position:absolute; left:0; top:0; right:0; bottom:0; z-index:1; background:#17202B") >= 0, "the two darks are not the same colour");
    ok(/setTimeout\(lift, 4000\)/.test(part) && part.indexOf("pointer-events:none") >= 0, "the page could stay dark, or the dark could swallow taps");
    ok(!/sessionStorage\.(setItem|removeItem)/.test(part), "Agensi Pemasaran changes the office's note");
  });

  /* ---- Task 45: rules and credits ------------------------------------------------- */

  test("rules: CLAUDE.md allows the office on the root page, and says what must still hold", function () {
    var rules = text("CLAUDE.md");
    ["Kantor Lab Bisnis", "root menu page", "`kantor/`", "`kantor/assets/`", "`agensi-pemasaran/assets/`", "integrity check", "node kantor/tests.js", "unchanged", "turned off"].forEach(function (w) {
      ok(rules.indexOf(w) >= 0, "CLAUDE.md does not mention: " + w);
    });
    ok(/nothing of the office is\s+loaded until the student presses its button/.test(rules), "CLAUDE.md does not say that the menu stays plain");
  });
  test("credits: the root README credits Kenney for every kit the office uses, and says where the files are", function () {
    var readme = text("README.md");
    ok(readme.indexOf("Kenney") >= 0 && readme.indexOf("kenney.nl") >= 0 && /Creative\s+Commons Zero \(CC0\)/.test(readme), "no credit to Kenney with the licence");
    // Which kit a model comes from can be told from where it is kept and what it is called.
    var kits = { "City Kit (Commercial)": 0, "Platformer Kit": 0, "Mini Characters": 0, "Mini Market": 0, "Furniture Kit": 0, "Food Kit": 0, "Car Kit": 0 };
    var market = ["cash-register", "display-bread", "freezers-standing", "shopping-cart", "character-employee", "market/fence"];
    KantorMap.allModels().forEach(function (m) {
      var kit = m.indexOf("city/") === 0 ? "City Kit (Commercial)" : m.indexOf("nature/") === 0 ? "Platformer Kit" : m.indexOf("car/") === 0 ? "Car Kit" : m.indexOf("food/") === 0 ? "Food Kit"
              : market.indexOf(m) >= 0 ? "Mini Market" : /character-/.test(m) ? "Mini Characters" : "Furniture Kit";
      kits[kit]++;
    });
    Object.keys(kits).forEach(function (kit) {
      ok(kits[kit] > 0, "no model of " + kit + " is in use any more, but the test still expects it");
      ok(readme.indexOf("| " + kit + " |") >= 0, "the README has no row for " + kit);
    });
    ["kantor/assets/city/", "kantor/assets/nature/", "kantor/assets/people/", "kantor/assets/avatars/", "kantor/assets/market/", "kantor/assets/car/", "agensi-pemasaran/assets/"].forEach(function (dir) {
      ok(readme.indexOf("`" + dir + "`") >= 0 && fs.existsSync(path.join(ROOT, dir)), "the README does not point to " + dir + ", or it does not exist");
    });
    ok(readme.indexOf("kantor/README.md") >= 0 && readme.indexOf("KANTOR.md") >= 0 && readme.indexOf("PAPAN TUGAS") >= 0, "the README does not say where the office's code, plan and tasks are");
  });
  test("credits: the README's table of labs is as it was", function () {
    var readme = text("README.md");
    menuLabs().forEach(function (l) { ok(readme.indexOf("| `" + l.path + "` | " + decoded(l.nm) + " | " + l.mk + " |") >= 0, "the row of " + l.path + " is missing or changed"); });
  });

  /* ---- Task 40: slow phones and lost connections ------------------------------------ */

  test("slow: below 18 frames a second the office closes and the menu says why; the menu then does not open it again by itself", function () {
    ok(/var SLOW = 18,/.test(OFFICE) && /if \(speed\.frames \/ speed\.time < SLOW\) close\("lambat"\);/.test(OFFICE), "no check of how fast the phone draws");
    ok(/speed\.warm <= 0\.8/.test(OFFICE) && /speed\.time < 2/.test(OFFICE) && /real >= 1\) return;/.test(OFFICE), "it is judged without a warm-up, or on a gap while the page was away");
    ok(MENU.indexOf('lambat: "Kantor 3D terlalu berat untuk HP ini, jadi dimatikan. Pakai menu di bawah."') >= 0, "the menu has no words for a slow phone");
    var tutup = /function tutup\(alasan\) \{[\s\S]*?\n  \}/.exec(MENU)[0];
    ok(tutup.indexOf('ingat("tidak");') >= 0 && tutup.indexOf("PESAN[alasan]") >= 0, "after closing, the page would open the office again by itself");
    // The pretend menu page: the office is asked for, then closes as too slow.
    var page = runMenu(MENU, { "kantor-lab-bisnis": "ya" });
    equal(page.asked, ["kantor/map.js"], "the remembered choice starts the office");
  });
  test("slow: a room that could not be fetched offers Coba lagi, and a lost picture closes the office", function () {
    ['button("Perabot belum termuat \\u00b7 Coba lagi", retry)', 'now.zones[key].state === "failed") now.zones[key].state = "shell"', 'addEventListener("webglcontextlost", lostPicture)',
     'removeEventListener("webglcontextlost", lostPicture)'].forEach(function (w) { ok(OFFICE.indexOf(w) >= 0, "not found in office.js: " + w); });
    ok(/function lostPicture\(e\) \{[\s\S]{0,120}close\("gagal"\);/.test(OFFICE), "a lost picture leaves a dead screen");
    ok(/models\(needs\)\.then\([\s\S]{0,200}function \(\) \{ if \(zn\.state === "waking"\) zn\.state = "failed";/.test(OFFICE), "a failed fetch is not caught");
  });

  /* ---- Task 34: the way out, and a way straight in --------------------------------- */

  test("straight in: an address ending in #kantor opens the office, whatever was remembered; any other address leaves the menu alone", function () {
    equal(runMenu(MENU, {}, null, "#kantor").asked, ["kantor/map.js"], "#kantor");
    equal(runMenu(MENU, { "kantor-lab-bisnis": "tidak" }, null, "#kantor=kas-kecil").asked, ["kantor/map.js"], "#kantor=kas-kecil, after Menu biasa was chosen");
    ["", "#", "#lab", "#kantor=", "#kantor=Kas Kecil", "#kantor=../x", "#kantor=kas-kecil/", "#xkantor"].forEach(function (h) {
      equal(runMenu(MENU, {}, null, h).asked, [], "the address ending in " + JSON.stringify(h));
    });
    ok(/var tujuan = alamat && alamat\[1\] \? alamat\[1\] \+ "\/" : "";/.test(MENU), "the lab named in the address is not handed on");
  });
  test("straight in: the office begins in the named lab's room with its card showing; coming back from a lab's own page goes first", function () {
    ok(/if \(!comeBack\(\) && opts\.ke\) startIn\(roomOf\(opts\.ke\)\);/.test(OFFICE), "the named lab is not used, or it wins over coming back");
    var start = /function startIn\(room\) \{[\s\S]*?\n  \}\n/.exec(OFFICE)[0];
    ok(/enter\(room\.scene, t\.stand\[0\], t\.stand\[1\]\);/.test(start) && start.indexOf("entered(zone);") >= 0 && /if \(!t\) return false;/.test(start), "it does not begin at the room's thing to tap with the card, or breaks on a room without one");
    // Every lab of the menu can be named: its room has a thing to tap.
    menuLabs().forEach(function (l) {
      var r = allRooms().filter(function (x) { return x.lab === l.path; })[0];
      ok(KantorMap.stations(KantorMap.room(r.id).scene).some(function (t) { return t.room === r.id; }), "nowhere to begin for " + l.path);
      ok(/^[a-z0-9-]+\/$/.test(l.path), "the folder " + l.path + " cannot be written in an address");
    });
  });
  test("way out: the strip over an open lab has Buka di halaman sendiri, a plain link to the lab's own page that leaves a note for Back", function () {
    var open = /function openLab\(room, lab\) \{[\s\S]*?\n  \}\n/.exec(OFFICE)[0];
    ok(open.indexOf('el("a", "", "Buka di halaman sendiri")') >= 0 && open.indexOf("own.href = lab.path;") >= 0, "no link to the lab's own page");
    ok(/own\.onclick = function \(\) \{\s*try \{ sessionStorage\.setItem\(M\.BACK\.key, JSON\.stringify\(\{ room: room\.id, at: Date\.now\(\) \}\)\)/.test(open), "Back would start on the street");
    ok(/\.kt-labbar a\{[^}]*height:44px/.test(OFFICE), "the link is too low to tap");
    equal(changedLabs(read), [], "labs changed: an old bookmark to a lab's own page must open what it always opened");
  });

  /* ---- Tasks 4, 42 and 32: sounds ----------------------------------------------------- */

  // What a WAV file says of itself: [sample rate, channels, bits a sample, seconds].
  function wavOf(file) {
    var b = read(file);
    ok(b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WAVE", file + " is not a WAV file");
    return [b.readUInt32LE(24), b.readUInt16LE(22), b.readUInt16LE(34), (b.length - 44) / 2 / b.readUInt32LE(24)];
  }

  test("sounds: eight of them, small WAV files every phone can play, under 150 KB with the music", function () {
    equal(Object.keys(KantorMap.SOUNDS), ["klik", "kartu", "selesai", "tamu", "buka", "tutup", "pintu", "salah"], "the sounds");
    var total = diskSize(KantorMap.MUSIC);
    Object.keys(KantorMap.SOUNDS).forEach(function (k) {
      var f = KantorMap.SOUNDS[k], w = wavOf(f);
      equal(w.slice(0, 3), [22050, 1, 16], "the kind of file of " + f);
      ok(w[3] > 0.005 && w[3] < 0.8, k + " is " + w[3].toFixed(2) + " seconds long");
      total += diskSize(f);
    });
    ok(total < KantorMap.LIMITS.sounds, "all sounds together are " + Math.round(total / 1024) + " KB");
    equal(KantorMap.loads().sounds.length, 9, "sound files in the budget: the music and the eight");
    ok(budget(loadFiles(), diskSize).first < 1.8 * 1024 * 1024, "the first load with the sounds");
  });
  test("sounds: four are the files Agensi Pemasaran ships, used in place; four were made for this building by the tool", function () {
    var agensi = JSON.parse(/\/\*SOUNDS\*\/([\s\S]*?)\/\*END-SOUNDS\*\//.exec(text("agensi-pemasaran/index.html"))[1]);
    var shared = Object.keys(KantorMap.SOUNDS).map(function (k) { return KantorMap.SOUNDS[k]; }).filter(function (f) { return f.indexOf("agensi-pemasaran/assets/sounds/") === 0; });
    equal(shared.map(function (f) { return path.basename(f, ".wav"); }).sort(), agensi.slice().sort(), "the shared ones are exactly Agensi Pemasaran's");
    var tool = text("kantor/tools/sounds.html"), make = vm.runInNewContext("(" + /var MAKE = (\{[^}]*\});/.exec(tool)[1] + ")"), used = vm.runInNewContext("(" + /var IN_USE = (\{[^}]*\});/.exec(tool)[1] + ")");
    equal(Object.keys(make).map(function (n) { return "kantor/assets/sounds/" + n + ".wav"; }).sort(), filesUnder("kantor/assets/sounds"), "what the tool makes is what is in kantor/assets/sounds");
    equal(make, { buka: "open_001", tutup: "close_001", pintu: "switch_002", salah: "error_004" }, "which sounds of the kit, as section 9 names them");
    equal(used, { click: "click_003", selesai: "confirmation_001", kunci: "confirmation_004", kartu: "maximize_006" }, "the four already in use, for the tool's check");
    // The tool's check: made again, the four in use come out at these sizes.
    equal(agensi.map(function (n) { return diskSize("agensi-pemasaran/assets/sounds/" + n + ".wav"); }).sort(function (a, b) { return a - b; }), [358, 12826, 16796, 21628], "sizes of the four in use");
    ok(/var RATE = 22050, QUIET = 0\.003;/.test(tool) && /POST/.test(tool) && /"127\.0\.0\.1"/.test(text("kantor/tools/sounds.js")), "the tool's settings, or it listens beyond this machine");
  });
  test("sounds: each is heard at its moment, waits for a touch and follows the Suara switch", function () {
    ok(/function sound\(name\) \{\s*if \(!audio \|\| muted\(\) \|\| !buffers\[name\]\) return;/.test(OFFICE), "a sound could play with sound off or before a touch");
    ok(/function loadSounds\(\) \{\s*if \(soundsAsked \|\| !audio\) return;/.test(OFFICE) && /if \(wantsMusic\(\)\) wake\(\);\s*loadSounds\(\);/.test(OFFICE), "the sounds are asked for before a touch");
    [['root.addEventListener("click", clicked, true)', "a button"], ['if (c && !quiet) sound("kartu");', "a pop-up"], ['d[t.id] = true; sound("selesai");', "a task ticked"],
     ['sound("tamu");', "the guest book signed"], ['sound("buka");', "a lab opening"], ['sound(wentUp ? "selesai" : "tutup");', "coming back from a lab"],
     ['sound("pintu");', "a door"], ['err.textContent = r.error; sound("salah");', "a refusal"], ['if (key === zone) sound("salah");', "a room that cannot be fetched"]].forEach(function (c) {
      ok(OFFICE.indexOf(c[0]) >= 0, "no sound for " + c[1]);
    });
    equal((OFFICE.match(/sound\("pintu"\)/g) || []).length, 2, "doors with a sound: the front door and the wing's");
    var played = {};
    (OFFICE.match(/sound\("([a-z]+)"\)/g) || []).forEach(function (c) { played[c.slice(7, -2)] = true; });
    ["selesai", "tutup"].forEach(function (n) { played[n] = true; });
    equal(Object.keys(played).sort(), Object.keys(KantorMap.SOUNDS).sort(), "every sound is used, and no sound that is not listed");
  });
  test("sounds: coming back from a lab, more progress than before is the 'done' sound, and the card is made again", function () {
    var open = /function openLab\(room, lab\) \{[\s\S]*?\n  \}\n/.exec(OFFICE)[0], close = /function closeLab\(byHistory\) \{[\s\S]*?\n  \}\n/.exec(OFFICE)[0];
    ok(/labEl\.doneBefore = before \? before\.done : 0;/.test(open), "what was done before is not noted");
    ok(/var after = progressOf\(labEl\.lab\), wentUp = !!after && after\.done > labEl\.doneBefore;/.test(close), "progress is not compared");
    ok(close.indexOf("popup(labCard(room, back), true);") >= 0, "the card is not made again, or it makes the pop-up sound on top");
  });

  /* ---- Tasks 36 and 39: shared files, and the student's rooms first ------------------- */

  test("shared: a model both offices use is asked for at the very same address by both, and so are the kits' pictures", function () {
    var agensi = JSON.parse(/\/\*ASSETS\*\/([\s\S]*?)\/\*END-ASSETS\*\//.exec(text("agensi-pemasaran/index.html"))[1]);
    // Agensi Pemasaran's page is in agensi-pemasaran/ and asks for "assets/<name>.glb": from the root, that is this address.
    ok(text("agensi-pemasaran/index.html").indexOf('loader.load("assets/" + name + ".glb"') >= 0, "Agensi Pemasaran asks for its models some other way");
    var theirs = agensi.map(function (n) { return "agensi-pemasaran/assets/" + n + ".glb"; }), both = 0;
    KantorMap.allModels().forEach(function (m) {
      if (KantorMap.OWN.indexOf(m) >= 0) { ok(agensi.indexOf(m) < 0, m + " is kept here although Agensi Pemasaran ships it"); return; }
      ok(theirs.indexOf(KantorMap.file(m)) >= 0, KantorMap.file(m) + " is not an address Agensi Pemasaran asks for");
      both++;
    });
    ok(both > 40, "models shared by the two offices: " + both);
    // Pictures: every picture file the building needs from a kit Agensi Pemasaran ships is that kit's file in its folder.
    var pictures = {};
    KantorMap.allModels().forEach(function (m) { filesOf([m]).slice(1).forEach(function (f) { pictures[f] = true; }); });
    equal(Object.keys(pictures).sort(), ["agensi-pemasaran/assets/Textures/colormap.png", "agensi-pemasaran/assets/city/Textures/colormap.png",
          "agensi-pemasaran/assets/food/Textures/colormap.png", "kantor/assets/car/Textures/colormap.png", "kantor/assets/nature/Textures/colormap.png"], "picture files the building asks for");
  });
  test("ahead: the rooms of the student's class are fetched quietly once reception is furnished, one at a time, and only with a class", function () {
    var ahead = /function ahead\(st\) \{[\s\S]*?\n  \}\n/.exec(OFFICE)[0];
    ok(/st\.zones\.resepsionis\.state !== "awake"\) return;/.test(ahead), "it does not wait for reception");
    ok(/state === "waking"; \}\)\) return;/.test(ahead) && /if \(st\.id !== "gedung" \|\| aheadBusy/.test(ahead), "it fetches while something else is being fetched, or several rooms at once");
    ok(/if \(!g \|\| !g\.kelas\) return;/.test(ahead) && /plain\(lab\.kelas \|\| ""\) === g\.kelas/.test(ahead), "it fetches for a visitor without a class, or rooms of other classes");
    ok(ahead.indexOf("furnishZone") < 0 && /models\(M\.zoneModels\("gedung", next\.id\)\)/.test(ahead), "it draws the rooms instead of only fetching their models");
    // Every class of the menu has rooms in the building or on the street.
    CLASSES.forEach(function (k) { ok(menuLabs().some(function (l) { return decoded(l.kelas) === k; }), "no lab for " + k); });
  });

  /* ---- Task 13: cars ------------------------------------------------------------------ */

  test("cars: one parked at the kerb and one that drives past, both on the road, both arriving after everything else", function () {
    var s = KantorMap.SCENES.jalan, road = s.flats[0], parked = KantorMap.everything("jalan").filter(function (p) { return p.zone === "nanti"; });
    equal(parked.map(function (p) { return p.model; }), ["car/sedan"], "what arrives later, standing still");
    var car = parked[0], t = s.traffic;
    ok(car.rect[2] >= s.hall.rect[3] + 0.1 && car.rect[3] < t.z - 0.9, "the parked car is not on the near side of the road, clear of the pavement: " + JSON.stringify(car.rect.map(function (v) { return +v.toFixed(2); })));
    ok(t.z - 0.7 > 3.98 && t.z + 0.7 < road[3], "the passing car is not on the far side of the road");
    ok(Math.abs(t.from) > 15 && Math.abs(t.to) > 15 && t.from * t.to < 0, "the passing car does not cross the whole street, from out of sight to out of sight");
    // Left-hand traffic: the near side goes east, the far side goes west. A car's front is its +z, so a quarter turn points it east.
    equal([car.turn, t.turn, t.to < t.from], [90, -90, true], "which way the cars face and drive");
    ok(car.height > 0.9 && car.height < 1.4 && t.speed >= 3 && t.speed <= 8 && t.pause >= 4, "the size of the car, its speed, or how often it passes");
    equal(KantorMap.zoneModels("jalan", "nanti"), ["car/sedan"], "one model file serves both cars");
    var f = KantorMap.floor("jalan");
    ok(!f.free(car.x, car.z) && f.free(s.start[0], s.start[1]), "the car is somewhere one can walk, or blocks the start");
  });
  test("cars: the office brings them in as their own late group, and moves the passing one every frame", function () {
    ['sc.later || sc.traffic ? ["nanti"] : []', 'key === "luar" || key === "nanti" ? "wake" : want[key]', "if (now.traffic) drive(now, dt);", "function drive(st, dt)"].forEach(function (w) {
      ok(OFFICE.indexOf(w) >= 0, "not found in office.js: " + w);
    });
    ok(diskSize("kantor/assets/car/sedan.glb") < 200 * 1024 && diskSize("kantor/assets/car/Textures/colormap.png") < 20 * 1024, "the car's files are heavier than planned");
  });

  /* ---- Task 29: the pool of colleagues -------------------------------------------------- */

  test("colleagues: three figures for the whole building, and with them never more than six character files", function () {
    equal(KantorMap.POOL.length, 3, "colleagues in the pool");
    var fixed = [];
    SCENE_IDS.forEach(function (id) { KantorMap.persons(id).forEach(function (p) { fixed.push(p.model); }); });
    equal(fixed.sort(), ["character-employee", "character-female-c"], "people with a place of their own: the kiosk's seller and the receptionist");
    KantorMap.POOL.forEach(function (m) {
      ok(fixed.indexOf(m) < 0 && KantorMap.AVATARS.indexOf(m) < 0, m + " is also somebody else in the building");
      ok(fs.existsSync(path.join(ROOT, KantorMap.file(m))) && KantorMap.OWN.indexOf(m) < 0, m + " is not one of the files Agensi Pemasaran ships");
    });
    equal(1 + fixed.length + KantorMap.POOL.length, KantorMap.LIMITS.characters, "one avatar, two people in place, three colleagues");
    equal(KantorMap.loads().pool, KantorMap.POOL, "the pool in the list of loads");
  });
  test("colleagues: every lab room of the building has a seat for one, on a chair that is already there", function () {
    var seated = 0;
    KantorMap.SCENES.gedung.rooms.forEach(function (r) {
      if (!r.lab) { ok(!r.colleague, r.id + " has a seat for a colleague, but its own people"); return; }
      ok(r.colleague, r.id + " has no seat for a colleague");
      var o = KantorMap.middle(r.rect), c = r.colleague;
      var chair = KantorMap.everything("gedung").filter(function (p) {
        return p.zone === r.id && /chair|lounge/i.test(p.model) && Math.abs(p.x - (o[0] + c[0])) < 0.03 && Math.abs(p.z - (o[1] + c[1])) < 0.03;
      })[0];
      ok(chair, "the colleague of " + r.id + " does not sit on a chair of that room");
      equal([c[2], c[3]], [chair.turn, "sit"], "the colleague of " + r.id + " sits the way the chair faces");
      ok(c[4] > 0 && c[4] < 0.3, "the seat height in " + r.id);
      seated++;
    });
    equal(seated, 9, "rooms with a seat: eight labs and the wing");
    ok(!KantorMap.SCENES.jalan.rooms[0].colleague, "the kiosk has its own seller");
  });
  test("colleagues: lent to the nearest furnished rooms, one room each, fetched last and one at a time", function () {
    var c = /function colleagues\(st\) \{[\s\S]*?\n  \}\n/.exec(OFFICE)[0];
    ok(/\.sort\(function \(a, b\) \{ return a\.d - b\.d; \}\)\.slice\(0, M\.POOL\.length\)/.test(c), "not the nearest rooms, or more rooms than colleagues");
    ok(/if \(pool\.some\(function \(c\) \{ return c\.room === id; \}\)\) return;/.test(c), "a room could get two colleagues");
    ok(/if \(c\.room && rooms\.indexOf\(c\.room\) < 0\) \{ c\.room = null;/.test(c), "a colleague is not freed when the avatar moves on");
    ok(/!poolBusy && !poolGaveUp && !aheadBusy && !waking/.test(c) && /var name = M\.POOL\[pool\.length\];/.test(c), "colleagues are fetched while rooms are, or several at once");
    ok(/poolGaveUp = true;/.test(c), "a colleague that cannot be fetched is asked for again and again");
  });

  /* ---- Task 44: words on screen -----------------------------------------------------------
     KANTOR.md, section 14, has three tables: one word per thing, every text
     the office shows, and the labs' names. These tests hold the tables and
     the code to each other. */

  // A table of KANTOR.md, by the heading over it: its rows, each a list of cells.
  function docTable(heading) {
    var doc = text("KANTOR.md"), from = doc.indexOf("\n### " + heading + "\n");
    if (from < 0) throw new Error("KANTOR.md has no part called " + heading);
    var rest = doc.slice(from + 1), end = rest.indexOf("\n### ", 1);
    var rows = (end < 0 ? rest : rest.slice(0, end)).split("\n").filter(function (l) { return /^\|/.test(l); });
    return rows.slice(2).map(function (l) { return l.replace(/^\|\s*|\s*\|\s*$/g, "").split(/\s*\|\s*/); });
  }
  // Every text of the table "Every text the office shows"; two that take turns on one button count as two.
  function docWords() {
    var out = [];
    docTable("14.2 Every text the office shows").forEach(function (row) { row[0].split(" / ").forEach(function (t) { out.push(t.trim()); }); });
    return out;
  }
  // A script without its style sheet and its comments, and the texts between double quotes in it.
  function codeOf(file) {
    var s = text(file).replace(/var CSS =[\s\S]*?";\n/, "").replace(/\/\*[\s\S]*?\*\//g, "");
    return s.split("\n").map(function (l) { return l.replace(/(^|\s)\/\/.*$/, ""); }).join("\n");
  }
  function quoted(src) {
    var out = [], re = /"((?:[^"\\\n]|\\.)*)"/g, m, t;
    while ((m = re.exec(src))) {
      try { t = JSON.parse('"' + m[1] + '"'); } catch (e) { t = m[1]; }
      if (out.indexOf(t) < 0) out.push(t);
    }
    return out;
  }
  /* Is a quoted text of the code one a student can read? Texts on screen begin
     with a capital, a number or an arrow, or are the middle of a sentence
     (" dari ", ", untuk kelas "). The rest are names for the code itself.
     NOT_SHOWN: class names, parts of file names, and the two scenes' names,
     which are never put on screen. */
  var NOT_SHOWN = [" st", " room", "Textures/", ".png", "Jalan", "Gedung"];
  function onScreen(t) {
    if (!/[A-Za-z]{2}/.test(t) || NOT_SHOWN.indexOf(t) >= 0) return false;
    if (/^(use strict|#[0-9A-Fa-f]{3,8}$|bold |px )/.test(t)) return false;
    if (/kt-|\.glb|\.wav|\.js|https?:|^[a-z]+(-[a-z0-9]+)+$/.test(t)) return false;
    return /^[A-Z0-9←]/.test(t) || /^[ ,.:] ?[a-zA-Z]/.test(t);
  }
  // What the menu page says about the office: the card, its four messages, and the list of tasks.
  function menuWords() {
    var page = text("index.html"), out = [];
    var card = /<section class="kantor"[^>]*>([\s\S]*?)<\/section>/.exec(page);
    ok(card, "the office's card was not found in the menu page");
    card[1].replace(/<(h2|p|button)[^>]*>([\s\S]*?)<\/\1>/g, function (all, tag, inner) { out.push(inner.replace(/<[^>]+>/g, "").trim()); });
    var pesan = vm.runInNewContext("(" + /var PESAN = (\{[\s\S]*?\});/.exec(page)[1] + ")");
    Object.keys(pesan).forEach(function (k) { out.push(pesan[k]); });
    ok(/<h3>Tugas minggu ini'/.test(page), "the heading over the menu's tasks");
    ok(/aria-label="Sudah dikerjakan"/.test(page), "what a tick box of the menu is called");
    ok(/batas: "sampai " \+ Number\(b\[2\]\) \+ " " \+ BULAN\[/.test(page), "how a task's last day is written");
    return out.concat(["Tugas minggu ini", "Sudah dikerjakan", "sampai"]);
  }
  // Every text the code can show, each once.
  function shownWords() {
    var office = codeOf("kantor/office.js"), map = codeOf("kantor/map.js"), out = [];
    function add(t) { t = String(t).trim(); if (t && out.indexOf(t) < 0) out.push(t); }
    quoted(office).filter(onScreen).forEach(add);
    quoted(map).filter(onScreen).forEach(add);
    // what a lab calls its steps and its points: missions("m", 10, "misi", "XP")
    map.replace(/missions\("\w", \d+, "([^"]+)", "([^"]+)"\)/g, function (all, thing, points) { add(thing); add(points); });
    // titles of screens and sheets on the walls, some of them numbers
    Object.keys(KantorMap.SCENES).forEach(function (id) {
      KantorMap.zones(id).forEach(function (z) { (z.signs || []).forEach(function (sg) { if (sg[7] && sg[7].title) add(sg[7].title); }); });
    });
    menuWords().forEach(add);
    return out;
  }
  function wholeWord(w) { return new RegExp("(^|[^a-z])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([^a-z]|$)", "i"); }

  test("words: every text the office can show is in the table of KANTOR.md", function () {
    var table = docWords(), shown = shownWords();
    ok(table.length > 90 && shown.length > 90, "the table has " + table.length + " texts and the code " + shown.length);
    var missing = shown.filter(function (t) { return !table.some(function (e) { return e.indexOf(t) >= 0; }); });
    equal(missing, [], "on screen but not in the table");
    var months = /var BULAN = (\[[^\]]+\]);/.exec(text("index.html"));
    var row = docTable("14.2 Every text the office shows").filter(function (r) { return /^sampai /.test(r[0]); })[0];
    ok(months && row, "the months, or their row in the table");
    JSON.parse(months[1]).forEach(function (m) { ok(wholeWord(m).test(row[1]), "the month " + m + " is not in the table"); });
  });
  test("words: every text of the table is still on screen", function () {
    var shown = shownWords().sort(function (a, b) { return b.length - a.length; });
    var gone = docWords().filter(function (entry) {
      var rest = entry;
      shown.forEach(function (t) { rest = rest.split(t).join(" "); });
      return rest.replace(/\((n|jumlah|nama|kelas|lab|tanggal|bulan|kemajuan)\)/g, "").replace(/[\s·.,:]/g, "") !== "";
    });
    equal(gone, [], "in the table but not in the code");
    ok(!shownWords().some(function (t) { return /Memuat kantor…|depan gedung/.test(t); }), "a wording the pass replaced is back");
  });
  test("words: one word per thing, and none of the words the table rules out", function () {
    var things = docTable("14.1 One word per thing"), all = docWords().concat(shownWords());
    ok(things.length >= 15, "the table of things has " + things.length + " rows");
    things.forEach(function (row) {
      ok(all.some(function (t) { return t.toLowerCase().indexOf(row[1].toLowerCase()) >= 0; }), "the word for \"" + row[0] + "\", " + row[1] + ", is nowhere on screen");
      row[2].split(/,\s*/).forEach(function (w) {
        var hit = all.filter(function (t) { return wholeWord(w).test(t); })[0];
        ok(!hit, "\"" + w + "\" is on screen (" + hit + "); the word for this is \"" + row[1] + "\"");
      });
    });
    // the checker itself notices a ruled-out word
    ok(wholeWord("gedung").test("Kamu mulai di jalan depan gedung, masuk") && !wholeWord("tap").test("Tahap 2 dari 4"), "the check for whole words");
  });
  test("words: short sentences, 15 words at most", function () {
    var longest = 0;
    docWords().forEach(function (entry) {
      entry.split(/[.?!…]\s+/).forEach(function (sentence) {
        var n = sentence.split(/\s+/).filter(function (w) { return /[A-Za-z0-9]/.test(w); }).length;
        longest = Math.max(longest, n);
        ok(n <= 15, n + " words in one sentence: " + sentence);
      });
    });
    ok(longest >= 10, "the longest sentence has " + longest + " words; were sentences split at all?");
  });
  test("words: the controls both offices have carry the very same words, and the lab card the menu's", function () {
    var agensi = text("agensi-pemasaran/index.html"), office = text("kantor/office.js"), menu = text("index.html");
    ["Suara: mati", "Suara: nyala", "Lihat seluruh kantor", "Ikuti tokoh", "Ke sana", "Coba lagi", "Pakai tab biasa, jangan Private atau Incognito"].forEach(function (w) {
      ok(agensi.indexOf(w) >= 0, "Agensi Pemasaran no longer says: " + w);
      ok(office.indexOf(w) >= 0, "the office does not say, as Agensi Pemasaran does: " + w);
    });
    var loading = /"Memuat kantor 3D… " \+ done \+ " dari " \+ total/;
    ok(loading.test(agensi) && loading.test(office), "the two offices count their loading in different words");
    // Since 15 Oct 2026 Agensi Pemasaran says it in its steps for the shared kit, without the bold of its old pop-up.
    ok(/Ketuk lantai untuk berjalan\./.test(agensi) && /Ketuk lantai untuk berjalan\./.test(menu), "how to walk is said in different words");
    ok(/L\.soon \? "Segera" : "Buka lab &rarr;"/.test(menu), "the menu's own words for a lab's button");
    ok(/small: lab\.soon \? "Segera"/.test(office) && /label: "Buka lab"/.test(office), "the lab card does not use the menu's words");
  });
  test("words: a lab's room has no name of its own, so its name is the menu's; the table of names equals the menu", function () {
    var labs = {}, rooms = [], wing = null;
    menuLabs().forEach(function (l) { if (!l.soon) labs[l.path] = l.nm.replace(/&amp;/g, "&"); });
    Object.keys(KantorMap.SCENES).forEach(function (id) {
      KantorMap.zones(id).forEach(function (z) { if (z.wing) wing = z; else if (z.lab) rooms.push(z); });
    });
    equal(rooms.map(function (r) { return r.lab; }).sort(), Object.keys(labs).sort(), "one room for each lab of the menu");
    rooms.forEach(function (r) { ok(r.name === undefined && r.card === undefined, "the room of " + r.lab + " has a name or a card of its own"); });
    ok(/function nameOf\(room\) \{\s*var lab = labOf\(room\);\s*return lab \? plain\(lab\.nm\) : room\.name \|\| room\.id;/.test(text("kantor/office.js")), "a room's name is not taken from the menu first");
    var table = {};
    docTable("14.3 Names taken from elsewhere").forEach(function (row) { table[row[0].replace(/`/g, "")] = row[1]; });
    equal(table, labs, "the table of names in KANTOR.md");
    // The wing is not in the menu: its name and course are those of Agensi Pemasaran's own page.
    var title = /<title>([^<]+)<\/title>/.exec(text("agensi-pemasaran/index.html"))[1];
    equal([wing.name, wing.card.nm + " — " + wing.card.mk], ["Agensi Pemasaran", title], "the wing's name and card");
  });

  /* ---- After the class trial: how it works, and why (tasks 49 and 50) ---------------------
     The students asked two things: how the game works, and why this or that
     happened. The office answers with Cara bermain, and with a line on a
     lab's card after the lab is closed. */

  test("feedback: Cara bermain says how the office works, from a button that is always there", function () {
    var how = KantorMap.HOW;
    equal(how.map(function (h) { return h[0]; }), ["Berjalan", "Lab", "Nilai", "Kemajuan", "Tugas", "Tersimpan di mana"], "what Cara bermain covers");
    how.forEach(function (h) { ok(h[1].split(/[.?!]\s+/).length <= 2 && h[1].length < 130, "too much under " + h[0]); });
    ok(/side\.appendChild\(button\("Cara bermain", howTo\)\);/.test(OFFICE), "no button for it over the picture");
    var fn = /function howTo\(\) \{[\s\S]*?\n  \}\n/.exec(OFFICE)[0];
    ok(/M\.HOW\.forEach/.test(fn) && /popup\(\{ kicker: "Kantor Lab Bisnis", title: "Cara bermain", body: body \}\);/.test(fn), "the pop-up does not show the list of the map");
    ok(text("agensi-pemasaran/index.html").indexOf("Cara bermain") >= 0, "Agensi Pemasaran calls its own by another name");
    // The office gives no marks: it must not promise any.
    ok(/Kantor tidak memberi nilai\./.test(how[2][1]), "where marks come from is not said");
  });
  test("feedback: back from a lab, the card says what the visit changed, or what that lab counts as a step", function () {
    Object.keys(SAVES).forEach(function (lab) {
      var start = KantorMap.progress(lab, JSON.stringify(SAVES[lab][0][0])), mid = KantorMap.progress(lab, JSON.stringify(SAVES[lab][1][0]));
      var nothing = KantorMap.progress(lab, null), counts = KantorMap.PROGRESS[lab].counts;
      ok(typeof counts === "string" && /^[A-Z].*\.$/.test(counts) && counts.split(" ").length <= 12, lab + ": what counts as a step is not said in one short sentence");
      if (start.line !== mid.line) equal(KantorMap.returned(lab, start, mid), "Sebelum kamu buka lab: " + start.line + ".", lab + ": progress went up");
      equal(KantorMap.returned(lab, nothing, mid), "Sebelum kamu buka lab: Belum mulai.", lab + ": the first visit");
      equal(KantorMap.returned(lab, mid, mid), "Belum ada yang berubah. " + counts, lab + ": nothing changed");
      equal(KantorMap.returned(lab, mid, nothing), "Sebelum kamu buka lab: " + mid.line + ".", lab + ": the lab was emptied");
      equal(KantorMap.returned(lab, mid, KantorMap.progress(lab, "{")), "", lab + ": a save that cannot be read");
      equal(KantorMap.returned(lab, null, mid), "", lab + ": nothing was noted before");
    });
    equal(KantorMap.returned("agensi-pemasaran/", { line: "a" }, { line: "b" }), "", "a lab the office cannot read");
    // The step each sentence names is that lab's own word, found on the lab's own page.
    var word = { "copywriting-seo/": "misi", "perancangan-web/": "misi", "kewirausahaan/": "misi", "pemasaran-digital/": "minggu", "kesekretariatan/": "tugas",
                 "perancangan-web-lanjutan/": "tantangan", "kas-kecil/": "permintaan", "hitung-kios/": "ronde", "analitik-prepost/": "tahap" };
    equal(Object.keys(word).sort(), Object.keys(KantorMap.PROGRESS).sort(), "a sentence for every lab");
    Object.keys(word).forEach(function (lab) {
      ok(KantorMap.PROGRESS[lab].counts.toLowerCase().indexOf(word[lab]) >= 0, lab + ": the sentence does not name its " + word[lab]);
      ok(text(lab + "index.html").toLowerCase().indexOf(word[lab]) >= 0, lab + ": the lab itself does not say " + word[lab]);
    });
  });
  test("feedback: the office notes a lab's progress when it opens and compares on closing", function () {
    var open = /function openLab\(room, lab\) \{[\s\S]*?\n  \}\n/.exec(OFFICE)[0], close = /function closeLab\(byHistory\) \{[\s\S]*?\n  \}\n/.exec(OFFICE)[0];
    ok(/labEl\.before = before;/.test(open), "what the lab had saved is not noted when it opens");
    ok(/var back = M\.returned\(labEl\.lab, labEl\.before, after\);/.test(close), "nothing is compared on closing");
    ok(/function labCard\(room, back\) \{/.test(OFFICE) && /back: back \|\| "",/.test(OFFICE), "the card has no place for the line");
    ok(/if \(c\.back\) sheet\.appendChild\(el\("p", "kt-small kt-back", c\.back\)\);/.test(OFFICE), "the pop-up does not show the line");
    // Walking into the room, or tapping its thing, shows the card without the line: nothing was visited.
    ok(/var card = t\.lab \? labCard\(M\.room\(t\.room\)\) : null;/.test(OFFICE), "the line would show without a visit");
  });

  /* ---- Task 52: the labs explain themselves ---------------------------------------------
     Asked for by the students: how the points, levels and badges work (Cara
     bermain), and why this or that happened (a box after a mission is
     marked). These tests read a lab's page and run its own functions. */

  function part(page, re, what) {
    var m = re.exec(page);
    if (!m) throw new Error("not found in the lab's page: " + what);
    return m[0];
  }
  /* The lab's own LEVELS, BADGES, levelOf and whyLines, run here with a state
     and a list of missions made up for the test. */
  function labWhy(page, S, MISSIONS) {
    var src = [part(page, /var LEVELS = \[[\s\S]*?\n\];/, "LEVELS"), part(page, /var BADGES = \[[\s\S]*?\n\];/, "BADGES"),
               part(page, /function levelOf\(xp\) \{[\s\S]*?\n\}/, "levelOf"), part(page, /function whyLines\([\s\S]*?\n\}/, "whyLines")].join("\n");
    var box = { S: S, MISSIONS: MISSIONS, missionById: function (id) { return MISSIONS.filter(function (m) { return m.id === id; })[0] || null; } };
    vm.runInNewContext(src + "\nthis.whyLines = whyLines; this.BADGES = BADGES; this.LEVELS = LEVELS;", box);
    return box;
  }
  // Every "if (...) award("id")" of the page: { id, cond }.
  function awards(page) {
    var out = [], re = /if \(([^\n]*?)\) award\("(\w+)"\);/g, m;
    while ((m = re.exec(page))) out.push({ cond: m[1], id: m[2] });
    return out;
  }

  test("labs: Lab Tiga Engine has Cara bermain, and every badge says its condition as the code has it", function () {
    var page = text("copywriting-seo/index.html");
    ok(/<button id="btnHow">Cara bermain<\/button>/.test(page) && /el\("btnHow"\)\.onclick = howTo;/.test(page), "no button for Cara bermain");
    var how = part(page, /function howTo\(\) \{[\s\S]*?\n\}/, "howTo");
    ["<h2>Cara bermain</h2>", "<h3>Nilai dan XP</h3>", "<h3>Level</h3>", "<h3>Badge</h3>", "<h3>Misi terkunci</h3>", "<h3>Tersimpan di mana</h3>"].forEach(function (h) {
      ok(how.indexOf(h) >= 0, "Cara bermain has no part " + h);
    });
    ok(/LEVELS\.map/.test(how) && /BADGES\.map/.test(how), "levels and badges are written out by hand instead of read from the lab's own lists");
    // What Cara bermain says about marks is what finish() does: the best mark is kept, XP is their sum.
    var finish = part(page, /function finish\(id, score, data\) \{[\s\S]*?\n\}/, "finish");
    ok(/score: Math\.max\(prev, xp\)/.test(finish) && /for \(var k in S\.m\) S\.xp \+= S\.m\[k\]\.score;/.test(finish), "finish() no longer keeps the best mark and adds them up");
    ok(/return !!S\.m\[prev\.id\];/.test(part(page, /function unlocked\(i\) \{[\s\S]*?\n\}/, "unlocked")), "a mission no longer opens once the one before is marked");
    var box = labWhy(page, { xp: 0, badges: [], m: {} }, []), given = awards(page);
    equal(box.BADGES.length, 10, "badges");
    equal(given.map(function (a) { return a.id; }).sort(), box.BADGES.map(function (b) { return b.id; }).sort(), "a badge for every award(), and the other way round");
    given.forEach(function (a) {
      var b = box.BADGES.filter(function (x) { return x.id === a.id; })[0], mission = /m\.id === "(m\d+)"/.exec(a.cond);
      ok(/^Misi \d+ dengan .*\.$/.test(b.how), "the condition of " + b.id + " is not a sentence about its mission");
      equal("Misi " + b.at.slice(1) + " ", b.how.slice(0, b.at.length + 5), b.id + ": the mission in the sentence");
      if (mission) equal(b.at, mission[1], b.id + ": the mission it is given in");
      // every threshold of the code is in the sentence ("semua jawaban benar" stands for 100)
      (a.cond.replace(/"m\d+"/g, "").match(/\d+/g) || []).forEach(function (n) {
        ok(b.how.indexOf(n) >= 0 || (n === "100" && /semua jawaban benar/.test(b.how)), b.id + ": the code asks for " + n + ", the sentence says: " + b.how);
      });
    });
    // The three missions whose award() names no mission: each kind of view belongs to one mission.
    var kinds = { serp: "m2", snippet: "m5", entity: "m8" };
    Object.keys(kinds).forEach(function (id) { equal(box.BADGES.filter(function (x) { return x.id === id; })[0].at, kinds[id], id + ": its mission"); });
    var order = (page.match(/\n  kind: "\w+"/g) || []).map(function (k) { return /"(\w+)"/.exec(k)[1]; });
    equal([order.length, order[1], order[4], order[7]], [10, "serp", "faq", "allocate"], "missions 2, 5 and 8 are the SERP, FAQ and allocation ones");
  });
  test("labs: Lab Tiga Engine says what just happened after a mission, and why not", function () {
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
    var boxFn = part(page, /function whyBox\([\s\S]*?\n\}/, "whyBox");
    ok(/if \(cur !== id \|\| !S\.m\[id\]\) return;/.test(boxFn), "the box could show on another mission's page");
    ok(/var nb = el\("btnNext"\) \|\| el\("btnReport2"\), row = nb && nb\.parentNode;/.test(boxFn) && /row\.parentNode\.insertBefore\(box, row\)/.test(boxFn), "the box is not put over the button to the next mission");
    ok(/esc\(t\)/.test(boxFn), "the lines are put on the page unescaped");
  });

  /* Ruang Rancang, Ruang Usaha and Meja Sekretaris are built alike: every
     mission has a weight and one badge, given at 75 or more. Meja Sekretaris
     calls its missions "tugas". */
  [["perancangan-web/", "Misi", 8], ["kewirausahaan/", "Misi", 10], ["kesekretariatan/", "Tugas", 7]].forEach(function (c) {
    var lab = c[0], Word = c[1], word = c[1].toLowerCase(), count = c[2], name = lab.replace("/", "");
    function run(page, S, MISSIONS) {
      var src = [part(page, /var LEVELS = \[[\s\S]*?\n\];/, "LEVELS"), part(page, /var BADGES = \[[\s\S]*?\n\];/, "BADGES"), part(page, /var BADGE_MIN = \d+;/, "BADGE_MIN"),
                 part(page, /function levelOf\(xp\) \{[\s\S]*?\n\}/, "levelOf"), part(page, /function inArr\([\s\S]*?\}/, "inArr"),
                 part(page, /function nilaiAkhir\(\) \{[\s\S]*?\n\}/, "nilaiAkhir"), part(page, /function whyLines\([\s\S]*?\n\}/, "whyLines")].join("\n");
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
    test("labs: " + name + " has Cara bermain, and what it says is what the lab does", function () {
      var page = text(lab + "index.html"), M = missions(page);
      ok(/<button id="btnHow">Cara bermain<\/button>/.test(page) && /el\("btnHow"\)\.onclick = howTo;/.test(page), "no button for Cara bermain");
      var how = part(page, /function howTo\(\) \{[\s\S]*?\n\}/, "howTo");
      ["<h2>Cara bermain</h2>", "<h3>Nilai dan poin</h3>", "<h3>Nilai akhir terbobot</h3>", "<h3>Level</h3>", "<h3>Badge</h3>", "<h3>" + Word + " terkunci</h3>", "<h3>Tersimpan di mana</h3>"].forEach(function (h) {
        ok(how.indexOf(h) >= 0, "Cara bermain has no part " + h);
      });
      ok(/LEVELS\.map/.test(how) && /MISSIONS\.map/.test(how) && /BADGE_MIN/.test(how), "levels, badges or the mark for a badge are written out by hand");
      equal(M.length, count, "missions read from the page");
      equal(M.reduce(function (t, m) { return t + m.bobot; }, 0), 100, "the weights add up to 100, as Cara bermain says");
      var box = run(page, { xp: 0, badges: [], m: {} }, M);
      equal(box.BADGES.map(function (b) { return b.id; }), M.map(function (m) { return m.badge; }).concat(["lengkap"]), "one badge for each mission, and one for all of them");
      // The mark for a badge: one number, used by done() and said by Cara bermain; no mission asks for another.
      equal(box.BADGE_MIN, 75, "the mark for a badge");
      ok(/if \(m\.badge && sc >= \((at|badgeAt) \|\| BADGE_MIN\)\) award\(m\.badge\);/.test(page), "done() does not use that number");
      (page.match(/\n\s+done\(m, [^\n]*/g) || []).forEach(function (call) { ok(/done\(m, sc, (data|\{[^{}]*\})\);/.test(call), "a mission sets its own mark for the badge:" + call); });
      var finish = part(page, /function finish\(id, score, data\) \{[\s\S]*?\n\}/, "finish");
      ok(/score: Math\.max\(prev, Math\.round\(score\)\)/.test(finish) && /for \(var k in S\.m\) S\.xp \+= S\.m\[k\]\.score;/.test(finish), "finish() no longer keeps the best mark and adds them up");
      ok(/=== MISSIONS\.length\) award\("lengkap"\);/.test(finish), "the badge for all missions is not given when all are done");
      ok(/function unlocked\(i\) \{ return i === 0 \? true : !!S\.m\[MISSIONS\[i - 1\]\.id\]; \}/.test(page), "a mission no longer opens once the one before is marked");
      ok(/if \(r\) t \+= r\.score \* m\.bobot \/ 100;/.test(part(page, /function nilaiAkhir\(\) \{[\s\S]*?\n\}/, "nilaiAkhir")), "the weighted mark is no longer mark times weight");
    });
    test("labs: " + name + " says what just happened after a " + word + ", and why not", function () {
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
      var done = part(page, /function done\(m, sc, data, \w+\) \{[\s\S]*?\n\}/, "done");
      ok(/var before = \{ prev: S\.m\[m\.id\] \? S\.m\[m\.id\]\.score : 0, first: !S\.m\[m\.id\], xp: S\.xp, had: S\.badges\.slice\(\) \};\n  finish\(/.test(done), "what was there before is not noted before finish()");
      ok(done.indexOf("award(m.badge);") < done.indexOf("whyBox(m, Math.round(sc), before);"), "the box is made before the badge is given");
      var boxFn = part(page, /function whyBox\([\s\S]*?\n\}/, "whyBox");
      ok(/if \(cur !== m\.id \|\| !S\.m\[m\.id\] \|\| !el\("after"\)\) return;/.test(boxFn) && /el\("after"\)\.parentNode\.insertBefore\(box, el\("after"\)\);/.test(boxFn) && /esc\(t\)/.test(boxFn), "where the box goes, or its lines are unescaped");
    });
  });

  /* Studio Kode marks code by running it: a base mark from the checks that
     pass, less a penalty for many runs and for the full hint. */
  function kode(page, S, TANTANGAN) {
    var src = [part(page, /var LEVELS = \[[\s\S]*?\n\];/, "LEVELS"), part(page, /var BADGES = \[[\s\S]*?\n\];/, "BADGES"),
               part(page, /function levelOf\(xp\) \{[\s\S]*?\n\}/, "levelOf"), part(page, /function inArr\([\s\S]*?\}/, "inArr"),
               part(page, /function nilaiDari\([\s\S]*?\n\}/, "nilaiDari"), part(page, /function sebelum\(t\) \{[\s\S]*?\n\}/, "sebelum"),
               part(page, /function whyLines\([\s\S]*?\n\}/, "whyLines")].join("\n");
    var box = { S: S, TANTANGAN: TANTANGAN };
    vm.runInNewContext(src + "\nthis.whyLines = whyLines; this.sebelum = sebelum; this.nilaiDari = nilaiDari; this.BADGES = BADGES;", box);
    return box;
  }
  test("labs: Studio Kode has Cara bermain, and its numbers are the ones the lab marks with", function () {
    var page = text("perancangan-web-lanjutan/index.html");
    ok(/<button id="btnHow">Cara bermain<\/button>/.test(page) && /el\("btnHow"\)\.onclick = howTo;/.test(page), "no button for Cara bermain");
    var how = part(page, /function howTo\(\) \{[\s\S]*?\n\}/, "howTo");
    ["<h2>Cara bermain</h2>", "<h3>Nilai dan poin</h3>", "<h3>Denda dan bonus</h3>", "<h3>Level</h3>", "<h3>Badge</h3>", "<h3>Tantangan terkunci</h3>", "<h3>Tersimpan di mana</h3>"].forEach(function (h) {
      ok(how.indexOf(h) >= 0, "Cara bermain has no part " + h);
    });
    // The penalty: three free runs, then 3 a run up to 18; 10 for the full hint. Said in Cara bermain and in the box.
    ok(/var denda = Math\.min\(18, Math\.max\(0, \(runs - 3\) \* 3\)\) \+ \(hint \? 10 : 0\);/.test(page), "the penalty is no longer worked out as Cara bermain says");
    ok(/tiga uji pertama gratis\. Sesudah itu tiap uji mengurangi 3 poin, paling banyak 18\. Membuka petunjuk lengkap mengurangi 10 poin\./.test(how), "Cara bermain does not give the penalty's numbers");
    var k = kode(page, { xp: 0, badges: [], m: {} }, []);
    equal([k.nilaiDari([{}, {}], [true, true], 3, 0).denda, k.nilaiDari([{}, {}], [true, true], 4, 0).denda, k.nilaiDari([{}], [true], 20, 1).denda], [0, 3, 28], "penalties from the lab's own function");
    // The speed bonus of the ninth challenge, and the two without a penalty.
    ok(/var bonus = \(n\.nilai >= 95 && menit <= 15\) \? 5 : 0;/.test(page) && /bonus 5 poin untuk nilai 95 atau lebih dalam 15 menit/.test(how), "the bonus is not the one Cara bermain names");
    equal((page.match(/var n = nilaiDari\(t\.checks, hasil, 0, 0\);/g) || []).length, 2, "challenges marked without a penalty");
    var kinds = (page.match(/\n  kind: "(boss|proyek)"/g) || []).length, all = (page.match(/\n  id: "k\d+", blok/g) || []).length;
    equal([all, kinds], [10, 2], "ten challenges, the last two of another kind");
    // Badges: one for each challenge when nothing fails, and one for a clean pass.
    ok(/if \(t\.badge && !gagal\.length\) award\(t\.badge\);/.test(page) && /if \(!gagal\) award\("boss"\);/.test(page) && /if \(!gagal\) award\("proyek"\);/.test(page), "a challenge's badge is no longer given when every check passes");
    ok(/if \(!gagal\.length && rec\.runs <= 2 && !rec\.hint\) award\("bersih"\);/.test(page) && /dalam dua uji, tanpa petunjuk lengkap/.test(how), "the clean-pass badge");
    equal(k.BADGES.length, 11, "badges");
    ok(/function terbuka\(i\) \{ return i === 0 \? true : !!S\.m\[TANTANGAN\[i - 1\]\.id\]; \}/.test(page), "a challenge no longer opens once the one before is tried");
  });
  test("labs: Studio Kode says what just happened after a run: the mark, each penalty, points, badges", function () {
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
    equal((page.match(/el\("after"\)\.hidden = false; wireNext\(t\);\n      whyBox\(t, \{[^\n]*\}, b4\);/g) || []).length, 3, "places where the box is filled in");
    var boxFn = part(page, /function whyBox\([\s\S]*?\n\}/, "whyBox");
    ok(/if \(cur !== t\.id \|\| !S\.m\[t\.id\] \|\| !el\("after"\)\) return;/.test(boxFn) && /esc\(x\)/.test(boxFn), "where the box goes, or its lines are unescaped");
  });

  /* Laci Kas Kecil explains every decision while it is played. What was
     missing is how the week's mark is put together, and its badges, whose
     conditions were only in a tooltip that a phone never shows. */
  test("labs: Laci Kas Kecil has Cara bermain, and its numbers are the ones the lab marks with", function () {
    var page = text("kas-kecil/index.html");
    ok(/<button id="btnHow">Cara bermain<\/button>/.test(page) && /el\("btnHow"\)\.onclick = howTo;/.test(page), "no button for Cara bermain");
    var how = part(page, /function howTo\(\) \{[\s\S]*?\n\}/, "howTo"), skor = part(page, /function skor\(\) \{[\s\S]*?\n\}/, "skor"), rapor = part(page, /function rapor\(\) \{[\s\S]*?\n\}/, "rapor");
    ["<h2>Cara bermain</h2>", "<h3>Nilai akhir</h3>", "<h3>Potongan</h3>", "<h3>Predikat</h3>", "<h3>Reputasi</h3>", "<h3>Badge</h3>", "<h3>Tersimpan di mana</h3>"].forEach(function (h) {
      ok(how.indexOf(h) >= 0, "Cara bermain has no part " + h);
    });
    // The three parts of the mark and the two deductions, as skor() has them.
    ok(/\(S\.plan\.length \* 10\) \* 50\)/.test(skor) && /var maks = 4 \* 2 \+ 4 \+ 5;/.test(skor) && /\/ maks \* 30\)/.test(skor) && /S\.rep \/ 100 \* 20\)/.test(skor), "the three parts of the mark changed");
    ok(/keputusan 50, pembukuan 30, dan reputasi 20/.test(how) && /Ada 17 hitungan/.test(how) && /0 sampai 100, dibagi 5/.test(how), "Cara bermain gives other parts");
    ok(/Math\.min\(30, Math\.round\(\(S\.ditanggung \|\| 0\) \/ 25000\)\)/.test(skor) && /var potSp = S\.sp \* 12;/.test(skor), "the deductions changed");
    ok(/1 poin tiap Rp25\.000, paling banyak 30 poin\. Tiap surat peringatan memotong 12 poin\./.test(how), "Cara bermain gives other deductions");
    // What a request is worth.
    ok(/poin \+= 5;\s*if \(v\.jumlah === e\.jumlah\) \{ poin \+= 3;/.test(page) && /if \(v\.kat === e\.kat\) \{ poin \+= 2;/.test(page) && /poin \+= 5;\s*if \(alasan === alasanBenar\) \{ poin \+= 5;/.test(page), "what a request is worth changed");
    ok(/Bayar yang benar: 5, jumlah tepat 3, kelompok tepat 2\. Tolak yang benar: 5, alasan tepat 5\./.test(how), "Cara bermain gives other points for a request");
    // The cap by warnings, and the grades.
    ok(/var batasNilai = S\.sp >= 2 \? 74 : S\.sp === 1 \? 89 : 100;/.test(rapor) && /Satu surat: nilai paling tinggi 89\. Dua surat: paling tinggi 74\. Tiga surat: kamu diberhentikan\./.test(how), "the cap by warnings");
    ok(/var akhir = S\.sp >= 3;/.test(page), "three warnings no longer end the job");
    [[90, "A", "Pemegang Kas Teladan"], [75, "B", "Pemegang Kas Andal"], [60, "C", "Masih Perlu Teliti"]].forEach(function (g) {
      ok(new RegExp("t >= " + g[0] + " \\? \\{ h: \"" + g[1] + "\", nm: \"" + g[2] + "\"").test(rapor), "grade " + g[1] + " in the report");
      ok(how.indexOf("<b>" + g[1] + "</b> " + g[0] + " ke atas: " + g[2]) >= 0, "grade " + g[1] + " in Cara bermain");
    });
    ok(/\{ h: "D", nm: "Ulangi Minggu Ini"/.test(rapor) && /<b>D<\/b> di bawah 60: Ulangi Minggu Ini/.test(how), "grade D");
    // Reputation.
    ok(/rep: 100, repSp: false/.test(page) && /ubahRep\(\+2\);/.test(page) && /ubahRep\(-18, /.test(page) && /ubahRep\(-15, /.test(page) && /ubahRep\(-5\);/.test(page) && /if \(S\.rep < 40 && !S\.repSp\)/.test(page), "how reputation moves changed");
    ok(/Reputasi mulai dari 100\. Naik 2 tiap pembayaran yang benar\. Turun 18 kalau pengeluaran sah ditolak, 15 kalau orang yang harus dibayar menunggu terlalu lama, dan 5 kalau uang yang dibayar kurang\./.test(how) && /di bawah 40, kamu mendapat surat peringatan/.test(how), "Cara bermain says otherwise about reputation");
    ok(/BADGES\.map/.test(how), "the badges are written out by hand instead of read from the lab's own list");
  });
  test("labs: Laci Kas Kecil's report says where the mark comes from, and why each badge did or did not come", function () {
    var page = text("kas-kecil/index.html");
    function run(S, points) {
      var src = [part(page, /var BADGES = \[[\s\S]*?\n\];/, "BADGES"), part(page, /function dariMana\([\s\S]*?\n\}/, "dariMana"), part(page, /function badgeLines\(\) \{[\s\S]*?\n\}/, "badgeLines")].join("\n");
      var box = { S: S, poinTotal: function () { return points; }, rp: function (n) { return "Rp" + String(n).replace(/\B(?=(\d{3})+$)/g, "."); } };
      vm.runInNewContext(src + "\nthis.dariMana = dariMana; this.badgeLines = badgeLines;", box);
      return box;
    }
    var plan = []; for (var i = 0; i < 20; i++) plan.push({});
    // a clean week
    equal(run({ plan: plan, rep: 90, sp: 0, ditanggung: 0, badges: [] }, 180).dariMana({ kep: 45, buk: 25, rep: 18, pot: 0, potSp: 0, total: 88, benar: 14, maks: 17 }, 100, false),
      ["Keputusan 45/50: kamu mengumpulkan 180 dari 200 poin keputusan.", "Pembukuan 25/30: 14 dari 17 hitungan benar.", "Reputasi 18/20: reputasi akhirmu 90 dari 100."], "a clean week");
    // a loss, one warning, and the cap that comes with it
    equal(run({ plan: plan, rep: 100, sp: 1, ditanggung: 60000, badges: [] }, 200).dariMana({ kep: 50, buk: 30, rep: 20, pot: 2, potSp: 12, total: 86, benar: 17, maks: 17 }, 89, false).slice(3),
      ["Kerugian −2: uang pribadi yang hilang Rp60.000. Tiap Rp25.000 memotong 1 poin, paling banyak 30.", "Surat peringatan −12: 1 surat, masing-masing 12 poin."], "deductions, under the cap");
    equal(run({ plan: plan, rep: 100, sp: 2, ditanggung: 0, badges: [] }, 200).dariMana({ kep: 50, buk: 30, rep: 20, pot: 0, potSp: 24, total: 76, benar: 17, maks: 17 }, 74, false).slice(-1),
      ["Nilai 76 dibatasi menjadi 74, karena ada 2 surat peringatan."], "the cap");
    equal(run({ plan: plan, rep: 30, sp: 3, ditanggung: 0, badges: [] }, 50).dariMana({ kep: 13, buk: 0, rep: 6, pot: 0, potSp: 36, total: 0, benar: 0, maks: 17 }, 74, true).slice(-1),
      ["Kamu diberhentikan karena tiga surat peringatan. Nilai tetap dihitung, tapi predikatnya Diberhentikan."], "dismissed");
    var lines = run({ plan: plan, badges: ["bersih"] }, 0).badgeLines();
    equal([lines.length, lines[4], lines[0]], [7, "Badge Tanpa SP: dapat. Selesai seminggu tanpa satu pun surat peringatan.", "Badge Tahan Godaan belum dapat. Syaratnya: menolak semua permintaan pinjam."], "badges");
    // The report works the lines out before the mark is capped, and shows them and the badges' conditions.
    var rapor = part(page, /function rapor\(\) \{[\s\S]*?\n\}/, "rapor");
    ok(rapor.indexOf("var asal = dariMana(sk, batasNilai, dipecat);") > 0 && rapor.indexOf("var asal = dariMana(") < rapor.indexOf("sk.total = t;"), "the lines are worked out after the mark was capped");
    ok(rapor.indexOf("tutupBadge();") < rapor.indexOf("badgeLines()"), "the badges' lines are made before the badges are given");
    ok(/<h3>Dari mana nilai ini<\/h3>/.test(rapor) && /id="badgeWhy"/.test(rapor) && (rapor.match(/esc\(x\)/g) || []).length === 2, "the report does not show both lists, escaped");
    ok(/benar: items\.filter\(Boolean\)\.length, maks: maks \};/.test(page), "skor() does not hand over how many checks were right");
  });

  /* Hitung Kios gives stars. Nothing said why a round got two. */
  test("labs: Hitung Kios has Cara bermain, and says at the end of a round where each star went", function () {
    var page = text("hitung-kios/index.html");
    ok(/<button id="btnHow">Cara bermain<\/button>/.test(page) && /el\("btnHow"\)\.onclick = howTo;/.test(page), "no button for Cara bermain");
    var how = part(page, /function howTo\(\) \{[\s\S]*?\n\}/, "howTo"), end = part(page, /function akhirRonde\(\) \{[\s\S]*?\n\}/, "akhirRonde");
    ["<h2>Cara bermain</h2>", "<h3>Bintang</h3>", "<h3>Salah dan petunjuk</h3>", "<h3>Mengulang ronde</h3>", "<h3>Ronde terkunci</h3>", "<h3>Tersimpan di mana</h3>"].forEach(function (h) {
      ok(how.indexOf(h) >= 0, "Cara bermain has no part " + h);
    });
    // The rule for stars, as the lab has it, and as Cara bermain says it.
    ok(/var b = 3;\n  if \(A\.hint >= 2 \|\| A\.salah >= 3\) b--;\n  if \(A\.hint >= 3 \|\| A\.salah >= 6\) b--;\n  b = Math\.max\(1, b\);/.test(end), "the rule for stars changed");
    ok(/salah 3 kali, atau memakai 2 petunjuk di satu langkah/.test(how) && /salah 6 kali, atau memakai 3 petunjuk di satu langkah/.test(how) && /paling sedikit mendapat 1 bintang/.test(how), "Cara bermain gives another rule");
    ok(/bintang: Math\.max\(b, lama \? lama\.bintang : 0\)/.test(end) && /S\.buka = Math\.max\(S\.buka, A\.i \+ 2\);/.test(end), "the best round is no longer kept, or the next round no longer opens");
    // What counts as a hint: the most on one step; a third wrong answer on a step counts as three.
    ok(/A\.hintL\+\+; A\.hint = Math\.max\(A\.hint, A\.hintL\);/.test(page) && /A\.hint = Math\.max\(A\.hint, 3\); \}/.test(page) && /A\.salah \+= 3;/.test(page), "how hints and mistakes are counted changed");
    var box = { RONDE: [1, 2, 3, 4, 5, 6] };
    vm.runInNewContext(part(page, /function kenapaBintang\([\s\S]*?\n\}/, "kenapaBintang") + "\nthis.f = kenapaBintang;", box);
    // The lines must agree with the rule for every number of mistakes and hints.
    for (var salah = 0; salah <= 8; salah++) for (var hint = 0; hint <= 3; hint++) {
      var b = 3; if (hint >= 2 || salah >= 3) b--; if (hint >= 3 || salah >= 6) b--; b = Math.max(1, b);
      var lines = box.f(b, salah, hint, null, 0), lost = lines.filter(function (l) { return /^Satu bintang (lagi )?hilang/.test(l); }).length;
      equal(lost, 3 - b, "stars said to be lost with " + salah + " mistakes and " + hint + " hints: " + lines.join(" | "));
      equal(lines[0], "Ronde ini: " + b + " bintang. Kamu salah " + salah + " kali. Petunjuk paling banyak di satu langkah: " + hint + ".", "the first line");
    }
    equal(box.f(2, 4, 1, null, 0), ["Ronde ini: 2 bintang. Kamu salah 4 kali. Petunjuk paling banyak di satu langkah: 1.", "Satu bintang hilang karena kamu salah 3 kali atau lebih.", "Ronde 2 sekarang terbuka."], "two stars, the first time");
    equal(box.f(3, 0, 0, { bintang: 2 }, 0).slice(1), ["Tiga bintang, karena salahmu kurang dari 3 dan petunjukmu paling banyak 1 di satu langkah.", "Lebih banyak dari sebelumnya (2). Bintang ronde ini naik menjadi 3."], "three stars, again");
    equal(box.f(1, 7, 3, { bintang: 3 }, 0).slice(-1), ["Bintang terbaikmu di ronde ini 3, jadi yang dihitung tetap 3."], "a worse round keeps the best");
    equal(box.f(3, 0, 0, null, 5).length, 2, "the last round opens nothing");
    ok(end.indexOf("var kenapa = kenapaBintang(b, A.salah, A.hint, lama, A.i);") < end.indexOf('S.hasil["r" + A.i] = {') && /id="kenapa"/.test(end) && /esc\(x\)/.test(end), "the lines are made after the round is saved, or are not shown");
  });

  /* Studio UMKM moves the partner's numbers by the week's share of points. It
     showed the numbers going up or down, but never said by what rule. This
     lab says "Anda" to the student, and so do the new texts. */
  test("labs: Studio UMKM has Cara bermain, and its weekly report says why the partner's numbers moved", function () {
    var page = text("pemasaran-digital/index.html");
    ok(/<button class="btn btn-kecil" id="btnCara">Cara bermain<\/button>/.test(page) && /document\.getElementById\("btnCara"\)\.onclick=caraBermain;/.test(page), "no button for Cara bermain");
    var how = part(page, /function caraBermain\(\)\{[\s\S]*?\n\}/, "caraBermain"), week = part(page, /function layarHasilMinggu\(\)\{[\s\S]*?\n\}/, "layarHasilMinggu");
    ["Cara bermain</h2>", ">Poin</h3>", ">Akun mitra</h3>", ">Lencana</h3>", ">Mengulang minggu</h3>", ">Nilai simulasi</h3>", ">Tersimpan di mana</h3>"].forEach(function (h) {
      ok(how.indexOf(h) >= 0, "Cara bermain has no part " + h);
    });
    ok(!/\b[Kk]amu\b/.test(how) && /\bAnda\b/.test(how), "this lab says Anda; the new text does not");
    // The rules of the week, as the lab has them, and as Cara bermain says them.
    ok(/S\.metrik\.er \+ \(rasio-0\.55\)\*0\.9/.test(week) && /S\.metrik\.pesanan \+ \(rasio-0\.4\)\*9/.test(week) && /S\.metrik\.konsistensi \+ \(rasio-0\.5\)\*28/.test(week), "how the partner's numbers move changed");
    ok(/S\.metrik\.pengikut \+= Math\.round\(basis\*\(0\.3\+1\.5\*rasio\)\);/.test(week), "followers no longer always grow");
    ok(/di atas 55%/.test(how) && /di atas 40%/.test(how) && /di atas 50%/.test(how) && /Pengikut selalu bertambah/.test(how), "Cara bermain gives other limits");
    ok(/if\(rasio>=0\.8\)\{ const nm="Lencana "\+mi\.judul;/.test(week) && /Syaratnya: 80% poin minggu itu atau lebih/.test(how), "the badge of a week");
    ok(/if\(S\._petunjuk\)\{ dapat=dapat\*0\.75;/.test(page) && /\(!mi\.ujian && l\.petunjuk\)/.test(page) && /memotong 25% poin langkah itu\. Di minggu ujian tidak ada petunjuk/.test(how), "the cost of a hint");
    ok(/function huruf\(n\)\{ return n>=86\?"A":n>=76\?"B\+":n>=71\?"B":n>=66\?"C\+":n>=56\?"C":n>=41\?"D":"E"; \}/.test(page) && /A mulai 86, B\+ mulai 76, B mulai 71, C\+ mulai 66, C mulai 56, D mulai 41, dan E di bawah itu/.test(how), "the letters of the final mark");
    ok(/total \+= pct\*BOBOT\[k\]\/100;/.test(page), "the final mark is no longer share times weight");
    ok(/r\.forEach\(x=>\{ if\(S\.skor\[x\.sub\]\)\{S\.skor\[x\.sub\]\.p-=x\.dapat; S\.skor\[x\.sub\]\.m-=x\.maks;\} \}\);/.test(page), "repeating a week no longer takes the week's points away first");
    // The lines of a week, from the lab's own function.
    var box = {};
    vm.runInNewContext(part(page, /function kenapaMinggu\([\s\S]*?\n\}/, "kenapaMinggu") + "\nthis.f = kenapaMinggu;", box);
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
  });

  /* Lab Analitik & Pre-Post has one score, and already lists every deduction
     with its reason. It needed only the overview. */
  test("labs: Lab Analitik has Cara bermain, and its deductions are the ones the lab takes", function () {
    var page = text("analitik-prepost/index.html");
    ok(/<button id="btnHow">Cara bermain<\/button>/.test(page) && /el\("btnHow"\)\.onclick = howTo;/.test(page), "no button for Cara bermain");
    var how = part(page, /function howTo\(\) \{[\s\S]*?\n\}/, "howTo"), val = part(page, /function validity\(c\) \{[\s\S]*?\n\}/, "validity");
    ["<h2>Cara bermain</h2>", "<h3>Empat tahap</h3>", "<h3>Skor kelayakan klaim</h3>", "<h3>Yang dinilai dosen</h3>", "<h3>Tersimpan di mana</h3>"].forEach(function (h) { ok(how.indexOf(h) >= 0, "Cara bermain has no part " + h); });
    ok(/tidak punya poin, level, atau badge/.test(how), "it does not say that there are no points here");
    // Each deduction of validity(), with the sentence that names it.
    [[40, /if \(!dPre \|\| !dPost\) hit\(40,/, "Tanggal periode belum lengkap"], [20, /if \(dPre < 7 \|\| dPost < 7\) hit\(20,/, "kurang dari 7 hari"],
     [15, /if \(gap > 0\.2\) hit\(15,/, "berbeda lebih dari 20%"], [25, /if \(overlap\(\)\) hit\(25,/, "bertumpuk"], [30, /if \(nch === 0\) hit\(30,/, "Tidak ada perubahan yang dicatat"],
     [20, /else if \(nch > 3\) hit\(20,/, "Lebih dari 3 perubahan sekaligus"], [8, /else if \(nch > 1\) hit\(8,/, "Dua atau tiga perubahan: \\u22128"],
     [15, /if \(small\) hit\(15,/, "penyebut di bawah 300"], [15, /if \(moved && tiny === moved\) hit\(15,/, "Semua perubahan di bawah 10%"]].forEach(function (d) {
      ok(d[1].test(val), "the lab no longer takes " + d[0] + " for: " + d[2]);
      ok(how.indexOf(d[2]) >= 0 && (d[0] === 8 || new RegExp("<b>\\\\u2212" + d[0] + "</b> [^<]*" + d[2].replace(/[%]/g, "\\$&")).test(how)), "Cara bermain does not give " + d[0] + " for: " + d[2]);
    });
    ok(/< 300\)/.test(val) && /Math\.abs\(rows\[r\]\.rel\) < 10/.test(val), "the limits of 300 and 10% changed");
    ok(/hit\(CONFOUND\[j\]\.w, "warn", "Faktor luar diakui: "/.test(val) && /CONFOUND\.map\(function \(c\) \{ return "<li><b>\\u2212" \+ c\.w/.test(how), "outside factors are not read from the lab's own list");
    ok(/if \(score >= 80\) \{ label = "Kuat";/.test(val) && /else if \(score >= 60\) \{ label = "Sedang";/.test(val) && /else if \(score >= 35\) \{ label = "Lemah";/.test(val) && /label = "Tidak bisa disimpulkan";/.test(val), "the labels of the score changed");
    ok(/Skor 80 ke atas: Kuat\. 60 ke atas: Sedang\. 35 ke atas: Lemah\. Di bawah itu: Tidak bisa disimpulkan\./.test(how), "Cara bermain gives other labels");
    ok(/has\(c\.dPre && c\.dPost && val\.score >= 35\) \+ "<b>A3<\/b>/.test(page) && /Indikator A3 butuh skor kelayakan klaim 35 atau lebih/.test(how), "what the rubric asks of the score");
    // The reasons were on screen already, each with what it costs.
    ok(/val\.pen\.map\(function \(p\) \{ return '<li class="' \+ p\.c \+ '">' \+ esc\(p\.t\) \+ " <b>\(\\u2212" \+ p\.w \+ "\)<\/b><\/li>"; \}\)/.test(page), "stage 3 no longer lists each deduction with its reason");
  });
  test("labs: every lab has Cara bermain, as the office says", function () {
    ok(/aturannya ada di tombol Cara bermain di lab itu/.test(KantorMap.HOW[2][1]), "the office no longer points to the labs' own Cara bermain");
    menuLabs().forEach(function (l) {
      if (l.soon) return;
      var page = text(l.path + "index.html");
      ok(/<button[^>]*>Cara bermain<\/button>/.test(page), l.path + " has no button Cara bermain");
      ok(/<h2[^>]*>Cara bermain<\/h2>/.test(page) && /Tersimpan di mana<\/h3>/.test(page), l.path + ": its Cara bermain has no heading, or does not say where things are kept");
    });
  });

  /* ---- Report ------------------------------------------------------------ */

  var failed = results.filter(function (r) { return !r.ok; }).length;
  results.forEach(function (r) {
    console.log((r.ok ? "ok    " : "FAIL  ") + r.name + (r.ok ? "" : "\n      " + r.reason));
  });
  console.log("\n" + (results.length - failed) + " passed, " + failed + " failed");
  process.exitCode = failed ? 1 : 0;
})();
