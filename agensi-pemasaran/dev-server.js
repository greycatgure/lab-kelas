#!/usr/bin/env node
/* Local test server for Agensi Pemasaran. Not part of the game.

     node dev-server.js          then open http://localhost:8765/agensi-pemasaran/?api=1

   It serves the repo's files and answers POST /api the way the Apps Script
   web app will, using server.js with a database kept in memory (gone when the
   server stops). The kode dosen here is a test value for this machine only. */
"use strict";

var http = require("http"), fs = require("fs"), path = require("path");
var Server = require("./server.js");

var ROOT = path.resolve(__dirname, "..");
var PORT = Number(process.env.PORT) || 8765;
// HOST=0.0.0.0 lets phones on the same Wi-Fi open the pages. Leave it unset
// otherwise: everything in the repo folder is then readable on that network.
var HOST = process.env.HOST || "127.0.0.1";
var KODE_DOSEN = "dosen-lokal";
var TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
              ".json": "application/json", ".svg": "image/svg+xml", ".md": "text/plain; charset=utf-8",
              ".glb": "model/gltf-binary", ".png": "image/png", ".wav": "audio/wav" };

var tabs = {};
Object.keys(Server.TABS).forEach(function (t) { tabs[t] = []; });
var db = {
  get: function (tab) { return JSON.parse(JSON.stringify(tabs[tab])); },
  put: function (tab, rows) { tabs[tab] = JSON.parse(JSON.stringify(rows)); }
};

function api(req, res) {
  var body = "";
  req.on("data", function (c) { body += c; });
  req.on("end", function () {
    var out;
    try {
      var b = JSON.parse(body);
      out = { ok: true, data: Server.handle(db, String(b.action || ""), b.params || {}, { kodeDosen: KODE_DOSEN, now: new Date().toISOString() }) };
    } catch (e) {
      out = e && e.refused ? { ok: false, refused: true, error: e.message }
                           : { ok: false, refused: false, error: "Server sedang sibuk atau bermasalah. Coba lagi sebentar lagi." };
      if (!(e && e.refused)) console.error(e);
    }
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify(out));
  });
}

http.createServer(function (req, res) {
  var url = req.url.split("?")[0];
  if (url === "/api") {
    if (req.method === "POST") return api(req, res);
    if (req.method === "GET") { res.writeHead(200, { "Content-Type": "application/json" }); return res.end('{"ok":true,"data":{"alive":true}}'); }
  }
  var p = path.normalize(decodeURIComponent(url));
  if (p.slice(-1) === path.sep || p.slice(-1) === "/") p += "index.html";
  var file = path.join(ROOT, p);
  if (file.indexOf(ROOT) !== 0) { res.writeHead(403); return res.end(); }
  fs.readFile(file, function (err, data) {
    if (err) { res.writeHead(404); return res.end("not found"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(data);
  });
}).on("error", function (e) {
  if (e.code === "EADDRINUSE") {
    console.error("Port " + PORT + " is already in use: the dev server is probably running already.\n" +
                  "Just open http://localhost:" + PORT + "/agensi-pemasaran/?api=1\n" +
                  "Or start a second one on another port: PORT=8766 node dev-server.js");
    process.exit(1);
  }
  throw e;
}).listen(PORT, HOST, function () {
  console.log("Agensi Pemasaran dev server: http://localhost:" + PORT + "/agensi-pemasaran/?api=1  (kode dosen: " + KODE_DOSEN + ")");
  if (HOST !== "127.0.0.1") {
    var nets = require("os").networkInterfaces();
    Object.keys(nets).forEach(function (name) {
      nets[name].forEach(function (n) {
        if (n.family === "IPv4" && !n.internal) console.log("On a phone, same Wi-Fi: http://" + n.address + ":" + PORT + "/agensi-pemasaran/trial/d.html");
      });
    });
  }
});
