#!/usr/bin/env node
/* Turns sounds from Kenney's Interface Sounds (OGG, which older iPhones cannot
   play) into small WAV files in kantor/assets/sounds/.

     node kantor/tools/sounds.js
     then open  http://localhost:8770/kantor/tools/sounds.html

   Node cannot decode OGG by itself, so the decoding is done by a browser: the
   page sounds.html (served by this script) decodes each chosen sound, and
   hands the result back here to be written to disk. This script is a tool for
   the people who build the office; nothing of it is loaded by a student's
   phone. It listens on this machine only, and writes nothing but .wav files
   with plain names into kantor/assets/sounds/. */
"use strict";

var http = require("http"), fs = require("fs"), path = require("path");
var ROOT = path.resolve(__dirname, "../.."), OUT = path.join(ROOT, "kantor/assets/sounds");
var PORT = Number(process.env.PORT) || 8770;
var TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".ogg": "audio/ogg", ".wav": "audio/wav" };

http.createServer(function (req, res) {
  var url = decodeURIComponent(req.url.split("?")[0]);
  // The page hands a finished sound back: POST /simpan/<name>.wav
  var save = /^\/simpan\/([a-z]+)\.wav$/.exec(url);
  if (req.method === "POST" && save) {
    var parts = [], size = 0;
    req.on("data", function (c) { size += c.length; if (size <= 200 * 1024) parts.push(c); });
    req.on("end", function () {
      var data = Buffer.concat(parts);
      if (size > 200 * 1024 || data.length < 44 || data.toString("latin1", 0, 4) !== "RIFF" || data.toString("latin1", 8, 12) !== "WAVE") {
        res.writeHead(400); res.end("not a small WAV file"); return;
      }
      fs.mkdirSync(OUT, { recursive: true });
      fs.writeFileSync(path.join(OUT, save[1] + ".wav"), data);
      console.log("written: kantor/assets/sounds/" + save[1] + ".wav, " + data.length + " bytes");
      res.writeHead(200); res.end("ok");
    });
    return;
  }
  if (req.method !== "GET") { res.writeHead(405); res.end(); return; }
  var file = path.join(ROOT, path.normalize(url));
  if (file.indexOf(ROOT) !== 0) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, function (err, data) {
    if (err) { res.writeHead(404); res.end("not found"); return; }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(data);
  });
}).listen(PORT, "127.0.0.1", function () {
  console.log("Sound tool: open http://localhost:" + PORT + "/kantor/tools/sounds.html");
});
