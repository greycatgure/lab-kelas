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
    characters: 6           // character files in memory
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
  var PAGE = ["index.html", "kantor/map.js", "kantor/office.js"];

  /* What the device remembers about sound. It is Agensi Pemasaran's own
     setting, so that one switch serves both offices (KANTOR.md, section 9). */
  var SOUND = { key: "agensi-pemasaran-suara", off: "mati", on: "nyala" };

  /* ---- Where files are ---------------------------------------------------
     Models that Agensi Pemasaran already ships are used from its folder, not
     copied: a phone then downloads each file once for both offices. Models
     that only this building uses are in kantor/assets/ and are named in OWN. */
  var SHARED = "agensi-pemasaran/assets/", HERE = "kantor/assets/";
  var OWN = [];
  function file(model) {
    return (OWN.indexOf(model) >= 0 ? HERE : SHARED) + model + ".glb";
  }

  /* ---- What each load needs ----------------------------------------------
     Model names per load. tests.js turns them into files (a model and the
     picture it uses) and adds them up against LIMITS. */
  function loads() {
    return { first: [], later: [], reception: [], rooms: {}, sounds: [] };
  }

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
     hall is the walkway all rooms of a scene hang on: the pavement, the
     corridor. exits lead to the other scene: at = the door, stand = where the
     avatar stands to use it, and where it arrives when it comes the other way. */
  var SCENES = {
    jalan: {
      id: "jalan", name: "Jalan",
      hall: { id: "trotoar", rect: [-9, -1.5, 5, 1.5], floor: 0xC9C5BA },
      rooms: [
        { id: "hitung-kios", lab: "hitung-kios/", rect: [5, -1.5, 9, 1.5], floor: 0xD9C7A8, walls: false,
          doors: [ { side: "w", at: 0, width: 3, to: "trotoar" } ] }
      ],
      start: [1.5, 0.5],
      exits: [ { id: "pintu", at: [-2, -1.5], stand: [-2, -1.05], to: "gedung" } ]
    },
    gedung: {
      id: "gedung", name: "Gedung",
      hall: { id: "koridor", rect: [-17.5, -1, 12.5, 1], floor: 0xCFC7B3 },
      rooms: [
        { id: "copywriting-seo", lab: "copywriting-seo/", rect: [-12.5, -6, -7.5, -1], floor: 0xCDB9CE,
          doors: [ { side: "s", at: -10, width: 1, to: "koridor" } ] },
        { id: "analitik-prepost", lab: "analitik-prepost/", rect: [-7.5, -6, -2.5, -1], floor: 0xB4CCBF,
          doors: [ { side: "s", at: -5, width: 1, to: "koridor" } ] },
        { id: "pemasaran-digital", lab: "pemasaran-digital/", rect: [-2.5, -6, 2.5, -1], floor: 0xB9C2DE,
          doors: [ { side: "s", at: 0, width: 1, to: "koridor" } ] },
        { id: "perancangan-web", lab: "perancangan-web/", rect: [2.5, -6, 7.5, -1], floor: 0xAFC9CE,
          doors: [ { side: "s", at: 5, width: 1, to: "koridor" } ] },
        { id: "perancangan-web-lanjutan", lab: "perancangan-web-lanjutan/", rect: [7.5, -6, 12.5, -1], floor: 0xA9BEC4,
          doors: [ { side: "s", at: 10, width: 1, to: "koridor" } ] },
        // The wing of Agensi Pemasaran: in this map only its hall. It is not in DAFTAR LAB yet.
        { id: "sayap", lab: "agensi-pemasaran/", wing: true, rect: [-17.5, 1, -12.5, 6], floor: 0xCDBE9C,
          doors: [ { side: "n", at: -13.5, width: 1, to: "koridor" } ] },
        // The front office: both rooms open onto reception, not onto the corridor.
        { id: "kas-kecil", lab: "kas-kecil/", rect: [-12.5, 1, -7.5, 6], floor: 0xDCCBA6,
          doors: [ { side: "e", at: 3, width: 1, to: "resepsionis" } ] },
        { id: "resepsionis", lab: null, rect: [-7.5, 1, 2.5, 6], floor: 0xD8D2C0,
          doors: [ { side: "n", at: -2.5, width: 3, to: "koridor" } ] },
        { id: "kesekretariatan", lab: "kesekretariatan/", rect: [2.5, 1, 7.5, 6], floor: 0xE0CDA4,
          doors: [ { side: "w", at: 3, width: 1, to: "resepsionis" } ] },
        { id: "kewirausahaan", lab: "kewirausahaan/", rect: [7.5, 1, 12.5, 6], floor: 0xD9BDB2,
          doors: [ { side: "n", at: 8.5, width: 1, to: "koridor" } ] }
      ],
      start: [-2.5, 5.55],
      exits: [ { id: "pintu", at: [-2.5, 6], stand: [-2.5, 5.55], to: "jalan" } ]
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

  function floor(sceneId, blocks) {
    var all = zones(sceneId), gaps = openings(sceneId);
    blocks = blocks || [];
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

  var api = { LIMITS: LIMITS, SCRIPTS: SCRIPTS, PAGE: PAGE, OWN: OWN, file: file, loads: loads,
              SCENES: SCENES, scene: scene, zones: zones, room: room, zoneOf: zoneOf, inside: inside, openings: openings,
              RADIUS: RADIUS, CELL: CELL, floor: floor, SOUND: SOUND };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  return api;
})();
