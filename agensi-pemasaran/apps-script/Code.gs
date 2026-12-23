/* Agensi Pemasaran — the Google Apps Script side (PLAN.md tasks 37–41).

   It needs engine.js and server.js in the same Apps Script project. The easy
   way: `node apps-script/build.js` writes Bundle.gs, which holds all three;
   paste that one file. Set-up steps are in ../README.md.

   NOT YET RUN AGAINST A REAL SHEET. server.js itself is tested in Node. */

var KODE_DOSEN_KEY = "KODE_DOSEN";

/* ---- The Sheet as a database -------------------------------------------- */

// One request reads each tab at most once and writes each changed tab once.
function sheetDb() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var cache = {}, dirty = {};

  function read(tab) {
    var sheet = book.getSheetByName(tab);
    if (!sheet) throw new Error("Tab " + tab + " belum ada. Jalankan setup() dulu.");
    var values = sheet.getDataRange().getValues();
    var headers = Server.TABS[tab];
    var rows = [];
    for (var r = 1; r < values.length; r++) {
      var empty = true, row = {};
      for (var c = 0; c < headers.length; c++) {
        var v = values[r][c];
        if (v !== "" && v !== null && v !== undefined) empty = false;
        row[headers[c]] = v instanceof Date ? v.toISOString() : v;
      }
      if (!empty) rows.push(row);
    }
    return rows;
  }

  return {
    get: function (tab) {
      if (!cache[tab]) cache[tab] = read(tab);
      return JSON.parse(JSON.stringify(cache[tab]));
    },
    put: function (tab, rows) {
      cache[tab] = JSON.parse(JSON.stringify(rows));
      dirty[tab] = true;
    },
    flush: function () {
      Object.keys(dirty).forEach(function (tab) {
        var sheet = book.getSheetByName(tab), headers = Server.TABS[tab], rows = cache[tab];
        // Write the new rows over the old ones first, then clear what is left
        // below. The tab is never empty in between, so a phone reading at that
        // moment cannot find its class missing.
        var last = sheet.getLastRow();
        if (rows.length) {
          sheet.getRange(2, 1, rows.length, headers.length).setValues(rows.map(function (row) {
            return headers.map(function (h) { return row[h] === undefined || row[h] === null ? "" : row[h]; });
          }));
        }
        if (last > rows.length + 1) {
          sheet.getRange(rows.length + 2, 1, last - rows.length - 1, headers.length).clearContent();
        }
      });
      dirty = {};
    }
  };
}

/* ---- Set-up -------------------------------------------------------------- */

// Run once from the Apps Script editor. Safe to run again: it never deletes rows.
function setup() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(Server.TABS).forEach(function (tab) {
    var headers = Server.TABS[tab];
    var sheet = book.getSheetByName(tab) || book.insertSheet(tab);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
    sheet.setFrozenRows(1);
  });

  var props = PropertiesService.getScriptProperties();
  var kode = props.getProperty(KODE_DOSEN_KEY);
  if (!kode) {
    kode = Utilities.getUuid().replace(/-/g, "").slice(0, 12);
    props.setProperty(KODE_DOSEN_KEY, kode);
  }
  Logger.log("Tabs siap: " + Object.keys(Server.TABS).join(", "));
  Logger.log("Kode dosen: " + kode + " (ubah di Project Settings → Script Properties → " + KODE_DOSEN_KEY + ")");
}

/* ---- The web app --------------------------------------------------------- */

// Opening the address in a browser only shows that the web app is alive.
function doGet() {
  return json({ ok: true, data: { name: "Agensi Pemasaran", alive: true } });
}

// Every request is a POST with a text body: {"action": "...", "params": {...}}.
// Names never travel in the address.
function doPost(e) {
  var action = "", params = {};
  try {
    var body = JSON.parse(e.postData.contents);
    action = String(body.action || "");
    params = body.params || {};
  } catch (err) {
    return json({ ok: false, refused: true, error: "Permintaan tidak bisa dibaca." });
  }

  var writes = Server.writes.indexOf(action) >= 0;
  var lock = writes ? LockService.getScriptLock() : null;
  try {
    // Changes go one at a time, so two phones saving together cannot mix rows.
    if (lock) lock.waitLock(20000);
    var db = sheetDb();
    var data = Server.handle(db, action, params, {
      kodeDosen: PropertiesService.getScriptProperties().getProperty(KODE_DOSEN_KEY),
      now: new Date().toISOString()
    });
    db.flush();
    // Without this the Sheet is written only after the lock is let go, and the next request reads old rows and erases this one.
    SpreadsheetApp.flush();
    return json({ ok: true, data: data });
  } catch (err) {
    if (err && err.refused) return json({ ok: false, refused: true, error: err.message });
    console.error(err && err.stack ? err.stack : err);
    return json({ ok: false, refused: false, error: "Server sedang sibuk atau bermasalah. Coba lagi sebentar lagi." });
  } finally {
    if (lock) {
      try { lock.releaseLock(); } catch (ignore) { /* the lock was never taken */ }
    }
  }
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
