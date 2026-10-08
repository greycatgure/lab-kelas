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
  var PAGE = ["index.html", "kantor/map.js"];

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
             ├───── ─┬────────┬─────    ────────┬────────┬───── ──┤   1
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
          doors: [ { side: "n", at: 11.5, width: 1, to: "koridor" } ] }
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

  var api = { LIMITS: LIMITS, SCRIPTS: SCRIPTS, PAGE: PAGE, OWN: OWN, file: file, loads: loads,
              SCENES: SCENES, scene: scene, zones: zones, room: room, zoneOf: zoneOf, inside: inside, openings: openings };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  return api;
})();
