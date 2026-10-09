#!/usr/bin/env node
/* Writes apps-script/Bundle.gs: engine.js + server.js + Code.gs in one file,
   so that setting up the Google Sheet means pasting one file, not three.

     node apps-script/build.js

   Run it again after changing engine.js, server.js or Code.gs. tests.js fails
   when Bundle.gs is out of date. */
"use strict";

var fs = require("fs"), path = require("path");
var here = __dirname, root = path.join(here, "..");

function bundle() {
  function part(title, file) {
    return "/* ======================================================================\n   " + title +
           "\n   ====================================================================== */\n\n" +
           fs.readFileSync(file, "utf8").replace(/\s+$/, "") + "\n\n";
  }
  return "/* Agensi Pemasaran — everything the Google Apps Script project needs, in one file.\n" +
         "   Written by `node apps-script/build.js`. Do not edit here: change engine.js,\n" +
         "   server.js or apps-script/Code.gs and build again.\n\n" +
         "   Set-up: see README.md. In short: paste this file into the Apps Script project\n" +
         "   of your Google Sheet, run setup(), then deploy as a web app. */\n\n" +
         part("1 of 3 — engine.js: the rules of the game", path.join(root, "engine.js")) +
         part("2 of 3 — server.js: who may do what", path.join(root, "server.js")) +
         part("3 of 3 — Code.gs: the Google Sheet and the web app", path.join(here, "Code.gs"));
}

if (require.main === module) {
  var out = path.join(here, "Bundle.gs");
  fs.writeFileSync(out, bundle());
  console.log("wrote " + path.relative(root, out) + " (" + Math.round(fs.statSync(out).size / 1024) + " KB)");
}

module.exports = { bundle: bundle };
