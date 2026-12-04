#!/usr/bin/env node
/* Writes apps-script/Bundle.gs: data.js + engine.js + server.js + Code.gs in one
   file, so setting up the Google Sheet means pasting one file.

     node agensi-kata/apps-script/build.js

   Run it again after changing any of those files. tests.js fails when Bundle.gs is out of date. */
"use strict";
var fs = require("fs"), path = require("path"), here = __dirname, root = path.join(here, "..");
function bundle() {
  function part(title, file) {
    return "/* ======================================================================\n   " + title + "\n   ====================================================================== */\n\n" + fs.readFileSync(file, "utf8").replace(/\s+$/, "") + "\n\n";
  }
  return "/* Agensi Kata — everything the Google Apps Script project needs, in one file.\n   Written by `node agensi-kata/apps-script/build.js`. Do not edit here.\n\n   Set-up: see agensi-kata/README.md. Paste this file into the Apps Script project\n   of your Google Sheet, run setup(), then deploy as a web app. */\n\n" +
    part("1 of 4 — data.js: clients and research", path.join(root, "data.js")) +
    part("2 of 4 — engine.js: scoring", path.join(root, "engine.js")) +
    part("3 of 4 — server.js: class rules", path.join(root, "server.js")) +
    part("4 of 4 — Code.gs: the Google Sheet and the web app", path.join(here, "Code.gs"));
}
if (require.main === module) { var out = path.join(here, "Bundle.gs"); fs.writeFileSync(out, bundle()); console.log("wrote " + path.relative(root, out) + " (" + Math.round(fs.statSync(out).size / 1024) + " KB)"); }
module.exports = { bundle: bundle };
