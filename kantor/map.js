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

  var api = { LIMITS: LIMITS, SCRIPTS: SCRIPTS, PAGE: PAGE, OWN: OWN, file: file, loads: loads };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  return api;
})();
