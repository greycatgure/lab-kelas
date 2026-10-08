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

  /* ---- Report ------------------------------------------------------------ */

  var failed = results.filter(function (r) { return !r.ok; }).length;
  results.forEach(function (r) {
    console.log((r.ok ? "ok    " : "FAIL  ") + r.name + (r.ok ? "" : "\n      " + r.reason));
  });
  console.log("\n" + (results.length - failed) + " passed, " + failed + " failed");
  process.exitCode = failed ? 1 : 0;
})();
