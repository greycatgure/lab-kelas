/* Kantor Lab Bisnis: the picture (see KANTOR.md).

   The root index.html loads this file, after kantor/map.js, only when the
   student asks for the office. Everything the student sees of the office is
   made here and put on top of the menu page; the menu page itself stays as
   it is underneath.

     KantorOffice.start({ labs: LABS, tutup: function (alasan) {} })
       labs    the DAFTAR LAB list of the menu page
       ke      a lab's folder ("kas-kecil/"): start in that lab's room, with
               its card showing, instead of on the street
       tutup   called when the office closes: "menu" (the student chose
               Menu biasa), "gagal" (it could not be loaded, or the picture was
               lost), "lambat" (this phone draws it too slowly)
       returns a promise of true when the student can walk, of false when the
       office closed before that (it has then told tutup why)

   The drawing follows Agensi Pemasaran's office (agensi-pemasaran/index.html):
   the same camera, the same way of walking, the same models. What differs is
   that the map comes from kantor/map.js and that there are two scenes. */
var KantorOffice = (function () {
  "use strict";

  var M = window.KantorMap, C = window.KantorCerita;
  /* A browser may still show a menu page from before 23 Dec 2026, kept when pages
     were not yet asked for anew. That page does not bring all files of the office:
     it is loaded again, once, which fetches the page of today. */
  var AGAIN = "kantor-lab-bisnis-segar";
  if (!C || !M || !M.packFile) {
    var tried = "1";
    try { tried = sessionStorage.getItem(AGAIN); sessionStorage.setItem(AGAIN, "1"); } catch (e) { tried = "1"; }
    if (!tried) { if (!location.hash) history.replaceState(null, "", "#kantor"); location.reload(); }      // #kantor: it opens by itself then
    return { start: function () { return new Promise(function (go, no) { if (tried) no(new Error("old page")); }); }, close: function () {}, isOpen: function () { return false; } };
  }
  var opts = null, root = null, view = null, msg = null;
  var whole = false, viewBtn = null, soundBtn = null, retryBtn = null, cover = null, whoName = null, whoLine = null, signBtn = null, topBar = null, sideBox = null;

  /* ---- The page around the picture --------------------------------------- */

  var CSS =
    ".kt{position:fixed; left:0; top:0; right:0; bottom:0; z-index:50; display:flex; flex-direction:column; background:#D5D9CE; color:#121212;" +
    " font-family:Inter,'Segoe UI',system-ui,-apple-system,Roboto,Arial,sans-serif; font-size:16px; line-height:1.3}" +
    ".kt *{box-sizing:border-box}" +
    ".kt-on,.kt-on body{overflow:hidden; height:100%}" +
    ".kt-on body>*:not(.kt){display:none !important}" +
    ".kt-top{flex:none; display:flex; align-items:center; gap:10px; min-height:56px; padding:6px 8px 6px 14px; background:#121212; color:#fff}" +
    ".kt-who{flex:1; min-width:0}" +
    ".kt-who b,.kt-who span{display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis}" +
    ".kt-who b{font-size:1.08rem}" +
    ".kt-who span{font-size:.84rem; color:#9AA69B}" +
    ".kt-btn{flex:none; min-height:44px; padding:6px 12px; font:inherit; font-size:.92rem; background:rgba(251,251,247,.94); color:#121212; border:2px solid #121212; border-radius:5px; cursor:pointer}" +
    ".kt-btn:focus{outline:2px solid #ffd23f; outline-offset:2px}" +
    ".kt-view{flex:1; min-height:0; position:relative; overflow:hidden}" +
    ".kt-view canvas{display:block; width:100%; height:100%; touch-action:manipulation; cursor:pointer}" +
    ".kt-msg{position:absolute; left:0; right:0; top:42%; margin:0; padding:0 24px; text-align:center; font-size:1.05rem; color:#4d4943}" +
    ".kt-side{position:absolute; left:6px; top:6px; z-index:2; display:flex; flex-direction:column; align-items:flex-start; gap:6px}" +
    ".kt-cover{position:absolute; left:0; top:0; right:0; bottom:0; z-index:1; background:#17202B; opacity:0; pointer-events:none; transition:opacity .25s}" +
    ".kt-sheet{position:absolute; left:8px; right:8px; bottom:8px; z-index:3; max-width:520px; margin:0 auto; padding:14px 16px 16px; background:#fff; border:2px solid #121212; border-radius:10px; box-shadow:0 6px 24px rgba(18,18,18,.25)}" +
    ".kt-sheet .kt-kick{margin:0 48px 2px 0; font-size:.78rem; letter-spacing:.06em; text-transform:uppercase; color:#4d4943}" +
    ".kt-sheet h2{margin:0 48px 6px 0; font-size:1.3rem; line-height:1.15}" +
    ".kt-sheet p{margin:0 0 10px; font-family:inherit; font-size:.98rem; line-height:1.45; color:#4d4943}" +
    ".kt-sheet p.kt-small{font-family:inherit; font-size:.88rem; color:#121212}" +
    ".kt-sheet .kt-x{position:absolute; right:4px; top:4px; min-width:44px; min-height:44px; padding:0; border:0; background:none; font:inherit; font-size:1.5rem; line-height:1; color:#121212; cursor:pointer}" +
    ".kt-go{display:block; width:100%; min-height:48px; margin-top:4px; padding:8px 14px; font:inherit; font-weight:700; font-size:1.05rem; background:#121212; color:#fff; border:0; border-radius:6px; cursor:pointer}" +
    ".kt-sheet.kt-up{top:8px; bottom:auto}" +
    ".kt-sheet.kt-up .kt-body{max-height:56vh}" +
    ".kt-face{float:left; width:44px; height:44px; margin:0 10px 4px 0; border-radius:50%; color:#fff; font-weight:700; font-size:1.3rem; line-height:44px; text-align:center}" +
    ".kt-sheet h3.kt-bab{margin:14px 0 0; font-size:1.05rem}" +
    ".kt-body>h3.kt-bab:first-child{margin-top:0}" +
    ".kt-link{display:block; min-height:44px; margin:-4px 0 6px; padding:0; border:0; background:none; font:inherit; font-size:.95rem; font-weight:700; color:#1a4fd6; text-decoration:underline; cursor:pointer}" +
    ".kt-sheet p.kt-quote{padding:8px 12px; background:#fff8dc; border-left:3px solid #ffd23f; border-radius:3px; color:#121212}" +
    ".kt-quest{position:absolute; left:8px; right:8px; bottom:8px; z-index:2; max-width:460px; margin:0 auto; display:flex; align-items:center; gap:10px; padding:6px 6px 6px 14px; background:#fff; color:#fff; border-radius:10px}" +
    ".kt-quest>div{flex:1; min-width:0}" +
    ".kt-quest b,.kt-quest span{display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis}" +
    ".kt-quest span{font-size:.88rem; color:#C9D0C6}" +
    ".kt-quest .kt-btn{background:#ffd23f; border:0; font-weight:700}" +
    ".kt-body{max-height:44vh; overflow:auto; -webkit-overflow-scrolling:touch; margin:0 -4px 10px; padding:0 4px}" +
    ".kt-f{display:block; margin:0 0 10px; font-size:.88rem; color:#4d4943}" +
    ".kt-f input,.kt-f select{display:block; width:100%; min-height:44px; margin-top:3px; padding:8px 10px; font:inherit; font-size:16px; color:#121212; background:#fff; border:2px solid #121212; border-radius:5px}" +
    ".kt-av{display:flex; flex-wrap:wrap; gap:6px; margin:0 0 8px}" +
    ".kt-av button{width:46px; height:46px; padding:1px; background:#fff; border:2px solid #121212; border-radius:8px; cursor:pointer}" +
    ".kt-av button[aria-pressed=\"true\"]{border-color:#1a4fd6; background:#fff1b8}" +
    ".kt-av img{display:block; width:100%; height:100%}" +
    ".kt-sheet p.kt-err{min-height:1.3em; margin:0 0 6px; font-family:inherit; font-size:.92rem; color:#b4232c}" +
    ".kt-two{display:flex; gap:8px}" +
    ".kt-two .kt-go{flex:1}" +
    ".kt-go.kt-alt{background:#fff; color:#121212; border:2px solid #121212}" +
    ".kt-row{display:flex; align-items:center; gap:10px; padding:9px 0; border-top:1px solid #d8d3c6}" +
    ".kt-row:first-child{border-top:0}" +
    ".kt-rt{flex:1; min-width:0}" +
    ".kt-rt b{display:block; font-size:1rem}" +
    ".kt-rt span{display:block; font-size:.88rem; color:#4d4943}" +
    ".kt-bar{height:6px; margin-top:5px; background:#fff; border-radius:3px; overflow:hidden}" +
    ".kt-bar i{display:block; height:100%; background:#1a4fd6}" +
    ".kt-row .kt-btn{min-width:74px}" +
    ".kt-row input{flex:none; width:28px; height:28px; margin:0}" +
    ".kt-sheet p.kt-back{padding:7px 10px; background:#fff8dc; border-left:3px solid #1a4fd6; border-radius:3px}" +
    ".kt-lab{position:absolute; left:0; top:0; right:0; bottom:0; z-index:10; display:flex; flex-direction:column; background:#f6f4ee}" +
    ".kt-labbar{flex:none; display:flex; align-items:center; gap:12px; height:44px; padding:0 12px 0 0; background:#121212; color:#fff}" +
    ".kt-labbar .kt-btn{height:44px; min-width:96px; border:0; border-radius:0; background:#ffd23f; font-weight:700}" +
    ".kt-labbar b{flex:1; min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; font-size:1rem}" +
    ".kt-labbar a{flex:none; display:flex; align-items:center; height:44px; padding:0 4px; font-size:.84rem; color:#fff}" +
    ".kt-lab iframe{flex:1; min-height:0; width:100%; border:0; background:#fff}" +
    ".kt-dark .kt-msg{z-index:2; color:#C9D0C6}" +
    ".kt-tags{position:absolute; left:0; top:0; right:0; bottom:0; pointer-events:none; overflow:hidden}" +
    ".kt-tag{position:absolute; transform:translate(-50%,-100%); white-space:nowrap; font-weight:700; font-size:.8rem; line-height:1.2; background:#121212; color:#fff; padding:2px 7px; border-radius:3px}" +
    ".kt-tag.st{background:#1a4fd6; font-size:.86rem}" +
    ".kt-tag.room{background:#fff; color:#121212; border:2px solid #121212}" +
    /* the look every game has (lab-kit/tema.js) */
    ".kt h2,.kt h3{font-family:'Archivo Black','Arial Black','Segoe UI Black',system-ui,sans-serif; font-weight:400; letter-spacing:-.01em}" +
    ".kt .kt-btn{border:2px solid #121212; border-radius:12px; font-weight:700; background:#fff; color:#121212}" +
    ".kt .kt-top .kt-btn{background:transparent; border-color:#fff; color:#fff}" +
    ".kt .kt-sheet{background:#fff; border:3px solid #121212; border-radius:22px; box-shadow:none}" +
    ".kt .kt-go{border:2px solid #121212; border-radius:12px; font-weight:800; background:#b9f45c; color:#121212; box-shadow:0 2px 0 rgba(18,18,18,.9)}" +
    ".kt .kt-go.kt-alt{background:#fff}" +
    ".kt .kt-quest{color:#121212; border:2px solid #121212; border-radius:16px; box-shadow:0 2px 0 rgba(18,18,18,.9)}" +
    ".kt .kt-quest span{color:#4d4943}" +
    ".kt .kt-quest .kt-btn{background:#b9f45c; font-weight:800}" +
    ".kt .kt-f{font-weight:700; color:#121212}" +
    ".kt .kt-f input,.kt .kt-f select{border-radius:12px}" +
    ".kt .kt-sheet p.kt-quote,.kt .kt-sheet p.kt-back{border:2px solid #121212; border-radius:12px}" +
    ".kt .kt-bar{height:12px; border:2px solid #121212; border-radius:9px}" +
    ".kt .kt-bar i{background:#1f7a45}" +
    ".kt .kt-labbar{height:54px}" +
    ".kt .kt-labbar .kt-btn{height:42px; margin-left:8px; border:2px solid #ffd23f; border-radius:10px; background:#ffd23f}" +
    ".kt .kt-tag{border-radius:8px; padding:3px 8px}" +
    ".kt-lain{display:none}" +
    "@media (max-width:600px){.kt-lain{display:block} .kt-side:not(.buka) .kt-jarang{display:none}}" +
    ".kt .kt-tag.kt-orang{z-index:2; background:#ffd23f; color:#121212; border:2px solid #121212; border-radius:99px; padding:2px 9px}" +
    ".kt .kt-tag.kt-kenal{background:#b9f45c}" +
    ".kt .kt-tag.kt-gelar{background:#121212; color:#ffd23f; z-index:3}" +
    ".kt .kt-top a.kt-btn{display:flex; align-items:center; margin-left:-6px; background:#ffd23f; border-color:#ffd23f; color:#121212; text-decoration:none}" +
    "@media (max-width:430px){.kt .kt-top.tamu .kt-who{display:none} .kt .kt-top.tamu{justify-content:space-between}}" +
    ".kt .kt-quest.teka{background:#fff1b8}" +
    ".kt-caps{display:grid; grid-template-columns:repeat(auto-fill,minmax(64px,1fr)); gap:8px 4px; margin:0 0 12px; text-align:center; font-size:.78rem; font-weight:600}" +
    ".kt-caps i{display:block; width:46px; height:46px; margin:0 auto 2px; border:2px dashed #a39d8f; border-radius:50%; font-style:normal; font-weight:800; font-size:1.15rem; line-height:42px; color:#6b665e}" +
    ".kt-caps .ada i{border:2px solid #121212; color:#fff}" +
    ".kt-caps .emas i{box-shadow:0 0 0 3px #ffd23f,0 0 0 5px #121212}" +
    ".kt-topi{display:flex; flex-wrap:wrap; gap:6px}" +
    ".kt .kt-topi .kt-btn[aria-pressed=\"true\"]{background:#ffd23f}" +
    ".kt .kt-topi .kt-btn:disabled{border-style:dashed; color:#6b665e; cursor:default}" +
    ".kt-pesta{position:absolute; left:0; top:0; right:0; bottom:0; z-index:4; overflow:hidden; pointer-events:none}" +
    ".kt-pesta i{position:absolute; top:-20px; width:9px; height:15px; animation:kt-jatuh 1.9s linear forwards}" +
    "@keyframes kt-jatuh{to{transform:translateY(105vh) rotate(720deg)}}" +
    "@media (prefers-reduced-motion:reduce){.kt-pesta{display:none}}";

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
    var top = el("div", "kt-top"), who = el("div", "kt-who"), home = el("a", "kt-btn", "\u2190 Website");
    home.href = "../";
    home.setAttribute("aria-label", "Kembali ke website Bertliussaza");
    top.appendChild(home);
    topBar = top;
    whoName = el("b");
    whoLine = el("span");
    who.appendChild(whoName);
    who.appendChild(whoLine);
    showWho();
    top.appendChild(who);
    signBtn = button("Masuk", function () { if (!talking) guestBook(); });
    signBtn.style.display = "none";
    top.appendChild(signBtn);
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
      touched();
      tune();
    });
    showSound();
    side.appendChild(button("Cerita", function () { if (!talking) storyBook(); }));
    side.appendChild(button("Teka-teki", function () { if (!talking) capBook(); }));
    side.appendChild(button("Lencana", function () { if (!talking) badgeBook(); }));
    // On a phone these wait behind one button, so that they do not cover the people.
    var more = button("Lainnya", function () { more.textContent = side.classList.toggle("buka") ? "Lebih sedikit" : "Lainnya"; });
    more.className += " kt-lain";
    [viewBtn, soundBtn, button("Cara bermain", howTo)].forEach(function (b) { b.className += " kt-jarang"; side.appendChild(b); });
    side.appendChild(more);
    sideBox = side;
    // Shown only when the furniture of the room the avatar is in, or of the walkway, could not be fetched.
    retryBtn = button("Perabot belum termuat \u00b7 Coba lagi", retry);
    retryBtn.style.display = "none";
    side.appendChild(retryBtn);
    view.appendChild(side);
    // Below the picture: who is waiting for the student, and the way there.
    quest = el("div", "kt-quest");
    quest.style.display = "none";
    var line = el("div");
    line.appendChild(el("b"));
    line.appendChild(el("span"));
    quest.appendChild(line);
    quest.appendChild(button("Ke sana", function () { if (story.teka) { readRiddle(); return; } var k = storyNow().kini; if (k) goThere(k.kerja.lab); }));
    view.appendChild(quest);
    cover = el("div", "kt-cover");
    view.appendChild(cover);
    root.appendChild(top);
    root.appendChild(view);
    // The menu page is put away while the office is open, so that nothing behind
    // the picture can scroll or be read out. It comes back as it was.
    document.documentElement.className += " kt-on";
    document.body.appendChild(root);
    // Phones allow sound only after a touch: every touch in the office may be the one that starts the music.
    ["pointerdown", "touchend", "click"].forEach(function (type) { root.addEventListener(type, touched, true); });
    root.addEventListener("click", clicked, true);
  }

  /* ---- The pop-up over the picture ----------------------------------------
     One at a time, at the bottom: a small line, a title, a text, lines of
     details, a body (a list or a form), and one or two buttons.
     popup(null) puts it away. A pop-up with a form sits at the top instead,
     so that the phone's keyboard does not cover what is being typed. */
  var sheet = null, sheetFor = null, sheetUp = false;
  function popup(c, quiet) {
    if (c && !quiet) sound("kartu");
    if (sheet) { view.removeChild(sheet); sheet = null; }
    sheetFor = c ? c.room || null : null;
    sheetUp = !!(c && c.top);
    if (!c || !view) { showQuest(); return; }
    sheet = el("div", "kt-sheet" + (c.top ? " kt-up" : ""));
    sheet.setAttribute("role", "region");
    sheet.setAttribute("aria-label", c.title);
    var x = el("button", "kt-x", "\u00d7");
    x.type = "button";
    x.setAttribute("aria-label", "Tutup");
    x.onclick = c.shut || function () { popup(null); };
    sheet.appendChild(x);
    if (c.face) { var f = el("div", "kt-face", c.face.nama.replace(/^(Bu|Pak|Mas) /, "").charAt(0)); f.style.background = c.face.warna; f.setAttribute("aria-hidden", "true"); sheet.appendChild(f); }
    if (c.kicker) sheet.appendChild(el("p", "kt-kick", c.kicker));
    sheet.appendChild(el("h2", "", c.title));
    if (c.quote) sheet.appendChild(el("p", "kt-quote", c.quote));
    if (c.text) sheet.appendChild(el("p", "", c.text));
    if (c.small) sheet.appendChild(el("p", "kt-small", c.small));
    if (c.note) sheet.appendChild(el("p", "kt-small", c.note));
    if (c.progress) sheet.appendChild(el("p", "kt-small", c.progress));
    if (c.back) sheet.appendChild(el("p", "kt-small kt-back", c.back));
    if (c.body) sheet.appendChild(c.body);
    var buttons = el("div", "kt-two");
    [c.second, c.action].forEach(function (a, k) {
      if (!a) return;
      var b = el("button", "kt-go" + (k === 0 ? " kt-alt" : ""), a.label);
      b.type = "button";
      b.onclick = a.run;
      buttons.appendChild(b);
    });
    if (buttons.firstChild) sheet.appendChild(buttons);
    view.appendChild(sheet);
    showQuest();
  }

  /* ---- The guest book, and what the device remembers -------------------------
     Reception's "login" (KANTOR.md, section 6.1): a name, an NPM, a class and
     an avatar, kept on this device only. Nothing is sent anywhere, and the
     labs' own saves are only ever read. */
  var avatarName = M.AVATAR, wanted = null;

  function stored(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  // A class that has left the menu since the visitor signed counts as none chosen.
  function guest() { var g = M.guest(stored(M.GUEST.key)); if (g && g.kelas && classes().indexOf(g.kelas) < 0) g.kelas = ""; return g; }
  // The classes of the menu, each once, in the menu's order.
  function classes() {
    var out = [];
    ((opts && opts.labs) || []).forEach(function (l) { var k = l.kelas ? plain(l.kelas) : ""; if (k && out.indexOf(k) < 0) out.push(k); });
    return out;
  }
  function showWho() {
    var g = guest();
    whoName.textContent = g ? g.nama : "Kantor Lab Bisnis";
    whoLine.textContent = rank ? rank.gelar : g ? g.kelas || "Semua mata kuliah" : "Tamu";
    if (signBtn) signBtn.style.display = online && !account() ? "" : "none";
    if (topBar) topBar.classList.toggle("tamu", online && !account());
  }
  // How far the student is in a lab, read from what that lab keeps on the device.
  function progressOf(lab) {
    var p = M.PROGRESS[lab];
    if (p) return M.progress(lab, stored(p.key));
    // The newer games are read by Progres Lab, which knows every game's save.
    var r = P && P.baca ? P.baca(lab.replace(/\/$/, "")) : null;
    if (!P) return null;
    return r ? { state: r.status, done: r.selesai, total: r.total, line: r.ringkas, nama: "", npm: "" } : { state: "belum", done: 0, total: 0, line: "Belum mulai", nama: "", npm: "" };
  }
  // A name the student has already given to one of the labs, to start the guest book with.
  function nameFromLabs() {
    var out = { nama: "", npm: "" };
    Object.keys(M.PROGRESS).forEach(function (lab) {
      var p = progressOf(lab);
      if (p && p.nama && !out.nama) { out.nama = p.nama; out.npm = p.npm; }
    });
    return out;
  }
  function roomOf(lab) {
    var found = null;
    Object.keys(M.SCENES).forEach(function (id) { M.SCENES[id].rooms.forEach(function (r) { if (r.lab === lab) found = M.room(r.id); }); });
    return found;
  }
  // Another avatar: its model is fetched, and it takes the place of the one on screen.
  function setAvatar(name) {
    if (name === avatarName || !avatar) return;
    avatarName = name;
    model(name).then(function () {
      if (!stage || !avatar || avatarName !== name) return;
      var old = avatar.group, walking = path.length > 0;
      avatar = character(name);
      avatar.group.position.copy(old.position);
      avatar.group.rotation.y = old.rotation.y;
      avatar.play(walking ? "walk" : "idle");
      wearHat();
      stage.remove(old);
      stage.add(avatar.group);
    }, function () { /* it could not be fetched: the avatar stays as it is */ });
  }

  function field(label, input) {
    var l = el("label", "kt-f", label);
    l.appendChild(input);
    return l;
  }
  /* ---- Who is signed in (KANTOR.md, section 6.1) ------------------------------
     The guest book is the sign-in for every game: NPM and a PIN, kept by Progres
     Lab (progres/progres.js) in the database. Without the database (no internet,
     or the copy on GitHub) the book is what it was before: a name on this device.
     progres.js does all the sending; this file only asks it things. */
  var P = null, online = false, asking = null, remote = {}, story = C.buka(""), storyReady = false;

  function account() { return P && online ? P.akun() : null; }
  function connect() {
    if (asking) return asking;
    asking = (window.Progres ? Promise.resolve() : ownScript("progres/progres.js?v=2", { "data-lab": "kantor", "data-kunci": C.KUNCI, "data-ikut": M.TICKS })).then(function () {
      P = window.Progres || null;
      return P && P.siap ? P.siap() : false;
    }).then(function (ok) { online = !!ok; return online; }, function () { asking = null; return false; });
    return asking;
  }
  function saveGuest(v) { try { localStorage.setItem(M.GUEST.key, JSON.stringify(v)); return true; } catch (e) { return false; } }
  /* The name on the top bar is that of the account. Somebody may have signed in or
     out inside a game: the office looks again whenever it comes back to the front. */
  function sync() {
    var a = account(), g = guest();
    if (a && (!g || g.nama !== a.nama || g.npm !== a.npm)) saveGuest({ v: 1, nama: a.nama, npm: a.npm, kelas: g ? g.kelas : "", avatar: g ? g.avatar : avatarName });
    if (whoName) showWho();
  }
  // What the database knows: the progress of every game, and the office's own save of another device.
  function pull() {
    if (!account()) return Promise.resolve();
    return Promise.all([
      P.lihat().then(function (r) { remote = r || {}; }, function () { /* the board shows this device only */ }),
      P.ambil().then(function (k) {
        if (!k) return;
        story = C.gabung(story, C.buka(k[C.KUNCI]));
        var d = ticks(), more = {};
        try { more = JSON.parse(k[M.TICKS]) || {}; } catch (e) { more = {}; }
        Object.keys(more).forEach(function (id) { if (more[id]) d[id] = true; });
        try { localStorage.setItem(M.TICKS, JSON.stringify(d)); } catch (e) { /* private mode */ }
      })
    ]).then(keepStory);
  }
  /* How far the student is in a game, on whichever device it is furthest:
     { state, done, total, line }, with lain: true when that is another device. */
  function best(lab) {
    var here = progressOf(lab), far = remote[lab.replace(/\/$/, "")];
    if (far && far.total && (!here || here.state === "belum" || far.selesai > here.done))
      return { state: far.status === "selesai" ? "selesai" : "jalan", done: far.selesai, total: far.total, line: far.ringkas, lain: !!far.lain };
    return here;
  }

  /* ---- The story (kantor/cerita.js; KANTOR.md, section 15) ---------------------
     Shown over the picture: scenes in which people of the office speak, a strip
     that says who is waiting, and the Buku cerita with every job. */
  var quest = null, talking = false;

  function forStory(lab) { var p = best(lab); return p && p.state !== "belum" && p.state !== "rusak" ? p : null; }
  function storyNow() { var g = guest(); return C.keadaan(story, forStory, g ? g.kelas : ""); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  // Kept on the device, and told to the lecturer's database when somebody is signed in.
  function keepStory() {
    var g = guest();
    if (g && !g.kelas && classes().indexOf(story.mk) >= 0) { g.v = 1; g.kelas = story.mk; saveGuest(g); showWho(); }      // chosen on another device
    else if (g && g.kelas) story.mk = g.kelas;
    story.hari = today();
    if (!story.lengkap && C.jumlahCap(story) === C.TEKA.length) story.lengkap = story.hari;
    try { localStorage.setItem(C.KUNCI, JSON.stringify(story)); } catch (e) { /* private mode: the story starts over next time */ }
    var k = storyNow();
    if (P && P.lapor) P.lapor({ selesai: k.beres, total: k.total, ringkas: C.ringkas(k, Object.keys(ticks()).length, C.jumlahCap(story)), tuntas: k.tamat });
    showQuest();
    growKiosk();
    badges();
    wearHat();
  }
  function person(id) { var o = C.ORANG[id]; return { nama: o[0], tugas: o[1], warna: o[2] }; }
  function goThere(lab) { var r = roomOf(lab); if (r) goTo(r.id); }

  // One scene, line by line. then() runs at its end, also when it is skipped.
  function talk(s, then) {
    var k = 0;
    talking = true;
    function end() { talking = false; popup(null); then(); }
    function line() {
      var b = s.baris[k], o = person(b[0]), last = k === s.baris.length - 1;
      popup({ face: o, kicker: o.tugas, title: o.nama, text: b[1],
              small: last && s.dapat ? "Masuk ke buku cerita: " + s.dapat + "." : last && s.bab ? "Bab selesai: " + s.bab.nama + "." : last && s.id === "tamat" ? "Tamat." : "",
              shut: end,
              second: last ? null : { label: "Lewati", run: end },
              action: { label: last ? "Tutup" : "Lanjut", run: function () { if (last) end(); else { k++; line(); } } } }, k > 0);
      if (last && (s.dapat || s.bab)) sound("selesai");
    }
    line();
  }
  // Every scene that is due, one after another; afterwards the strip says what comes next.
  function playStory() {
    if (!storyReady || talking || labEl || !root || !renderer) return;
    var g = guest(), s = C.adegan(story, forStory, g ? g.kelas : "")[0];
    // The title for finishing every game comes last, once for each title.
    if (!s && rank && rank.gelar && !story.lihat["gelar:" + rank.gelar]) { s = C.angkat(rank.gelar, rank.semua ? "" : rank.mk); party(); sound("selesai"); }
    if (!s) { showQuest(); return; }
    talk(s, function () { story.lihat[s.id] = 1; keepStory(); playStory(); });
  }
  // The title of whoever has finished every game of the office: on the top bar and over their figure.
  var rank = null, rankTag = null;
  function promote() {
    var mine = root;
    connect().then(function () { return P ? P.lencana() : null; }).then(function (L) {
      if (!L || root !== mine) return;
      var r = L.jumlah();
      rank = r.kantor.gelar ? { gelar: r.kantor.gelar, mk: r.kantor.mk, semua: r.masterMk === r.mk.length } : null;
      showWho();
      if (rank && !story.lihat["gelar:" + rank.gelar]) playStory();
    });
  }
  function placeRank(w, h, v) {
    if (!rank || whole || !avatar) { if (rankTag) rankTag.style.display = "none"; return; }
    if (!rankTag) rankTag = el("div", "kt-tag kt-orang kt-gelar");
    if (rankTag.parentNode !== now.tags) now.tags.appendChild(rankTag);
    if (rankTag.textContent !== rank.gelar) rankTag.textContent = rank.gelar;
    v.copy(avatar.group.position); v.y += M.PERSON + 0.42; v.project(camera);
    rankTag.style.display = "";
    rankTag.style.left = Math.max(80, Math.min(w - 80, (v.x + 1) / 2 * w)).toFixed(1) + "px"; rankTag.style.top = ((1 - v.y) / 2 * h).toFixed(1) + "px";
  }
  function showQuest() {
    if (!quest) return;
    var k = storyNow(), now1 = k.kini, on = storyReady && !!(now1 || story.teka) && !sheet && !labEl && !talking && !whole;
    quest.style.display = on ? "" : "none";
    if (!on) return;
    quest.classList.toggle("teka", !!story.teka);
    quest.querySelector("button").textContent = story.teka ? C.KATA.baca : "Ke sana";
    if (story.teka) {
      quest.querySelector("b").textContent = C.KATA.dari + person(C.pemberi(story.teka.jawab)).nama;
      quest.querySelector("span").textContent = C.teka(story.teka.jawab).teks;
      return;
    }
    var o = person(now1.kerja.siapa), lab = labAt(now1.kerja.lab);
    quest.querySelector("b").textContent = o.nama + " menunggumu";
    quest.querySelector("span").textContent = lab ? plain(lab.nm) : now1.kerja.dapat;
  }
  function labAt(path) { return ((opts && opts.labs) || []).filter(function (l) { return l.path === path; })[0] || null; }
  function storyBook() {
    var k = storyNow(), body = el("div", "kt-body");
    k.bab.forEach(function (b) {
      body.appendChild(el("h3", "kt-bab", b.bab.nama + (b.beres ? " \u2713" : "")));
      body.appendChild(el("p", "kt-small", b.bab.mk));
      b.kerja.forEach(function (x) {
        var now1 = !!k.kini && k.kini.kerja === x.kerja, lab = labAt(x.kerja.lab), r = el("div", "kt-row"), t = el("div", "kt-rt");
        t.appendChild(el("b", "", (x.beres ? "\u2713 " + x.kerja.dapat : lab ? plain(lab.nm) : x.kerja.dapat)));
        t.appendChild(el("span", "", x.beres ? (lab ? plain(lab.nm) : "") : x.lewat ? "Dilewati dulu" : person(x.kerja.siapa).nama + (now1 ? " menunggumu" : "") + (x.kerja.kelas ? " \u00b7 sendiri atau bersama kelas" : "")));
        r.appendChild(t);
        if (now1) r.appendChild(button("Lewati dulu", function () { story.lewat[x.kerja.lab] = 1; keepStory(); storyBook(); }));
        r.appendChild(button("Ke sana", function () { if (story.lewat[x.kerja.lab]) { delete story.lewat[x.kerja.lab]; keepStory(); } goThere(x.kerja.lab); }));
        body.appendChild(r);
      });
    });
    popup({ kicker: "Kios Bu Wati", title: "Buku cerita", text: k.tamat ? "Semua pekerjaan selesai. Kios Bu Wati tetap di tempatnya." : k.beres + " dari " + k.total + " pekerjaan selesai. Semua lab boleh dibuka kapan saja.",
            body: body, action: k.kini ? { label: "Pekerjaan berikutnya", run: function () { goThere(k.kini.kerja.lab); } } : null });
  }
  /* ---- The people, and their riddles (cerita.js, TEKA; KANTOR.md, section 16) -----
     Everybody in the office can be tapped: the student's figure walks up to them,
     and they talk. Each gives a riddle that means somebody else. Carrying one, the
     student goes to whoever it might be and says so; a wrong guess brings a clue,
     warmer or colder. Whoever is found gives a cap, and has the next riddle. */
  var chats = {}, folk = {}, folkBusy = false, folkGaveUp = {}, hat = null, hatOn = "";

  // Is this person in the picture just now?
  function there(f) {
    if (!now) return false;
    if (f.seat) { var c = folk[f.who]; return !!c && c.group.visible && c.group.parent === now.group; }
    var zn = now.zones[f.room];
    return !!zn && zn.state === "awake" && !!zn.group && zn.group.visible;
  }
  function figureOf(f) { return f.seat ? folk[f.who] : (now.zones[f.room].people || []).filter(function (c) { return c.who === f.who; })[0]; }
  // Their name over their head: with "?" while they have a riddle to give, green once the student has found them.
  function badges() {
    Object.keys(built).forEach(function (id) {
      built[id].labels.forEach(function (l) {
        if (!l.who) return;
        var own = C.tekaMilik(l.who), gives = storyReady && !story.teka && !story.cap[own.jawab];
        l.el.textContent = person(l.who).nama + (gives ? " ?" : "");
        l.el.className = "kt-tag kt-orang" + (story.cap[l.who] ? " kt-kenal" : "");
      });
    });
  }
  // Walk up to somebody: the free spot beside them that the student's figure can reach.
  function meet(f) {
    var p = avatar.group.position, best1 = null;
    [0.6, 0.8, 1.0, 1.3, 1.7].some(function (r) {
      var spots = [];
      for (var k = 0; k < 16; k++) {
        var x = f.x + Math.sin(k * Math.PI / 8) * r, z = f.z + Math.cos(k * Math.PI / 8) * r;
        if (M.zoneOf(now.id, x, z) === f.room && now.floor.free(x, z)) spots.push([x, z, (x - p.x) * (x - p.x) + (z - p.z) * (z - p.z)]);
      }
      spots.sort(function (a, b) { return a[2] - b[2]; });
      return spots.some(function (q) {
        var way = now.floor.route(p.x, p.z, q[0], q[1]), end = way.length ? way[way.length - 1] : [p.x, p.z];
        if (Math.abs(end[0] - q[0]) + Math.abs(end[1] - q[1]) > 0.5) return false;
        best1 = q;
        return true;
      });
    });
    if (!best1) { chat(f); return; }
    walkTo(best1[0], best1[1], function () { face(f.x, f.z); chat(f); });
  }
  function greet(f, clip) {
    var c = figureOf(f), p = avatar.group.position;
    if (!c || f.seat) return;
    c.group.rotation.y = Math.atan2(p.x - f.x, p.z - f.z);
    c.play(clip || "emote-yes");
    setTimeout(function () { c.play("idle"); }, 1400);
  }
  function say(f, c) {
    var o = person(f.who), ruang = M.room(f.room);
    c.face = o; c.kicker = o.tugas; c.title = c.title || o.nama; c.room = f.room;
    if (c.lab && ruang && ruang.lab && labOf(ruang) && !labOf(ruang).soon) c.second = { label: "Buka lab", run: function () { openLab(ruang, labOf(ruang)); } };
    popup(c, c.quiet);
  }
  function chat(f, quiet) {
    var K = C.KATA, own = C.tekaMilik(f.who), lines = C.ORANG[f.who][4], n = chats[f.who] = (chats[f.who] === undefined ? -1 : chats[f.who]) + 1;
    var more = { label: K.ngobrol, run: function () { chat(f, true); } }, c = { text: lines[n % lines.length], quiet: quiet };
    if (!quiet) greet(f);
    if (story.teka && C.pemberi(story.teka.jawab) === f.who) { readRiddle(); return; }
    if (story.teka && story.cap[f.who]) { c.small = K.ketemu; c.action = more; }
    else if (story.teka) { c.small = K.bawa; c.second = more; c.action = { label: K.jawab, run: function () { guess(f); } }; }
    else if (storyReady && !story.cap[own.jawab]) { c.second = more; c.action = { label: K.minta, run: function () { take(own); } }; }
    else { c.action = more; c.lab = true; }
    say(f, c);
  }
  function take(t) { story.teka = { jawab: t.jawab, salah: 0, petunjuk: 0 }; keepStory(); readRiddle(); }
  function readRiddle() {
    var K = C.KATA, a = story.teka, t = C.teka(a.jawab), giver = person(C.pemberi(a.jawab));
    popup({ face: giver, kicker: K.dari + giver.nama, title: K.judul, quote: t.teks, small: a.petunjuk ? K.petunjuk + ": " + t.petunjuk : "",
            second: a.petunjuk ? { label: K.lepas, run: function () { story.teka = null; keepStory(); popup(null); } }
                               : { label: K.petunjuk, run: function () { a.petunjuk = 1; keepStory(); readRiddle(); } },
            action: { label: K.cari, run: function () { popup(null); } } });
  }
  // Where the one who is meant stands: another floor, or how far on this one.
  function warmth(f, jawab) {
    var K = C.KATA, goal = M.folk(now.id).filter(function (x) { return x.who === jawab; })[0];
    if (!goal) return K.lantai;
    var d = Math.sqrt((goal.x - f.x) * (goal.x - f.x) + (goal.z - f.z) * (goal.z - f.z));
    return d < 6.5 ? K.panas : d < 13 ? K.hangat : K.dingin;
  }
  function guess(f) {
    var K = C.KATA, jawab = story.teka.jawab, r = C.tebak(story, f.who);
    keepStory();
    if (!r.benar) {
      sound("salah");
      var n = story.teka.salah;
      say(f, { text: K.salah[(n - 1) % K.salah.length], small: warmth(f, jawab), quiet: true, second: { label: K.petunjuk, run: function () { story.teka.petunjuk = 1; keepStory(); readRiddle(); } },
               action: { label: K.lagi, run: function () { popup(null); } } });
      return;
    }
    sound("selesai");
    party();
    greet(f);
    avatar.play("emote-yes");
    setTimeout(function () { if (avatar && !path.length) avatar.play("idle"); }, 1400);
    var own = C.tekaMilik(f.who), all = C.jumlahCap(story) === C.TEKA.length;
    say(f, { title: K.betul + person(f.who).nama + "!", text: C.teka(f.who).bukti, quiet: true, lab: true,
             small: (all ? K.habis : r.emas ? K.emas : K.biasa) + (r.topi ? " " + K.topi + r.topi.nama + ". " + K.pakai : ""),
             action: story.cap[own.jawab] ? { label: K.buku, run: capBook } : { label: K.berikut, run: function () { take(own); } } });
  }
  function party() {
    var p = el("div", "kt-pesta"), colours = ["#b9f45c", "#ff86c8", "#ffd23f", "#7aa2ff"];
    p.setAttribute("aria-hidden", "true");
    for (var k = 0; k < 36; k++) {
      var i = el("i");
      i.style.left = (Math.random() * 100).toFixed(1) + "%";
      i.style.background = colours[k % 4];
      i.style.animationDelay = (Math.random() * 0.5).toFixed(2) + "s";
      p.appendChild(i);
    }
    view.appendChild(p);
    setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 2600);
  }
  // Every cap, the hats, and the nearest person with a riddle.
  function capBook() {
    var K = C.KATA, body = el("div", "kt-body"), grid = el("div", "kt-caps"), hats = el("div", "kt-topi"), n = C.jumlahCap(story), gold = 0;
    C.TEKA.forEach(function (t) {
      var got = story.cap[t.jawab], o = person(t.jawab), d = el("div", got ? "ada" + (got === 2 ? " emas" : "") : ""), i = el("i", "", got ? o.nama.replace(/^(Bu|Pak|Mas) /, "").charAt(0) : "?");
      if (got) i.style.background = o.warna;
      if (got === 2) gold++;
      d.appendChild(i);
      d.appendChild(el("span", "", got ? o.nama : ""));
      grid.appendChild(d);
    });
    body.appendChild(grid);
    [{ id: "", nama: K.tanpa, butuh: 0 }].concat(C.TOPI).forEach(function (x) {
      var b = button(x.nama + (n < x.butuh ? " \u00b7 " + x.butuh + K.cap : ""), function () { story.topi = x.id; keepStory(); capBook(); });
      b.disabled = n < x.butuh;
      b.setAttribute("aria-pressed", String(story.topi === x.id));
      hats.appendChild(b);
    });
    body.appendChild(hats);
    var next = nearest();
    popup({ kicker: "Kantor Lab Bisnis", title: K.buku, text: n + " dari " + C.TEKA.length + " orang sudah kamu temukan. Cap emas: " + gold + ".",
            small: n === C.TEKA.length ? K.habis : story.teka ? "" : next ? K.isi : K.kosong, body: body,
            action: story.teka ? { label: K.baca, run: readRiddle } : next ? { label: K.terdekat, run: function () { popup(null); if (whole) setWhole(false); if (there(next)) meet(next); else goTo(next.room); } } : null });
  }
  // What the student is good at, from the marks of every game (progres/lencana.js draws it).
  function badgeBook() {
    var body = el("div", "kt-body", "Menghitung lencanamu\u2026");
    popup({ kicker: "Kantor Lab Bisnis", title: "Lencana", body: body, top: true });
    connect().then(function () { return P ? P.lencana() : null; }).then(function (L) {
      if (!L) { body.textContent = "Lencana belum bisa dimuat. Coba lagi saat ada internet."; return; }
      L.gambar(body, { dasar: "", buka: function (lab) { popup(null); if (whole) setWhole(false); goThere(lab); } });
      L.kabar();       // seen here, so no game announces them again
    });
  }
  function nearest() {
    if (!avatar || !now) return null;
    var p = avatar.group.position;
    return M.folk(now.id).filter(function (f) { return !story.cap[C.tekaMilik(f.who).jawab]; }).sort(function (a, b) {
      return (a.x - p.x) * (a.x - p.x) + (a.z - p.z) * (a.z - p.z) - (b.x - p.x) * (b.x - p.x) - (b.z - p.z) * (b.z - p.z);
    })[0] || null;
  }
  // The hat the student has chosen, made of plain shapes, on the head of their figure.
  function wearHat() {
    if (!avatar) return;
    var head = null;
    avatar.group.traverse(function (o) { if (o.isBone && o.name === "head") head = o; });
    if (hat && hat.parent === avatar.group && hatOn === story.topi) return;
    if (hat && hat.parent) hat.parent.remove(hat);
    hat = null; hatOn = story.topi;
    if (!story.topi || !head) return;
    var g = new THREE.Group(), size = 1 / avatar.group.scale.x;
    function part(shape, colour, y) { var m = new THREE.Mesh(shape, new THREE.MeshLambertMaterial({ color: colour })); m.position.y = y; g.add(m); return m; }
    if (story.topi === "pesta") { part(new THREE.ConeGeometry(0.13, 0.26, 14), 0xff86c8, 0.13); part(new THREE.SphereGeometry(0.035, 8, 6), 0xffd23f, 0.27); }
    if (story.topi === "detektif") { part(new THREE.CylinderGeometry(0.24, 0.24, 0.025, 18), 0x6B4F2C, 0.01); part(new THREE.CylinderGeometry(0.13, 0.15, 0.13, 18), 0x6B4F2C, 0.08); part(new THREE.CylinderGeometry(0.152, 0.155, 0.03, 18), 0x121212, 0.035); }
    if (story.topi === "toga") { part(new THREE.CylinderGeometry(0.14, 0.15, 0.08, 14), 0x121212, 0.04); part(new THREE.BoxGeometry(0.36, 0.02, 0.36), 0x121212, 0.09).rotation.y = Math.PI / 4; part(new THREE.BoxGeometry(0.02, 0.12, 0.02), 0xffd23f, 0.03).position.set(0.17, 0.04, 0.12); }
    if (story.topi === "mahkota") {
      part(new THREE.CylinderGeometry(0.16, 0.15, 0.07, 18), 0xffc61a, 0.035);
      for (var k = 0; k < 6; k++) { var a = k * Math.PI / 3; part(new THREE.ConeGeometry(0.035, 0.09, 6), 0xffc61a, 0.11).position.set(Math.sin(a) * 0.135, 0.11, Math.cos(a) * 0.135); }
    }
    g.scale.setScalar(size);
    g.position.y = M.PERSON * size - 0.02 * size;
    hat = g;
    avatar.group.add(g);
  }

  // The kiosk on the street gets something new for every bab that is done.
  var grown = null;
  function growKiosk() {
    var st = built.jalan;
    if (!st || !renderer || !has(st, "hitung-kios")) return;
    var done = storyNow().bab.filter(function (b) { return b.beres; }).map(function (b) { return b.bab.mk; }).sort().join("|");
    if (grown && grown.st === st && grown.done === done) return;
    if (grown) grown.st.group.remove(grown.group);
    var still = new THREE.Group(), g = new THREE.Group();
    (done ? done.split("|") : []).forEach(function (mk) {
      var k = C.KIOS[mk] || {};
      (k.things || []).forEach(function (t) { if (lib[t[0]]) still.add(piece(M.placed(t, [0, 0], "hitung-kios"))); });
      (k.signs || []).forEach(function (s) { var m = picture(s[0], s[4], s[5], s[7]); m.position.set(s[1], s[2], s[3]); g.add(m); });
    });
    g.add(joined(still));
    st.group.add(g);
    grown = { st: st, done: done, group: g };
  }
  /* The start of a visit: who is there, then the story. arrived: the student came
     back from a game or by an address that names a lab, whose card is showing. */
  function begin(arrived) {
    var mine = root;
    story = C.buka(stored(C.KUNCI));
    connect().then(function () { sync(); return pull(); }).then(null, function () { /* the office goes on alone */ }).then(function () {
      if (root !== mine) return;
      storyReady = true;
      // The first visit of a student who has played before: what is done goes into the book without a scene for each.
      if (!story.lihat.prolog) C.adegan(story, forStory, "").forEach(function (s) { if (s.id !== "prolog" && s.id !== "tamat") story.lihat[s.id] = 1; });
      keepStory();
      var asked = null;
      try { asked = sessionStorage.getItem(M.GUEST.later); } catch (e) { asked = "1"; }
      if (!arrived && !asked && !sheet && !(online ? account() : guest())) guestBook(); else if (arrived && sheet) {
        var at = sheetFor && M.room(sheetFor);
        if (at && at.lab) popup(labCard(at), true);         // now that the story is known, somebody may be asking for this
      } else playStory();
      if (arrived && C.adegan(story, forStory, "").some(function (s) { return s.id !== "prolog"; })) { story.lihat.prolog = 1; playStory(); }
      promote();
    });
  }

  /* ---- The guest book, filled in ------------------------------------------------ */
  function guestBook() {
    // Asked once a visit: after this, reception does not bring the book out by itself again.
    try { sessionStorage.setItem(M.GUEST.later, "1"); } catch (e) { /* private mode */ }
    var g = guest(), a = account(), found = g || nameFromLabs(), pick = g ? g.avatar : avatarName, fresh = !stored("progres-lab.v1") || !g;
    var body = el("div", "kt-body"), nama = el("input"), npm = el("input"), pin = el("input"), kls = el("input"), kelas = el("select"), av = el("div", "kt-av"), err = el("p", "kt-err");
    nama.type = "text"; nama.maxLength = 60; nama.autocomplete = "name"; nama.value = found.nama;
    npm.type = "text"; npm.maxLength = 20; npm.autocomplete = "username"; npm.value = found.npm;
    pin.type = "password"; pin.maxLength = 6; pin.inputMode = "numeric"; pin.autocomplete = "current-password";
    kls.type = "text"; kls.maxLength = 30; kls.autocomplete = "off";
    [""].concat(classes()).forEach(function (k) {
      var o = el("option", "", k || "Semua mata kuliah");
      o.value = k;
      kelas.appendChild(o);
    });
    kelas.value = g ? g.kelas : "";
    av.setAttribute("role", "group");
    av.setAttribute("aria-label", "Tokoh");
    M.AVATARS.forEach(function (name, i) {
      var b = el("button"), img = el("img");
      b.type = "button";
      b.setAttribute("aria-label", "Tokoh " + (i + 1));
      b.setAttribute("aria-pressed", String(name === pick));
      img.src = M.avatarPicture(name);
      img.alt = "";
      img.width = 64; img.height = 64;
      b.appendChild(img);
      b.onclick = function () {
        pick = name;
        [].forEach.call(av.children, function (c, k) { c.setAttribute("aria-pressed", String(M.AVATARS[k] === pick)); });
      };
      av.appendChild(b);
    });
    err.setAttribute("role", "alert");
    var fNama = field("Nama lengkap", nama), fKls = field("Kelas", kls), swap = button("", function () { mode(!fresh); });
    swap.className = "kt-link";
    // fresh: the first time (name and class are asked for); otherwise NPM and PIN are enough.
    function mode(on) {
      fresh = on;
      if (online && !a) { fNama.style.display = fKls.style.display = fresh ? "" : "none"; swap.textContent = fresh ? "Sudah punya PIN? Masuk" : "Baru pertama kali? Daftar"; var go = sheet && sheet.querySelector(".kt-go:not(.kt-alt)"); if (go) go.textContent = fresh ? "Daftar" : "Masuk"; }
      err.textContent = "";
    }
    body.appendChild(field("Mata kuliah", kelas));
    if (!a) {
      body.appendChild(field("NPM", npm));
      if (online) body.appendChild(field("PIN 6 angka", pin));
      body.appendChild(fNama);
      if (online) { body.appendChild(fKls); body.appendChild(swap); }
    }
    body.appendChild(el("p", "kt-small", "Pilih tokohmu"));
    body.appendChild(av);
    body.appendChild(err);

    function refuse(t) { err.textContent = t; sound("salah"); err.scrollIntoView({ block: "nearest" }); }
    function signed(entry) {
      var r = M.signGuest(entry, classes());
      if (!r.ok) { refuse(r.error); return; }
      if (!saveGuest(r.value)) { refuse("Browser menolak menyimpan. Pakai tab biasa, jangan Private atau Incognito."); return; }
      showWho();
      setAvatar(r.value.avatar);
      sound("tamu");
      var mine = root;
      pull().then(null, function () { /* later */ }).then(function () {
        if (root !== mine) return;
        keepStory();
        popup({ kicker: "Buku tamu", title: "Selamat datang, " + r.value.nama + ".",
                text: account() ? "Kemajuanmu di semua lab sekarang tersimpan untuk dosen, dan bisa dilanjutkan di perangkat lain." : "Namamu sudah dicatat. Papan tugas dan papan kemajuan ada di sisi kanan resepsionis.",
                shut: function () { popup(null); playStory(); },
                action: { label: "Lanjut", run: function () { popup(null); playStory(); } } }, true);
      });
    }
    function entry(who) { return { nama: who.nama, npm: who.npm, kelas: kelas.value, avatar: pick }; }
    function enterBook() {
      if (!online || a) { signed(entry(a || { nama: nama.value, npm: npm.value })); return; }
      var go = sheet.querySelector(".kt-go:not(.kt-alt)"), isi = { npm: npm.value, pin: pin.value.trim(), daftar: fresh };
      if (fresh) { isi.nama = nama.value; isi.kelas = kls.value; }
      go.disabled = true;
      P.masuk(isi).then(function (h) {
        go.disabled = false;
        if (!h.campur) { signed(entry(h.akun)); return; }
        // Somebody else's games are still on this device: they must not be counted for the new student.
        popup({ kicker: "Buku tamu", title: "Perangkat ini dipakai " + h.campur,
                text: "Kemajuan " + h.campur + " masih ada di perangkat ini. Kosongkan dulu supaya tidak tercatat atas namamu. Yang sudah tersimpan di akunnya tidak ikut terhapus.",
                second: { label: "Batal", run: function () { h.batal(); popup(null); } },
                action: { label: "Kosongkan dan masuk", run: function () { h.lanjut(); remote = {}; story = C.buka(""); signed(entry(h.akun)); } } });
      }, function (e) {
        go.disabled = false;
        if (e.jenis === "daftar") mode(true);
        refuse(e.dariServer ? e.message : "Tidak tersambung. Periksa internetmu, lalu coba lagi.");
      });
    }
    popup({ top: true, kicker: "Resepsionis", title: "Buku tamu",
            text: a ? "Kamu masuk sebagai " + a.nama + ". Kemajuanmu tersimpan untuk dosen."
                : online ? "Masuk sekali, dan kemajuanmu di semua lab tersimpan untuk dosen. Tanpa masuk, dosen tidak bisa melihatnya."
                : "Tulis namamu, supaya papan di resepsionis menampilkan tugas dan kemajuan untuk mata kuliahmu. Isinya hanya disimpan di perangkat ini.",
            body: body,
            shut: function () { popup(null); playStory(); },
            second: a ? { label: "Keluar", run: function () { P.keluar().then(function () { remote = {}; showWho(); popup(null); }); } }
                      : { label: g && !online ? "Batal" : "Nanti saja", run: function () { popup(null); playStory(); } },
            action: { label: online && !a ? "Masuk" : "Simpan", run: enterBook } });
    mode(fresh);
  }

  /* Cara bermain: how the office works, from the button over the picture. */
  function howTo() {
    var body = el("div", "kt-body");
    M.HOW.forEach(function (h) {
      var r = el("div", "kt-row"), t = el("div", "kt-rt");
      t.appendChild(el("b", "", h[0]));
      t.appendChild(el("span", "", h[1]));
      r.appendChild(t);
      body.appendChild(r);
    });
    popup({ kicker: "Kantor Lab Bisnis", title: "Cara bermain", body: body });
  }

  /* ---- The two boards -----------------------------------------------------------
     Papan kemajuan: one row per lab of the student's class (every lab when no
     class is chosen), read from what each lab keeps on this device.
     Papan tugas: this week's tasks for the class, as the lecturer wrote them
     in the menu page; the student ticks what is done, and the device keeps
     the ticks. Every row has Ke sana, which walks the avatar to that lab. */
  function progressBoard(all) {
    var g = guest(), kelas = !all && g ? g.kelas : "", body = el("div", "kt-body");
    ((opts && opts.labs) || []).forEach(function (lab) {
      var p = best(lab.path), room = roomOf(lab.path);
      if (lab.soon || !p || !room || (kelas && plain(lab.kelas || "") !== kelas)) return;
      var r = el("div", "kt-row"), t = el("div", "kt-rt"), bar = el("div", "kt-bar"), fill = el("i");
      t.appendChild(el("b", "", plain(lab.nm)));
      t.appendChild(el("span", "", p.line + (p.lain ? " \u00b7 di perangkat lain" : "")));
      fill.style.width = Math.round(100 * p.done / (p.total || 1)) + "%";
      fill.style.background = lab.c;
      bar.setAttribute("role", "img");
      bar.setAttribute("aria-label", p.done + " dari " + p.total);
      bar.appendChild(fill);
      t.appendChild(bar);
      r.appendChild(t);
      r.appendChild(button("Ke sana", function () { goTo(room.id); }));
      body.appendChild(r);
    });
    popup({ kicker: "Resepsionis", title: "Papan kemajuan",
            text: account() ? "Kemajuanmu di semua perangkat" + (kelas ? ", untuk " + kelas : "") + "."
                            : "Kemajuanmu di perangkat ini" + (kelas ? ", untuk " + kelas : "") + ". Di HP atau laptop lain, isinya bisa berbeda.",
            body: body, second: kelas ? { label: "Lihat semua lab", run: function () { progressBoard(true); } } : null });
  }
  function ticks() {
    try { return JSON.parse(stored(M.TICKS)) || {}; } catch (e) { return {}; }
  }
  function taskBoard() {
    var g = guest(), kelas = g ? g.kelas : "", list = opts && opts.tugas ? opts.tugas(kelas) : [], done = ticks(), body = el("div", "kt-body");
    list.forEach(function (t) {
      var r = el("div", "kt-row"), box = el("input"), text = el("div", "kt-rt"), room = roomOf(t.lab);
      box.type = "checkbox";
      box.checked = !!done[t.id];
      box.setAttribute("aria-label", "Sudah dikerjakan: " + plain(t.nama));
      box.onchange = function () {
        var d = ticks();
        if (box.checked) { d[t.id] = true; sound("selesai"); } else delete d[t.id];
        try { localStorage.setItem(M.TICKS, JSON.stringify(d)); } catch (e) { /* private mode: the tick is not kept */ }
        keepStory();
      };
      text.appendChild(el("b", "", plain(t.nama)));
      text.appendChild(el("span", "", t.teks));
      text.appendChild(el("span", "", t.batas + (!kelas && t.kelas ? " \u00b7 " + t.kelas : "")));
      r.appendChild(box);
      r.appendChild(text);
      if (room) r.appendChild(button("Ke sana", function () { goTo(room.id); }));
      body.appendChild(r);
    });
    popup({ kicker: "Resepsionis", title: "Papan tugas",
            text: list.length ? "Tugas minggu ini" + (kelas ? " untuk " + kelas : ", semua mata kuliah") + ". Beri tanda kalau sudah kamu kerjakan."
                              : "Belum ada tugas untuk minggu ini.",
            body: list.length ? body : null });
  }
  /* Ke sana: walk to a lab's room. In the other scene (the kiosk is on the
     street), the avatar first goes through the door, then walks on. */
  function goTo(roomId) {
    var room = M.room(roomId);
    if (!room || !avatar || !now || busy) return;
    popup(null);
    if (whole) setWhole(false);
    if (room.scene !== now.id) {
      // Street, ground floor, lantai 2: from one end to the other the way leads through the building.
      var exits = M.SCENES[now.id].exits, exit = exits.filter(function (e) { return e.to === room.scene; })[0] || exits.filter(function (e) { return e.to === "gedung"; })[0];
      if (!exit) return;
      wanted = roomId;
      prefetch(exit.to);
      walkTo(exit.stand[0], exit.stand[1], function () { face(exit.at[0], exit.at[1]); go(exit); });
      return;
    }
    wanted = null;
    var t = M.stations(now.id).filter(function (x) { return x.room === roomId && x.lab; })[0];
    if (t) { walkTo(t.stand[0], t.stand[1], function () { face(t.at[0], t.at[1]); use(t); }); return; }
    // A room without a thing to tap yet: to a spot well inside its door; its card shows on the way in.
    var o = M.openings(now.id).filter(function (x) { return x.room === roomId; })[0];
    if (o) walkTo(o.x + (o.x - o.beyond[0]) * 3, o.z + (o.z - o.beyond[1]) * 3, null);
  }

  // The whole scene, as a map of progress: every room shows its name and how far the student is in its lab.
  function setWhole(on) {
    whole = on;
    viewBtn.textContent = whole ? "Ikuti tokoh" : "Lihat seluruh kantor";
    showQuest();
    if (!now) return;
    now.labels.forEach(function (l) {
      if (!l.room) return;
      var room = M.room(l.room), p = whole && room && room.lab ? best(room.lab) : null;
      l.el.textContent = l.text + (p && p.state !== "rusak" && p.total ? " \u00b7 " + p.done + " dari " + p.total : "");
    });
    if (avatar) rouse(now, avatar.group.position.x, avatar.group.position.z);
  }
  /* The sound setting is the one Agensi Pemasaran remembers: a student who
     turned sound off there finds it off here, and the other way round. */
  function muted() {
    try { return localStorage.getItem(M.SOUND.key) === M.SOUND.off; } catch (e) { return false; }
  }
  function showSound() { soundBtn.textContent = muted() ? "Suara: mati" : "Suara: nyala"; }

  /* ---- Music ----------------------------------------------------------------
     A quiet tune in the background, played by the page itself (kantor/music.js:
     no recording, nothing to download but that small file). It follows the
     Suara switch. It plays only while the office is what the student is
     looking at: not while a lab is open, not while the page is hidden.
     Phones allow sound only after a touch, so nothing happens before one. */
  var audio = null, player = null, musicAsked = false;

  function wantsMusic() { return !!root && !muted() && !labEl && !document.hidden; }
  // Switch the sound on (after a pause, a phone call, or when the first touch was too early for the phone).
  function wake() {
    if (!audio || audio.state === "running" || audio.state === "closed") return;
    try { var p = audio.resume(); if (p && p.catch) p.catch(function () { /* not yet: the next touch tries again */ }); } catch (e) { /* the same */ }
  }
  // This building's own script, from its own folder.
  function ownScript(url, attributes) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = url;
      Object.keys(attributes || {}).forEach(function (k) { s.setAttribute(k, attributes[k]); });
      s.onload = resolve;
      s.onerror = function () { reject(new Error(url)); };
      document.head.appendChild(s);
    });
  }
  // A touch somewhere in the office. The first one, with sound on, sets the music up.
  function touched() {
    if (!root || muted()) return;
    if (!audio) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;                                   // a browser without it: no music, no harm
      try { audio = new AC(); } catch (e) { audio = null; return; }
    }
    if (wantsMusic()) wake();
    loadSounds();
    if (!player && !musicAsked) {
      musicAsked = true;
      var mine = audio;
      (window.KantorMusic ? Promise.resolve() : ownScript(M.MUSIC)).then(function () {
        if (audio !== mine || !window.KantorMusic) return;       // the office was closed meanwhile
        player = new window.KantorMusic.Player(audio);
        tune();
      }, function () { musicAsked = false; });                  // no music this time; a later touch tries again
    }
    tune();
  }
  // Make the music match what is going on: playing, or quiet.
  function tune() {
    if (!player || !audio) return;
    if (wantsMusic()) {
      wake();
      player.start();
    } else {
      player.pause();
      // Once it has faded, the sound is switched off altogether, to spare the battery.
      var mine = audio;
      setTimeout(function () {
        if (audio !== mine || wantsMusic() || audio.state !== "running") return;
        try { var p = audio.suspend(); if (p && p.catch) p.catch(function () { /* no harm */ }); } catch (e) { /* no harm */ }
      }, 400);
    }
  }
  function endMusic() {
    if (player) player.stop();
    if (audio && audio.close) { try { audio.close(); } catch (e) { /* already closed */ } }
    audio = null; player = null; musicAsked = false;
    buffers = {}; soundsAsked = false;
  }

  /* ---- Sounds ----------------------------------------------------------------
     Eight short sounds from Kenney's Interface Sounds (map.js lists them and
     says when each is heard). They share the music's sound device, so they
     too wait for a touch and follow the Suara switch. A sound that has not
     arrived yet, or cannot be played, is simply not heard. */
  var buffers = {}, soundsAsked = false, played = {};
  var LOUD = { buka: 1, tutup: 1 };          // quiet in the kit, so played at full strength; the others at half

  function loadSounds() {
    if (soundsAsked || !audio) return;
    soundsAsked = true;
    var mine = audio;
    Object.keys(M.SOUNDS).forEach(function (name) {
      fetch(M.SOUNDS[name]).then(function (r) {
        if (!r.ok) throw new Error(name);
        return r.arrayBuffer();
      }).then(function (data) {
        if (audio !== mine) return;
        mine.decodeAudioData(data, function (b) { if (audio === mine) buffers[name] = b; }, function () { /* no sound, no harm */ });
      }).catch(function () { /* no sound, no harm */ });
    });
  }
  function sound(name) {
    if (!audio || muted() || !buffers[name]) return;
    try {
      var src = audio.createBufferSource(), gain = audio.createGain();
      src.buffer = buffers[name];
      gain.gain.value = LOUD[name] || 0.5;
      src.connect(gain);
      gain.connect(audio.destination);
      src.start(0);
      played[name] = (played[name] || 0) + 1;
    } catch (e) { /* no sound, no harm */ }
  }
  // Any button, link or box that is pressed clicks.
  function clicked(e) {
    var t = e.target;
    if (t && t.closest && t.closest("button, a, select, input")) sound("klik");
  }

  function close(reason) {
    if (!root) return;
    closeLab();
    window.removeEventListener("popstate", wentBack);
    window.removeEventListener("pageshow", shownAgain);
    document.removeEventListener("visibilitychange", tune);
    endMusic();
    stop();
    document.body.removeChild(root);
    root = null; view = null; msg = null; viewBtn = null; soundBtn = null; retryBtn = null; cover = null; sheet = null; whoName = null; whoLine = null; rank = null; rankTag = null; signBtn = null; quest = null; talking = false; storyReady = false; grown = null;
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
      s.async = false;
      s.integrity = sri;
      s.crossOrigin = "anonymous";
      s.onload = resolve;
      s.onerror = function () { reject(new Error("script")); };
      document.head.appendChild(s);
      setTimeout(function () { reject(new Error("script")); }, 25000);
    });
  }
  /* Both at once: the browser fetches them side by side and runs them in this
     order. Asked for once, whoever needs them. */
  var kit = null;
  function scripts() {
    if (!kit) {
      kit = Promise.all([
        window.THREE ? null : script(M.SCRIPTS[0].url, M.SCRIPTS[0].sri),
        window.THREE && THREE.GLTFLoader ? null : script(M.SCRIPTS[1].url, M.SCRIPTS[1].sri)
      ]).then(function () {
        if (!window.THREE || !THREE.GLTFLoader) throw new Error("three");
      });
      kit.catch(function () { kit = null; });
    }
    return kit;
  }

  /* A pack of models (map.js, Packs): fetched once, and opened into
     { name: the file's bytes }. The pictures in it get an address of their own,
     so that the loader finds them without asking the network. */
  var packs = {}, pictures = {};
  function pack(id) {
    if (!packs[id]) {
      packs[id] = fetch(M.packFile(id), { cache: "force-cache" }).then(function (r) {
        if (!r.ok) throw new Error(id);
        return r.arrayBuffer();
      }).then(function (b) {
        var text = new TextDecoder(), n = new DataView(b).getUint32(4, true), out = {};
        if (text.decode(new Uint8Array(b, 0, 4)) !== "KLB1") throw new Error(id);
        JSON.parse(text.decode(new Uint8Array(b, 8, n))).forEach(function (e) {
          var part = b.slice(8 + n + e[1], 8 + n + e[1] + e[2]);
          if (!/\.png$/.test(e[0])) out[e[0]] = part;
          else if (!pictures[e[0]]) pictures[e[0]] = URL.createObjectURL(new Blob([part], { type: "image/png" }));
        });
        return out;
      });
      packs[id].catch(function () { delete packs[id]; });
    }
    return packs[id];
  }
  // Work that would freeze the picture is cut into pieces: after 10 ms, let the phone draw first.
  var since = 0, queue = Promise.resolve();
  function breath() {
    if (performance.now() - since < 10) return null;
    return new Promise(function (go) { setTimeout(function () { since = performance.now(); go(); }, 0); });
  }
  function parse(bytes, folder) {
    var mine = queue.then(breath).then(function () {
      return new Promise(function (resolve, reject) { loader.parse(bytes, folder, resolve, reject); });
    });
    queue = mine.catch(function () { /* the next one goes on */ });
    return mine;
  }

  /* The kits ask for a costly kind of paint that none of them needs: nothing in
     them shines. Every model gets a plain one, and models with the same picture
     share it, so that the phone prepares it once. */
  var paints = {}, prints = {};
  function repaint(gltf, folder) {
    var pics = (gltf.parser && gltf.parser.json.images) || [];
    if (pics.length > 1) return gltf;
    function plainPaint(m) {
      var c = m.color.clone().multiplyScalar(1 - (m.metalness || 0)), print = "";
      if (m.map) {
        print = M.address(folder + pics[0].uri) + " " + m.map.magFilter + " " + m.map.minFilter;
        if (!prints[print]) prints[print] = m.map;
      }
      var key = [print, c.getHex(), m.side, m.transparent, m.opacity, m.alphaTest, !!m.skinning].join("|");
      if (!paints[key]) paints[key] = new THREE.MeshLambertMaterial({ map: print ? prints[print] : null, color: c, side: m.side, transparent: m.transparent,
        opacity: m.opacity, alphaTest: m.alphaTest, depthWrite: m.depthWrite, skinning: !!m.skinning });
      return paints[key];
    }
    gltf.scene.traverse(function (o) {
      if (o.isMesh && o.material.isMeshStandardMaterial) o.material = plainPaint(o.material);
    });
    return gltf;
  }

  /* One model, by name. The promise is kept, so a second call asks for nothing.
     It comes from its pack; when that fails, from its own file. */
  function model(name) {
    var url = M.file(name), folder = url.slice(0, url.lastIndexOf("/") + 1);
    if (!store[url]) {
      var packed = pack(M.packOf(name));       // on its way while the scripts are, too
      packed.catch(function () { /* handled below */ });
      store[url] = scripts().then(function () {
        if (!loader) {
          THREE.Cache.enabled = true;          // a kit's picture file, used by many models, is asked for once
          var manager = new THREE.LoadingManager();
          manager.setURLModifier(function (u) { var at = M.address(u); return pictures[at] || at; });
          loader = new THREE.GLTFLoader(manager);
        }
        return packed.then(function (files) {
          if (!files[name]) throw new Error(name);
          return parse(files[name], folder);
        }).catch(function () {
          return new Promise(function (resolve, reject) {
            loader.load(url, resolve, undefined, function () { reject(new Error(name)); });
          });
        });
      }).then(function (gltf) { lib[name] = repaint(gltf, folder); return lib[name]; });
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

  /* ---- Making things ------------------------------------------------------ */

  /* Flat rectangles, all in one mesh (one thing to draw however many there
     are): [west, north, east, south, colour]. heightOf(k) says how high
     rectangle k lies. */
  function flats(list, heightOf) {
    var pos = [], col = [], nor = [], idx = [];
    list.forEach(function (r, k) {
      var c = new THREE.Color(r[4]), y = heightOf(k);
      pos.push(r[0], y, r[1], r[0], y, r[3], r[2], y, r[3], r[2], y, r[1]);
      for (var i = 0; i < 4; i++) { col.push(c.r, c.g, c.b); nor.push(0, 1, 0); }
      idx.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
    });
    var g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
  }

  // Boxes, all in one mesh: [west, east, bottom, top, north, south, colour].
  function boxes(list) {
    var pos = [], col = [], nor = [], idx = [], base = 0;
    list.forEach(function (b) {
      var g = new THREE.BoxGeometry(b[1] - b[0], b[3] - b[2], b[5] - b[4]);
      g.translate((b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2);
      var p = g.attributes.position.array, n = g.attributes.normal.array, ix = g.index.array, c = new THREE.Color(b[6]), i;
      for (i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); }
      for (i = 0; i < p.length / 3; i++) col.push(c.r, c.g, c.b);
      for (i = 0; i < ix.length; i++) idx.push(ix[i] + base);
      base += p.length / 3;
      g.dispose();
    });
    var out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    out.setIndex(idx);
    return new THREE.Mesh(out, new THREE.MeshLambertMaterial({ vertexColors: true }));
  }

  // A copy of a model, put down as map.js worked out (p is one item of M.everything).
  function piece(p) {
    var inner = lib[p.model].scene.clone();
    inner.position.set(-p.lift[0], -p.lift[1], -p.lift[2]);
    var g = new THREE.Group();
    g.add(inner);
    g.scale.setScalar(p.scale);
    g.rotation.y = p.turn * Math.PI / 180;
    g.position.set(p.x, p.y, p.z);
    return g;
  }

  /* Furniture never moves, so everything in a group that has the same paint is
     put into one mesh: one thing to draw instead of fifty. */
  function joined(group) {
    var bins = {}, out = new THREE.Group(), v = new THREE.Vector3(), turn = new THREE.Matrix3();
    group.updateMatrixWorld(true);
    group.traverse(function (o) {
      if (!o.isMesh) return;
      var m = o.material, key = m.map ? m.uuid : ["warna", m.side, m.transparent, m.opacity].join("|");
      var bin = bins[key] || (bins[key] = { like: m, pos: [], nor: [], more: [], idx: [], n: 0 });
      var p = o.geometry.attributes.position, n = o.geometry.attributes.normal, u = o.geometry.attributes.uv, ix = o.geometry.index, i;
      turn.getNormalMatrix(o.matrixWorld);
      for (i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); bin.pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(n, i).applyMatrix3(turn).normalize(); bin.nor.push(v.x, v.y, v.z);
        if (m.map) bin.more.push(u.getX(i), u.getY(i)); else bin.more.push(m.color.r, m.color.g, m.color.b);
      }
      for (i = 0; i < (ix ? ix.count : p.count); i++) bin.idx.push((ix ? ix.getX(i) : i) + bin.n);
      bin.n += p.count;
    });
    Object.keys(bins).forEach(function (key) {
      var b = bins[key], g = new THREE.BufferGeometry(), m = b.like;
      g.setAttribute("position", new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute(m.map ? "uv" : "color", new THREE.Float32BufferAttribute(b.more, m.map ? 2 : 3));
      g.setIndex(b.idx);
      out.add(new THREE.Mesh(g, m.map ? m : new THREE.MeshLambertMaterial({ vertexColors: true, side: m.side,
        transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite })));
    });
    return out;
  }

  /* Pictures for walls, drawn on a small canvas in the page (no image file). */
  var FONT = "px \"Arial Narrow\", Arial, sans-serif";
  var PICTURES = {
    kantor: function (g, w, h) {
      g.fillStyle = "#17202B"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#F2C14E"; g.fillRect(0, h * 0.86, w, h * 0.14);
      g.fillStyle = "#FBFBF7"; g.font = "bold " + h * 0.56 + FONT; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText("KANTOR LAB BISNIS", w / 2, h * 0.46);
    },
    // The sign of Kopi Senja, the client in Agensi Pemasaran: drawn as that game draws it in its own lobby.
    kopi: function (g, w, h) {
      g.fillStyle = "#5C3519"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#F2C14E"; g.beginPath(); g.arc(h * 0.5, h * 0.62, h * 0.26, Math.PI, 0); g.fill();
      g.fillRect(h * 0.16, h * 0.64, h * 0.68, h * 0.06);
      g.fillStyle = "#FBF3DE"; g.font = "bold " + h * 0.42 + FONT; g.textBaseline = "middle";
      g.fillText("KOPI SENJA", h * 1.0, h * 0.54, w - h * 1.12);
    },
    // A screen: a coloured bar with a word on it, and lines of text below.
    layar: function (g, w, h, o) {
      g.fillStyle = "#17202B"; g.fillRect(0, 0, w, h);
      g.fillStyle = o.colour; g.fillRect(0, 0, w, h * 0.3);
      g.fillStyle = "#fff"; g.font = "bold " + h * 0.19 + FONT; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(o.title, w / 2, h * 0.16, w * 0.9);
      g.fillStyle = "#8FA3B5";
      [0.44, 0.58, 0.72, 0.86].forEach(function (y, k) { g.fillRect(w * 0.1, h * y, w * (0.8 - k * 0.14), h * 0.055); });
    },
    // A chart: a title and bars.
    grafik: function (g, w, h, o) {
      g.fillStyle = "#FBFBF7"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#17202B"; g.font = "bold " + h * 0.16 + FONT; g.textBaseline = "middle"; g.fillText(o.title, w * 0.06, h * 0.14);
      g.fillRect(w * 0.06, h * 0.9, w * 0.88, h * 0.02);
      g.fillStyle = o.colour;
      o.bars.forEach(function (b, k) { g.fillRect(w * (0.1 + k * 0.21), h * (0.9 - b * 0.62), w * 0.15, h * b * 0.62); });
    },
    // A plain backdrop, as in a photo studio.
    polos: function (g, w, h, o) {
      g.fillStyle = o.colour; g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(23,32,43,.08)"; g.fillRect(0, h * 0.82, w, h * 0.18);
    },
    // A sheet of paper with a heading: a calendar, a wireframe, sticky notes, a route on a map, a Business Model Canvas.
    kertas: function (g, w, h, o) {
      g.fillStyle = "#FBFBF7"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#17202B"; g.fillRect(0, 0, w, h * 0.2);
      g.fillStyle = "#F2C14E"; g.font = "bold " + h * 0.13 + FONT; g.textBaseline = "middle"; g.fillText(o.title, w * 0.04, h * 0.105, w * 0.92);
      var x0 = w * 0.05, y0 = h * 0.27, bw = w * 0.9, bh = h * 0.66, i, j;
      g.strokeStyle = "#8E9685"; g.lineWidth = Math.max(2, h * 0.012);
      if (o.kind === "kalender") {
        for (i = 0; i < 7; i++) for (j = 0; j < 4; j++) {
          g.fillStyle = (i * 3 + j * 5) % 7 === 0 ? "#2547C8" : (i + j * 2) % 5 === 0 ? "#F2C14E" : "#E6E9DC";
          g.fillRect(x0 + i * bw / 7 + 2, y0 + j * bh / 4 + 2, bw / 7 - 4, bh / 4 - 4);
        }
      } else if (o.kind === "wireframe" || o.kind === "wireframe2") {
        g.strokeRect(x0, y0, bw, bh * 0.16);
        if (o.kind === "wireframe") {
          g.strokeRect(x0, y0 + bh * 0.24, bw, bh * 0.36);
          for (i = 0; i < 3; i++) g.strokeRect(x0 + i * bw * 0.35, y0 + bh * 0.68, bw * 0.3, bh * 0.32);
        } else {
          g.strokeRect(x0, y0 + bh * 0.24, bw * 0.45, bh * 0.76);
          g.fillStyle = "#CDD1C2";
          for (i = 0; i < 4; i++) g.fillRect(x0 + bw * 0.52, y0 + bh * (0.28 + i * 0.13), bw * (0.46 - i * 0.07), bh * 0.06);
          g.fillStyle = "#0F6070"; g.fillRect(x0 + bw * 0.52, y0 + bh * 0.84, bw * 0.3, bh * 0.16);
        }
      } else if (o.kind === "tempel") {
        ["#F2C14E", "#F4A6A0", "#9FD3B6", "#A9C3F0", "#F2C14E", "#9FD3B6", "#F4A6A0", "#A9C3F0"].forEach(function (c, k) {
          g.fillStyle = c; g.fillRect(x0 + (k % 4) * bw / 4 + 4, y0 + Math.floor(k / 4) * bh / 2 + 4, bw / 4 - 10, bh / 2 - 10);
        });
      } else if (o.kind === "peta") {
        g.fillStyle = "#E6E9DC"; g.fillRect(x0, y0, bw, bh);
        g.strokeStyle = "#A32A1B"; g.lineWidth = h * 0.03; g.setLineDash([h * 0.06, h * 0.04]);
        g.beginPath(); g.moveTo(x0 + bw * 0.12, y0 + bh * 0.8); g.lineTo(x0 + bw * 0.4, y0 + bh * 0.45); g.lineTo(x0 + bw * 0.62, y0 + bh * 0.6); g.lineTo(x0 + bw * 0.88, y0 + bh * 0.2); g.stroke();
        g.setLineDash([]);
        g.fillStyle = "#A32A1B";
        [[0.12, 0.8], [0.88, 0.2]].forEach(function (d) { g.beginPath(); g.arc(x0 + bw * d[0], y0 + bh * d[1], h * 0.045, 0, Math.PI * 2); g.fill(); });
      } else if (o.kind === "bmc") {
        // The nine boxes of the canvas: five columns on top (the outer and middle ones full height), two boxes below.
        var top = bh * 0.68, col = bw / 5;
        [0, 2, 4].forEach(function (k) { g.strokeRect(x0 + k * col, y0, col, top); });
        [1, 3].forEach(function (k) { g.strokeRect(x0 + k * col, y0, col, top / 2); g.strokeRect(x0 + k * col, y0 + top / 2, col, top / 2); });
        g.strokeRect(x0, y0 + top, bw / 2, bh - top); g.strokeRect(x0 + bw / 2, y0 + top, bw / 2, bh - top);
        ["#F2C14E", "#9FD3B6", "#F4A6A0", "#A9C3F0"].forEach(function (c, k) { g.fillStyle = c; g.fillRect(x0 + (k * 1.2 + 0.25) * col, y0 + top * (0.15 + (k % 2) * 0.4), col * 0.4, top * 0.2); });
      }
    },
    // The kiosk's price board, with the question its lab asks.
    bep: function (g, w, h) {
      g.fillStyle = "#6E2C21"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#F2C14E"; g.font = "bold " + h * 0.6 + FONT; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText("BEP?", w / 2, h * 0.54, w * 0.9);
    },
    // The task board: a heading and a list with boxes to tick.
    tugas: function (g, w, h) {
      g.fillStyle = "#FBFBF7"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#17202B"; g.fillRect(0, 0, w, h * 0.24);
      g.fillStyle = "#F2C14E"; g.font = "bold " + h * 0.15 + FONT; g.textBaseline = "middle";
      g.fillText("TUGAS MINGGU INI", w * 0.05, h * 0.125);
      [0.36, 0.54, 0.72, 0.9].forEach(function (y, k) {
        g.strokeStyle = "#17202B"; g.lineWidth = h * 0.014; g.strokeRect(w * 0.06, h * (y - 0.045), h * 0.09, h * 0.09);
        if (k === 0) { g.strokeStyle = "#1B6B4A"; g.lineWidth = h * 0.03; g.beginPath(); g.moveTo(w * 0.07, h * y); g.lineTo(w * 0.09, h * (y + 0.035)); g.lineTo(w * 0.125, h * (y - 0.05)); g.stroke(); }
        g.fillStyle = "#CDD1C2"; g.fillRect(w * 0.17, h * (y - 0.03), w * (0.7 - k * 0.11), h * 0.06);
      });
    },
    // The sign of the cashier's window.
    kas: function (g, w, h) {
      g.fillStyle = "#8C5709"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#F2C14E"; g.beginPath(); g.arc(h * 0.5, h * 0.5, h * 0.33, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#8C5709"; g.font = "bold " + h * 0.34 + FONT; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText("Rp", h * 0.5, h * 0.53);
      g.fillStyle = "#FBFBF7"; g.font = "bold " + h * 0.46 + FONT; g.textAlign = "left";
      g.fillText("KAS KECIL", h * 0.98, h * 0.54, w - h * 1.12);
    },
    // The progress board: a heading and one bar per lab.
    kemajuan: function (g, w, h) {
      g.fillStyle = "#FBFBF7"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#17202B"; g.fillRect(0, 0, w, h * 0.24);
      g.fillStyle = "#F2C14E"; g.font = "bold " + h * 0.15 + FONT; g.textBaseline = "middle";
      g.fillText("KEMAJUANKU", w * 0.05, h * 0.125);
      [["#7B2D7A", 0.8], ["#1B6B4A", 0.45], ["#B4700E", 0.6], ["#8C3A2B", 0.2]].forEach(function (b, k) {
        var y = 0.36 + k * 0.18;
        g.fillStyle = "#E6E9DC"; g.fillRect(w * 0.06, h * (y - 0.04), w * 0.88, h * 0.08);
        g.fillStyle = b[0]; g.fillRect(w * 0.06, h * (y - 0.04), w * 0.88 * b[1], h * 0.08);
      });
    }
  };
  function picture(kind, w, h, opts) {
    var c = document.createElement("canvas");
    if (w >= h) { c.width = 512; c.height = Math.round(512 * h / w); }
    else { c.height = 384; c.width = Math.round(384 * w / h); }
    PICTURES[kind](c.getContext("2d"), c.width, c.height, opts || {});
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  }
  // A soft round shadow, so that people look as if they stand on the floor.
  function shadow() {
    var m = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.16, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.03;
    return m;
  }
  function twin(scene) {
    var copy = scene.clone(true), from = [], to = [];
    scene.traverse(function (o) { from.push(o); });
    copy.traverse(function (o) { to.push(o); });
    to.forEach(function (o, k) {
      if (!o.isSkinnedMesh) return;
      var s = from[k];
      o.bind(new THREE.Skeleton(s.skeleton.bones.map(function (b) { return to[from.indexOf(b)]; }), s.skeleton.boneInverses), s.bindMatrix);
    });
    return copy;
  }
  function character(name) {
    var gltf = lib[name], inner = twin(gltf.scene), height = 0;
    inner.traverse(function (o) {
      if (o.isMesh) {
        o.frustumCulled = false;
        o.geometry.computeBoundingBox();
        height = Math.max(height, o.geometry.boundingBox.max.y - Math.min(0, o.geometry.boundingBox.min.y));
      }
    });
    var g = new THREE.Group();
    g.add(inner);
    g.scale.setScalar(M.PERSON / (height || 1));
    var mixer = new THREE.AnimationMixer(inner), clips = {};
    gltf.animations.forEach(function (c) { clips[c.name] = mixer.clipAction(c); });
    return { group: g, mixer: mixer, clips: clips, now: null,
      play: function (clip) {
        if (this.now === clip || !clips[clip]) return;
        if (this.now) clips[this.now].fadeOut(0.18);
        clips[clip].reset().fadeIn(0.18).play();
        this.now = clip;
      } };
  }

  /* ---- A scene -------------------------------------------------------------
     Each of the two scenes of map.js is built once and kept:
       { id, group, floor, ground, taps, labels, pins, tags, zones }
     floor is M.floor(id): where one may stand, and the way from here to there.

     A scene is first built as a shell, which needs no file at all: floors,
     walls, doors and names. Its furniture is put in when every model it needs
     has arrived; until then (or for good, when they cannot be loaded) the
     shell is what the student sees and walks in, with nothing in the way. */

  var renderer = null, camera = null, stage = null, built = {}, now = null;
  var avatar = null, avatarShadow = null, marker = null;

  // A lab's name as the menu shows it (the menu writes "&amp;" for "&").
  function plain(html) {
    var t = document.createElement("textarea");
    t.innerHTML = html;
    return t.value;
  }
  function labOf(room) {
    var labs = (opts && opts.labs) || [];
    for (var i = 0; i < labs.length; i++) if (labs[i].path === room.lab) return labs[i];
    return null;
  }
  function nameOf(room) {
    var lab = labOf(room);
    return lab ? plain(lab.nm) : room.name || room.id;
  }
  // The colour of a room's door: its lab's colour in the menu.
  function colourOf(room) {
    var lab = labOf(room);
    if (lab && /^#[0-9A-Fa-f]{6}$/.test(lab.c)) return parseInt(lab.c.slice(1), 16);
    return room.colour === undefined ? 0x4A5563 : room.colour;
  }
  function tapBox(st, w, h, d, x, z, data) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }));
    m.position.set(x, h / 2, z);
    m.userData = data;
    st.group.add(m);
    st.taps.push(m);
  }
  // A small blue marker that floats over something to tap, and its label.
  function pin(st, x, y, z, text, zone) {
    var p = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 4), new THREE.MeshLambertMaterial({ color: 0x2547C8 }));
    p.rotation.x = Math.PI;
    p.position.set(x, y, z);
    p.userData.base = y;
    st.group.add(p);
    st.pins.push(p);
    st.labels.push({ text: text, cls: " st", at: new THREE.Vector3(x, y + 0.22, z), zone: zone });
  }

  function build(id) {
    var sc = M.SCENES[id], f = M.floor(id, []);
    var st = { id: id, group: new THREE.Group(), floor: f, taps: [], labels: [], pins: [], zones: {}, tags: el("div", "kt-tags") };
    zoneKeys(id).forEach(function (key) { st.zones[key] = { state: "shell", group: null, people: [] }; });

    // The ground, the floors of the hall and the rooms, and the scene's flat shapes: one mesh.
    var rects = [[f.west - 40, f.north - 40, f.east + 40, f.south + 40, sc.ground]], zones = M.zones(id), solid = [];
    zones.forEach(function (z) { rects.push(z.rect.concat([z.floor])); });
    (sc.flats || []).forEach(function (r) { rects.push(r); });
    // Walls, as map.js works them out from the rooms.
    var W = M.WALL, t = W.thick / 2;
    M.walls(id).forEach(function (w) {
      solid.push([w.x0 - t, w.x1 + t, 0, w.high ? W.high : W.low, w.z0 - t, w.z1 + t, w.high ? 0xEFEBE0 : 0xDCD6C7]);
    });
    // Doors: a threshold and two posts in the colour of the room's lab.
    M.openings(id).forEach(function (o) {
      var r = M.room(o.room), c = colourOf(r);
      rects.push(o.alongX ? [o.x - o.half, o.z - 0.13, o.x + o.half, o.z + 0.13, c] : [o.x - 0.13, o.z - o.half, o.x + 0.13, o.z + o.half, c]);
      if (r.walls === false) return;
      [-1, 1].forEach(function (end) {
        var px = o.alongX ? o.x + end * (o.half + 0.02) : o.x, pz = o.alongX ? o.z : o.z + end * (o.half + 0.02);
        solid.push([px - 0.09, px + 0.09, 0, 0.82, pz - 0.09, pz + 0.09, c]);
      });
    });
    // The front door, in the open south side: a mat and two posts.
    if (id === "gedung") sc.exits.filter(function (e) { return e.to === "jalan"; }).forEach(function (e) {
      rects.push([e.at[0] - 1, e.at[1] - 0.75, e.at[0] + 1, e.at[1] - 0.08, 0x59616E]);
      [-1, 1].forEach(function (end) { solid.push([e.at[0] + end * 1.08 - 0.09, e.at[0] + end * 1.08 + 0.09, 0, 1.25, e.at[1] - 0.17, e.at[1] + 0.01, 0x17202B]); });
    });
    if (solid.length) st.group.add(boxes(solid));
    st.group.add(flats(rects, function (k) { return k === 0 ? -0.03 : k <= zones.length ? 0 : 0.004 + (k - zones.length) * 0.002; }));
    // What a tap on the floor hits.
    st.ground = new THREE.Mesh(new THREE.PlaneGeometry(f.east - f.west + 16, f.south - f.north + 16), new THREE.MeshBasicMaterial({ visible: false }));
    st.ground.rotation.x = -Math.PI / 2;
    st.ground.position.set((f.west + f.east) / 2, 0, (f.north + f.south) / 2);
    st.group.add(st.ground);

    M.signs(id).forEach(function (g) {
      var m = picture(g[0], g[4], g[5], g[7]);
      m.position.set(g[1], g[2], g[3]);
      m.rotation.y = g[6] * Math.PI / 180;
      st.group.add(m);
    });

    // The doors to the other scene.
    sc.exits.forEach(function (e) {
      tapBox(st, 1.5, e.height + 0.5, 0.9, e.at[0], e.at[1], { exit: e });
      pin(st, e.at[0], e.height + 0.35, e.at[1], e.label, M.zoneOf(id, e.stand[0], e.stand[1]));
    });
    // The things to tap in the rooms.
    M.stations(id).forEach(function (t) {
      tapBox(st, t.tap[0], t.height + 0.3, t.tap[1], t.at[0], t.at[1], { station: t });
      pin(st, t.at[0], t.pin, t.at[1], t.label, t.room);
    });
    // The people: a place to tap and a name over the head. What they need to be seen is another matter (there()).
    M.folk(id).forEach(function (f) {
      tapBox(st, 0.7, f.y + 0.95, 0.7, f.x, f.z, { person: f });
      st.labels.push({ text: person(f.who).nama, cls: " kt-orang", who: f.who, folk: f, zone: f.room, at: new THREE.Vector3(f.x, f.y + (f.seat ? 0.82 : 0.98), f.z) });
    });
    // The rooms' names.
    sc.rooms.forEach(function (r) {
      var mid = M.middle(r.rect), outerNorth = r.walls !== false && M.zoneOf(id, mid[0], r.rect[1] - 0.5) === null;
      var at = r.tag || (outerNorth ? [mid[0], 1.42, r.rect[1]] : [mid[0], 0, r.rect[3] + 0.15]);
      st.labels.push({ text: nameOf(r), cls: " room", room: r.id, at: new THREE.Vector3(at[0], at[1], at[2]) });
    });
    st.labels.forEach(function (l) {
      l.el = el("div", "kt-tag" + l.cls, l.text);
      l.el.style.display = "none";
      st.tags.appendChild(l.el);
    });
    return st;
  }

  /* ---- Rooms that wake and rest (KANTOR.md, section 8.3) ---------------------
     A scene's furniture is kept per zone: what stands outside ("luar"), the
     hall, and each room. A zone is
       "shell"    floor and walls only: its models have not been asked for
       "waking"   its models are on their way
       "awake"    furnished and drawn
       "resting"  furnished but not drawn: the avatar is far away
       "failed"   a model could not be fetched; it is tried again the next time
                  the scene is entered
     map.js says which rooms should be awake for where the avatar stands. Only
     the furniture of zones that have it is in the avatar's way, so a shell is
     a room one can walk straight through. */
  function zoneKeys(id) {
    var sc = M.SCENES[id];
    // "nanti": what a scene brings in a moment after the rest (the cars on the street).
    return ["luar", sc.hall.id].concat(sc.rooms.map(function (r) { return r.id; }), sc.later || sc.traffic ? ["nanti"] : []);
  }
  function zoneOfKey(key) { return key === "luar" ? null : key; }
  function has(st, zoneId) {
    var zn = st.zones[zoneId === null ? "luar" : zoneId];
    return !!zn && (zn.state === "awake" || zn.state === "resting");
  }
  function peopleOf(st) {
    var out = [];
    Object.keys(st.zones).forEach(function (key) { var zn = st.zones[key]; if (zn.state === "awake" && zn.group.visible) out = out.concat(zn.people); });
    Object.keys(folk).forEach(function (who) { var c = folk[who]; if (c.group.visible && c.group.parent === st.group) out.push(c); });
    return out;
  }

  /* ---- The people of the lab rooms (KANTOR.md, section 16) ------------------------
     Every lab room has somebody of its own, on a chair that is already there
     (map.js, folk). The nearest few are drawn. Their files are fetched last of
     all, one at a time, and the building is complete without them. */
  function colleagues(st) {
    if (st.id === "jalan" || !avatar) return;
    var p = avatar.group.position;
    var near = M.folk(st.id).filter(function (f) { return f.seat && st.zones[f.room].state === "awake" && st.zones[f.room].group.visible; }).sort(function (a, b) {
      return (a.x - p.x) * (a.x - p.x) + (a.z - p.z) * (a.z - p.z) - (b.x - p.x) * (b.x - p.x) - (b.z - p.z) * (b.z - p.z);
    }).slice(0, M.SHOWN);
    Object.keys(folk).forEach(function (who) { folk[who].group.visible = near.some(function (f) { return f.who === who; }); });
    var waking = Object.keys(st.zones).some(function (key) { return st.zones[key].state === "waking"; });
    near.forEach(function (f) {
      if (folk[f.who]) return;
      var look = f.model === avatarName ? M.TWINS[f.model] || f.model : f.model;
      if (!lib[look]) {
        if (folkBusy || folkGaveUp[look] || aheadBusy || waking) return;
        folkBusy = true;
        model(look).then(function () { folkBusy = false; if (now) colleagues(now); }, function () { folkBusy = false; folkGaveUp[look] = true; });      // nobody there this time; the room is whole without them
        return;
      }
      var c = folk[f.who] = character(look);
      c.group.position.set(f.x, f.y, f.z);
      c.group.rotation.y = f.turn * Math.PI / 180;
      c.play(f.clip);
      st.group.add(c.group);
    });
  }

  // Put one zone's furniture in: its models have all arrived.
  function furnishZone(st, key) {
    var zoneId = zoneOfKey(key), zn = st.zones[key], g = new THREE.Group(), still = new THREE.Group(), solid = [];
    M.everything(st.id).forEach(function (p) { if (p.zone === zoneId) still.add(piece(p)); });
    g.add(joined(still));
    // Standing boards: a dark frame on two legs, with a picture on its south face.
    M.boards(st.id).forEach(function (b) {
      if (b.room !== zoneId) return;
      solid.push([b.x - b.w / 2 - 0.04, b.x + b.w / 2 + 0.04, b.base - 0.04, b.base + b.h + 0.04, b.z - 0.04, b.z + 0.02, 0x2B3440]);
      [-1, 1].forEach(function (end) { solid.push([b.x + end * b.w * 0.38 - 0.03, b.x + end * b.w * 0.38 + 0.03, 0, b.base, b.z - 0.03, b.z + 0.01, 0x2B3440]); });
      var m = picture(b.picture, b.w, b.h, b.opts);
      m.position.set(b.x, b.base + b.h / 2, b.z + 0.026);
      g.add(m);
    });
    // The few things made of plain boxes: the wing's door, a camera on a tripod, a copier.
    M.shapes(st.id).forEach(function (b) { if (b[7] === zoneId) solid.push(b); });
    if (solid.length) g.add(boxes(solid));
    // People. 0 degrees faces south, toward the camera.
    zn.people = [];
    M.persons(st.id).forEach(function (p) {
      if (p.zone !== zoneId) return;
      var c = character(p.model);
      c.group.position.set(p.x, p.y, p.z);
      c.group.rotation.y = p.turn * Math.PI / 180;
      c.play(p.clip);
      c.fidget = p.clip !== "sit";
      c.who = p.who;
      g.add(c.group);
      zn.people.push(c);
      if (c.fidget) {
        var sh = shadow();
        sh.position.x = p.x; sh.position.z = p.z;
        g.add(sh);
      }
    });
    // A car that drives past now and then.
    var tr = M.SCENES[st.id].traffic;
    if (key === "nanti" && tr) {
      st.traffic = { car: piece(M.placed([tr.model, tr.from, tr.z, tr.turn, 0, tr.size], [0, 0], "nanti")), x: tr.from, wait: 2 };
      g.add(st.traffic.car);
    }
    zn.group = g;
    zn.state = "awake";
    st.group.add(g);
    if (key === "hitung-kios" && storyReady) growKiosk();
    // The way now goes round this furniture too.
    st.floor = M.floor(st.id, M.blocks(st.id, function (z) { return has(st, z); }));
    // Furniture may have landed where the avatar stands: it steps aside.
    if (now === st && avatar) {
      var p = avatar.group.position;
      if (!st.floor.free(p.x, p.z)) {
        var k = st.floor.nearest(p.x, p.z);
        if (k >= 0) put(st.floor.x(k % st.floor.cols), st.floor.z(Math.floor(k / st.floor.cols)));
      }
    }
  }
  /* For the avatar at (x, z): ask for the models of rooms that should wake,
     show the rooms that are awake, hide the ones that rest. With the whole
     scene in view only the hall and the avatar's own room keep their
     furniture; every other room is drawn as a shell. */
  function rouse(st, x, z) {
    var want = M.wanted(st.id, x, z, wanted), hall = M.SCENES[st.id].hall.id;
    zoneKeys(st.id).forEach(function (key) {
      var zn = st.zones[key], w = key === "luar" || key === "nanti" ? "wake" : want[key];
      if (w === "wake" && zn.state === "shell") {
        var needs = M.zoneModels(st.id, zoneOfKey(key));
        if (needs.every(function (m) { return lib[m]; })) furnishZone(st, key);
        else {
          zn.state = "waking";
          models(needs).then(function () {
            if (built[st.id] === st && zn.state === "waking") furnishZone(st, key);
          }, function () { if (zn.state === "waking") zn.state = "failed"; if (key === zone) sound("salah"); });
        }
      } else if (w === "wake" && zn.state === "resting") zn.state = "awake";
      else if (w === "rest" && zn.state === "awake") zn.state = "resting";
      if (zn.group) zn.group.visible = zn.state === "awake" && (!whole || key === "luar" || key === "nanti" || key === hall || key === zone);
    });
    ahead(st);
    colleagues(st);
  }
  /* The student's own rooms first (KANTOR.md, section 8.3): once reception is
     furnished and nothing else is being fetched, the models of the rooms of
     the student's class are asked for quietly, one room at a time. Nothing is
     drawn for it; the room is simply ready when the student walks up to it.
     Without a class in the guest book, nothing is fetched ahead. */
  var aheadBusy = false, aheadDone = {};
  function ahead(st) {
    if (st.id !== "gedung" || aheadBusy || !st.zones.resepsionis || st.zones.resepsionis.state !== "awake") return;
    if (Object.keys(st.zones).some(function (key) { return st.zones[key].state === "waking"; })) return;
    var g = guest();
    if (!g || !g.kelas) return;
    var next = M.SCENES.gedung.rooms.filter(function (r) {
      var lab = labOf(r);
      return lab && plain(lab.kelas || "") === g.kelas && st.zones[r.id].state === "shell" && !aheadDone[r.id];
    })[0];
    if (!next) return;
    aheadBusy = true;
    aheadDone[next.id] = true;
    models(M.zoneModels("gedung", next.id)).then(function () { aheadBusy = false; }, function () { aheadBusy = false; });
  }
  /* A room whose models could not be fetched (the connection dropped) stays a
     shell, and everything else goes on. When that is the room the avatar is
     in, or the walkway, a button offers to try again. */
  function failedHere() {
    if (!now) return false;
    var hall = M.SCENES[now.id].hall.id;
    return ["luar", hall, zone].some(function (key) { return now.zones[key] && now.zones[key].state === "failed"; });
  }
  function showRetry() {
    var want = failedHere() ? "" : "none";
    if (retryBtn && retryBtn.style.display !== want) retryBtn.style.display = want;
  }
  function retry() {
    if (!now || !avatar) return;
    Object.keys(now.zones).forEach(function (key) { if (now.zones[key].state === "failed") now.zones[key].state = "shell"; });
    rouse(now, avatar.group.position.x, avatar.group.position.z);
    showRetry();
  }
  // Before going through a door: ask for what will be awake on the other side, while the avatar is still walking.
  function prefetch(id) {
    var exits = M.SCENES[id].exits, at = (exits.filter(function (e) { return now && e.to === now.id; })[0] || exits[0]).stand, want = M.wanted(id, at[0], at[1], wanted);
    zoneKeys(id).forEach(function (key) {
      if (key === "luar" || want[key] === "wake") models(M.zoneModels(id, zoneOfKey(key))).catch(function () { /* that room stays a shell */ });
    });
  }

  // Show a scene, with the avatar at (x, z).
  function enter(id, x, z) {
    popup(null);
    if (now) { stage.remove(now.group); view.removeChild(now.tags); }
    now = built[id] || (built[id] = build(id));
    badges();
    stage.add(now.group);
    view.insertBefore(now.tags, renderer.domElement.nextSibling);
    stage.background = new THREE.Color(M.SCENES[id].sky);
    put(x, z);
    zone = M.zoneOf(id, x, z);
    // A room whose models could not be fetched last time is tried again.
    Object.keys(now.zones).forEach(function (key) { if (now.zones[key].state === "failed") now.zones[key].state = "shell"; });
    rouse(now, x, z);
    rouseIn = 0.25;
    focus.set(x, 0.4, z);
    dist = 0;
  }

  /* ---- Walking ------------------------------------------------------------- */

  var path = [], after = null, stuck = 0, zone = null, busy = false;

  /* Through a door to the other scene: the picture goes dark for a moment,
     and the avatar stands just inside the other door, its back to it. */
  function go(exit) {
    if (busy) return;
    busy = true;
    sound("pintu");
    cover.style.opacity = "1";
    var mine = root;
    setTimeout(function () {
      busy = false;
      if (root !== mine || !renderer) return;
      var back = M.SCENES[exit.to].exits.filter(function (e) { return e.to === now.id; })[0];
      enter(exit.to, back.stand[0], back.stand[1]);
      avatar.group.rotation.y = Math.atan2(back.stand[0] - back.at[0], back.stand[1] - back.at[1]);
      cover.style.opacity = "0";
      // On the way to a lab (Ke sana): walk on. Otherwise: whatever arriving here brings.
      if (wanted) goTo(wanted); else entered(zone);
    }, 280);
  }

  function walkTo(x, z, then) {
    var p = avatar.group.position;
    path = now.floor.route(p.x, p.z, x, z);
    after = then || null;
    stuck = 0;
    if (!path.length) { arrive(); return; }
    var end = path[path.length - 1];
    marker.position.x = end[0]; marker.position.z = end[1];
    marker.visible = !then;
    avatar.play("walk");
  }
  function arrive() {
    var then = after;
    path = []; after = null; marker.visible = false;
    avatar.play("idle");
    if (then) then();
  }
  // Put the avatar somewhere at once, without walking.
  function put(x, z) {
    path = []; after = null; marker.visible = false;
    avatar.play("idle");
    avatar.group.position.set(x, 0, z);
  }
  function face(x, z) {
    var p = avatar.group.position;
    avatar.group.rotation.y = Math.atan2(x - p.x, z - p.z);
  }

  /* ---- The lab card ---------------------------------------------------------
     Walking into a lab's room, or tapping the room's thing to tap, shows the
     lab's card: what the menu says about it (mata kuliah and class, name,
     description, details), and the button Buka lab. Every word of it comes
     from DAFTAR LAB in the menu page, so the menu and the office cannot
     disagree. */
  function labCard(room, back) {
    // The wing's words are in map.js for as long as Agensi Pemasaran is not in the menu.
    var lab = labOf(room) || room.card;
    if (!lab) return null;
    // Somebody of the office asks for it, as long as the story still needs it.
    var job = C.kerjaDari(room.lab), asks = job && storyReady && !C.beres(job, forStory) ? person(job.siapa) : null, p = best(room.lab);
    return { room: room.id, quote: asks ? asks.nama + ": \u201c" + job.minta.join(" ") + "\u201d" : "", kicker: plain(lab.mk + (lab.kelas && lab.kelas !== lab.mk ? " \u00b7 " + lab.kelas : "")), title: plain(lab.nm), text: asks ? "" : plain(lab.desc),
             small: lab.soon ? "Segera" : lab.meta ? plain(lab.meta) : "",
             note: room.wing && !lab.soon ? "Dibuka di halaman sendiri. Tombol Kantor di atas membawamu kembali ke sini." : "",
             progress: p ? (p.lain ? "Kemajuanmu di perangkat lain: " : "Kemajuanmu di perangkat ini: ") + p.line : "",
             back: back || "",          // back from the lab: what the visit changed, or why nothing did
             action: lab.soon ? null : { label: "Buka lab", run: function () { openLab(room, lab); } } };
  }
  /* ---- A lab, opened ---------------------------------------------------------
     The lab's own page, unchanged, in a frame that covers the office, under a
     strip of 44 px with the way back. The frame is on the same site, so the
     lab reads and saves its progress on the device exactly as it does when it
     is opened from the menu. While a lab is open the office draws nothing.
     The phone's Back button closes the lab, like the button on the strip. */
  var labEl = null, paused = false;

  function openLab(room, lab) {
    if (labEl || !root) return;
    if (room.wing) { leaveFor(room); return; }
    labEl = el("div", "kt-lab");
    var bar = el("div", "kt-labbar"), back = button("\u2190 Kantor", function () { closeLab(); });
    bar.appendChild(back);
    bar.appendChild(el("b", "", plain(lab.nm)));
    /* The way out, should a lab not work well inside the frame on some phone:
       the lab as the ordinary page it is. A note is left, so that Back brings
       the student to this room again. */
    var own = el("a", "", "Buka di halaman sendiri");
    own.href = lab.path;
    own.onclick = function () {
      try { sessionStorage.setItem(M.BACK.key, JSON.stringify({ room: room.id, at: Date.now() })); } catch (e) { /* private mode: Back then starts on the street */ }
    };
    bar.appendChild(own);
    var frame = document.createElement("iframe");
    frame.title = plain(lab.nm);
    frame.src = lab.path;
    labEl.appendChild(bar);
    labEl.appendChild(frame);
    root.appendChild(labEl);
    paused = true;
    var before = progressOf(room.lab);
    labEl.before = before;
    labEl.doneBefore = before ? before.done : 0;
    labEl.lab = room.lab;
    sound("buka");
    tune();
    // One step of history for the lab, so that Back leads to the office and not away from the page.
    try { history.pushState({ kantorLab: lab.path }, ""); } catch (e) { /* no history: the strip still works */ }
    back.focus();
  }
  // byHistory: the student went Back, so the step of history is already gone.
  function closeLab(byHistory) {
    if (!labEl) return;
    var after = progressOf(labEl.lab), wentUp = !!after && after.done > labEl.doneBefore;
    var back = M.returned(labEl.lab, labEl.before, after);
    labEl.parentNode.removeChild(labEl);
    labEl = null;
    paused = false;
    prev = performance.now();
    tune();
    // Back in the office: the closing sound, or the "done" sound when the lab saved more progress than before.
    sound(wentUp ? "selesai" : "tutup");
    if (!byHistory) {
      try { if (history.state && history.state.kantorLab) history.back(); } catch (e) { /* nothing to undo */ }
    }
    // The lab may have saved new progress: its card is made again.
    var room = sheetFor && M.room(sheetFor);
    if (room && room.lab) popup(labCard(room, back), true);
    var go = sheet && sheet.querySelector(".kt-go:not(.kt-alt)");
    if (go) go.focus();
    // What was done in the lab moves the story on, and somebody may have signed in there.
    sync();
    if (storyReady) { keepStory(); playStory(); promote(); }
  }
  function wentBack() { closeLab(true); }
  /* ---- Leaving for the wing, and coming back ---------------------------------
     Agensi Pemasaran is a full-screen game with an office of its own, so it is
     not put in a frame: it opens as its own page, and the phone's Back button
     leads back here. When the browser has kept this page as it was, nothing
     needs doing. When it loads the page anew, a note left behind for this tab
     says where the student was, and the office starts there: in the wing's
     hall, at the door, with the card showing. The note is used once. */
  function leaveFor(room) {
    if (busy || !avatar) return;
    popup(null);
    wanted = null;
    if (whole) setWhole(false);
    var t = now.id === room.scene ? M.stations(now.id).filter(function (x) { return x.room === room.id && x.lab; })[0] : null;
    /* Through the wing's door as through the front door: the avatar walks up
       to it, reaches for it, the picture goes dark, and only then does the
       page change. Agensi Pemasaran comes in from the same dark. */
    function through() {
      busy = true;
      if (t) { face(t.at[0], t.at[1]); avatar.play("interact-right"); }
      sound("pintu");
      cover.style.opacity = "1";
      try { sessionStorage.setItem(M.BACK.key, JSON.stringify({ room: room.id, at: Date.now() })); } catch (e) { /* private mode: Back then starts on the street */ }
      var mine = root;
      setTimeout(function () { if (root === mine) location.href = room.lab; }, 320);
    }
    if (t) walkTo(t.stand[0], t.stand[1], through); else through();
  }
  // Is there a fresh note that says where to come back to? (It is read here, not used up.)
  function noteWaiting() {
    try {
      var note = JSON.parse(sessionStorage.getItem(M.BACK.key));
      return !!note && Date.now() - note.at < M.BACK.hours * 3600000;
    } catch (e) { return false; }
  }
  // The picture is dark at once (no fading), or comes in from dark.
  function dark(on) {
    if (!cover) return;
    if (on) {
      cover.style.transition = "none";
      cover.style.opacity = "1";
      view.className = "kt-view kt-dark";
    } else {
      void cover.offsetWidth;                // let the browser take in the dark first, or there is nothing to fade from
      cover.style.transition = "";
      cover.style.opacity = "0";
      view.className = "kt-view";
    }
  }
  function comeBack() {
    var note = null;
    try {
      var raw = sessionStorage.getItem(M.BACK.key);
      sessionStorage.removeItem(M.BACK.key);        // used once, whatever it says
      note = JSON.parse(raw);
    } catch (e) { note = null; }
    if (!note || !(Date.now() - note.at < M.BACK.hours * 3600000)) return false;
    return startIn(M.room(note.room));
  }
  // Begin in a room, at its thing to tap, with its card showing. false when that cannot be done.
  function startIn(room) {
    var t = room && M.stations(room.scene).filter(function (x) { return x.room === room.id; })[0];
    if (!t) return false;
    enter(room.scene, t.stand[0], t.stand[1]);
    face(t.at[0], t.at[1]);
    entered(zone);
    return true;
  }
  // The browser shows this page again after Back, just as it was left.
  function shownAgain(e) {
    if (!e.persisted || !root) return;
    var lost = false;
    try { lost = !!renderer && renderer.getContext().isContextLost(); } catch (x) { lost = true; }
    if (lost) { location.reload(); return; }       // the picture did not survive: start anew, and the note says where
    try { sessionStorage.removeItem(M.BACK.key); } catch (x) { /* nothing to take away */ }
    prev = performance.now();
    sync();
    if (storyReady) { keepStory(); playStory(); }
    // It was left dark, on the way out of the door: it comes in again.
    busy = false;
    if (avatar) avatar.play("idle");
    dark(false);
  }

  // The avatar has come into another room, or out into the hall.
  function entered(id) {
    var room = M.room(id), card = room && room.lab ? labCard(room) : null;
    if (talking) return;
    if (card) popup(card);
    else if (sheetFor) popup(null);          // the card of the room just left
    // Reception brings out the guest book for someone who has not signed, once a visit.
    if (id === "resepsionis" && storyReady && !sheet && !(online ? account() : guest())) {
      var asked = null;
      try { asked = sessionStorage.getItem(M.GUEST.later); } catch (e) { asked = "1"; }
      if (!asked) guestBook();
    }
  }

  /* A thing to tap was reached. A lab room's opens the lab's card; reception's
     three open the guest book, the task board and the progress board. */
  function use(t) {
    avatar.play("interact-right");
    setTimeout(function () { if (avatar && !path.length) avatar.play("idle"); }, 900);
    if (t.id === "buku-tamu") { guestBook(); return; }
    if (t.id === "papan-tugas") { taskBoard(); return; }
    if (t.id === "papan-kemajuan") { progressBoard(false); return; }
    if (t.lab && sheet && sheetFor === t.room) return;         // the room's card is already showing, from walking in
    var card = t.lab ? labCard(M.room(t.room)) : null;
    popup(card || { kicker: nameOf(M.room(t.room)), title: t.label, text: "Bagian ini segera dibuka." });
  }

  var ray = null, point = null;
  function tap(e) {
    if (!avatar || !now || busy || talking) return;
    var rect = renderer.domElement.getBoundingClientRect();
    point.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    point.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    ray.setFromCamera(point, camera);
    var hits = ray.intersectObjects(now.taps.filter(function (o) { return !o.userData.person || there(o.userData.person); }).concat([now.ground]));
    var hit = hits.filter(function (h) { return h.object.userData.person; })[0] || hits[0];
    if (!hit) return;
    var somebody = hit.object.userData && hit.object.userData.person;
    var exit = hit.object.userData && hit.object.userData.exit, station = hit.object.userData && hit.object.userData.station;
    if (whole) setWhole(false);
    popup(null);
    wanted = null;
    if (somebody) meet(somebody);
    else if (station) {
      walkTo(station.stand[0], station.stand[1], function () { face(station.at[0], station.at[1]); use(station); });
    } else if (exit) {
      // The other scene's models are asked for now, while the avatar is still walking to the door.
      prefetch(exit.to);
      walkTo(exit.stand[0], exit.stand[1], function () { face(exit.at[0], exit.at[1]); go(exit); });
    } else {
      walkTo(hit.point.x, hit.point.z, null);
    }
  }

  /* ---- The camera: follow the avatar, or show the whole scene ------------- */

  var focus = null, dist = 0, DIR = null, lastW = 0, lastH = 0, inset = 0;

  function resize() {
    var w = view.clientWidth, h = view.clientHeight;
    if (!w || !h || (w === lastW && h === lastH)) return;
    lastW = w; lastH = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  function aim(dt) {
    var vfov = camera.fov * Math.PI / 180, f = now.floor;
    // How far back the camera must be to show a ball of this radius.
    function back(radius) {
      var half = Math.min(vfov / 2, Math.atan(Math.tan(vfov / 2) * camera.aspect));
      return radius / Math.sin(half);
    }
    var w = f.east - f.west, d = f.south - f.north;
    var wantDist = whole ? back(Math.sqrt(w * w + d * d) / 2 * 0.97) : back(M.SCENES[now.id].look);
    var want = whole ? new THREE.Vector3((f.west + f.east) / 2, 0.3, (f.north + f.south) / 2 + 0.3)
                     : new THREE.Vector3(avatar.group.position.x, 0.4, avatar.group.position.z);
    var k = dist ? Math.min(1, dt * 4) : 1;        // at once when a scene has just been entered
    focus.lerp(want, k);
    dist += (wantDist - dist) * k;
    camera.position.copy(focus).addScaledVector(DIR, dist);
    camera.lookAt(focus);
    // When a pop-up covers the lower part of the picture, the view is shifted
    // so that the avatar stays visible above it.
    var insetWant = sheet && !sheetUp && lastH ? Math.min(0.5, sheet.offsetHeight / lastH) / 2 : 0;
    inset += (insetWant - inset) * Math.min(1, dt * 4);
    if (lastW) {
      if (inset > 0.004) camera.setViewOffset(lastW, lastH, 0, lastH * inset, lastW, lastH);
      else if (camera.view) camera.clearViewOffset();
    }
    camera.updateMatrixWorld();
  }
  // The labels: the names of the other rooms, and what can be tapped where the
  // avatar is. With the whole scene in view: every room's name.
  function place() {
    var w = view.clientWidth, h = view.clientHeight, v = new THREE.Vector3(), names = [], sideW = sideBox ? sideBox.offsetWidth + 34 : 0, sideH = sideBox ? sideBox.offsetHeight + 22 : 0;
    // The people's names first; another label that would lie over one moves up.
    now.labels.slice().sort(function (a, b) { return (b.folk ? 1 : 0) - (a.folk ? 1 : 0); }).forEach(function (l) {
      var show = whole ? !!l.room : l.folk ? l.zone === zone && there(l.folk) : (l.room ? l.room !== zone : l.zone === zone);
      if (show) {
        v.copy(l.at).project(camera);
        var x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h;
        show = v.z < 1 && x > -20 && x < w + 20 && y > 16 && y < h && !(y < sideH && x < sideW);      // not on top of the buttons
        // A label just past the edge is pulled back in, not cut off.
        if (show && l.folk) names.push([x, y]);
        else if (show && names.some(function (n) { return Math.abs(n[0] - x) < 84 && Math.abs(n[1] - y) < 25; })) y -= 27;
        if (show) { l.el.style.left = Math.max(48, Math.min(w - 48, x)).toFixed(1) + "px"; l.el.style.top = y.toFixed(1) + "px"; }
      }
      l.el.style.display = show ? "" : "none";
    });
    placeRank(w, h, v);
  }

  // The passing car: across the scene, a wait out of sight, and across again.
  function drive(st, dt) {
    var tr = M.SCENES[st.id].traffic, t = st.traffic, dir = tr.to > tr.from ? 1 : -1;
    if (t.wait > 0) { t.wait -= dt; return; }
    t.x += dir * tr.speed * dt;
    if ((t.x - tr.to) * dir >= 0) { t.x = tr.from; t.wait = tr.pause; }
    t.car.position.x = t.x;
  }
  // Now and then, someone standing still nods or waves a hand.
  var fidgetIn = 3;
  function fidget(dt) {
    fidgetIn -= dt;
    if (fidgetIn > 0) return;
    fidgetIn = 3 + Math.random() * 3;
    var standing = peopleOf(now).filter(function (c) { return c.fidget; });
    if (!standing.length) return;
    var c = standing[Math.floor(Math.random() * standing.length)];
    c.play(Math.random() < 0.5 ? "emote-yes" : "interact-right");
    setTimeout(function () { c.play("idle"); }, 1400);
  }

  /* ---- Every frame --------------------------------------------------------- */

  var running = false, prev = 0, rouseIn = 0;

  function tick(t) {
    if (!running) return;
    requestAnimationFrame(tick);
    var real = Math.max(0, (t - prev) / 1000), dt = Math.min(0.05, real);
    prev = t;
    if (document.hidden || paused) return;
    frame(dt, t, real);
  }
  /* How fast does this phone draw? Judged once in each scene, when it is first
     shown: over two seconds, after a short warm-up. Below 18 frames a second
     the office is too heavy for the phone: it closes, the menu says why, and
     the page does not open the office by itself again. */
  var SLOW = 18, ROUGH = 26, coarse = false, speed = { scene: null, warm: 0, frames: 0, time: 0, judged: {} };
  function judge(real) {
    if (speed.scene !== now.id) { speed.scene = now.id; speed.warm = 0; speed.frames = 0; speed.time = 0; }
    if (speed.judged[now.id] || busy || real >= 1) return;        // a long gap is the page being away, not a slow phone
    speed.warm += real;
    if (speed.warm <= 0.8) return;
    speed.frames++;
    speed.time += real;
    if (speed.time < 2) return;
    // Not quite smooth: draw fewer dots first, and judge again.
    if (speed.frames / speed.time < ROUGH && renderer.getPixelRatio() > 1) {
      coarse = true;
      renderer.setPixelRatio(1);
      speed.warm = 0; speed.frames = 0; speed.time = 0;
      return;
    }
    speed.judged[now.id] = true;
    if (speed.frames / speed.time < SLOW) close("lambat");
  }
  // One frame: dt seconds have passed (at most 0.05, so that nothing jumps), t is the time in milliseconds,
  // real is how long the frame really took.
  function frame(dt, t, real) {
    resize();

    if (path.length) {
      var p = avatar.group.position, to = path[0], dx = to[0] - p.x, dz = to[1] - p.z;
      var d = Math.sqrt(dx * dx + dz * dz), move = M.SPEED * dt, free = now.floor.free;
      if (d <= move || d < 0.001) {
        p.x = to[0]; p.z = to[1];
        path.shift();
        stuck = 0;
      } else {
        var nx = p.x + dx / d * move, nz = p.z + dz / d * move;
        // Slide along furniture and walls instead of walking through them.
        if (free(nx, nz)) { p.x = nx; p.z = nz; stuck = 0; }
        else if (free(nx, p.z) && Math.abs(dx) > 0.02) { p.x = nx; stuck++; }
        else if (free(p.x, nz) && Math.abs(dz) > 0.02) { p.z = nz; stuck++; }
        else stuck += 5;
        avatar.group.rotation.y = Math.atan2(dx, dz);
        if (stuck > 90) { path.shift(); stuck = 0; }     // cannot get closer to this point
      }
      var here = M.zoneOf(now.id, p.x, p.z) || zone;
      if (here !== zone) { zone = here; entered(zone); }
      if (!path.length) arrive();
      if (!running) return;                               // arriving somewhere closed the office
    }

    avatar.mixer.update(dt);
    avatarShadow.position.x = avatar.group.position.x; avatarShadow.position.z = avatar.group.position.z;
    peopleOf(now).forEach(function (c) { c.mixer.update(dt); });
    if (now.traffic) drive(now, dt);
    // A few times a second: which rooms should be awake for where the avatar is now.
    rouseIn -= dt;
    if (rouseIn <= 0) { rouseIn = 0.25; rouse(now, avatar.group.position.x, avatar.group.position.z); }
    fidget(dt);
    now.pins.forEach(function (pn, k) {
      pn.position.y = pn.userData.base + Math.sin(t / 320 + k) * 0.045;
      pn.rotation.y = t / 700;
    });
    aim(dt);
    place();
    renderer.render(stage, camera);
    showRetry();
    judge(real === undefined ? dt : real);
  }

  /* ---- Start and stop ------------------------------------------------------ */

  function init() {
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(coarse ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    view.insertBefore(renderer.domElement, view.firstChild);

    stage = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(30, 1, 0.5, 300);
    stage.add(new THREE.HemisphereLight(0xffffff, 0x9A9486, 0.62));
    var sun = new THREE.DirectionalLight(0xffffff, 0.42);
    sun.position.set(3, 8, 5);
    stage.add(sun);

    avatar = character(avatarName);
    stage.add(avatar.group);
    avatarShadow = shadow();
    stage.add(avatarShadow);
    marker = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.16, 20), new THREE.MeshBasicMaterial({ color: 0x17202B }));
    marker.rotation.x = -Math.PI / 2;
    marker.position.y = 0.035;
    marker.visible = false;
    stage.add(marker);

    focus = new THREE.Vector3();
    DIR = new THREE.Vector3(7.5, 6.9, 7.5).normalize();
    ray = new THREE.Raycaster();
    point = new THREE.Vector2();
    lastW = 0; lastH = 0; inset = 0; built = {}; now = null; aheadBusy = false; aheadDone = {}; folk = {}; hat = null; folkBusy = false; folkGaveUp = {};
    renderer.domElement.addEventListener("click", tap);
    renderer.domElement.addEventListener("webglcontextlost", lostPicture);
    speed = { scene: null, warm: 0, frames: 0, time: 0, judged: {} };

    var s = M.SCENES.jalan;
    enter("jalan", s.start[0], s.start[1]);
    running = true;
    prev = performance.now();
    requestAnimationFrame(tick);
  }

  // The phone has taken the 3D picture away (too little memory, or the tab was away for long).
  function lostPicture(e) {
    if (e && e.preventDefault) e.preventDefault();
    close("gagal");
  }
  function stop() {
    running = false;
    if (!renderer) return;
    renderer.domElement.removeEventListener("click", tap);
    renderer.domElement.removeEventListener("webglcontextlost", lostPicture);
    renderer.dispose();
    if (renderer.forceContextLoss) renderer.forceContextLoss();
    renderer = null; camera = null; stage = null; avatar = null; now = null; built = {}; path = []; after = null; busy = false;
  }

  function start(options) {
    if (root) return Promise.resolve(true);
    opts = options || {};
    open();
    window.addEventListener("popstate", wentBack);
    window.addEventListener("pageshow", shownAgain);
    document.addEventListener("visibilitychange", tune);
    // The avatar the student chose in the guest book takes the place of the usual one in the first load.
    var signed = guest();
    avatarName = signed ? signed.avatar : M.AVATAR;
    wanted = null;
    // Coming back from Agensi Pemasaran, which went out dark: this page starts dark too, and comes in when the hall is there.
    if (noteWaiting()) dark(true);
    var mine = root, first = M.loads().first.map(function (m) { return m === M.AVATAR ? avatarName : m; }), total = 2 + first.length;
    function line(done) { if (root === mine && !renderer) msg.textContent = "Memuat kantor 3D… " + done + " dari " + total; }
    line(0);
    /* Everything is asked for at once. The street opens as soon as the student's
       own figure is there; the buildings get a moment more to come with it, and
       otherwise appear on the street when they arrive. */
    var figure = model(avatarName);
    var street = models(first.filter(function (m) { return m !== avatarName; }), function (done) { line(2 + done); }).catch(function () { /* the street offers Coba lagi */ });
    return Promise.all([scripts(), figure]).then(function () {
      return Promise.race([street, new Promise(function (go) { setTimeout(go, 700); })]);
    }).then(function () {
      if (root !== mine) return false;            // closed while loading
      init();
      // Coming back from a lab's own page goes first; otherwise an address that names a lab starts at that lab's room.
      var arrived = comeBack() || (!!opts.ke && startIn(roomOf(opts.ke)));
      msg.textContent = "";
      dark(false);
      begin(arrived);
      // The inside of the building comes along quietly, so that the door opens at once.
      setTimeout(function () { if (root === mine) pack("gedung").catch(function () { /* asked for again at the door */ }); }, 1500);
      return true;
    }).catch(function () {
      if (root === mine) close("gagal");
      return false;
    });
  }

  var api = { start: start, close: close, isOpen: function () { return !!root; } };
  // For checks by script, on a developer's own machine only.
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    window.kantorOffice = function debug() {
      var out = { open: !!root, message: msg ? msg.textContent : null, stored: Object.keys(store), loaded: Object.keys(lib), models: models };
      out.sounds = { loaded: Object.keys(buffers).sort(), played: JSON.parse(JSON.stringify(played)) };
      out.music = { sound: audio ? audio.state : null, time: audio ? audio.currentTime : null, wanted: wantsMusic(), player: player ? player.state() : null };
      out.guest = root ? guest() : null; out.avatar = avatarName; out.strip = whoName ? [whoName.textContent, whoLine.textContent] : null;
      out.goTo = goTo; out.story = story;
      out.meet = function (who) { var f = M.folk(now.id).filter(function (x) { return x.who === who; })[0]; if (f) { popup(null); meet(f); } return !!f; };
      if (!renderer || !avatar || !now) return out;
      var rect = renderer.domElement.getBoundingClientRect();
      out.scene = now.id; out.zone = zone; out.whole = whole;
      out.x = avatar.group.position.x; out.z = avatar.group.position.z;
      out.walking = path.length > 0;
      out.busy = busy; out.furnished = has(now, zone); out.paused = paused;
      out.colleagues = Object.keys(folk).filter(function (who) { return folk[who].group.visible; });
      out.car = now.traffic ? { x: now.traffic.x, waiting: now.traffic.wait > 0 } : null;
      out.retry = retryBtn ? retryBtn.style.display !== "none" : false; out.judged = Object.keys(speed.judged);
      out.zones = {}; Object.keys(now.zones).forEach(function (key) { out.zones[key] = now.zones[key].state + (now.zones[key].group && !now.zones[key].group.visible ? " (hidden)" : ""); });
      out.lab = labEl ? { name: labEl.querySelector("b").textContent, src: labEl.querySelector("iframe").getAttribute("src") } : null;
      out.popup = sheet ? { room: sheetFor, title: sheet.querySelector("h2").textContent, text: [].map.call(sheet.querySelectorAll("p"), function (n) { return n.textContent; }),
                            rows: [].map.call(sheet.querySelectorAll(".kt-row"), function (r) { return [].map.call(r.querySelectorAll("b, span"), function (n) { return n.textContent; }); }),
                            buttons: [].map.call(sheet.querySelectorAll(".kt-go"), function (b) { return b.textContent; }), up: sheetUp,
                            button: sheet.querySelector(".kt-go") ? sheet.querySelector(".kt-go").textContent : null } : null;
      out.calls = renderer.info.render.calls;
      out.triangles = renderer.info.render.triangles;
      out.free = now.floor.free;
      // Where a point of the floor is on the screen.
      out.onScreen = function (x, z, y) {
        var v = new THREE.Vector3(x, y || 0, z).project(camera);
        return [rect.left + (v.x + 1) / 2 * rect.width, rect.top + (1 - v.y) / 2 * rect.height];
      };
      // Play some frames now, without waiting for the screen (a hidden tab draws nothing by itself).
      out.step = function (frames, dt) {
        for (var i = 0; i < frames && running && !paused; i++) { prev += (dt || 0.05) * 1000; frame(Math.min(0.05, dt || 0.05), prev, dt || 0.05); }
        return debug();
      };
      // What a straight line from a point hits first: [x, y, z], or null.
      out.hit = function (from, dir) {
        var h = new THREE.Raycaster(new THREE.Vector3(from[0], from[1], from[2]), new THREE.Vector3(dir[0], dir[1], dir[2]).normalize())
          .intersectObjects(now.group.children.filter(function (o) { return o !== now.ground && now.taps.indexOf(o) < 0; }), true)[0];
        return h ? [h.point.x, h.point.y, h.point.z].map(function (v) { return Math.round(v * 1000) / 1000; }) : null;
      };
      out.labels = now.labels.filter(function (l) { return l.el.style.display !== "none"; }).map(function (l) { return l.el.textContent; });
      return out;
    };
  }
  return api;
})();
