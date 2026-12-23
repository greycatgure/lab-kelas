/* Puts the 3D models into a few packs, so that a phone asks for one file
   instead of forty. Run after any change to a model, map.js, office.js or
   music.js: node kantor/tools/pack.js   (add --check to only look)

   A pack: "KLB1", the length of its list, the list as JSON
   ([[name, start, length], …], start counted from the end of the list), then the
   files one after another. Its name ends in .txt because hosting compresses text
   on its way to the phone and leaves .glb files as they are; that alone makes the
   download about three times smaller.

   The .glb files stay the source, and the way out when a pack cannot be loaded.
   Every address carries a mark of the file's content (?v=…): the hosting lets
   browsers keep files for a year, so a new version needs a new address. */
"use strict";

var fs = require("fs"), path = require("path"), crypto = require("crypto"), vm = require("vm"), glb = require("./glb.js");
var ROOT = path.resolve(__dirname, "..", "..");
function read(f) { return fs.readFileSync(path.join(ROOT, f)); }
function mark(b) { return crypto.createHash("sha256").update(b).digest("hex").slice(0, 10); }
function pack(entries) {
  var at = 0, list = [], parts = [];
  entries.forEach(function (e) {
    list.push([e[0], at, e[1].length]);
    var fill = (4 - e[1].length % 4) % 4;
    parts.push(e[1], Buffer.alloc(fill)); at += e[1].length + fill;
  });
  var j = Buffer.from(JSON.stringify(list)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]);
  var h = Buffer.alloc(8); h.write("KLB1", 0, "latin1"); h.writeUInt32LE(j.length, 4);
  return Buffer.concat([h, j].concat(parts));
}
function unique(l) { return l.filter(function (x, i) { return l.indexOf(x) === i; }); }

// Everything that should be on disk: { file: its bytes }.
function wanted() {
  var out = {}, box = {};
  vm.runInNewContext(read("kantor/map.js").toString("utf8") + ";this.M = KantorMap;", box);
  var M = box.M, marks = {};
  Object.keys(M.packs()).forEach(function (id) {
    var names = M.packs()[id], pictures = [];
    names.forEach(function (n) {
      var f = M.file(n), dir = f.slice(0, f.lastIndexOf("/") + 1);
      glb.images(path.join(ROOT, f)).forEach(function (i) { pictures.push(M.address(dir + i)); });
    });
    var b = pack(unique(pictures).map(function (p) { return [p, read(p)]; }).concat(names.map(function (n) { return [n, read(M.file(n))]; })));
    out["kantor/paket/" + id + ".txt"] = b; marks[id] = mark(b);
  });
  var map = read("kantor/map.js").toString("utf8").replace(/\/\*MARKS\*\/[\s\S]*?\/\*END-MARKS\*\//, function () { return "/*MARKS*/" + JSON.stringify(marks) + "/*END-MARKS*/"; });
  out["kantor/map.js"] = Buffer.from(map);
  out["index.html"] = Buffer.from(read("index.html").toString("utf8").replace(/var BERKAS = \[[^\]]*\];/, function () {
    return 'var BERKAS = ["kantor/map.js?v=' + mark(out["kantor/map.js"]) + '", "kantor/cerita.js?v=' + mark(read("kantor/cerita.js")) + '", "kantor/office.js?v=' + mark(read("kantor/office.js")) + '"];';
  }));
  // Agensi Pemasaran loads its whole office at once: one pack.
  var page = read("agensi-pemasaran/index.html").toString("utf8"), list = JSON.parse(/\/\*ASSETS\*\/([\s\S]*?)\/\*END-ASSETS\*\//.exec(page)[1]);
  var all = pack(list.map(function (n) { return [n, read("agensi-pemasaran/assets/" + n + ".glb")]; }));
  out["agensi-pemasaran/assets/semua.txt"] = all;
  out["agensi-pemasaran/index.html"] = Buffer.from(page.replace(/var PACK = "[^"]*";/, 'var PACK = "assets/semua.txt?v=' + mark(all) + '";'));
  return out;
}
function stale() {
  var w = wanted();
  return Object.keys(w).filter(function (f) { return !fs.existsSync(path.join(ROOT, f)) || !read(f).equals(w[f]); });
}
module.exports = { wanted: wanted, stale: stale };
if (require.main === module) {
  if (process.argv.indexOf("--check") >= 0) { var s = stale(); console.log(s.length ? "out of date: " + s.join(", ") : "all packs are up to date"); process.exitCode = s.length ? 1 : 0; }
  else {
    var w = wanted();
    fs.mkdirSync(path.join(ROOT, "kantor/paket"), { recursive: true });
    fs.readdirSync(path.join(ROOT, "kantor/paket")).forEach(function (f) { if (!w["kantor/paket/" + f]) fs.unlinkSync(path.join(ROOT, "kantor/paket", f)); });
    Object.keys(w).forEach(function (f) {
      fs.writeFileSync(path.join(ROOT, f), w[f]);
      if (/\.txt$/.test(f)) console.log(f + ": " + Math.round(w[f].length / 1024) + " KB, about " + Math.round(require("zlib").gzipSync(w[f]).length / 1024) + " KB on its way");
    });
  }
}
