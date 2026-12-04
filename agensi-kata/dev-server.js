#!/usr/bin/env node
/* Local test server for Agensi Kata's team play. Serves the repo and answers
   POST /api with server.js against a database kept in memory.

     node agensi-kata/dev-server.js        then open
     http://localhost:8766/agensi-kata/?api=1          (student)
     http://localhost:8766/agensi-kata/dosen/?api=1    (lecturer, kode dosen: dosen)   */
"use strict";
var http = require("http"), fs = require("fs"), path = require("path"), Server = require("./server.js");
var ROOT = path.join(__dirname, ".."), PORT = +process.env.PORT || 8766, t = {};
Object.keys(Server.TABS).forEach(function (k) { t[k] = []; });
var db = { get: function (k) { return JSON.parse(JSON.stringify(t[k])); }, put: function (k, rows) { t[k] = JSON.parse(JSON.stringify(rows)); } };
var TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".json": "application/json" };
http.createServer(function (req, res) {
  if (req.method === "POST" && req.url.split("?")[0] === "/api") {
    var body = ""; req.on("data", function (c) { body += c; });
    req.on("end", function () {
      var out;
      try { var b = JSON.parse(body); out = { ok: true, data: Server.handle(db, b.action, b.params, { kodeDosen: "dosen", now: new Date().toISOString() }) }; }
      catch (e) { out = e.refused ? { ok: false, refused: true, error: e.message } : { ok: false, error: String(e && e.stack || e) }; }
      res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify(out));
    });
    return;
  }
  var p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  var f = path.join(ROOT, p); if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, function (err, data) { if (err) { res.writeHead(404); return res.end("not found"); } res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); res.end(data); });
}).listen(PORT, function () { console.log("Agensi Kata dev server on http://localhost:" + PORT + "/agensi-kata/?api=1"); });
