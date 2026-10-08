#!/usr/bin/env node
/* Writes the SIZES table in kantor/map.js: the box around every model the
   building uses, read from the model files.

     node kantor/tools/sizes.js

   Run it after a model was added to or taken out of map.js. tests.js fails
   when the table and the files disagree. */
"use strict";

var fs = require("fs"), path = require("path");
var Glb = require("./glb.js");
var ROOT = path.resolve(__dirname, "../.."), FILE = path.join(ROOT, "kantor/map.js");

// The box of every model map.js names: [west, bottom, north, east, top, south], to four decimals.
function sizes() {
  var M = require("../map.js"), out = {};
  M.allModels().forEach(function (n) {
    var b = Glb.box(path.join(ROOT, M.file(n)));
    out[n] = b.min.concat(b.max).map(function (v) { return Math.round(v * 10000) / 10000 || 0; });
  });
  return out;
}
function table(all) {
  return "{\n" + Object.keys(all).map(function (n) { return "    " + JSON.stringify(n) + ": " + JSON.stringify(all[n]).replace(/,/g, ", "); }).join(",\n") + "\n  }";
}

if (require.main === module) {
  var source = fs.readFileSync(FILE, "utf8"), all = sizes();
  var next = source.replace(/\/\*SIZES\*\/[\s\S]*?\/\*END-SIZES\*\//, function () { return "/*SIZES*/" + table(all) + "/*END-SIZES*/"; });
  fs.writeFileSync(FILE, next);
  console.log(Object.keys(all).length + " models measured" + (next === source ? ", nothing changed." : ", map.js updated."));
}
module.exports = { sizes: sizes };
