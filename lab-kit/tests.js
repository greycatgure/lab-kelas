/* Tests for the shared kit of the labs (see PANDUAN.md, section 6).

     node lab-kit/tests.js       one line per test; exit code 1 if any fails

   These tests read files; they never change one. */
(function () {
  "use strict";

  var fs = require("fs"), path = require("path");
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
  function text(file) { return fs.readFileSync(path.join(ROOT, file), "utf8"); }

  /* ---- Task 2: the rule ------------------------------------------------------ */

  test("rules: CLAUDE.md lets a lab load the kit and nothing else, and says the lab must work without it", function () {
    var rules = text("CLAUDE.md");
    ok(/A third exception, for the shared kit/.test(rules), "CLAUDE.md has no rule for the kit");
    var kit = rules.slice(rules.indexOf("A third exception"));
    kit = kit.slice(0, kit.indexOf("\n\n"));
    ok(/`\.\.\/lab-kit\/kit\.js`, and nothing else/.test(kit), "the rule does not name the one file a lab may load");
    ok(/must stay fully playable, and give exactly\s+the same marks, when the kit cannot be loaded/.test(kit), "the rule does not say a lab must work, and mark the same, without the kit");
    ok(/never shows the answer\s+key/.test(kit), "the rule does not say the kit never shows the answer key");
    ok(/`node lab-kit\/tests\.js`/.test(kit), "the rule does not say what checks it");
    ok(/A lab's own\s+words stay in its own page/.test(kit), "the rule does not say where a lab's words live");
  });

  /* ---- Report ------------------------------------------------------------ */

  var failed = results.filter(function (r) { return !r.ok; }).length;
  results.forEach(function (r) {
    console.log((r.ok ? "ok    " : "FAIL  ") + r.name + (r.ok ? "" : "\n      " + r.reason));
  });
  console.log("\n" + (results.length - failed) + " passed, " + failed + " failed");
  process.exitCode = failed ? 1 : 0;
})();
