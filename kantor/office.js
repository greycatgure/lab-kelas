/* Kantor Lab Bisnis: the picture (see KANTOR.md).

   The root index.html loads this file, after kantor/map.js, only when the
   student asks for the office. Everything the student sees of the office is
   made here and put on top of the menu page; the menu page itself stays as
   it is underneath.

     KantorOffice.start({ labs: LABS, tutup: function (alasan) {} })
       labs    the DAFTAR LAB list of the menu page
       tutup   called when the office closes: "menu" (the student chose
               Menu biasa), "gagal" (it could not be loaded)
       returns a promise of true when the student can walk, of false when the
       office closed before that (it has then told tutup why) */
var KantorOffice = (function () {
  "use strict";

  var M = window.KantorMap;
  var opts = null, root = null, view = null, msg = null;
  var whole = false, viewBtn = null, soundBtn = null;

  /* ---- The page around the picture --------------------------------------- */

  var CSS =
    ".kt{position:fixed; left:0; top:0; right:0; bottom:0; z-index:50; display:flex; flex-direction:column; background:#D5D9CE; color:#17202B;" +
    " font-family:\"Arial Narrow\",\"Helvetica Neue Condensed\",\"Liberation Sans Narrow\",system-ui,sans-serif; font-size:16px; line-height:1.3}" +
    ".kt *{box-sizing:border-box}" +
    ".kt-on,.kt-on body{overflow:hidden; height:100%}" +
    ".kt-on body>*:not(.kt){display:none !important}" +
    ".kt-top{flex:none; display:flex; align-items:center; gap:10px; min-height:56px; padding:6px 8px 6px 14px; background:#17202B; color:#E7EAE2}" +
    ".kt-who{flex:1; min-width:0}" +
    ".kt-who b,.kt-who span{display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis}" +
    ".kt-who b{font-size:1.08rem}" +
    ".kt-who span{font-size:.84rem; color:#9AA69B}" +
    ".kt-btn{flex:none; min-height:44px; padding:6px 12px; font:inherit; font-size:.92rem; background:rgba(251,251,247,.94); color:#17202B; border:1px solid #8E9685; border-radius:5px; cursor:pointer}" +
    ".kt-btn:focus{outline:2px solid #F2C14E; outline-offset:2px}" +
    ".kt-view{flex:1; min-height:0; position:relative; overflow:hidden}" +
    ".kt-msg{position:absolute; left:0; right:0; top:42%; margin:0; padding:0 24px; text-align:center; font-size:1.05rem; color:#4A5563}" +
    ".kt-side{position:absolute; left:6px; top:6px; z-index:2; display:flex; flex-direction:column; align-items:flex-start; gap:6px}";

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function button(text, onclick) {
    var b = el("button", "kt-btn", text);
    b.type = "button";
    b.onclick = onclick;
    return b;
  }

  function open() {
    if (!document.getElementById("kt-css")) {
      var style = el("style");
      style.id = "kt-css";
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    root = el("div", "kt");
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-label", "Kantor Lab Bisnis");
    var top = el("div", "kt-top"), who = el("div", "kt-who");
    who.appendChild(el("b", "", "Kantor Lab Bisnis"));
    who.appendChild(el("span", "", "Tamu"));
    top.appendChild(who);
    top.appendChild(button("Menu biasa", function () { close("menu"); }));
    view = el("div", "kt-view");
    msg = el("p", "kt-msg");
    msg.setAttribute("role", "status");
    view.appendChild(msg);
    // Over the picture, on the left: the whole office or the avatar, and the sound.
    var side = el("div", "kt-side");
    whole = false;
    viewBtn = button("Lihat seluruh kantor", function () { setWhole(!whole); });
    soundBtn = button("", function () {
      try { localStorage.setItem(M.SOUND.key, muted() ? M.SOUND.on : M.SOUND.off); } catch (e) { /* private mode */ }
      showSound();
    });
    showSound();
    side.appendChild(viewBtn);
    side.appendChild(soundBtn);
    view.appendChild(side);
    root.appendChild(top);
    root.appendChild(view);
    // The menu page is put away while the office is open, so that nothing behind
    // the picture can scroll or be read out. It comes back as it was.
    document.documentElement.className += " kt-on";
    document.body.appendChild(root);
  }

  function setWhole(on) {
    whole = on;
    viewBtn.textContent = whole ? "Ikuti tokoh" : "Lihat seluruh kantor";
  }
  /* The sound setting is the one Agensi Pemasaran remembers: a student who
     turned sound off there finds it off here, and the other way round. */
  function muted() {
    try { return localStorage.getItem(M.SOUND.key) === M.SOUND.off; } catch (e) { return false; }
  }
  function showSound() { soundBtn.textContent = muted() ? "Suara: mati" : "Suara: nyala"; }

  function close(reason) {
    if (!root) return;
    document.body.removeChild(root);
    root = null; view = null; msg = null; viewBtn = null; soundBtn = null;
    document.documentElement.className = document.documentElement.className.replace(/ ?\bkt-on\b/g, "");
    if (opts && opts.tutup) opts.tutup(reason);
  }

  /* ---- Loading -----------------------------------------------------------
     Two outside scripts (Three.js and its GLTF loader, each with an integrity
     check), then model files. Every model is kept in one store, by its
     address: a file that was asked for once is never asked for again, whichever
     scene or room wants it. */

  var store = {}, lib = {}, loader = null;

  function script(url, sri) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = url;
      s.integrity = sri;
      s.crossOrigin = "anonymous";
      s.onload = resolve;
      s.onerror = function () { reject(new Error("script")); };
      document.head.appendChild(s);
      setTimeout(function () { reject(new Error("script")); }, 25000);
    });
  }
  function scripts() {
    var three = window.THREE ? Promise.resolve() : script(M.SCRIPTS[0].url, M.SCRIPTS[0].sri);
    return three.then(function () {
      return window.THREE && THREE.GLTFLoader ? null : script(M.SCRIPTS[1].url, M.SCRIPTS[1].sri);
    }).then(function () {
      if (!window.THREE || !THREE.GLTFLoader) throw new Error("three");
    });
  }
  // One model, by name. The promise is kept, so a second call asks for nothing.
  function model(name) {
    var url = M.file(name);
    if (!store[url]) {
      store[url] = new Promise(function (resolve, reject) {
        if (!loader) {
          var manager = new THREE.LoadingManager();
          if (M.address) manager.setURLModifier(M.address);
          loader = new THREE.GLTFLoader(manager);
        }
        loader.load(url, function (gltf) { lib[name] = gltf; resolve(gltf); }, undefined, function () { reject(new Error(name)); });
      });
      // A file that did not arrive may be asked for again later.
      store[url].catch(function () { delete store[url]; });
    }
    return store[url];
  }
  // Several models. progress(done, total) is called as the files arrive.
  function models(names, progress) {
    var done = 0;
    return Promise.all(names.map(function (name) {
      return model(name).then(function () { done++; if (progress) progress(done, names.length); });
    }));
  }

  function start(options) {
    if (root) return Promise.resolve(true);
    opts = options || {};
    open();
    var mine = root, first = M.loads().first, total = M.SCRIPTS.length + first.length;
    function line(done) { if (root === mine) msg.textContent = "Memuat kantor\u2026 " + done + " dari " + total; }
    line(0);
    return scripts().then(function () {
      line(M.SCRIPTS.length);
      return models(first, function (done) { line(M.SCRIPTS.length + done); });
    }).then(function () {
      if (root !== mine) return false;            // closed while loading
      msg.textContent = "Kantor sedang dibangun.";
      return true;
    }, function () {
      if (root === mine) close("gagal");
      return false;
    });
  }

  var api = { start: start, close: close, isOpen: function () { return !!root; } };
  // For checks by script, on a developer's own machine only.
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    window.kantorOffice = function () {
      return { open: !!root, message: msg ? msg.textContent : null, stored: Object.keys(store), loaded: Object.keys(lib), models: models };
    };
  }
  return api;
})();
