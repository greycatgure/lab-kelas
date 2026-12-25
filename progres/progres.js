/* Progres Lab: saves each student's progress in every game to the lecturer's
   database, and brings a save back on another device. How a new game joins in:
   progres/README.md. The game never needs this file: without it, or without a
   connection, everything still works and stays on the device. */
(function (root) {
  "use strict";

  /* ---- How to read each game's save ----------------------------------------
     A reader takes the parsed save and gives { status, selesai, total, skor,
     ringkas }, or null when nothing has been played. It only reads. */
  function n(v) { return typeof v === "number" && isFinite(v) ? v : 0; }
  function banyak(a) { return Array.isArray(a) ? a.length : 0; }
  function batas(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function rata(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; }
  function hasil(selesai, total, skor, ringkas, tuntas) {
    return { status: (tuntas === undefined ? selesai >= total : tuntas) ? "selesai" : "jalan", selesai: selesai, total: total,
             skor: skor === null ? null : Math.round(skor), ringkas: ringkas };
  }
  // Six labs keep { v: 1, m: { id: { score, attempts } } }. bobot: the weights of the missions, when the lab has them.
  function misi(awalan, total, kata, bobot, satuan) {
    return function (s) {
      if (s.v !== 1 || !s.m || typeof s.m !== "object") return null;
      var ada = 0, skor = 0;
      for (var k = 1; k <= total; k++) {
        var m = s.m[awalan + k];
        if (m && (m.attempts >= 1 || m.score > 0)) { ada++; skor += n(m.score) * (bobot ? bobot[k - 1] / 100 : 1); }
      }
      if (!ada) return null;
      return hasil(ada, total, skor, ada + " dari " + total + " " + kata + ", " + (bobot ? "nilai " : "") + Math.round(skor) + (satuan ? " " + satuan : ""));
    };
  }
  var BACA = {
    "copywriting-seo": { kunci: "labtigaengine.v1", baca: misi("m", 10, "misi", null, "XP") },
    "perancangan-web": { kunci: "ruangrancang.v1", baca: misi("r", 8, "misi", [8, 10, 14, 18, 10, 14, 14, 12]) },
    "perancangan-web-lanjutan": { kunci: "studiokode.v1", baca: misi("k", 10, "tantangan", null, "poin") },
    "kesekretariatan": { kunci: "mejasekretaris.v1", baca: misi("t", 7, "tugas", [11, 11, 16, 18, 18, 13, 13]) },
    "kewirausahaan": { kunci: "ruangusaha.v1", baca: misi("w", 10, "misi", [10, 10, 10, 10, 10, 10, 10, 10, 10, 10]) },
    "analitik-prepost": { kunci: "labanalitik.v1", baca: function (s) {
      if (s.v !== 1 || !(s.step >= 1)) return null;
      var t = Math.min(4, Math.floor(s.step));
      if (t < 2 && !s.nama && !s.kasus && !s.kanal && !(s.pre && s.pre.start)) return null;
      return hasil(t >= 4 ? 4 : t - 1, 4, null, "Tahap " + t + " dari 4");
    } },
    "pemasaran-digital": { kunci: "studioumkm.v1", baca: function (s) {
      if (s.versi !== 1 || !s.mitraId || !s.skor) return null;
      var a = s.selesai ? 10 : batas(Math.floor(n(s.misiKe)), 0, 10);
      return hasil(a, 10, null, a + " dari 10 misi" + (banyak(s.lencana) ? ", " + s.lencana.length + " lencana" : ""), !!s.selesai);
    } },
    "kas-kecil": { kunci: "laciKasKecil.v2", baca: function (s) {
      if (s.v !== 2 || typeof s.tahap !== "string") return null;
      var t = banyak(s.plan) || 20, a = s.tahap === "selesai" ? t : batas(Math.floor(n(s.ev)), 0, t);
      if (s.tahap === "mulai" && !a) return null;
      return hasil(a, t, null, (s.tahap === "dipecat" ? "Diberhentikan, " : "") + a + " dari " + t + " permintaan" + (n(s.sp) ? ", SP " + s.sp : ""), s.tahap === "selesai");
    } },
    "hitung-kios": { kunci: "hitungKios.v1", baca: function (s) {
      if (s.v !== 1 || !s.hasil) return null;
      var a = 0, b = 0;
      for (var k = 1; k <= 6; k++) { var h = s.hasil["r" + k]; if (h && typeof h === "object") { a++; b += batas(n(h.bintang), 0, 3); } }
      return a ? hasil(a, 6, b, a + " dari 6 ronde, " + b + " dari 18 bintang") : null;
    } },
    "mesin-kantor": { kunci: "ruangMesin.v1", baca: function (s) {
      if (s.v !== 1 || !Array.isArray(s.log) || (s.tahap === "mulai" && !s.log.length)) return null;
      var L = s.log, rasio = function (f) { return rata(L.map(f)); }, benar = function (k) { return function (x) { return x[k] ? 1 : 0; }; };
      var rw = (s.rawat || []).map(function (r) { return r.ok ? 1 : 0; }).concat(s.riwayat ? [s.riwayat.ok ? 1 : 0] : []);
      var tul = s.tulis && s.tulis.cek ? s.tulis.cek.filter(Boolean).length / 5 : 0, sp = n(s.sp);
      var j = Math.round(20 * rasio(benar("kel"))) + Math.round(30 * (0.35 * rasio(benar("puncak")) + 0.65 * rasio(function (x) { return n(x.poin) / 8; }))) +
        Math.round(20 * rasio(benar("risiko"))) + Math.round(20 * (0.5 * rasio(benar("bersih")) + 0.5 * (rw.reduce(function (a, c) { return a + c; }, 0) / 4))) +
        Math.round(10 * (0.4 * rasio(benar("biaya")) + 0.6 * tul));
      var nilai = Math.max(0, Math.min(sp >= 2 ? 74 : sp === 1 ? 89 : 100, j - sp * 12)), tuntas = s.tahap === "selesai", a = Math.min(6, L.length);
      return hasil(a, 6, tuntas ? nilai : null, (s.tahap === "dipecat" ? "Diberhentikan, " : "") + "tahun ke-" + (n(s.tahun) || 1) + ", " + a + " dari 6 usulan" + (tuntas ? ", nilai " + nilai : "") + (sp ? ", SP " + sp : ""), tuntas);
    } },
    "lintas-platform": { kunci: "studio-lintas-v1", baca: function (s) {
      if (!s.tim || !s.poin) return null;
      var B = { bedah: 10, pilar: 20, tulis: 20, utas: 15, analitik: 15, rencana: 10, tantangan: 10 }, m = 0, a = 0;
      Object.keys(B).forEach(function (k) { if (s.poin[k] !== undefined) a++; m += batas(n(s.poin[k]), 0, B[k]); });
      var v = Math.round(m * (0.7 + 0.3 * batas(n(s.percaya), 0, 100) / 100));
      return hasil(a, 7, v, "Tim " + String(s.tim).slice(0, 30) + ", " + a + " dari 7 tahap, nilai " + v);
    } },
    // Its save holds the student's own HTML file, and the page promises that file is never sent. Only the summary is.
    "misi-terindeks": { kunci: "misi-terindeks-v5", tanpaData: true, baca: function (s) {
      if (!s.html) return null;
      var a = batas(Math.floor(n(s.langkah)), 0, 17);
      return hasil(a, 17, null, a >= 17 ? "Semua langkah dibuka" : "Langkah " + a + " dari 17");
    } },
    "detektif-deploy": { kunci: "detektif-deploy-v1", baca: function (s) {
      if (!s.hasil) return null;
      var k = Object.keys(s.hasil), v = 0; k.forEach(function (i) { v += n(s.hasil[i] && s.hasil[i].total); });
      if (!k.length && !s.main) return null;
      return hasil(Math.min(5, k.length), 5, v, k.length + " dari 5 kasus, nilai " + v + " dari 550");
    } },
    "agensi-kata": { kunci: "agensi-kata", baca: function (s) {
      if (!Array.isArray(s.history) || !s.phase || s.phase === "start") return null;
      var a = Math.min(3, s.history.length), seo = Math.round(rata(s.history.map(function (h) { return n(h.S); }))), juri = Math.round(rata(s.history.map(function (h) { return n(h.Q); })));
      return hasil(a, 3, a ? (seo + juri) / 2 : null, "Main sendiri, " + a + " dari 3 ronde" + (a ? ", SEO " + seo + ", juri " + juri : ""), s.phase === "final");
    } },
    // The class game: its results are in its own Sheet, and its save holds the team's key, which must stay on the device.
    "agensi-pemasaran": { kunci: "agensi-pemasaran-v1", ikut: ["agensi-pemasaran-solo-v1", "agensi-pemasaran-mode"], tanpaData: true, baca: function (s) {
      return s.me && s.me.tim ? hasil(0, 0, null, "Ikut tim " + String(s.me.tim).slice(0, 60), false) : null;
    } },
    "revisi-wix": { kunci: "labrevisi-done", baca: langkah(24) },
    "website-claude": { kunci: "labclaude-done", baca: langkah(21) }
  };
  function langkah(total) { return function (s) { return Array.isArray(s) && s.length ? hasil(Math.min(total, s.length), total, null, s.length + " dari " + total + " langkah") : null; }; }

  function ringkasan(lab, mentah) {
    var b = BACA[lab], s;
    if (!b || !mentah) return null;
    try { s = JSON.parse(mentah); return s && typeof s === "object" ? b.baca(s) : null; } catch (e) { return null; }
  }
  function sidik(t) { var h = 5381, i = t.length; while (i) h = (h * 33) ^ t.charCodeAt(--i); return (h >>> 0).toString(36) + "." + t.length; }

  if (typeof module !== "undefined" && module.exports) { module.exports = { BACA: BACA, ringkasan: ringkasan, sidik: sidik }; return; }

  /* ---- On the page ---- */
  var doc = root.document, skrip = doc.currentScript, API, LAB;
  try {
    API = new URL("api.php", skrip.src).href;
    LAB = (root.location.pathname.replace(/index\.html$/, "").match(/([a-z0-9-]+)\/$/) || [])[1];
  } catch (e) { return; }
  var KANTOR = "kantor", diKantor = skrip.getAttribute("data-lab") === KANTOR;      // loaded by the 3D office on the menu page
  if (diKantor) LAB = KANTOR;
  if (!LAB || !/^https?:$/.test(root.location.protocol)) return;
  // A new game names its own save on the script line; no reader is needed when it calls Progres.lapor().
  if (skrip.getAttribute("data-kunci")) BACA[LAB] = { kunci: skrip.getAttribute("data-kunci"), ikut: (skrip.getAttribute("data-ikut") || "").split(" ").filter(Boolean), baca: function () { return null; } };
  // Inside the office a game is in a frame, and the office itself says who is signed in.
  var bingkai = false;
  try { bingkai = root.parent !== root && !!root.parent.KantorOffice; } catch (e) { bingkai = false; }

  var CATATAN = "progres-lab.v1", diLapor = null, sibuk = false, hidup = false, pesan = "";
  function baca(k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } }
  function tulis(k, v) { try { if (v === null) root.localStorage.removeItem(k); else root.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function catatan() { var c = null; try { c = JSON.parse(baca(CATATAN)); } catch (e) { c = null; } return c && typeof c === "object" ? { akun: c.akun || null, milik: c.milik || null, kirim: c.kirim || {}, lapor: c.lapor || {}, kunci: c.kunci || {}, alat: c.alat || acak() } : { akun: null, milik: null, kirim: {}, lapor: {}, kunci: {}, alat: acak() }; }
  function acak() { var a = new Uint8Array(8); root.crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
  function ubah(f) { var c = catatan(); f(c); tulis(CATATAN, JSON.stringify(c)); return c; }

  function panggil(aksi, isi, cepat) {
    var b = JSON.stringify(Object.assign({ aksi: aksi }, isi || {}));
    return root.fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: b, cache: "no-store", keepalive: !!cepat && b.length < 60000 })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j.ok) return j; var e = new Error(j.pesan || "Gagal"); e.jenis = j.jenis; e.dariServer = true; throw e; });
  }

  /* Where a game keeps its save. A game that reports by itself (Progres.lapor) is
     only known on its own page, so its keys are noted for the other pages. */
  function tempat(lab, c) { return BACA[lab] || (c.kunci[lab] ? { kunci: c.kunci[lab][0], ikut: c.kunci[lab].slice(1) } : null); }
  function kunciDari(b) { return [b.kunci, "labkit." + b.kunci].concat(b.ikut || []); }
  // What a game has on this device now: its summary and its save (the game's own key, the kit's record of it, and what goes with it).
  function keadaan(lab, c) {
    var b = tempat(lab, c), m = b ? baca(b.kunci) : null, r = (c.lapor && c.lapor[lab]) || ringkasan(lab, m), data = null;
    if (!r || (!b && lab !== LAB)) return null;
    // What it is worth for the badges (lencana.js): the best so far goes along, also when the game was started over.
    if (root.Lencana && root.Lencana.ATURAN.lab[lab]) { root.Lencana.catat(lab, root.Lencana.ukur(lab, m, r)); r = Object.assign({}, r, { mutu: root.Lencana.mutu(lab) }); }
    if (b && m !== null && !b.tanpaData) { var k = {}; kunciDari(b).forEach(function (x) { var v = baca(x); if (v !== null) k[x] = v; }); data = JSON.stringify({ v: 1, k: k }); }
    return { r: r, data: data, sidik: sidik(JSON.stringify(r) + "|" + (data || "")) };
  }
  function semuaLab(c) { var o = {}; Object.keys(BACA).concat(Object.keys(c.lapor)).forEach(function (l) { o[l] = 1; }); return Object.keys(o); }
  function kosongkan() {
    var c = catatan();
    semuaLab(c).forEach(function (l) { var b = tempat(l, c); if (b) kunciDari(b).forEach(function (x) { tulis(x, null); }); });
    tulis("lencana-lab.v1", null);
    ubah(function (x) { x.lapor = {}; x.kunci = {}; });
  }

  // Sends whatever changed, one game after another. Failing is fine: it is tried again later.
  function kirim(cepat) {
    var c = catatan();
    if (!hidup || !c.akun || (sibuk && !cepat)) return Promise.resolve();
    var antre = semuaLab(c).filter(function (l) { var k = keadaan(l, c); return k && !(c.kirim[l] && c.kirim[l].s === k.sidik); });
    if (cepat) antre = antre.filter(function (l) { return l === LAB; });
    if (!antre.length) return Promise.resolve();
    sibuk = true;
    return antre.reduce(function (p, l) {
      return p.then(function () {
        var c2 = catatan(), k = keadaan(l, c2), token = c2.akun && c2.akun.token;
        if (!k || !token) return;
        return panggil("simpan", { token: token, lab: l, status: k.r.status, selesai: k.r.selesai, total: k.r.total, skor: k.r.skor, ringkas: k.r.ringkas, mutu: k.r.mutu || null, data: k.data, alat: c2.alat, dasar: c2.kirim[l] ? c2.kirim[l].v : 0 }, cepat)
          .then(function (j) { ubah(function (x) { if (x.akun && x.akun.token === token) x.kirim[l] = { s: k.sidik, v: j.versi }; }); });
      }).catch(function (e) { if (!e.dariServer || e.jenis === "masuk") throw e; if (e.jenis === "bentrok" && l === LAB) root.setTimeout(cekLain, 50); });
    }, Promise.resolve()).then(function () { sibuk = false; pesan = ""; gambar(); }, function (e) {
      sibuk = false;
      if (e.jenis === "masuk") ubah(function (x) { x.akun = null; }); else pesan = "Belum tersambung. Progres tetap aman di perangkat ini.";
      gambar();
    });
  }

  // A save from another device that this device has not seen: offered, never taken by itself.
  function cekLain() {
    var c = catatan();
    if (!c.akun) return Promise.resolve();
    return panggil("lihat", { token: c.akun.token, alat: c.alat }).then(function (j) {
      ingat(j.lab);
      var s = j.lab[LAB], k = keadaan(LAB, catatan()), d = c.kirim[LAB];
      if (!s || !s.ada || !s.lain || !BACA[LAB] || BACA[LAB].tanpaData) return;
      var diam = !k || (d && d.s === k.sidik);                    // nothing here that the server lacks
      if (diam && (!d || s.versi > d.v)) tawar(s);
      else if (!diam && (!d || s.versi > d.v)) { tawar(s, true); return true; }
    }).then(function (tahan) { return tahan; }, function (e) { if (e.jenis === "masuk") { ubah(function (x) { x.akun = null; }); gambar(); } });
  }
  function ambil() {
    var c = catatan();
    return panggil("ambil", { token: c.akun.token, lab: LAB }).then(function (j) {
      var d = JSON.parse(j.data), b = BACA[LAB];
      Object.keys(d.k).forEach(function (k) { if (kunciDari(b).indexOf(k) >= 0) tulis(k, d.k[k]); });
      ubah(function (x) { var k = keadaan(LAB, x); x.kirim[LAB] = { s: k ? k.sidik : "", v: j.versi }; });
      tahan = true; root.location.reload();
    });
  }

  /* ---- The strip at the top of the page, apart from the game's own styles ---- */
  var KATA = "Nama, NPM, kelas, dan hasil permainanmu disimpan untuk dosen.";
  var tuan, akar, tahan = false;
  function el(tag, isi, kelas) { var e = doc.createElement(tag); if (kelas) e.className = kelas; if (isi) e.textContent = isi; return e; }
  function tombol(isi, f, kelas) { var b = el("button", isi, kelas); b.type = "button"; b.onclick = f; return b; }
  function pasang() {
    tuan = doc.createElement("div"); tuan.id = "progres-lab"; akar = tuan.attachShadow({ mode: "open" });
    var g = el("style"); g.textContent =
      ":host{all:initial;display:block;position:relative;z-index:12}@media print{:host{display:none}}*{box-sizing:border-box;font-family:Inter,'Segoe UI',system-ui,Roboto,Arial,sans-serif}" +
      ".b{display:flex;gap:6px 12px;align-items:center;justify-content:center;background:#fff8dc;color:#121212;border-bottom:2px solid #121212;font-size:14px;line-height:1.35;padding:6px 14px}.b b{font-weight:700}" +
      "button{font-size:15px;font-weight:800;border-radius:12px;border:2px solid #121212;min-height:44px;padding:0 16px;cursor:pointer;background:#b9f45c;color:#121212}.b a{color:#121212;font-weight:700;font-size:14px;text-decoration:none;min-height:40px;display:flex;align-items:center;flex:none}.b span{flex:0 1 auto;min-width:0}a:focus-visible{outline:3px solid #7aa2ff;outline-offset:2px}.b button{font-size:14px;min-height:40px;flex:none}.b button.p{padding:0 6px}button.p{border-color:transparent;background:transparent;color:inherit;text-decoration:underline}" +
      "button:focus-visible,input:focus-visible{outline:3px solid #7aa2ff;outline-offset:2px}button:disabled{opacity:.5}" +
      ".m{position:fixed;inset:0;z-index:2147483000;background:rgba(18,18,18,.6);display:flex;align-items:center;justify-content:center;padding:14px}.s{background:#fff;color:#121212;border:3px solid #121212;border-radius:22px;padding:20px;width:100%;max-width:420px;max-height:92vh;overflow:auto;font-size:16px;line-height:1.5}" +
      ".s h2{font-size:21px;margin:0 0 6px;line-height:1.2}.s p{margin:0 0 10px}.s label{display:block;font-weight:700;margin:12px 0 4px;font-size:15px}.s input{width:100%;font-size:16px;padding:11px 12px;border:2px solid #121212;border-radius:12px;background:#fff;color:#121212}" +
      ".r{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}.g{color:#b4232c;font-weight:700;min-height:24px;margin-top:10px}.k{font-size:14px;color:#5c5a55}";
    akar.appendChild(g); akar.appendChild(el("div", "", "b")); akar.appendChild(el("div", "", "w"));
    doc.body.insertBefore(tuan, doc.body.firstChild);
    root.addEventListener("resize", tinggi);
    // Keys typed in the form must not reach the game's shortcuts.
    ["keydown", "keyup", "keypress"].forEach(function (t) { tuan.addEventListener(t, function (e) { e.stopPropagation(); }); });
  }
  // How high the strip is, for a game that fills the whole screen and has to start below it.
  function tinggi() { doc.documentElement.style.setProperty("--progres-lab", tuan.offsetHeight + "px"); }
  function gambar() {
    if (!akar) return;
    root.setTimeout(tinggi, 0);
    var b = akar.querySelector(".b"), c = catatan(); b.textContent = "";
    b.style.display = bingkai && c.akun && !pesan ? "none" : "";
    if (!bingkai && !doc.querySelector(".pulang")) { var pulang = el("a", "\u2190 Kantor"); pulang.href = "../#kantor=" + LAB; b.appendChild(pulang); }
    if (!c.akun) { b.appendChild(el("span", "Simpan progresmu untuk dosen dan perangkat lain.")); b.appendChild(tombol("Masuk", function () { formulir(); })); return; }
    var t = el("span", pesan ? pesan + " " : "Progres tersimpan atas nama "); if (!pesan) t.appendChild(el("b", c.akun.nama));
    b.appendChild(t); b.appendChild(tombol("Keluar", keluar, "p"));
  }
  function lembar(judul, isi) {
    var w = akar.querySelector(".w"), dulu = doc.activeElement; w.textContent = "";
    var m = el("div", "", "m"), s = el("div", "", "s"); s.setAttribute("role", "dialog"); s.setAttribute("aria-modal", "true"); s.setAttribute("aria-label", judul);
    s.appendChild(el("h2", judul)); isi.forEach(function (x) { s.appendChild(x); }); m.appendChild(s); w.appendChild(m); tuan.style.zIndex = "2147483000";      // over whatever the game itself has open
    m.onkeydown = function (e) { if (e.key === "Escape") tutup(); };
    s.tutup = function () { try { dulu.focus(); } catch (e) { /* gone */ } };
    var f = s.querySelector("input,button"); if (f) f.focus();
    return s;
  }
  function tutup() { akar.querySelector(".w").textContent = ""; tuan.style.zIndex = ""; }
  function baris(anak) { var r = el("div", "", "r"); anak.forEach(function (a) { r.appendChild(a); }); return r; }
  function kotak(nama, id, o) { var l = el("label", nama); l.htmlFor = id; var i = el("input"); i.id = id; Object.keys(o).forEach(function (k) { i.setAttribute(k, o[k]); }); return [l, i]; }

  // Asked once a visit in every game: a student who says "Nanti saja" plays on, and is asked again next time.
  var NANTI = "progres-lab.nanti." + LAB;
  function sudahDitanya() { try { return root.sessionStorage.getItem(NANTI) === "1"; } catch (e) { return true; } }
  function nanti() { try { root.sessionStorage.setItem(NANTI, "1"); } catch (e) { /* private mode */ } }
  function formulir() {
    nanti();
    var f = el("form"), salah = el("p", "", "g"); salah.setAttribute("role", "alert");
    var npm = kotak("NPM", "npm", { autocomplete: "username", autocapitalize: "characters", maxlength: 30, required: "" });
    var pin = kotak("PIN 6 angka", "pin", { type: "password", inputmode: "numeric", maxlength: 6, autocomplete: "current-password", required: "" });
    var nama = kotak("Nama lengkap", "nama", { autocomplete: "name", maxlength: 120 }), kelas = kotak("Kelas", "kelas", { maxlength: 30, autocapitalize: "characters" });
    var baru = el("div"); baru.hidden = true; nama.concat(kelas).forEach(function (x) { baru.appendChild(x); });
    var ya = tombol("Masuk"); ya.type = "submit"; ya.onclick = null;
    var ganti = tombol("Baru pertama kali? Daftar", function () { mode(baru.hidden); }, "p");
    var ket = el("p", "", "k");
    function mode(daftar) {
      baru.hidden = !daftar; ya.textContent = daftar ? "Daftar" : "Masuk"; ganti.textContent = daftar ? "Sudah punya PIN? Masuk" : "Baru pertama kali? Daftar";
      ket.textContent = daftar ? "Buat PIN 6 angka yang mudah kamu ingat, dan jangan pakai PIN bank atau HP. " + KATA : KATA + " Tanpa masuk, kamu tetap bisa main, tapi dosen tidak bisa melihat progresmu."; salah.textContent = "";
    }
    npm.forEach(function (x) { f.appendChild(x); }); f.appendChild(baru); pin.forEach(function (x) { f.appendChild(x); });
    f.appendChild(salah); f.appendChild(baris([ya, tombol("Nanti saja", tutup, "p")])); f.appendChild(ganti); f.appendChild(ket); mode(!catatan().milik);
    f.onsubmit = function (e) {
      e.preventDefault(); salah.textContent = "";
      var isi = { npm: npm[1].value, pin: pin[1].value.trim(), daftar: !baru.hidden };
      if (!baru.hidden) { isi.nama = nama[1].value; isi.kelas = kelas[1].value; }
      ya.disabled = true;
      masuk(isi).then(function (h) {
        ya.disabled = false;
        if (h.campur) campur(h); else { tutup(); gambar(); cekLain().then(function (t) { if (!t) kirim(); }); }
      }, function (x) {
        ya.disabled = false; if (x.jenis === "daftar") mode(true);
        salah.textContent = x.dariServer ? x.message : "Tidak tersambung. Cek internet, lalu coba lagi.";
      });
    };
    lembar("Simpan progres", [f]);
  }
  function terima(j) {
    ubah(function (c) {
      if (!c.milik || c.milik.npm !== j.npm) c.kirim = {};
      c.akun = { token: j.token, npm: j.npm, nama: j.nama, kelas: j.kelas || "" }; c.milik = { npm: j.npm, nama: j.nama };
    });
  }
  /* Signs in or registers. Resolves with { akun }, or, when somebody else's games
     are still on this device, with { campur: their name, akun, lanjut(), batal() }:
     their save must not be recorded under the new name. */
  function masuk(isi) {
    return panggil("masuk", isi).then(function (j) {
      var c = catatan(), akun = { npm: j.npm, nama: j.nama, kelas: j.kelas || "", baru: !!j.baru };
      if (c.milik && c.milik.npm !== j.npm && semuaLab(c).some(function (l) { return keadaan(l, c); }))
        return { campur: c.milik.nama, akun: akun, lanjut: function () { kosongkan(); terima(j); }, batal: function () { panggil("keluar", { token: j.token }).catch(function () {}); } };
      terima(j);
      return { akun: akun };
    });
  }
  function campur(h) {
    lembar("Perangkat ini dipakai " + h.campur, [
      el("p", "Progres permainan " + h.campur + " masih ada di perangkat ini. Kosongkan dulu supaya tidak tercatat atas namamu."),
      el("p", "Progres yang sudah tersimpan di akun " + h.campur + " tidak ikut terhapus.", "k"),
      baris([tombol("Kosongkan dan masuk", function () { h.lanjut(); tahan = true; root.location.reload(); }), tombol("Batal", function () { h.batal(); tutup(); }, "p")])
    ]);
  }
  function keluar() {
    return kirim().then(function () {
      var c = catatan(); if (c.akun) panggil("keluar", { token: c.akun.token }).catch(function () {});
      ubah(function (x) { x.akun = null; }); pesan = ""; gambar();
    });
  }
  function tawar(s, beda) {
    lembar("Ada progres dari perangkat lain", [
      el("p", "Yang tersimpan di akunmu: " + s.ringkas + "."),
      el("p", beda ? "Di perangkat ini ada progres yang berbeda. Pilih salah satu. Yang tidak dipilih akan tertimpa." : "Mau melanjutkan dari sana?"),
      baris([tombol(beda ? "Pakai yang di akun" : "Lanjutkan", function () { ambil().catch(function () { tutup(); }); }),
             tombol(beda ? "Pakai yang di perangkat ini" : "Tidak, mulai di sini", function () { ubah(function (c) { c.kirim[LAB] = { s: beda ? "" : (c.kirim[LAB] || {}).s || "", v: s.versi }; }); tutup(); kirim(); }, "p")])
    ]);
  }

  /* ---- Badges (lencana.js): told as soon as they are earned, also without a server. */
  var lencana = null;
  function muatLencana() {
    return lencana = lencana || new Promise(function (jadi) {
      if (root.Lencana) return jadi(root.Lencana);
      var s = doc.createElement("script"); s.src = API.replace(/api\.php$/, "lencana.js");
      s.onload = function () { jadi(root.Lencana || null); }; s.onerror = function () { jadi(null); };
      doc.head.appendChild(s);
    });
  }
  function ingat(lab) { if (root.Lencana) Object.keys(lab || {}).forEach(function (l) { root.Lencana.catat(l, lab[l].mutu); }); }
  var tadi = null;
  function cekLencana() {
    var L = root.Lencana, b = tempat(LAB, catatan()), kini = (b ? baca(b.kunci) : "") + "|" + JSON.stringify(catatan().lapor[LAB] || "");
    if (!L || kini === tadi) return;
    var awal = tadi === null; tadi = kini;
    if (awal) root.Progres.lencana().then(function () { L.umumkan(L.kabar()); }); else { keadaan(LAB, catatan()); L.umumkan(L.kabar()); }
  }

  /* For new games: Progres.lapor({ selesai: 2, total: 5, skor: 40, ringkas: "2 dari 5 level", tuntas: false }) */
  var siap = null;
  root.Progres = {
    lapor: function (o) {
      if (!o || typeof o !== "object") return;
      var t = Math.max(0, n(o.total)), a = batas(n(o.selesai), 0, t);
      ubah(function (c) {
        c.lapor[LAB] = hasil(a, t, typeof o.skor === "number" ? o.skor : null, String(o.ringkas || a + " dari " + t), o.tuntas === undefined ? t > 0 && a >= t : !!o.tuntas);
        if (o.mutu) c.lapor[LAB].mutu = o.mutu;       // { n, j }: the mark and the skills, when the game measures them itself
        if (BACA[LAB] && skrip.getAttribute("data-kunci")) c.kunci[LAB] = [BACA[LAB].kunci].concat(BACA[LAB].ikut || []);
      });
      kirim();
    },
    /* For the office (kantor/office.js), which has a sign-in of its own:
       siap()     true when the database answers
       akun()     { npm, nama, kelas } of whoever is signed in, or null
       baca(lab)  a game's progress on this device: { status, selesai, total, skor, ringkas }, or null
       lihat()    the progress in the database, for every game: { lab: { selesai, total, ringkas, … } }
       ambil()    the office's own save from the database (its keys and their texts), or null */
    siap: function () { return siap || Promise.resolve(false); },
    akun: function () { var a = catatan().akun; return a ? { npm: a.npm, nama: a.nama, kelas: a.kelas || "" } : null; },
    masuk: masuk, keluar: keluar, kirim: function () { return kirim(); },
    baca: function (lab) { var k = keadaan(lab, catatan()); return k ? k.r : null; },
    lihat: function () { var c = catatan(); return c.akun ? panggil("lihat", { token: c.akun.token, alat: c.alat }).then(function (j) { ingat(j.lab); return j.lab; }) : Promise.resolve({}); },
    // Everything this device knows, measured for the badges. Resolves with Lencana, or null when it could not be loaded.
    lencana: function () { return muatLencana().then(function (L) { if (L) { var c = catatan(); semuaLab(c).forEach(function (l) { keadaan(l, c); }); } return L; }); },
    ambil: function () {
      var c = catatan();
      return c.akun ? panggil("ambil", { token: c.akun.token, lab: LAB }).then(function (j) {
        ubah(function (x) { x.kirim[LAB] = { s: "", v: j.versi }; });       // seen: what this device sends next is newer
        return JSON.parse(j.data).k;
      }, function () { return null; }) : Promise.resolve(null);
    }
  };

  function mulai() {
    var L = muatLencana();
    if (!diKantor && LAB !== "lencana") L.then(function (ada) { if (ada) { cekLencana(); root.setInterval(function () { if (!doc.hidden) cekLencana(); }, 3000); } });
    siap = Promise.all([panggil("hidup"), L]).then(function () {
      hidup = true;
      function terbuka() { return !!akar && !!akar.querySelector(".m"); }
      if (diKantor) kirim();
      else {
        pasang(); gambar();
        cekLain().then(function (t) { if (!t) kirim(); });
        if (!catatan().akun && !sudahDitanya()) formulir();
      }
      root.setInterval(function () { if (!doc.hidden && !terbuka()) kirim(); }, 20000 + Math.random() * 8000);   // slow and spread out: the hosting takes few requests a second from one Wi-Fi
      root.addEventListener("pagehide", function () { if (!tahan && !terbuka()) kirim(true); });
      doc.addEventListener("visibilitychange", function () { if (doc.hidden && !tahan && !terbuka()) kirim(true); });
      return true;
    }, function () { return false; /* no server here (the GitHub copy, or offline): the game goes on alone */ });
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", mulai); else mulai();
})(typeof window !== "undefined" ? window : this);
