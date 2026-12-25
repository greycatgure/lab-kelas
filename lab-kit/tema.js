/* Tema: one look and one menu for every game (lab-kit/README.md, "Tema").
   One line right after <body> in each game:

     <script src="../lab-kit/tema.js" data-nama="Laci Kas Kecil"></script>

   It gives the page the shared fonts, colours, buttons and cards, puts the top
   bar there (Kantor, the game's name, Menu), and gathers the game's own menu
   buttons into that one menu. The buttons themselves stay in the page and are
   pressed for the student, so nothing in a game's rules, marks or save
   changes. Without this file a game shows its own older look and works the same.

   data-nama     the name on the bar
   data-menu     where the game's own menu buttons are (a selector); they are hidden
   data-beranda  "1" for a page that has no room in Kantor: the first link goes to the menu page
   window.MENU   a list, or a function that gives one, of { teks, klik, tanya }: more
                 lines for the menu. With tanya, the student is asked first. */
(function (root) {
  "use strict";
  var doc = root.document, sc = doc.currentScript, D = sc ? sc.dataset : {};
  var dasar = sc ? sc.src.replace(/tema\.js.*$/, "") : "../lab-kit/";
  var html = doc.documentElement, PILIH = D.menu || ".tools button,.railtools button,.bar-aksi button";
  var LAB = root.location.pathname.replace(/\/[^\/]*$/, "").split("/").pop();
  var dalam = false; try { dalam = root.top !== root; } catch (e) { dalam = true; }
  html.classList.add("tm"); html.setAttribute("data-theme", "light");

  /* ---- The look ------------------------------------------------------------
     Colours: ink, paper, white cards, lime for the main action, yellow for what
     is chosen now, green, brown and red for right, partly right and wrong. */
  var T = "html.tm ";
  function semua(daftar, gaya) { return daftar.split(",").map(function (s) { return T + s; }).join(",") + "{" + gaya + "}"; }
  var KARTU = "background:#fff;border:2px solid #121212;border-radius:16px;box-shadow:0 2px 0 rgba(18,18,18,.9)";
  var CSS = [
    "@font-face{font-family:'Archivo Black';font-weight:400;font-display:swap;src:url(" + dasar + "font/archivo-black.woff2) format('woff2')}",
    "@font-face{font-family:Inter;font-weight:100 900;font-display:swap;src:url(" + dasar + "font/inter.woff2) format('woff2')}",
    ":root.tm.tm{color-scheme:light;--ink:#121212;--ink2:#3d3a36;--ink3:#5c5750;--ink-soft:#4d4943;--mut:#5c5750;--muted:#5c5750;--paper:#f6f4ee;--bg:#f6f4ee;--card:#fff;--soft:#fbf7ea;--rule:#d8d3c6;--line:#c9c3b5;--grid:#e9e5da;" +
      "--lime:#b9f45c;--pink:#ff86c8;--yellow:#ffd23f;--yel:#ffd23f;--blue:#7aa2ff;--good:#1f7a45;--ok:#1f7a45;--green:#1f7a45;--bad:#b4232c;--warn:#8a5a00;--info:#1a4fd6;" +
      "--amber:#8a5a00;--amber-dk:#6b4600;--accent:#1a4fd6;--data:#1f7a45;--c:#1a4fd6;--c-soft:#e4ecff;--note:#fff8dc;--crawl:#1a4fd6;--answer:#8a5a00;--synth:#7a2f9c;--plum:#7a2f9c;" +
      "--sh:0 2px 0 rgba(18,18,18,.9);--sh2:0 3px 0 rgba(18,18,18,.9);--b:2px solid #121212;--r:16px;" +
      "--sans:Inter,'Segoe UI',system-ui,-apple-system,Roboto,Arial,sans-serif;--serif:var(--sans);--font:var(--sans);--f-body:var(--sans);--display:'Archivo Black','Arial Black','Segoe UI Black',system-ui,sans-serif;--f-display:var(--display);--mono:ui-monospace,'SFMono-Regular',Consolas,monospace;--f-mono:var(--mono)}",
    ":root.tm.lab-pemasaran-digital{--tinta:#f6f4ee;--panel:#fff;--panel2:#fbf9f3;--garis:#c9c3b5;--emas:#ffd23f;--emas-l:#7a5000;--coral:#b4232c;--hijau:#1f7a45;--teks:#121212;--redup:#5c5750}",
    ":root.tm.lab-agensi-pemasaran{--warn:#ffe9e0}:root.tm.lab-agensi-kata{--paper:#fff}:root.tm.lab-denah-berskala{--paper:#fbfaf6;--draw:#1a4fd6;--drawfill:rgba(26,79,214,.14);--wall:#121212}",
    "html.tm{scroll-padding-top:66px}html.tm:has(.kalk:not([hidden])) .lk-q{display:none}",
    "@media (max-width:820px){html.tm .stage,html.tm main{min-width:0;max-width:100%}html.tm .stage>table.t,html.tm main>table.t,html.tm .card>table.t{display:block;overflow-x:auto}}",
    "html.tm body{background:#f6f4ee;color:#121212;font-family:var(--sans);font-size:16px;line-height:1.55}",
    semua("body button,body input,body select", "font-family:var(--sans)"),
    semua("body h1,body h2,body h3:not(.lk-x),body .result .big,body .done-card .big,body #view .big,body .angka", "font-family:var(--display);font-weight:400;letter-spacing:-.01em;line-height:1.15;text-transform:none"),
    semua("body h4", "font-family:var(--sans);font-weight:800;line-height:1.25"),
    "html.tm body h1{font-size:clamp(28px,6vw,46px)}html.tm body h2{font-size:clamp(22px,4.5vw,32px)}html.tm body h3{font-size:clamp(17px,3vw,20px)}",
    semua("button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,summary:focus-visible", "outline:3px solid #7aa2ff;outline-offset:2px"),

    /* the bar and the menu */
    ".tm-bar{position:sticky;top:0;z-index:30;background:#121212;color:#fff}.tm-bar .tm-in{max-width:1180px;margin:0 auto;min-height:54px;padding:6px 14px;display:flex;align-items:center;gap:10px}",
    ".tm-nama{flex:1;min-width:0;display:flex;align-items:center;gap:12px;font:400 17px/1.15 'Archivo Black','Arial Black',system-ui,sans-serif}.tm-nama i{flex:none;width:18px;height:18px;border-radius:6px;background:#b9f45c;box-shadow:5px 0 0 #ff86c8}",
    ".tm-bar .pulang,.tm-bar button{flex:none;display:inline-flex;align-items:center;min-height:42px;padding:0 12px;border-radius:10px;font:700 14px/1 Inter,'Segoe UI',system-ui,Arial,sans-serif;text-decoration:none;cursor:pointer;margin:0}",
    ".tm-bar .pulang{background:#ffd23f;color:#121212;border:2px solid #ffd23f}.tm-bar button{background:transparent;color:#fff;border:2px solid #fff}",
    ".tm-lapis{position:fixed;inset:0;z-index:9500;background:rgba(18,18,18,.6);display:flex;align-items:flex-end;justify-content:center;padding:14px}@media (min-width:600px){.tm-lapis{align-items:center}}",
    ".tm-menu{width:100%;max-width:440px;max-height:86vh;overflow:auto;background:#fff;color:#121212;border:3px solid #121212;border-radius:22px;padding:18px;font:16px/1.45 Inter,'Segoe UI',system-ui,Arial,sans-serif}",
    ".tm-menu h2{margin:0 0 10px!important}.tm-menu p{margin:0 0 12px}.tm-menu .tm-b{display:flex;align-items:center;width:100%;min-height:48px;margin-top:8px;padding:8px 14px;border:2px solid #121212;border-radius:12px;background:#fff;color:#121212;font:700 16px/1.25 Inter,'Segoe UI',system-ui,Arial,sans-serif;text-align:left;text-decoration:none;box-shadow:0 2px 0 rgba(18,18,18,.9);cursor:pointer}",
    ".tm-menu .tm-b.tm-utama{background:#b9f45c}.tm-menu .tm-b.tm-bahaya{color:#b4232c}.tm-menu .tm-b.tm-tutup{background:#121212;color:#fff;justify-content:center}",
    "@media print{.tm-bar{display:none}}",
    "html.tm-siap .tools,html.tm-siap .railtools,html.tm-siap .bar-aksi,html.tm .wm,html.tm .brandmark,html.tm .songket,html.tm .top .pulang,html.tm .join .pulang{display:none!important}",

    /* buttons */
    semua("body .btn,body .nbtn,body .tbtn", "display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:8px 18px;border:2px solid #121212;border-radius:12px;background:#121212;color:#fff;font-size:16px;font-weight:800;line-height:1.2;letter-spacing:0;text-transform:none;text-decoration:none;box-shadow:0 2px 0 rgba(18,18,18,.9);transform:none;transition:none"),
    semua("body .btn:hover,body .nbtn:hover", "transform:none;box-shadow:0 2px 0 rgba(18,18,18,.9)"),
    semua("body .btn:active,body .nbtn:active", "transform:translateY(2px);box-shadow:none"),
    semua("body .btn.ghost,body .btn.alt,body .btn.ghost:hover,body .nbtn,body .tbtn", "background:#fff;color:#121212"),
    semua("body .btn.go,body .btn.amb,body .btn.lime,body .btn-utama,body .btn.go:hover,body .btn.amb:hover,body .btn-utama:hover,body .nbtn.primary", "background:#b9f45c;color:#121212"),
    semua("body .btn.yel", "background:#ffd23f;color:#121212"), semua("body .btn.no,body .btn.no:hover", "background:#b4232c;color:#fff"),
    semua("body .btn:disabled,body .nbtn:disabled", "opacity:.45;cursor:not-allowed"), semua("body .btn.sm,body .btn-kecil", "min-height:44px;padding:6px 12px;font-size:15px"),

    /* cards */
    semua("body .card,body .surface,body .kartu,body .panel,body .mesin,body .voucher,body .opsi>.op,body .kartu-kejadian,body .pick,body .mitra", ""),
    semua("body .card,body .surface,body .kartu,body .panel,body .mesin,body .voucher,body .opsi>.op,body .kartu-kejadian,body .pick,body .mitra,body .panel.num", KARTU + ";padding:16px"),
    semua("body .note,body .tip:not(small),body .info,body .whybox,body .umpan,body .mintabox", "background:#fff8dc;border:2px solid #121212;border-radius:14px;padding:12px 14px;color:#121212"),
    semua(".join .tip,.field .tip", "background:none;border:0;padding:0;font-size:14px;color:#5c5750"),
    semua("body .fb,body .alert", "border:2px solid #121212;border-radius:14px"), semua("body .fb.ok,body .umpan.baik", "background:#eaffd6"), semua("body .fb.no,body .umpan.kurang", "background:#ffe3e3"), semua("body .fb.part", "background:#fff3c9"),
    semua("body .score,body .gauge,body .console", "border:2px solid #121212;border-radius:16px;box-shadow:0 2px 0 rgba(18,18,18,.9)"), semua("body .score>header,body .gauge>header,body .console>header", "background:#121212;color:#fff;font-weight:800"),
    semua("body .track,body .xp,body .xpbar,body .rep-bar,body .hud .bar", "height:12px;background:#fff;border:2px solid #121212;border-radius:9px"), semua("body .xp i,body .xpbar i", "background:#b9f45c"),
    semua("body .brief", "border-left:4px solid #121212"),
    semua("body ol.steps li:before,body .sop li:before,body .pedoman li:before,body .peta button .no", "background:#ffd23f;color:#121212;border:2px solid #121212;font-weight:800"),
    semua("body .tag:not(.tag3d):not(.op .tag),body .eratag", ""), semua("body .stage>.tag,body main>.tag,body .eratag", "font-weight:800;font-size:13px;letter-spacing:.04em;text-transform:uppercase;color:#5c5750"),
    semua("body .stage>.tag:before,body main>.tag:before", "background:#121212"),

    "html.lab-agensi-pemasaran body .num{background:#fff;border:2px solid #121212;border-radius:14px}",
    semua("body .card.drawer,body .drawer", "background:linear-gradient(180deg,#5A4632,#3E3022);color:#fff;border:2px solid #121212"), semua("body .drawer .handtray .kosong,body .drawer .handtray .traysum", "color:#4d4943"),
    semua("body .mt .no,body .mtitle .no", "flex:none;white-space:nowrap;font-family:var(--sans);font-weight:800"),

    /* writing and choosing */
    semua("body input[type=text],body input[type=number],body input[type=date],body input[type=search],body .field input,body select,body input:not([type]),body input.num,body .voucher input,body .dana .sb input,body .lembar input,body .hitungbaris input", "border:2px solid #121212;border-radius:12px;background:#fff;color:#121212;font-size:16px;min-height:46px;padding:9px 12px"),
    semua("body textarea", "border:2px solid #121212;border-radius:12px;background:#fff;color:#121212"), semua("body textarea:not(.rep):not(.code)", "font-size:16px"),
    semua("body .opts button,body button.chip,body .palette button,body .golong .pil button,body .reasons button,body .opt button", "min-height:44px;padding:8px 14px;border:2px solid #121212;border-radius:12px;background:#fff;color:#121212;font-size:15px;font-weight:600;line-height:1.3"),
    semua("body .opts button[aria-pressed=true],body button.chip[aria-pressed=true],body .palette button[aria-pressed=true],body .golong .pil button[aria-pressed=true]", "background:#121212;color:#fff;border-color:#121212"),
    semua("body .opts button.right,body button.chip.right", "background:#dff7d0;color:#14532d;border-color:#1f7a45"), semua("body .opts button.part", "background:#fff1c2;color:#6b4600;border-color:#8a5a00"), semua("body .opts button.wrong,body button.chip.wrong", "background:#ffdcdc;color:#8d1820;border-color:#b4232c"),
    semua("body .pilih button,body .pilihdana button,body .peta button,body .choice,body .opsi label,body .kartu-kejadian .opsi button,body .seq li,body .golong .baris,body .dana .sb,body .urut .row,body .pasangan .row,body .tally div", "border:2px solid #121212;border-radius:14px;background:#fff;color:#121212"),
    semua("body .pilih button[aria-pressed=true],body .choice[aria-pressed=true],body .kartu-kejadian .opsi button[aria-pressed=true],body .pick[aria-pressed=true],body .mitra.aktif", "background:#fff1b8;box-shadow:inset 0 0 0 2px #121212"),
    semua("body .opsi label.benar", "background:#dff7d0;border-color:#1f7a45"), semua("body .opsi label.salah", "background:#ffdcdc;border-color:#b4232c"),
    semua("body .seq li .mv button", "width:44px;height:44px;border:2px solid #121212;border-radius:10px"),
    semua("body table.t th,body table.rc th,body table.tbl th", "font-weight:800;border-bottom:2px solid #121212"), semua("body table.tbl th,body .ktable th,body .riset th", "background:#fff8dc"),

    /* pop-ups */
    semua("body .modal", "background:rgba(18,18,18,.6)"), semua("body .modal .sheet,body .modal .panel", "background:#fff;border:3px solid #121212;border-radius:22px;padding:20px;box-shadow:none"),
    semua("body .toast", "background:#121212;color:#fff;border-radius:12px;font-weight:700;width:max-content;max-width:min(92vw,520px);bottom:78px"),
    semua("#app .toast", "width:auto;max-width:none;bottom:auto;background:#fff;color:#121212;border:2px solid #121212"), semua("#stage:focus,main:focus,.stage:focus-visible", "outline:none"),

    /* the list of missions, and the line of numbers under the bar */
    semua(".rail[aria-label]", "background:transparent;color:#121212;top:54px;height:calc(100vh - 54px)"),
    semua(".rail .who,.rail .whoami", KARTU + ";margin-top:0"), semua(".who em,.whoami em,.blok,.eraband,.mlist .w", "color:#5c5750;opacity:1"), semua(".blok,.eraband", "font-weight:800"),
    semua(".mlist button", "min-height:46px;margin-top:6px;padding:8px 12px 8px 40px;border:2px solid #121212;border-radius:12px;background:#fff;color:#121212;font-size:15px;font-weight:600"),
    semua(".mlist button:hover", "background:#fbf7ea;color:#121212"), semua(".mlist button[aria-current=true]", "background:#ffd23f;color:#121212"),
    semua(".mlist button:before", "left:13px;top:13px;color:#121212;font-weight:800;font-size:13px"), semua(".mlist button.done:before", "color:#1f7a45"), semua(".mlist button.locked", "opacity:1;border:2px dashed #a39d8f;background:transparent;color:#6b665e"), semua(".mlist button.locked:before", "color:#6b665e"),
    semua("body .badge", "border:1.5px solid #c9c3b5;color:#5c5750;background:#fff;font-size:12px"), semua("body .badge.on", "border-color:#121212;background:#b9f45c;color:#121212;font-weight:700"),
    semua("body>header.top", "background:transparent;color:#121212;max-width:1060px;margin:0 auto;padding:12px 16px 0"),
    semua("body>header.top .hud", "gap:8px;width:100%"), semua("body>header.top .hud>div", "flex:1 1 90px;background:#fff;border:2px solid #121212;border-radius:12px;padding:7px 10px"),
    semua("body>header.top .hud small", "font-family:var(--sans);font-size:12px;font-weight:800;color:#5c5750;letter-spacing:0"), semua("body>header.top .hud b", "color:#121212"), semua("body>header.top .hud .ok b", "color:#1f7a45"), semua("body>header.top .hud .no b,body>header.top .hud b.no", "color:#b4232c"),
    semua("body .hud .sp i", "background:#fff;border:1.5px solid #a39d8f;color:#5c5750"), semua("body .hud .sp i.on", "background:#b4232c;color:#fff;border-color:#121212"),
    semua("body>header.top .steps", "gap:8px;margin:0;padding-bottom:4px"), semua("body>header.top .steps button", "min-height:44px;border:2px solid #121212;border-radius:12px;background:#fff;color:#121212;font-size:15px;font-weight:700"), semua("body>header.top .steps button[aria-current=true]", "background:#ffd23f;color:#121212;border-color:#121212"),

    /* games that had a bar of their own: what else it held becomes a white line */
    semua("body>.bar,body>.top:not(header)", "position:sticky;top:54px;z-index:9;background:#fff;color:#121212;border-bottom:2px solid #121212;padding:0"),
    semua("body>.bar .logo,body>.bar .menu,body>.bar .mbtn,body>.top .logo,body>.top .menu", "display:none"), semua("body>.bar .wrap,body>.bar .in,body>.top .in", "min-height:0;padding-top:0;padding-bottom:0"),
    semua("body>.bar .wrap>*,body>.bar .in>*,body>.top .in>.meter", "margin-top:7px;margin-bottom:7px"), "html.tm body>.bar.tm-kosong,html.tm body>.top.tm-kosong{display:none}",
    semua("body>.bar .steps span", "border-color:#121212;color:#121212;opacity:1"), semua("body>.bar .steps span.on", "background:#ffd23f"), semua("body>.bar .steps b,body>.bar .trust .m,body>.top .meter .m", "background:#dcd8cc"), semua("body>.bar .steps b.on", "background:#121212"), semua("body>.bar .steps b.now", "background:#ffd23f"),

    /* one game each */
    semua(".wa", "background:#eef3ea;border:2px solid #121212"), semua(".wa .bubble", "background:#fff;border:1.5px solid #c9c3b5"), semua(".jadwal", KARTU + ";padding:10px"), semua(".jadwal button", "min-height:44px"), semua(".jadwal button.kini", "background:#ffd23f;border-color:#121212"), semua(".jadwal button.usai .no", "background:#dff7d0;color:#14532d"),
    "html.tm.lab-pemasaran-digital body .btn:not(.btn-utama){background:#fff;color:#121212}html.tm.lab-pemasaran-digital .mitra-chip{width:100%}", semua("header.bar h1,header.bar h1+small", "display:none"), semua("body>header.bar:has(.mitra-chip)", "position:static;padding:8px 16px"), semua("body>header.bar:has(.mitra-chip:empty)", "display:none"), semua(".metrik .m", "border:2px solid #121212;border-radius:14px"), semua(".pill", "background:#fff;color:#4d4943"), semua(".pill.emas", "background:#fff1b8;border-color:#121212;color:#121212"), semua(".grafik div", "background:#121212"), semua(".bar-cpmk .isi", "background:#1f7a45"), semua(".lencana span", "background:#b9f45c;border-color:#121212;color:#121212"),
    semua("#app.game", "top:calc(var(--progres-lab,0px) + 54px)"), semua("#app .top", "background:#fff;color:#121212;border-bottom:2px solid #121212"), semua("#app .top .who,#app .stat .l", "color:#5c5750;font-family:var(--sans);font-size:12px"), semua("#app.game nav", "border-top:2px solid #121212"), semua("#app nav button[aria-current=page]", "background:#fff1b8;border-top-color:#121212"), "html.lab-agensi-pemasaran #app .btn{display:flex;width:100%}", semua("#app .office>button,#app .close", "background:#fff;border:2px solid #121212;border-radius:12px;font-weight:700;color:#121212"), semua("#app .quest", "border:2px solid #121212;border-radius:16px"), "html.lab-agensi-pemasaran #app .quest .btn{width:auto}", semua("#app #stage>.sheet", "border-top:3px solid #121212;border-radius:22px 22px 0 0;box-shadow:none"),
    semua(".wrap>.sheet,.wrap #view .sheet,.wrap>main>.sheet", KARTU + ";padding:16px"), semua(".tabs", "border:0;gap:6px"), semua(".tabs .tab", "border:2px solid #121212;border-radius:12px;font-family:var(--sans);font-size:13px;font-weight:800;letter-spacing:0;text-transform:none;padding:6px 2px"), semua(".tabs .tab[aria-selected=true]", "background:#ffd23f;color:#121212"), semua(".tabs .tab small,.tabs .tab[aria-selected=true] small", "font-family:var(--sans);color:#4d4943;opacity:1"), semua("#view .figure,#view .planwrap,#view .readout div,#view .libbtn,#view .selinfo", "border-radius:12px"), semua("#view .answer input", "border-radius:12px 0 0 12px"), semua("#view .answer span", "border-radius:0 12px 12px 0;border-width:2px;background:#fff8dc"), semua("#view .formula div", "border-radius:12px;background:#fff8dc"),
    "html.lab-agensi-kata #app .tag{justify-self:start}html.lab-agensi-kata body>.bar .in{padding:0 14px;gap:0 14px}html.lab-agensi-kata body>.bar .steps{flex-wrap:nowrap;overflow-x:auto;max-width:100%}html.lab-agensi-kata body>.bar .steps span{flex:none;white-space:nowrap}html.lab-agensi-kata body>.bar .steps:empty,html.lab-agensi-kata body>.bar .meta span:empty{display:none}html.lab-analitik-prepost main{margin-left:auto;margin-right:auto}",
    "html.lab-denah-berskala body{background-image:none}html.lab-revisi-wix body,html.lab-website-claude body{background-image:none}",
    semua(".phase,.rail .dot,.callout,.fix,.good,.check,.gtab,.stk", "box-shadow:0 2px 0 rgba(18,18,18,.9);transform:none"), semua(".rail .dot", "min-width:44px;height:44px"), semua(".rail .dot.cur,.phase.on", "transform:none"), semua("h1 .hl1,h1 .hl2", "transform:none;border:0;box-shadow:none;border-radius:10px;padding:0 8px"), semua(".stickers", "display:none"),

    "@media (max-width:640px){html.lab-hitung-kios .office{height:340px}html.lab-hitung-kios .office .bubble{font-size:14px;line-height:1.35}}",

    /* the shared kit: Cara bermain, Kamus, Umpan balik, Rapor akhir */
    semua("body .lk-q", "background:#ffd23f;color:#121212;border:2px solid #121212;box-shadow:0 2px 0 rgba(18,18,18,.9);line-height:44px;font-family:var(--display);font-weight:400"),
    semua("body .lk-layer", "background:rgba(18,18,18,.6)"), semua("body .lk-sheet", "background:#fff;color:#121212;border:3px solid #121212;border-bottom:0;border-radius:22px 22px 0 0;font-family:var(--sans);box-shadow:none"), "@media (min-width:600px){html.tm body .lk-sheet{border-bottom:3px solid #121212;border-radius:22px}}",
    semua("body .lk-head", "border-bottom:2px solid #121212"), semua("body .lk-tab", "color:#5c5750;font-family:var(--sans);font-weight:800"), semua("body .lk-tab[aria-selected=true]", "color:#121212;border-bottom:4px solid #121212"),
    semua("body .lk-btn", "min-height:48px;border:2px solid #121212;border-radius:12px;background:#fff;color:#121212;font-weight:800;box-shadow:0 2px 0 rgba(18,18,18,.9)"), semua("body .lk-btn.lk-go", "background:#b9f45c;color:#121212;border-color:#121212"), semua("body .lk-link", "color:#1a4fd6"),
    semua("body .lk-card", KARTU + ";color:#121212;font-family:var(--sans)"), semua("body .lk-small", "color:#5c5750"), semua("body .lk-in,body .lk-copy", "border:2px solid #121212;border-radius:12px")
  ].filter(function (r) { return !/\{\}$/.test(r); }).join("\n");
  html.classList.add("lab-" + LAB);
  var st = doc.createElement("style"); st.id = "tm-css"; st.textContent = CSS; doc.head.appendChild(st);

  /* ---- The bar ------------------------------------------------------------- */
  function el(tag, kelas, isi) { var e = doc.createElement(tag); if (kelas) e.className = kelas; if (isi) e.textContent = isi; return e; }
  var bar = el("div", "tm-bar"), dlm = el("div", "tm-in"), nama = el("div", "tm-nama"), tombol = el("button", "", "Menu"), pulang = el("a", "pulang", D.beranda ? "\u2190 Semua" : "\u2190 Kantor");
  tombol.type = "button"; tombol.id = "tm-menu"; tombol.setAttribute("aria-haspopup", "dialog"); tombol.onclick = buka;
  pulang.href = D.beranda ? "../" : "../#kantor=" + LAB; pulang.setAttribute("aria-label", D.beranda ? "Kembali ke semua permainan" : "Kembali ke Kantor Lab Bisnis"); if (dalam) pulang.hidden = pulang.style.display = "none";
  nama.appendChild(el("i")); nama.appendChild(el("span", "", D.nama || doc.title.split(/ [\u2014|-] /)[0]));
  dlm.appendChild(pulang); dlm.appendChild(nama); dlm.appendChild(tombol); bar.appendChild(dlm);
  if (sc && sc.parentNode === doc.body) doc.body.insertBefore(bar, sc); else doc.body.insertBefore(bar, doc.body.firstChild);

  /* ---- The menu ------------------------------------------------------------- */
  var NAMA = { "Export": "Export jawaban", "Export jawaban (.json)": "Export jawaban", "Import": "Import jawaban", "Kosongkan": "Mulai ulang", "Reset progres": "Mulai ulang" };
  var lapis = null, dulu = null;
  function bersih(t) { t = t.replace(/^[^A-Za-z]+/, "").replace(/\s+/g, " ").trim(); return NAMA[t] || t; }
  function baris() {
    var o = [], K = root.LabKit, m = root.MENU;
    // The kit counts as there only once the game has given it its words.
    if (K && doc.querySelector(".lk-q")) { o.push({ teks: "Cara bermain", klik: function () { K.buka("cara"); }, utama: true }); o.push({ teks: "Kamus", klik: function () { K.buka("kamus"); } }); }
    [].forEach.call(doc.querySelectorAll(PILIH), function (b) {
      var t = bersih(b.textContent); if (b.hidden || !t || (o.length && t === "Cara bermain")) return;
      o.push({ teks: t, klik: function () { b.click(); } });
    });
    (typeof m === "function" ? m() : m || []).forEach(function (x) { if (x) o.push(x); });
    o.forEach(function (x) { x.bahaya = /^(Mulai ulang|Mulai dari awal)/.test(x.teks); });
    return o.filter(function (x) { return !x.bahaya; }).concat(o.filter(function (x) { return x.bahaya; }));
  }
  function tutup() { if (!lapis) return; lapis.parentNode.removeChild(lapis); lapis = null; try { dulu.focus(); } catch (e) { /* gone */ } }
  function lembar(judul) {
    if (!lapis) {
      dulu = doc.activeElement; lapis = el("div", "tm-lapis"); doc.body.appendChild(lapis);
      lapis.onclick = function (e) { if (e.target === lapis) tutup(); };
      lapis.onkeydown = function (e) {
        e.stopPropagation(); if (e.key === "Escape") return tutup();
        if (e.key !== "Tab") return;
        var f = lapis.querySelectorAll("button,a[href]"), a = f[0], z = f[f.length - 1];
        if (e.shiftKey && doc.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && doc.activeElement === z) { e.preventDefault(); a.focus(); }
      };
    }
    lapis.textContent = ""; var s = el("div", "tm-menu"); s.setAttribute("role", "dialog"); s.setAttribute("aria-modal", "true"); s.setAttribute("aria-label", judul); s.appendChild(el("h2", "", judul)); lapis.appendChild(s); return s;
  }
  function tb(s, isi, kelas, f) { var b = el("button", "tm-b" + (kelas ? " " + kelas : ""), isi); b.type = "button"; b.onclick = f; s.appendChild(b); return b; }
  function buka() {
    var s = lembar("Menu");
    baris().forEach(function (x) {
      tb(s, x.teks, x.bahaya ? "tm-bahaya" : x.utama ? "tm-utama" : "", function () {
        if (!x.tanya) { tutup(); x.klik(); return; }
        var t = lembar(x.teks + "?"); t.appendChild(el("p", "", x.tanya));
        tb(t, "Ya, lanjut", "tm-bahaya", function () { tutup(); x.klik(); }); tb(t, "Batal", "tm-tutup", buka).focus();
      });
    });
    if (!dalam) { var a = el("a", "tm-b", "Semua permainan"); a.href = "../"; s.appendChild(a); a = el("a", "tm-b", "Website Bertliussaza"); a.href = "../../"; s.appendChild(a); }
    tb(s, "Tutup", "tm-tutup", tutup); s.querySelector("button,a").focus();
  }

  /* ---- Once the page is there ------------------------------------------------ */
  function siap() {
    if (doc.querySelector(PILIH)) html.classList.add("tm-siap");
    // A game's own bar with nothing left in it but its name and Menu is put away.
    var b = doc.querySelector("body>.bar,body>.top:not(header)");
    if (b) {
      var lihat = function () { b.classList.toggle("tm-kosong", ![].some.call(b.querySelectorAll("*"), function (e) { return !e.children.length && !/logo|menu|mbtn/.test(e.className) && !(e.closest && e.closest(".logo")) && (e.textContent.trim() || /^(B|I)$/.test(e.tagName)); })); };
      lihat(); if (root.MutationObserver) new root.MutationObserver(lihat).observe(b, { childList: true, subtree: true, characterData: true });
    }
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", siap); else siap();
  /* On 23 Dec 2026 the hosting told browsers, for some hours, to keep scripts for a
     year. Whoever played then would never see a newer one. So each game asks once
     for its scripts afresh, and starts again when Progres Lab was such an old copy. */
  root.addEventListener("load", function () {
    var K = "lab-segar." + LAB, asal = root.location.origin;
    try { if (!root.fetch || !/^https?:$/.test(root.location.protocol) || root.localStorage.getItem(K)) return; root.localStorage.setItem(K, "1"); } catch (e) { return; }
    var f = [].map.call(doc.querySelectorAll("script[src]"), function (x) { return x.src; }).filter(function (u) { return u.indexOf(asal + "/") === 0; });
    Promise.all(f.map(function (u) { return root.fetch(u, { cache: "reload" }); })).then(function () {
      if (root.Progres && !root.Progres.lencana) root.location.reload();
    }, function () { /* offline: the page works as it is */ });
  });
  root.Tema = { menu: buka, tutup: tutup };
})(window);
