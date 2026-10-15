/* Lab Kit: Cara bermain, Kamus, Umpan balik and Rapor akhir for every lab
   (PANDUAN.md). One file, its styles inside, no network, no images.

   A lab loads it with one line, before its own script:
     <script src="../lab-kit/kit.js"></script>
   and calls it guarded, so that the lab works the same without it:
     if (window.LabKit) LabKit.pasang(PANDUAN);   once, at the start
     if (window.LabKit) LabKit.umpan({...});      after a mission is marked
     if (window.LabKit) LabKit.rapor({...});      when the report is shown

   A lab's words stay in the lab; the kit holds the look, the behaviour and
   the words in KATA. The card has no place for the right answer: umpan()
   refuses any field it does not know. */
(function (root) {
  "use strict";

  /* Every text the kit itself shows (PANDUAN.md, section 3.4). */
  var KATA = {
    cara: "Cara bermain", kamus: "Kamus", tanya: "Cara bermain dan Kamus",
    langkah: "Langkah {n} dari {jumlah}", lewati: "Lewati", kembali: "Kembali", lanjut: "Lanjut", mulai: "Mulai",
    aturan: "Aturan lengkap", keLangkah: "Kembali ke langkah",
    cari: "Cari istilah", tidakAda: "Istilah itu tidak ada di Kamus lab ini.", kamusKosong: "Lab ini belum punya Kamus.", contoh: "Contoh:",
    umpan: "Umpan balik", benar: "Benar", sebagian: "Sebagian benar", salah: "Belum tepat",
    kenapa: "Kenapa", lihatSemua: "Lihat semua", sembunyikan: "Sembunyikan", tips: "Tips", berubah: "Yang berubah",
    rapor: "Rapor akhir", bagus: "Yang sudah bagus", belumBagus: "Belum ada yang tercatat.",
    tiga: "Tiga kesalahan terbesar", lakukan: "Lakukan ini:", terjadi: "Terjadi {n} kali.", tanpaSalah: "Belum ada kesalahan yang tercatat.",
    refleksi: "Pertanyaan refleksi", salin: "Copy semua teks",
    tersalin: "Tersalin. Tempel ke WhatsApp, email, atau LMS.", salinManual: "Tekan lama di kotak teks, lalu pilih Select All dan Copy.",
    tutup: "Tutup"
  };
  function isi(t, v) { return String(t).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] !== undefined ? v[k] : m; }); }
  function abc(a, b) { return a < b ? -1 : a > b ? 1 : 0; }

  /* The kit's record of a lab on this device, kept apart from the lab's own
     save so that the save keeps its shape:
       { v: 1, dilihat, salah: { key: { apa, misi, judul, n, biaya, saran, t } }, benar: { key: { apa, n, t } } }
     At most MAX entries in each; the oldest go first. */
  var MAX = 200;
  function kosong() { return { v: 1, dilihat: false, salah: {}, benar: {} }; }
  function parse(raw) {
    var r = raw;
    if (typeof raw === "string") { try { r = JSON.parse(raw); } catch (e) { r = null; } }
    if (!r || typeof r !== "object" || r.v !== 1 || !r.salah || !r.benar || typeof r.salah !== "object" || typeof r.benar !== "object") return null;
    return { v: 1, dilihat: !!r.dilihat, salah: r.salah, benar: r.benar };
  }
  function bacaCatatan(raw) { return parse(raw) || kosong(); }
  function bobot(b) { var w = Number(b.bobot); return isFinite(w) && w > 0 ? w : 1; }
  function pangkas(map) {
    var keys = Object.keys(map);
    if (keys.length <= MAX) return;
    keys.sort(function (a, b) { return (map[a].t || 0) - (map[b].t || 0); });
    keys.slice(0, keys.length - MAX).forEach(function (k) { delete map[k]; });
  }
  function catat(rec, u, now) {
    (u.butir || []).forEach(function (b) {
      var k = String(u.misi || "") + "|" + b.apa, e;
      if (b.ok) {
        e = rec.benar[k] || (rec.benar[k] = { apa: String(b.apa), n: 0 });
      } else {
        e = rec.salah[k] || (rec.salah[k] = { apa: String(b.apa), misi: String(u.misi || ""), judul: String(u.judul || ""), n: 0, biaya: 0, saran: "" });
        e.biaya += bobot(b);
        if (b.saran) e.saran = String(b.saran);
      }
      e.n++; e.t = now;
    });
    pangkas(rec.salah); pangkas(rec.benar);
    return rec;
  }
  // The same thing looked at in several missions counts as one: { apa: { apa, n, biaya, saran, t } }.
  function gabung(map) {
    var out = {};
    Object.keys(map).forEach(function (k) {
      var e = map[k], g = out[e.apa] || (out[e.apa] = { apa: e.apa, n: 0, biaya: 0, saran: "", t: 0 });
      g.n += e.n; g.biaya += e.biaya || 0;
      if (e.saran && (e.t || 0) >= g.t) g.saran = e.saran;
      g.t = Math.max(g.t, e.t || 0);
    });
    return out;
  }
  // The three mistakes that cost most over all missions.
  function tigaTerbesar(rec) {
    var g = gabung(rec.salah);
    return Object.keys(g).map(function (k) { return g[k]; })
      .sort(function (a, b) { return b.biaya - a.biaya || b.n - a.n || abc(a.apa, b.apa); }).slice(0, 3);
  }
  // Up to three things right more often than wrong, the most often first.
  function yangBagus(rec) {
    var good = gabung(rec.benar), bad = gabung(rec.salah);
    return Object.keys(good).filter(function (k) { return good[k].n > (bad[k] ? bad[k].n : 0); })
      .map(function (k) { return good[k]; })
      .sort(function (a, b) { return b.n - a.n || abc(a.apa, b.apa); }).slice(0, 3);
  }

  /* What a lab may hand to umpan(). There is no field for the right answer,
     and any other field is refused. "" when fine, else why not. */
  var BOLEH = ["misi", "judul", "hasil", "nilai", "butir", "tips", "berubah", "di", "sebelum"];
  var BOLEH_BUTIR = ["ok", "apa", "kenapa", "bobot", "saran"];
  function periksaUmpan(u) {
    if (!u || typeof u !== "object") return "umpan() needs an object";
    var k, i, b;
    for (k in u) if (BOLEH.indexOf(k) < 0) return "the card has no place for \"" + k + "\": it never shows the answer key";
    if (u.hasil !== undefined && ["benar", "sebagian", "salah"].indexOf(u.hasil) < 0) return "hasil is benar, sebagian or salah";
    if (u.butir !== undefined && !Array.isArray(u.butir)) return "butir is a list";
    for (i = 0; u.butir && i < u.butir.length; i++) {
      b = u.butir[i];
      if (!b || typeof b !== "object") return "each butir is an object";
      for (k in b) if (BOLEH_BUTIR.indexOf(k) < 0) return "a butir has no place for \"" + k + "\": it never shows the answer key";
      if (!b.apa || typeof b.apa !== "string") return "each butir says what was looked at (apa)";
    }
    if (u.tips !== undefined && typeof u.tips !== "string") return "tips is one sentence";
    if (u.berubah !== undefined && !Array.isArray(u.berubah)) return "berubah is a list";
    return "";
  }
  function hasilDari(u) {
    if (u.hasil) return u.hasil;
    var all = u.butir || [], good = all.filter(function (b) { return b.ok; }).length;
    return good === all.length ? "benar" : good ? "sebagian" : "salah";
  }
  // What went wrong first, costliest first; then what went right, in the lab's order.
  function urutKenapa(butir) {
    var bad = [], good = [];
    (butir || []).forEach(function (b, i) { (b.ok ? good : bad).push({ b: b, i: i }); });
    bad.sort(function (x, y) { return bobot(y.b) - bobot(x.b) || x.i - y.i; });
    return bad.concat(good).map(function (x) { return x.b; });
  }
  // One line of the card: what was looked at, and the reasoning.
  function baris(b) { return String(b.apa).replace(/[.\s]+$/, "") + (b.kenapa ? ". " + b.kenapa : "."); }
  // Exactly one tip: the lab's own, else the advice of the costliest mistake.
  function pilihTips(u) {
    if (u.tips) return u.tips;
    var first = urutKenapa(u.butir).filter(function (b) { return !b.ok && b.saran; })[0];
    return first ? first.saran : "";
  }

  function urutKamus(list) {
    return (list || []).slice().sort(function (a, b) { return abc(String(a.istilah).toLowerCase(), String(b.istilah).toLowerCase()); });
  }
  function cariKamus(list, q) {
    q = String(q || "").trim().toLowerCase();
    return urutKamus(list).filter(function (t) { return !q || String(t.istilah).toLowerCase().indexOf(q) >= 0; });
  }

  // Rapor akhir as plain text, after the lab's own report, for Copy semua teks.
  function teksRapor(cfg, rec) {
    var L = [], own = cfg && typeof cfg.teksRapor === "function" ? String(cfg.teksRapor() || "") : "";
    var good = yangBagus(rec), bad = tigaTerbesar(rec), q = (cfg && cfg.refleksi) || [];
    if (own) L.push(own, "");
    L.push(KATA.rapor.toUpperCase(), "", KATA.bagus);
    if (good.length) good.forEach(function (g) { L.push("- " + g.apa); }); else L.push(KATA.belumBagus);
    L.push("", KATA.tiga);
    if (bad.length) bad.forEach(function (e, i) { L.push((i + 1) + ". " + e.apa + " " + isi(KATA.terjadi, { n: e.n }) + (e.saran ? " " + KATA.lakukan + " " + e.saran : "")); });
    else L.push(KATA.tanpaSalah);
    if (q.length) { L.push("", KATA.refleksi); q.forEach(function (x, i) { L.push((i + 1) + ". " + x); }); }
    return L.join("\n");
  }

  /* The look: one set of colours, system fonts, 44 px to tap, every name lk-. */
  var F = "system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif";
  var CSS =
    ".lk-q{position:fixed;right:12px;bottom:12px;z-index:9000;width:48px;height:48px;padding:0;border:0;border-radius:50%;background:#17202B;color:#fff;font:700 22px/48px " + F + ";box-shadow:0 3px 10px rgba(23,32,43,.3);cursor:pointer}" +
    ".lk-q:focus{outline:3px solid #F2C14E;outline-offset:2px}" +
    ".lk-layer{position:fixed;top:0;right:0;bottom:0;left:0;z-index:9001;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,32,43,.55)}" +
    ".lk-sheet{display:flex;flex-direction:column;width:100%;max-width:520px;max-height:88vh;background:#F1F2EC;color:#17202B;border-radius:12px 12px 0 0;font:16px/1.5 " + F + ";text-align:left;box-shadow:0 -6px 24px rgba(23,32,43,.3)}" +
    "@media (min-width:600px){.lk-layer{align-items:center;padding:16px}.lk-sheet{border-radius:12px}}" +
    "@media (prefers-reduced-motion:no-preference){.lk-sheet{animation:lk-up .18s ease-out}}" +
    "@keyframes lk-up{from{transform:translateY(24px)}to{transform:none}}" +
    ".lk-head{display:flex;align-items:flex-end;gap:2px;padding:4px 4px 0 8px;border-bottom:1px solid #CDD1C2}" +
    ".lk-tab{min-height:44px;padding:0 12px;border:0;border-bottom:3px solid transparent;background:none;color:#4A5563;font:700 16px " + F + ";cursor:pointer}" +
    ".lk-tab[aria-selected=true]{color:#17202B;border-bottom-color:var(--lk-warna,#17202B)}" +
    ".lk-x{margin-left:auto;align-self:center;min-width:44px;min-height:44px;border:0;background:none;color:#17202B;font:26px/1 " + F + ";cursor:pointer}" +
    ".lk-body{overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:14px 16px 18px;padding-bottom:calc(18px + env(safe-area-inset-bottom,0px))}" +
    ".lk-sheet h2{margin:0 0 8px;font-size:20px;line-height:1.25}.lk-sheet h3{margin:14px 0 4px;font-size:16px}" +
    ".lk-sheet p,.lk-card p{margin:0 0 10px}.lk-small{font-size:14px;color:#4A5563}" +
    ".lk-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}" +
    ".lk-btn{min-height:44px;padding:8px 16px;border:1px solid #8E9685;border-radius:8px;background:#FBFBF7;color:#17202B;font:600 16px " + F + ";cursor:pointer}" +
    ".lk-btn.lk-go{background:#17202B;border-color:#17202B;color:#fff}" +
    ".lk-link{min-height:44px;padding:8px 0;border:0;background:none;color:#2547C8;font:16px " + F + ";text-decoration:underline;cursor:pointer}" +
    ".lk-in{display:block;box-sizing:border-box;width:100%;min-height:44px;padding:8px 10px;border:1px solid #8E9685;border-radius:8px;background:#fff;color:#17202B;font:16px " + F + "}" +
    ".lk-dl{margin:10px 0 0}.lk-dl dt{margin-top:12px;font-weight:700}.lk-dl dd{margin:2px 0 0}" +
    ".lk-list{margin:0 0 6px;padding-left:20px}.lk-list li{margin:4px 0}" +
    ".lk-card{box-sizing:border-box;max-width:68ch;margin:14px 0;padding:12px 14px 14px;background:#FBFBF7;color:#17202B;border:1px solid #CDD1C2;border-top:4px solid var(--lk-warna,#17202B);border-radius:8px;font:16px/1.5 " + F + ";text-align:left}" +
    ".lk-card h3{margin:0 0 2px;font-size:18px;line-height:1.3}.lk-card h4{margin:12px 0 4px;font-size:15px}.lk-card .lk-kick{margin:0}" +
    ".lk-ok{color:#1B6B4A}.lk-part{color:#8A5A00}.lk-no{color:#A32020}" +
    ".lk-copy{display:block;box-sizing:border-box;width:100%;min-height:140px;margin-top:8px;padding:8px;border:1px solid #CDD1C2;border-radius:6px;background:#fff;color:#17202B;font:13px/1.4 ui-monospace,Menlo,Consolas,monospace}";

  /* ---- On a page ---------------------------------------------------------- */
  var cfg = null, rec = kosong(), qBtn = null, layer = null, sheet = null, body = null, back = null;
  var tab = "cara", step = 0, rules = false, cari = "", overflow = "";

  function doc() { return root && root.document; }
  function el(tag, cls, text) {
    var e = doc().createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function button(cls, text, run) { var b = el("button", cls, text); b.type = "button"; b.onclick = run; return b; }
  function key() { return "labkit." + cfg.id + ".v1"; }
  function load() { try { rec = bacaCatatan(root.localStorage.getItem(key())); } catch (e) { rec = kosong(); } }
  function save() { try { root.localStorage.setItem(key(), JSON.stringify(rec)); } catch (e) { /* private mode: this visit only */ } }
  function colour(n) { if (cfg && cfg.warna) try { n.style.setProperty("--lk-warna", cfg.warna); } catch (e) { /* the kit's own colour */ } }

  // The lab's block: { id, nama, warna, sapaan, bawah, langkah, aturan(), kamus, refleksi, teksRapor() }.
  function pasang(c) {
    if (!c || !c.id) throw new Error("LabKit.pasang needs an id");
    cfg = c;
    load();
    var d = doc();
    if (!d) return api;
    if (!d.getElementById("lk-css")) {
      var st = el("style");
      st.id = "lk-css";
      st.textContent = CSS;
      (d.head || d.documentElement).appendChild(st);
    }
    if (!qBtn) {
      qBtn = button("lk-q", "?", function () { buka("cara"); });
      qBtn.setAttribute("aria-label", KATA.tanya);
      qBtn.title = KATA.tanya;
    }
    var up = 12 + (Number(c.bawah) || 0);
    qBtn.style.bottom = up + "px";
    qBtn.style.bottom = "calc(" + up + "px + env(safe-area-inset-bottom, 0px))";
    function ready() {
      if (!qBtn.parentNode) d.body.appendChild(qBtn);
      if (!rec.dilihat) buka("cara");
    }
    if (d.body) ready(); else d.addEventListener("DOMContentLoaded", ready);
    return api;
  }

  function buka(t, istilah) {
    var d = doc();
    if (!cfg || !d) return;
    tab = t === "kamus" ? "kamus" : "cara";
    if (tab === "cara") { step = 0; rules = !(cfg.langkah && cfg.langkah.length); }
    cari = istilah ? String(istilah) : "";
    if (!layer) {
      back = d.activeElement;
      layer = el("div", "lk-layer");
      colour(layer);
      sheet = el("div", "lk-sheet");
      sheet.setAttribute("role", "dialog");
      sheet.setAttribute("aria-modal", "true");
      layer.appendChild(sheet);
      layer.addEventListener("click", function (e) { if (e.target === layer) tutup(); });
      layer.addEventListener("keydown", keys);
      d.body.appendChild(layer);
      overflow = d.documentElement.style.overflow;
      d.documentElement.style.overflow = "hidden";
    }
    draw();
  }
  // Closing by any route counts as seen; focus goes back where it was.
  function tutup() {
    if (!layer) return;
    var d = doc(), to = back && back.parentNode && back.focus ? back : qBtn;
    layer.parentNode.removeChild(layer);
    layer = sheet = body = back = null;
    d.documentElement.style.overflow = overflow;
    if (!rec.dilihat) { rec.dilihat = true; save(); }
    try { to.focus(); } catch (e) { /* nothing to give focus back to */ }
  }
  function keys(e) {
    if (e.key === "Escape" || e.key === "Esc") { e.preventDefault(); tutup(); return; }
    if (e.key !== "Tab") return;
    var all = sheet.querySelectorAll("button,input,textarea"), a = all[0], z = all[all.length - 1];
    if (e.shiftKey && doc().activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && doc().activeElement === z) { e.preventDefault(); a.focus(); }
  }
  function draw() {
    sheet.innerHTML = "";
    sheet.setAttribute("aria-label", tab === "kamus" ? KATA.kamus : KATA.cara);
    var head = el("div", "lk-head"), x;
    head.setAttribute("role", "tablist");
    [["cara", KATA.cara], ["kamus", KATA.kamus]].forEach(function (p) {
      var b = button("lk-tab", p[1], function () { if (tab !== p[0]) buka(p[0]); });
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(tab === p[0]));
      head.appendChild(b);
    });
    head.appendChild(x = button("lk-x", "\u00d7", tutup));
    x.setAttribute("aria-label", KATA.tutup);
    sheet.appendChild(head);
    sheet.appendChild(body = el("div", "lk-body"));
    if (tab === "kamus") drawKamus(); else drawCara();
  }
  function list(items, tag) {
    var l = el(tag || "ul", "lk-list");
    items.forEach(function (t) { l.appendChild(typeof t === "string" ? el("li", "", t) : t); });
    return l;
  }
  function drawCara() {
    var L = cfg.langkah || [], r = el("div", "lk-row"), go;
    if (rules) {
      body.appendChild(el("h2", "", KATA.aturan));
      (typeof cfg.aturan === "function" ? cfg.aturan() || [] : []).forEach(function (p) {
        if (p.judul) body.appendChild(el("h3", "", p.judul));
        if (p.teks) body.appendChild(el("p", "", p.teks));
        if (p.isi && p.isi.length) body.appendChild(list(p.isi));
      });
      if (L.length) r.appendChild(button("lk-btn", KATA.keLangkah, function () { rules = false; draw(); }));
      r.appendChild(go = button("lk-btn lk-go", KATA.tutup, tutup));
    } else {
      var last = step === L.length - 1;
      body.appendChild(el("p", "lk-small", isi(KATA.langkah, { n: step + 1, jumlah: L.length })));
      body.appendChild(el("h2", "", L[step].judul));
      body.appendChild(el("p", "", L[step].teks));
      if (!last) r.appendChild(button("lk-btn", KATA.lewati, tutup));
      if (step > 0) r.appendChild(button("lk-btn", KATA.kembali, function () { step--; draw(); }));
      r.appendChild(go = button("lk-btn lk-go", last ? KATA.mulai : KATA.lanjut, function () { if (last) tutup(); else { step++; draw(); } }));
    }
    body.appendChild(r);
    if (!rules && typeof cfg.aturan === "function") body.appendChild(button("lk-link", KATA.aturan, function () { rules = true; draw(); }));
    go.focus();
  }
  function drawKamus() {
    var all = cfg.kamus || [];
    if (!all.length) { body.appendChild(el("p", "", KATA.kamusKosong)); return; }
    var input = el("input", "lk-in"), out = el("div");
    input.type = "search";
    input.value = cari;
    input.placeholder = KATA.cari;
    input.setAttribute("aria-label", KATA.cari);
    body.appendChild(input);
    body.appendChild(out);
    function fill() {
      out.innerHTML = "";
      var found = cariKamus(all, input.value), dl = el("dl", "lk-dl");
      if (!found.length) { out.appendChild(el("p", "lk-small", KATA.tidakAda)); return; }
      found.forEach(function (t) {
        var dd = el("dd", "", t.arti);
        if (t.contoh) dd.appendChild(el("div", "lk-small", KATA.contoh + " " + t.contoh));
        dl.appendChild(el("dt", "", t.istilah));
        dl.appendChild(dd);
      });
      out.appendChild(dl);
    }
    input.addEventListener("input", function () { cari = input.value; fill(); });
    fill();
    input.focus();
  }

  // Puts node before o.sebelum, or at the end of o.di, in place of an earlier one of its kind.
  function place(node, o, kind) {
    var parent = o.sebelum ? o.sebelum.parentNode : o.di, i, c;
    if (!parent) return node;
    for (i = parent.children.length - 1; i >= 0; i--) {
      c = parent.children[i];
      if (c !== o.sebelum && (" " + c.className + " ").indexOf(" " + kind + " ") >= 0) parent.removeChild(c);
    }
    if (o.sebelum) parent.insertBefore(node, o.sebelum); else parent.appendChild(node);
    return node;
  }

  // u: { misi, judul, hasil, nilai, butir: [{ ok, apa, kenapa, bobot, saran }], tips, berubah: [], di | sebelum }
  function umpan(u) {
    var why = periksaUmpan(u);
    if (why) { if (root && root.console) root.console.warn("LabKit.umpan: " + why); return null; }
    if (!cfg) return null;
    rec = catat(rec, u, Date.now());
    save();
    if (!doc()) return null;
    var res = hasilDari(u), card = el("section", "lk-card lk-umpan"), h, order = urutKenapa(u.butir), tip = pilihTips(u);
    colour(card);
    card.setAttribute("role", "status");
    card.setAttribute("aria-label", KATA.umpan);
    card.appendChild(el("p", "lk-small lk-kick", KATA.umpan + (u.judul ? " \u00b7 " + u.judul : "")));
    card.appendChild(h = el("h3", res === "benar" ? "lk-ok" : res === "sebagian" ? "lk-part" : "lk-no", KATA[res]));
    if (u.nilai) h.appendChild(el("span", "lk-small", " \u00b7 " + u.nilai));
    if (order.length) {
      var more = [];
      card.appendChild(el("h4", "", KATA.kenapa));
      card.appendChild(list(order.map(function (b, i) {
        var li = el("li");
        li.appendChild(el("span", b.ok ? "lk-ok" : "lk-no", b.ok ? "\u2713 " : "\u2717 "));
        li.appendChild(doc().createTextNode(baris(b)));
        if (i >= 4) { li.hidden = true; more.push(li); }
        return li;
      })));
      if (more.length) {
        var open = false, t = button("lk-link", KATA.lihatSemua, function () {
          open = !open;
          more.forEach(function (li) { li.hidden = !open; });
          t.textContent = open ? KATA.sembunyikan : KATA.lihatSemua;
        });
        card.appendChild(t);
      }
    }
    if (tip) { card.appendChild(el("h4", "", KATA.tips)); card.appendChild(el("p", "", tip)); }
    if (u.berubah && u.berubah.length) { card.appendChild(el("h4", "", KATA.berubah)); card.appendChild(list(u.berubah)); }
    return place(card, u, "lk-umpan");
  }

  // o: { di | sebelum }. The three parts and Copy semua teks, after the lab's own report.
  function rapor(o) {
    o = o || {};
    if (!cfg || !doc()) return null;
    var box = el("section", "lk-card lk-rapor"), good = yangBagus(rec), bad = tigaTerbesar(rec), q = cfg.refleksi || [];
    var ta = el("textarea", "lk-copy"), note = el("p", "lk-small"), row = el("div", "lk-row");
    colour(box);
    box.appendChild(el("h3", "", KATA.rapor));
    box.appendChild(el("h4", "", KATA.bagus));
    box.appendChild(good.length ? list(good.map(function (g) { return g.apa; })) : el("p", "lk-small", KATA.belumBagus));
    box.appendChild(el("h4", "", KATA.tiga));
    box.appendChild(bad.length ? list(bad.map(function (e) {
      var li = el("li");
      li.appendChild(el("b", "", e.apa));
      li.appendChild(el("div", "lk-small", isi(KATA.terjadi, { n: e.n })));
      if (e.saran) li.appendChild(el("div", "", KATA.lakukan + " " + e.saran));
      return li;
    }), "ol") : el("p", "lk-small", KATA.tanpaSalah));
    if (q.length) { box.appendChild(el("h4", "", KATA.refleksi)); box.appendChild(list(q, "ol")); }
    ta.readOnly = true;
    ta.value = teksRapor(cfg, rec);
    ta.setAttribute("aria-label", KATA.rapor);
    row.appendChild(button("lk-btn lk-go", KATA.salin, function () {
      var done = false;
      ta.focus(); ta.select();
      try { ta.setSelectionRange(0, ta.value.length); done = doc().execCommand("copy"); } catch (e) { done = false; }
      if (!done && root.navigator && root.navigator.clipboard) { root.navigator.clipboard.writeText(ta.value); done = true; }
      note.textContent = done ? KATA.tersalin : KATA.salinManual;
    }));
    box.appendChild(row);
    box.appendChild(note);
    box.appendChild(ta);
    return place(box, o, "lk-rapor");
  }

  // For the lab's Export and Import (PANDUAN.md, P8). A file made before the
  // kit existed has no record: impor() leaves things as they are and says false.
  function ekspor() { return JSON.parse(JSON.stringify(rec)); }
  function impor(r) {
    var next = parse(r);
    if (!next) return false;
    rec = next;
    if (cfg) save();
    return true;
  }

  var api = {
    versi: 1, KATA: KATA, MAX: MAX,
    pasang: pasang, buka: buka, tutup: tutup, umpan: umpan, rapor: rapor, ekspor: ekspor, impor: impor,
    // The parts that need no page, for lab-kit/tests.js.
    _: { isi: isi, kosong: kosong, bacaCatatan: bacaCatatan, catat: catat, tigaTerbesar: tigaTerbesar, yangBagus: yangBagus,
         periksaUmpan: periksaUmpan, hasilDari: hasilDari, urutKenapa: urutKenapa, baris: baris, pilihTips: pilihTips,
         urutKamus: urutKamus, cariKamus: cariKamus, teksRapor: teksRapor, CSS: CSS }
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.LabKit = api;
})(typeof window !== "undefined" ? window : null);
