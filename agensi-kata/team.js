/* Agensi Kata — team play in class (student side).
   The lecturer opens and closes each phase; this page asks the server for the
   class's state every few seconds and shows the screen for the current phase. */
(function () {
  "use strict";
  // The class server is api.php beside this file. Classes made before 23 Dec 2026 are still in the Google Sheet; a class that api.php does not know is looked for there.
  var SERVER_URL = new URL("api.php", document.currentScript.src).href;
  var SERVER_LAMA = "https://script.google.com/macros/s/AKfycbwxcNzvbyd-QD3jsJCB3JkG47xYqBtjCrY3EG2VaaagnTgkF_OHn_ZyiETHpxwkYwUb/exec";
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]api=1/.test(location.search)) SERVER_URL = "/api";
  var A = window.AK, D = window.GAME_DATA, E = window.ENGINE, app = document.getElementById("app");
  var esc = A.esc, fmt = A.fmt, pct = A.pct, toast = A.toast, brief = A.brief;
  var KEY = "agensi-kata-tim", LAST = "agensi-kata-terakhir", T = { sess: null, st: null, key: "", offset: 0, tanya: 0, nama: null, poll: null, saveT: null, draft: null, busy: false, again: false, gagal: 0, putus: false, flush: null };
  var STEPS12 = [["bid", "Pitch"], ["pj", "Juri pitch"], ["shop", "Riset"], ["write", "Tulis"], ["review", "Juri"], ["report", "Laporan"]];
  var STEPS3 = [["email", "Email klien"], ["shop", "Riset"], ["write", "Revisi"], ["review", "Juri"], ["report", "Laporan"]];

  /* Every failure says which kind it is: putus (no answer: try again) or jenis
     (the server refused: sesi, kelas, tutup, tahap...). A request that hangs is
     given up after 30 seconds, so that one lost answer never stops the game. */
  function call(action, params, opt) {
    opt = opt || {};
    var lama = opt.lama !== undefined ? opt.lama : !!(T.sess && T.sess.lama), ctl = window.AbortController ? new AbortController() : null;
    var t = ctl && setTimeout(function () { ctl.abort(); }, 30000), body = JSON.stringify({ action: action, params: params });
    return fetch(lama ? SERVER_LAMA : SERVER_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: body, signal: ctl ? ctl.signal : undefined, keepalive: !!opt.keepalive && body.length < 60000 })
      .then(function (r) { return r.json(); }).catch(function () { var e = new Error("Koneksi terputus. Cek internet, lalu coba lagi."); e.putus = true; throw e; })
      .then(function (j) {
        clearTimeout(t);
        if (j.ok) return j.data;
        var e = new Error(j.error || "Server sedang sibuk."); e.putus = !j.refused;
        e.jenis = j.jenis || (/Sesi tidak dikenali/.test(e.message) ? "sesi" : /Kode kelas tidak ditemukan/.test(e.message) ? "kelas" : /sudah ditutup oleh dosen/.test(e.message) && !/Tahap/.test(e.message) ? "tutup" : /Tahap ini/.test(e.message) ? "tahap" : "");
        throw e;
      }).catch(function (e) { clearTimeout(t); throw e; });
  }
  // For everything a student sends: a lost connection is tried again, twice, before saying so.
  function kirim(action, params) {
    var n = 0;
    return (function coba() { return call(action, params).catch(function (e) { if (!e.putus || ++n > 2) throw e; return new Promise(function (r) { setTimeout(r, 1200 * n); }).then(coba); }); })();
  }
  /* What to show. The server keeps it ready in a plain file for each student (see
     api.php): reading that is quick for a whole class on one Wi-Fi. Once a minute,
     and when the file is missing or refuses, the server itself is asked. */
  function berkas(token) {
    if (T.nama && T.nama.token === token) return Promise.resolve(T.nama.url);
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)).then(function (h) {
      T.nama = { token: token, url: new URL("langsung/" + Array.prototype.map.call(new Uint8Array(h), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("") + ".json", SERVER_URL).href }; return T.nama.url;
    });
  }
  function keadaan(paksa) {
    var kini = Date.now();
    if (paksa || T.sess.lama || !(window.crypto && crypto.subtle) || !/api\.php$/.test(SERVER_URL) || kini >= T.tanya || kini < T.tanya - 90000) { T.tanya = kini + 50000 + Math.random() * 30000; return call("state", auth({})); }
    var ctl = window.AbortController ? new AbortController() : null, t = ctl && setTimeout(function () { ctl.abort(); }, 12000);
    return berkas(T.sess.token).then(function (u) { return fetch(u, { cache: "no-store", signal: ctl ? ctl.signal : undefined }); }).then(function (r) {
      if (!r.ok) throw 0; var jam = r.headers.get("date"); return r.json().then(function (j) { clearTimeout(t); if (!j.ok) throw 0; j.data.now = jam; return j.data; });
    }).catch(function (e) { clearTimeout(t); if (e !== 0 && !(e instanceof SyntaxError)) { var x = new Error("Koneksi terputus."); x.putus = true; throw x; } return call("state", auth({})); });
  }
  function auth(extra) { var o = { kode: T.sess.kode, token: T.sess.token }; for (var k in extra) o[k] = extra[k]; return o; }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(T.sess)); } catch (e) {} }
  function fail(e) { toast(e.message || "Koneksi bermasalah. Coba lagi."); if (e.jenis === "tahap" || e.jenis === "sesi" || e.jenis === "tutup") { T.paksa = true; refresh(true); } }

  /* ---- join ------------------------------------------------------------- */
  function open() {
    window.TEAM_ON = true;
    T.sess = load();
    if (T.sess && T.sess.token) return start();
    vJoin();
  }
  function terakhir() { try { return JSON.parse(localStorage.getItem(LAST)) || {}; } catch (e) { return {}; } }
  function vJoin(info) {
    bar(null); var akhir = terakhir();
    app.innerHTML = '<form class="card" id="tf" style="max-width:560px;margin:0 auto"><h2 style="font-size:28px">Main tim di kelas</h2>' +
      '<div class="field"><label for="tk">Kode kelas</label><input id="tk" autocomplete="off" style="text-transform:uppercase"' + (info ? " readonly" : "") + ' value="' + esc(info ? info.kode : akhir.kode || "") + '"></div>' +
      (info ? '<div class="field"><label for="tn2">Nama lengkap</label><input id="tn2" maxlength="40" autocomplete="name" value="' + esc(same(akhir.kode, info.kode) ? akhir.nama : "") + '"><span class="hint">Pernah masuk kelas ini? Tulis nama yang sama. Kamu kembali ke agensi dan tulisanmu yang tadi.</span></div>' +
        '<div class="field"><label for="tag">Agensimu</label><select id="tag" style="min-height:48px;border:2px solid var(--ink);border-radius:12px;padding:0 12px;background:var(--paper);color:var(--ink);font-size:16px"><option value="">Pilih agensi</option>' + info.agensi.map(function (a) { return '<option value="' + esc(a) + '"' + (same(akhir.kode, info.kode) && same(akhir.agensi, a) ? " selected" : "") + ">" + esc(a) + "</option>"; }).join("") + "</select></div>" : "") +
      '<p id="tsalah" role="alert" style="color:#b4232c;font-weight:700;margin:0 0 10px"></p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" id="tgo">' + (info ? "Masuk" : "Cari kelas") + '</button><button class="btn ghost" id="tback" type="button">Kembali</button></div></form>';
    var go = document.getElementById("tgo"), salah = function (e) { go.disabled = false; go.textContent = info ? "Masuk" : "Cari kelas"; document.getElementById("tsalah").textContent = e.message; };
    document.getElementById("tback").onclick = function () { if (info) return vJoin(); window.TEAM_ON = false; A.home(); };
    document.getElementById("tf").onsubmit = function (ev) {
      ev.preventDefault(); var kode = document.getElementById("tk").value.trim().toUpperCase(); if (go.disabled) return;
      if (!kode) return salah(new Error("Tulis kode kelas dari dosen."));
      go.disabled = true; go.textContent = "Tunggu sebentar\u2026"; document.getElementById("tsalah").textContent = "";
      if (!info) return void cari(kode).then(function (i) { vJoin(i); }).catch(salah);
      var nama = document.getElementById("tn2").value.trim(), agensi = document.getElementById("tag").value;
      call("join", { kode: kode, nama: nama, agensi: agensi }, { lama: !!info.lama }).then(function (r) {
        masuk(kode, r, !!info.lama); if (agensi && !same(agensi, r.agensi)) toast("Kamu sudah terdaftar di agensi " + r.agensi + ". Kamu kembali ke sana.");
        start();
      }).catch(salah);
    };
  }
  function same(a, b) { return String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase(); }
  function cari(kode) {
    return call("classInfo", { kode: kode }, { lama: false }).catch(function (e) {
      if (e.jenis !== "kelas") throw e;
      return call("classInfo", { kode: kode }, { lama: true }).then(function (i) { i.lama = true; return i; }, function (x) { throw x.jenis === "tutup" ? x : e; });
    });
  }
  function masuk(kode, r, lama) {
    T.sess = { kode: kode, token: r.token, nama: r.nama, agensi: r.agensi, lama: lama }; keep();
    try { localStorage.setItem(LAST, JSON.stringify({ kode: kode, nama: r.nama, agensi: r.agensi })); } catch (e) {}
  }
  function start() { T.gagal = 0; T.putus = false; if (!T.st) kabar("Menyambung ke kelas " + T.sess.kode, "Tunggu sebentar."); refresh(true); clearInterval(T.poll); T.poll = setInterval(function () { if (!document.hidden) refresh(false); }, 5000); }
  function leave() { clearInterval(T.poll); if (T.flush) T.flush(); T.sess = null; T.st = null; T.key = ""; try { localStorage.removeItem(KEY); } catch (e) {} window.TEAM_ON = false; A.home(); }
  // A plain message instead of a class screen. The page goes on asking the server, so the game comes back by itself.
  function kabar(judul, isi, keluar) {
    T.key = "";
    app.innerHTML = '<div class="card" style="max-width:560px;margin:0 auto"><h2 style="font-size:26px">' + esc(judul) + '</h2><p role="status">' + esc(isi) + '</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" id="klagi">Coba sekarang</button>' + (keluar ? '<button class="btn ghost" id="kout">Masuk kelas lain</button>' : "") + "</div></div>";
    document.getElementById("klagi").onclick = function () { T.paksa = true; refresh(true); };
    if (keluar) document.getElementById("kout").onclick = function () { clearInterval(T.poll); T.sess = null; T.st = null; try { localStorage.removeItem(KEY); } catch (e) {} vJoin(); };
  }
  function pita(on) {   // a strip while the connection is gone; the screen and what was typed stay
    var p = document.getElementById("putus");
    if (on && !p) { p = document.createElement("div"); p.id = "putus"; p.setAttribute("role", "status"); p.style.cssText = "position:sticky;top:0;z-index:30;background:#ffd23f;color:#121212;padding:8px 14px;font-weight:700;text-align:center"; p.textContent = "Koneksi terputus. Menyambung lagi, tulisanmu aman di perangkat ini."; app.parentNode.insertBefore(p, app); }
    if (!on && p) p.remove();
  }

  function refresh(force) {
    if (!T.sess) return;
    if (T.busy) { T.again = T.again || !!force; return; }
    T.busy = true; var sess = T.sess, langsung = T.paksa; T.paksa = false;
    keadaan(langsung).then(function (s) {
      T.busy = false; T.gagal = 0; pita(false);
      if (!window.TEAM_ON || T.sess !== sess) return;   // the student opened the menu or left while this was on its way
      if (T.again) { T.again = false; force = true; }
      if (s.now) T.offset = Date.parse(s.now) - Date.now();
      var key = s.ronde + "|" + s.tahap + "|" + (s.isLead && (s.tahap === "bid" || s.tahap === "shop") ? 1 : 0), changed = key !== T.key, prev = T.st;      // a new lead must not redraw the page of somebody who is writing
      T.st = s; bar(s);
      if (prev && prev.ronde === s.ronde && s.ronde && prev.lead !== s.lead) toast(s.isLead ? "Kamu ditunjuk dosen menjadi account lead ronde ini." : "Account lead ronde ini sekarang " + s.lead + ".");
      if (changed || (force && s.tahap !== "write")) { T.key = key; T.draft = null; T.flush = null; clearTimeout(T.saveT); render(); if (changed) window.scrollTo(0, 0); lapor(s); }
      else if (s.tahap === "shop" || s.tahap === "join" || (s.tahap === "bid" && !s.isLead) || s.tahap === "report") { var x = function (o) { return JSON.stringify(Object.assign({}, o, { now: 0 })); }; if (x(prev) !== x(s)) render(); }
    }).catch(function (e) {
      T.busy = false; if (!window.TEAM_ON || T.sess !== sess) return;
      if (e.jenis === "sesi") return balik(sess);
      pita(false);
      if (e.jenis === "tutup") { if (T.st || T.key !== "tutup") { T.st = null; bar(null); kabar("Kelas " + sess.kode + " sedang ditutup", "Dosen menutup kelas ini. Kalau dibuka lagi, halaman ini kembali sendiri.", true); T.key = "tutup"; } return; }
      // Joined before the move to the new server: that class may still be in the Google Sheet.
      if (e.jenis === "kelas" && sess.lama === undefined) { sess.lama = true; keep(); return refresh(true); }
      if (e.jenis === "kelas") { T.st = null; bar(null); return kabar("Kelas " + sess.kode + " tidak ditemukan", "Kelas ini sudah dihapus, atau kodenya berubah. Tanyakan kode yang baru ke dosen.", true); }
      T.gagal++; if (T.st) { if (T.gagal > 1) pita(true); } else kabar("Belum tersambung ke kelas " + sess.kode, "Server belum menjawab. Halaman ini mencoba lagi setiap 5 detik.", true);
    });
  }
  // The server does not know this device's key any more: take the seat back by name, without asking the student.
  function balik(sess) {
    T.busy = true;
    call("join", { kode: sess.kode, nama: sess.nama, agensi: sess.agensi }).then(function (r) { T.busy = false; if (T.sess !== sess) return; masuk(sess.kode, r, !!sess.lama); T.paksa = true; refresh(true); })
      .catch(function (e) { T.busy = false; if (T.sess !== sess || !window.TEAM_ON) return; T.st = null; bar(null); kabar("Belum bisa masuk lagi", e.message, true); });
  }
  // Tells Progres Lab how far this student is in the class game.
  function lapor(s) {
    if (!window.Progres || !s.ronde) return;
    var g = s.nilai, h = s.hasil, sudah = s.tahap === "final" ? 3 : s.tahap === "report" ? s.ronde : s.ronde - 1;
    window.Progres.lapor({ selesai: sudah, total: 3, skor: g ? g.akhir : h ? Math.round((h.S + h.Q) / 2) : undefined, tuntas: s.tahap === "final", ringkas: "Kelas " + s.kelas + ", agensi " + s.agensi + ", " + sudah + " dari 3 ronde" + (g ? ", nilai akhir " + g.akhir : h ? ", SEO " + h.S + ", juri " + h.Q : "") });
  }

  /* ---- top bar ------------------------------------------------------------ */
  function bar(s) {
    var st = document.getElementById("steps"), bd = document.getElementById("budget");
    if (!s) { st.innerHTML = '<span class="on">Main tim</span>'; bd.textContent = ""; return; }
    if (s.tahap === "join" || s.tahap === "final") st.innerHTML = '<span class="on">' + (s.tahap === "join" ? "Menunggu mulai" : "Hasil akhir") + "</span>";
    else {
      var steps = s.ronde === 3 ? STEPS3 : STEPS12, idx = steps.findIndex(function (x) { return x[0] === s.tahap; });
      st.innerHTML = '<span class="on">Ronde ' + s.ronde + "</span>" + steps.map(function (x, i) { return '<span class="' + (i === idx ? "on" : i < idx ? "done" : "") + '">' + x[1] + "</span>"; }).join("");
    }
    bd.textContent = esc(s.agensi) + " · Kas Rp" + fmt(s.kas, 1) + " jt";
  }
  setInterval(function () {
    if (!window.TEAM_ON) return;
    var el = document.getElementById("timer"), s = T.st;
    if (!s || !s.sampai) { el.textContent = ""; return; }
    var left = Math.floor((Date.parse(s.sampai) - (Date.now() + T.offset)) / 1000);
    el.textContent = (left < 0 ? "waktu habis " : "⏱ ") + (left < 0 ? "" : String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0"));
    el.classList.toggle("late", left < 0);
  }, 1000);

  /* ---- screens ------------------------------------------------------------- */
  function render() {
    var s = T.st;
    if (s.tahap !== "write") T.flush = null;
    ({ join: vWait, bid: vBid, pj: vPj, shop: vShop, write: vWrite, review: vReview, report: vReport, email: vEmail, final: vFinal })[s.tahap]();
  }
  function head(title, sub) { return '<h2 style="font-size:clamp(24px,3.4vw,34px)">' + title + "</h2>" + (sub ? '<p class="mut">' + sub + "</p>" : ""); }
  function teamLine(s) { return '<p class="mut" style="font-size:14px;margin:4px 0 0">Tim ' + esc(s.agensi) + ": " + s.tim.map(function (n) { return n === s.lead ? "<b>" + esc(n) + " (account lead)</b>" : esc(n); }).join(", ") + "</p>"; }
  function briefCard(id, extra) {
    var b = brief(id);
    return '<div class="card" style="margin-top:14px"><span class="tag" style="background:var(--blue)">' + esc(b.sector) + '</span><h3 style="font-size:22px;margin-top:8px">' + esc(b.brand) + '</h3><dl style="margin:10px 0 0;display:grid;gap:8px">' +
      [["Situasi", b.situation], ["Tujuan", b.goal], ["Topik", b.area], ["Nada", b.tone], ["Anggaran", "Rp" + b.fee[0] + "–" + b.fee[1] + " jt"]].map(function (x) { return '<div><dt class="mut" style="font-size:13px;font-weight:600">' + x[0] + "</dt><dd style=\"margin:0\">" + esc(x[1]) + "</dd></div>"; }).join("") + "</dl>" + (extra || "") + "</div>";
  }

  function vWait() {
    var s = T.st;
    app.innerHTML = head("Halo, " + esc(s.nama) + "!", "Kamu masuk di kelas " + esc(s.kelas) + ". Tunggu dosen memulai ronde 1.") + teamLine(s) +
      '<div class="card" style="margin-top:16px"><h3 style="font-size:20px">Cara bermain</h3><ol style="margin:8px 0 0;padding-left:20px;line-height:1.7"><li>Account lead mengirim pitch dan harga untuk satu dari dua klien. Tiap klien menerima maksimal 3 agensi.</li><li>Semua menilai pitch agensi lain (ya/tidak, tanpa nama).</li><li>Account lead membeli riset dari kas tim.</li><li>Setiap anggota menulis satu artikel lengkap, minimal 300 kata. Tidak bisa menempel teks. AI hanya untuk riset, dan wajib dideklarasikan.</li><li>Setiap orang menilai 3 artikel agensi lain tanpa tahu penulisnya.</li><li>Laporan: posisi, tayangan, klik, CTR, konversi. Ronde 3: klien membalas email dan kalian merevisi artikel yang sama.</li></ol>' +
      '<p class="mut" style="font-size:14px;margin:10px 0 0">Nilai akhir: 60% individu (SEO, nilai juri, pitch, perbaikan, kredibilitas juri) + 40% tim.</p></div>' +
      '<p style="margin-top:14px"><button class="btn ghost" id="out">Keluar dari kelas ini</button></p>';
    document.getElementById("out").onclick = leave;
  }

  function vBid() {
    var s = T.st, mine = s.tawaran;
    var lead = s.isLead ? '<div class="card" style="margin-top:16px;background:color-mix(in srgb,var(--yel) 22%,var(--paper))"><h3 style="font-size:20px">Kirim penawaran (account lead)</h3>' +
      '<div class="field"><label for="bk">Klien</label><select id="bk" style="min-height:48px;border:2px solid var(--ink);border-radius:12px;padding:0 12px;background:var(--paper);font-size:16px">' + s.klien.map(function (id) { return '<option value="' + id + '"' + (mine && mine.klien === id ? " selected" : "") + ">" + esc(brief(id).brand) + "</option>"; }).join("") + "</select></div>" +
      '<div class="field"><label for="bf">Harga tawaran (juta rupiah)</label><input id="bf" type="number" inputmode="numeric" value="' + (mine ? mine.fee : "") + '"><span class="hint" id="bfh"></span></div>' +
      '<div class="field"><label for="bp">Kalimat pitch</label><textarea id="bp" style="min-height:96px">' + esc(mine ? mine.pitch : "") + '</textarea><span class="hint">Sebut nama klien, masalahnya, rencana konkret, dan alasan memilih agensimu. 12–40 kata.</span></div>' +
      '<button class="btn" id="bs">' + (mine ? "Perbarui penawaran" : "Kirim penawaran") + "</button>" + (mine ? '<span class="tag" style="background:var(--lime);margin-left:10px">Terkirim</span>' : "") + "</div>"
      : '<div class="card" style="margin-top:16px"><p style="margin:0">Account lead ronde ini: <b>' + esc(s.lead) + "</b>. Diskusikan klien, harga, dan pitch bersama timmu.</p>" + (mine ? '<p style="margin:8px 0 0"><span class="tag" style="background:var(--lime)">Penawaran terkirim</span> ' + esc(brief(mine.klien).brand) + " · Rp" + mine.fee + " jt<br>“" + esc(mine.pitch) + "”</p>" : "") + "</div>";
    app.innerHTML = head("Ronde " + s.ronde + ": dua klien mencari agensi", "Lima agensi berebut dua klien. Kalah tender: reputasi −5, biaya pitch Rp1 jt, dan dipindah ke klien lain dengan harga terendah.") + teamLine(s) + s.klien.map(function (id) { return briefCard(id); }).join("") + lead;
    if (s.isLead) {
      var hint = function () { var b = brief(document.getElementById("bk").value); document.getElementById("bfh").textContent = "Anggaran klien Rp" + b.fee[0] + "–" + b.fee[1] + " jt."; };
      document.getElementById("bk").onchange = hint; hint();
      document.getElementById("bs").onclick = function () {
        kirim("bid", auth({ klien: document.getElementById("bk").value, fee: +document.getElementById("bf").value, pitch: document.getElementById("bp").value })).then(function () { toast("Penawaran terkirim."); T.key = ""; refresh(false); }).catch(fail);
      };
    }
  }

  function vPj() {
    var s = T.st, Qs = [["masalah", "Menjawab masalah klien?"], ["rencana", "Ada rencana yang jelas?"], ["pilih", "Saya akan memilih agensi ini?"]];
    app.innerHTML = head("Juri pitch", "Nama agensi disembunyikan. Jawab ya atau tidak dengan jujur: jawaban yang jauh dari juri lain menurunkan kredibilitasmu.") +
      (s.pitches.length ? s.pitches.map(function (p, i) {
        return '<div class="piece"><span class="code">Pitch ' + esc(p.kode) + '</span> <span class="mut" style="font-size:14px">Klien: ' + esc(brief(p.klien).brand) + '</span><p style="font-size:17px;margin:10px 0">“' + esc(p.pitch) + "”</p>" +
          Qs.map(function (q) { return '<div class="rate"><b>' + q[1] + '</b><div class="opts">' + ["Ya", "Tidak"].map(function (v) { return '<button type="button" style="width:auto;padding:0 18px" data-i="' + i + '" data-q="' + q[0] + '" data-v="' + v + '" aria-pressed="' + (p.jawab[q[0]] === v) + '">' + v + "</button>"; }).join("") + "</div></div>"; }).join("") + "</div>";
      }).join("") : '<div class="card"><p style="margin:0">Belum ada pitch untuk dinilai.</p></div>') +
      '<p class="mut" style="margin-top:14px">Jawaban tersimpan setiap kali kamu menekan tombol. Tunggu dosen membuka tahap berikutnya.</p>';
    app.querySelectorAll(".rate button").forEach(function (el) {
      el.onclick = function () {
        var p = s.pitches[+el.dataset.i]; p.jawab[el.dataset.q] = el.dataset.v;
        el.parentElement.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === el); });
        kirim("vote", auth({ pitch: p.kode, jawab: p.jawab })).catch(fail);
      };
    });
  }

  function allocLine(s) {
    var al = s.alokasi, b = brief(al.client);
    var tag = al.none ? '<span class="tag" style="background:var(--pink)">Tidak mengirim penawaran</span>' : al.lost ? '<span class="tag" style="background:var(--pink)">Kalah tender</span>' : '<span class="tag" style="background:var(--lime)">Pitch diterima</span>';
    return "<div>" + tag + '</div><h3 style="font-size:24px;margin-top:10px">Klien: ' + esc(b.brand) + "</h3><p>" +
      (al.lost || al.none ? (al.wanted ? esc(brief(al.wanted).brand) + " memilih agensi lain. " : "") + "Kalian dipindah ke " + esc(b.brand) + " dengan harga terendah Rp" + al.fee + " jt. Reputasi −5 dan biaya pitch Rp1 jt. " : "Kontrak Rp" + al.fee + " jt. ") +
      "Pesaing di klien ini: <b>" + (s.saingan.map(esc).join(", ") || "belum ada") + "</b>.</p>" +
      (al.none ? "" : '<p class="mut" style="font-size:14px;margin:0">Nilai pitch ' + al.pitch + "/100: rubrik " + al.rubric + " + juri " + al.peer + "% menjawab ya.</p>");
  }
  function vShop() {
    var s = T.st, b = brief(s.alokasi.client), mult = s.ronde === 3 ? 2 : 1;
    app.innerHTML = (s.ronde === 3 ? head("Riset tambahan (biaya kilat ×2)", "Data dari ronde 2 tetap kalian miliki.") : allocLine(s)) + teamLine(s) +
      '<div class="shop">' + D.shop.map(function (it) {
        var own = s.riset[it.id], p = it.price * mult;
        return '<div class="item ' + (own ? "bought" : "") + '"><div><h3 style="font-size:18px">' + esc(it.name) + '</h3><p style="margin:6px 0 0;font-size:15px">' + esc(it.desc) + '</p></div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="p num">' + (own ? "✓ Dimiliki" : "Rp" + p + " jt") + "</span>" + (own || !s.isLead ? "" : '<button class="btn ghost" data-buy="' + it.id + '"' + (s.kas < p ? " disabled" : "") + ">Beli</button>") + "</div></div>";
      }).join("") + "</div>" + (s.isLead ? "" : '<p class="mut">Hanya account lead (' + esc(s.lead) + ") yang membeli. Diskusikan bersama.</p>") + A.researchPanels(b, s.riset) +
      '<p class="mut">Tunggu dosen membuka tahap menulis.</p>';
    app.querySelectorAll("[data-buy]").forEach(function (el) { el.onclick = function () { el.disabled = true; kirim("buy", auth({ item: el.dataset.buy })).then(function () { refresh(false); }).catch(fail); }; });
  }

  function vWrite() {
    var s = T.st, b = brief(s.alokasi.client), dkey = "ak-draft-" + s.kelas + "-" + s.ronde + "-" + s.nama.toLowerCase(), local = null;
    try { local = JSON.parse(localStorage.getItem(dkey)); } catch (e) {}
    var serverWords = (s.post.body || "").length, p = T.draft || (T.draft = JSON.parse(JSON.stringify(local && (local.body || "").length > serverWords ? local : s.post))), ai = { v: s.ai || "" };
    var mail = s.ronde === 3 && s.email ? '<div class="mail" style="margin-bottom:16px"><div class="h"><b>Dari: ' + esc(b.brand) + "</b> · " + esc(s.email.subj) + '</div><div class="b">' + esc(s.email.body) + '<p class="mut" style="margin:8px 0 0;font-size:14px">Yang perlu diperbaiki: ' + esc(s.email.fix) + "</p></div></div>" : "";
    app.innerHTML = mail + '<div class="desk"><div class="card editor"><h2 style="font-size:24px">' + (s.ronde === 3 ? "Revisi artikel" : "Artikel untuk " + esc(b.brand)) + '</h2><p class="mut" style="margin:6px 0 0;font-size:15px">' + esc(b.goal) + " Nada: " + esc(b.tone) + "</p>" +
      A.FIELDS.map(function (f) { var k = f[0]; return '<div class="field"><label for="f-' + k + '">' + f[1] + "</label>" + (f[2] === "input" ? '<input id="f-' + k + '" data-k="' + k + '" value="' + esc(p[k]) + '" autocomplete="off">' : '<textarea id="f-' + k + '" data-k="' + k + '" style="min-height:' + (k === "body" ? 340 : 110) + 'px">' + esc(p[k]) + "</textarea>") + '<span class="hint">' + f[3] + "</span>" + (k === "title" || k === "meta" || k === "body" ? '<span class="count" id="c-' + k + '"></span>' : "") + "</div>"; }).join("") +
      '<div class="field"><label for="f-ai">Deklarasi AI untuk riset</label><textarea id="f-ai" style="min-height:70px" placeholder="Contoh: ChatGPT untuk mencari ide subtopik. Kosongkan jika tidak memakai AI.">' + esc(ai.v) + '</textarea><span class="hint">AI boleh untuk riset jika dideklarasikan. Tulisan harus ketikanmu sendiri.</span></div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><button class="btn" id="done">' + (s.kirim ? "Simpan perubahan" : "Tandai selesai") + '</button><button class="btn ghost" id="ex" type="button" style="min-height:44px;font-size:14px">Lihat contoh skor SEO 100</button><span class="mut" id="sv" style="font-size:14px"></span></div><div id="exbox"></div></div>' +
      '<aside class="check card"><h3 style="font-size:19px">Cek SEO</h3><div id="chk"></div><div class="serp" id="prev"></div>' + A.researchPanels(b, s.riset).replace('class="shop"', 'style="display:grid;gap:10px;margin-top:12px"') + "</aside></div>";
    var upd = A.liveCheck(p, b, s.riset);
    var ditunggu = false, terakhir = 0, tulis = function (t) { var el = document.getElementById("sv"); if (el) el.textContent = t; };
    var simpan = function (selesai) {
      ditunggu = false; terakhir = Date.now();
      return kirim("save", auth({ post: p, ai: ai.v, kirim: !!selesai || s.kirim })).then(function () {
        if (!ditunggu) tulis("Tersimpan " + new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }));
        if (selesai) { s.kirim = true; toast("Artikel ditandai selesai. Kamu masih bisa mengubahnya sampai dosen menutup tahap ini."); }
      }).catch(function (e) {
        if (e.jenis) return refresh(true);
        tulis("Belum tersimpan di server. Mencoba lagi, tulisanmu aman di perangkat ini."); if (!ditunggu) { ditunggu = true; T.saveT = setTimeout(function () { simpan(selesai); }, 5000); }
      });
    };
    var queue = function (selesai) { clearTimeout(T.saveT); ditunggu = true; tulis("Menyimpan\u2026"); T.saveT = setTimeout(function () { simpan(selesai); }, selesai ? 0 : Math.max(2500, Math.min(12000, terakhir + 12000 - Date.now()))); };   // at most once in 12 seconds: a whole class writes at the same time
    // Leaving the page with something unsaved: send it on the way out.
    T.flush = function () { if (!ditunggu || !T.sess) return; clearTimeout(T.saveT); ditunggu = false; call("save", auth({ post: p, ai: ai.v, kirim: s.kirim }), { keepalive: true }).catch(function () { ditunggu = true; }); };
    app.querySelectorAll("[data-k]").forEach(function (el) { el.oninput = function () { p[el.dataset.k] = el.value; try { localStorage.setItem(dkey, JSON.stringify(p)); } catch (e) {} upd(); queue(false); }; el.onblur = function () { if (ditunggu) queue(false); }; });
    document.getElementById("f-ai").oninput = function (e) { ai.v = e.target.value; queue(false); };
    var ed = app.querySelector(".editor");
    ["paste", "drop"].forEach(function (ev) { ed.addEventListener(ev, function (e) { if (e.target && e.target.id === "f-ai") return; e.preventDefault(); toast("Menempel teks dinonaktifkan. Tulis sendiri, ya."); }); });
    document.getElementById("ex").onclick = function () { var box = document.getElementById("exbox"); box.innerHTML = box.innerHTML ? "" : A.example100(); };
    document.getElementById("done").onclick = function () {
      var w = E.parseBody(p.body).text.split(/\s+/).filter(Boolean).length;
      if (w < 80) return toast("Artikel masih terlalu pendek (minimal 80 kata untuk ditandai selesai; 300+ kata untuk nilai penuh).");
      queue(true);
    };
    upd();
  }

  function vReview() {
    var s = T.st, crit = [["clarity", "Jelas"], ["persuasion", "Meyakinkan"], ["fit", "Sesuai brief"]];
    if (s.ronde === 3) crit.push(["request", "Menjawab permintaan klien"]);
    app.innerHTML = head("Jadi juri: nilai " + s.tugas.length + " artikel agensi lain", "Penulis dan agensinya disembunyikan. Nilai disimpan setiap kali kamu menekan angka.") +
      s.tugas.map(function (t, i) {
        var b = brief(t.klien), P = E.parseBody(t.post.body);
        var body = (t.post.body || "").split("\n").map(function (l) { return /^##\s/.test(l) ? '<h4 style="font:800 17px \'Inter Tight\',sans-serif;margin:12px 0 4px">' + esc(l.replace(/^##\s+/, "")) + "</h4>" : l.trim() ? '<p style="margin:0 0 8px">' + esc(l) + "</p>" : ""; }).join("");
        return '<div class="piece"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="code">' + esc(t.kode) + '</span><span class="mut" style="font-size:14px">Klien: ' + esc(b.brand) + " · " + esc(b.goal) + "</span></div>" +
          (t.email ? '<div class="mail" style="margin-top:10px"><div class="h">Permintaan klien: ' + esc(t.email.subj) + '</div><div class="b" style="font-size:14px">' + esc(t.email.body) + "</div></div>" : "") +
          '<div class="serp"><div class="t">' + esc(t.post.title || "(tanpa judul)") + '</div><div class="d">' + esc(t.post.meta) + '</div></div><div style="font-size:16px;line-height:1.65;margin:10px 0">' + body +
          (t.post.faqQ ? '<h4 style="font:800 17px \'Inter Tight\',sans-serif;margin:12px 0 4px">FAQ: ' + esc(t.post.faqQ) + "</h4><p style=\"margin:0\">" + esc(t.post.faqA) + "</p>" : "") + (t.post.cta ? "<p><b>CTA:</b> " + esc(t.post.cta) + "</p>" : "") + '<p class="mut" style="font-size:13px">' + P.text.split(/\s+/).filter(Boolean).length + " kata</p></div>" +
          crit.map(function (c) { return '<div class="rate"><b>' + c[1] + '</b><div class="opts">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-i="' + i + '" data-c="' + c[0] + '" data-v="' + n + '" aria-pressed="' + (t.nilai[c[0]] === n) + '">' + n + "</button>"; }).join("") + "</div></div>"; }).join("") + "</div>";
      }).join("") + '<p class="mut" style="margin-top:14px">Tunggu dosen menutup tahap juri.</p>';
    app.querySelectorAll(".rate button").forEach(function (el) {
      el.onclick = function () {
        var t = s.tugas[+el.dataset.i]; t.nilai[el.dataset.c] = +el.dataset.v;
        el.parentElement.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === el); });
        kirim("rate", auth({ tulisan: t.kode, nilai: t.nilai })).catch(fail);
      };
    });
  }

  function reportHtml(s) {
    var h = s.hasil, tm = s.hasilTim;
    if (!h || !tm) return '<div class="card"><p style="margin:0">Laporanmu belum ada. Kamu tidak menyimpan artikel di ronde ini.</p></div>';
    var m = h.page, b = brief(tm.client), kv = function (x) { return tm.kpi === "ctr" ? pct(x) : tm.kpi === "position" ? "#" + x : fmt(x, tm.kpi === "conversions" || tm.kpi === "fit" ? 1 : 0); };
    var reasons = A.reasons({ seo: { score: h.S, checks: h.checks, match: h.match, words: h.words, lenF: Math.min(1, Math.max(0.4, h.words / 300)) }, peer: { crit: h.crit }, R: h.R, mine: m });
    return '<p class="mut">Kata kunci: "' + esc(b.kw.main) + '" · ' + fmt(b.kw.vol) + " pencarian.</p>" +
      '<div class="tiles"><div class="tile" style="background:var(--blue)"><b class="num">#' + m.pos + '</b><span>Posisi tulisanmu</span></div><div class="tile" style="background:#c9b8ff"><b class="num">' + fmt(m.impr) + '</b><span>Tayangan</span></div><div class="tile" style="background:#7fd6c2"><b class="num">' + fmt(m.clicks) + '</b><span>Klik</span></div><div class="tile" style="background:var(--yel)"><b class="num">' + pct(m.ctr) + '</b><span>CTR</span></div><div class="tile" style="background:var(--pink)"><b class="num">' + fmt(m.conv, 1) + "</b><span>Konversi</span></div></div>" +
      '<div class="two"><div class="card"><h3 style="font-size:20px">Hasil pencarian Google</h3><ol class="ranks">' + h.serp.filter(function (x) { return x.pos <= 10; }).sort(function (a, z) { return a.pos - z.pos; }).map(function (x) { return '<li class="' + (x.me ? "me" : x.tim ? "mate" : "rv") + '"><span class="p">' + x.pos + "</span><span>" + (x.me ? "Tulisanmu" : esc(x.agensi) + (x.tim ? " (rekan tim)" : "")) + "</span><span></span></li>"; }).join("") + '</ol><p class="mut" style="font-size:13px;margin:6px 0 0">Posisi yang tidak tercantum diisi situs lain yang sudah ada.</p></div>' +
      '<div class="card"><h3 style="font-size:20px">Target klien (tulisan terbaik tim)</h3><p style="margin:8px 0 2px">' + esc(E.kpiLabel[tm.kpi]) + ': <b class="num">' + kv(tm.val) + '</b> dari target <b class="num">' + kv(tm.target) + "</b></p>" +
      '<table class="g"><tr><td>Skor SEO kamu</td><td>' + h.S + "/100</td></tr><tr><td>Skor juri kamu (" + h.judged + " juri)</td><td>" + h.Q + "/100</td></tr><tr><td>Kepuasan klien</td><td>" + tm.sat + "%</td></tr><tr><td>Pemasukan tim</td><td>Rp" + fmt(tm.earned, 1) + " jt</td></tr></table></div></div>" +
      '<div class="card" style="margin-top:18px"><h3 style="font-size:20px">Kenapa hasilnya begini?</h3><ul class="why">' + reasons.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>";
  }
  function papan(s) { return '<div class="card" style="margin-top:18px"><h3 style="font-size:20px">Papan skor agensi</h3><ol class="ranks">' + s.papan.slice().sort(function (a, b) { return b.kas - a.kas; }).map(function (x, i) { return '<li class="' + (x.agensi === s.agensi ? "me" : "") + '"><span class="p">' + (i + 1) + "</span><span>" + esc(x.agensi) + '</span><span class="num">Rp' + fmt(x.kas, 1) + " jt</span></li>"; }).join("") + "</ol></div>"; }
  function vReport() { var s = T.st; app.innerHTML = head("Laporan ronde " + s.ronde) + reportHtml(s) + papan(s) + '<p class="mut" style="margin-top:14px">Tunggu dosen membuka ronde berikutnya.</p>'; }
  function vEmail() {
    var s = T.st, b = brief(s.alokasi.client), m = s.email;
    app.innerHTML = head("Ronde 3: klien membalas laporan kalian", "Klien yang sama, tujuan baru. Kalian merevisi artikel ronde 2, tidak menulis dari nol.") +
      (m ? '<div class="mail" style="margin-top:14px"><div class="h"><b>Dari: ' + esc(b.brand) + "</b><br>Perihal: " + esc(m.subj) + '</div><div class="b"><p style="margin:0">' + esc(m.body) + '</p><p style="margin:12px 0 0"><span class="tag" style="background:var(--lime)">KPI baru: ' + esc(E.kpiLabel[m.kpi]) + '</span></p><p class="mut" style="margin:10px 0 0;font-size:15px">Bagian yang perlu disentuh: ' + esc(m.fix) + "</p></div></div>" : "") + papan(s);
  }
  function vFinal() {
    var s = T.st, g = s.nilai;
    if (!g) { app.innerHTML = head("Permainan selesai"); return; }
    var t = g.timDetail;
    app.innerHTML = '<div class="hero"><div>' + head("Nilai akhir", esc(s.nama) + " · " + esc(s.agensi) + " · peringkat tim " + t.rank + " dari " + s.papan.length) + '<div class="grade num">' + g.akhir + '</div><p class="mut">60% individu + 40% tim</p></div>' +
      '<div class="card"><table class="g"><tr><td colspan="2"><b>Individu (60%): ' + g.individu + "</b></td></tr><tr><td>Rata-rata skor SEO (40%)</td><td>" + g.seo + "</td></tr><tr><td>Rata-rata skor juri (" + (g.pitch === null ? "40" : "35") + "%)</td><td>" + g.copy + "</td></tr>" + (g.pitch === null ? "" : "<tr><td>Nilai pitch sebagai account lead (5%)</td><td>" + g.pitch + "</td></tr>") +
      "<tr><td>Perbaikan sesuai permintaan klien (10%)</td><td>" + g.perbaikan + "</td></tr><tr><td>Kredibilitas sebagai juri (10%)</td><td>" + g.kredibilitas + '</td></tr><tr><td colspan="2" style="padding-top:14px"><b>Tim (40%): ' + g.tim + "</b></td></tr><tr><td>Keuntungan dari potensi (40%)</td><td>" + Math.round(t.profit) + "</td></tr><tr><td>Kepuasan klien (40%)</td><td>" + Math.round(t.sat) + "</td></tr><tr><td>Peringkat (20%)</td><td>" + t.rankS + "</td></tr></table></div></div>" +
      (s.hasil ? '<h3 style="font-size:22px;margin-top:22px">Laporan ronde 3</h3>' + reportHtml(s) : "") + papan(s) + '<p style="margin-top:14px"><button class="btn ghost" id="out">Keluar dari kelas ini</button></p>';
    document.getElementById("out").onclick = leave;
  }

  document.addEventListener("visibilitychange", function () { if (!window.TEAM_ON || !T.sess) return; if (document.hidden) { if (T.flush) T.flush(); } else refresh(false); });
  window.addEventListener("pagehide", function () { if (window.TEAM_ON && T.flush) T.flush(); });
  window.addEventListener("online", function () { if (window.TEAM_ON) refresh(false); });

  // Menu button: stop asking the server but keep the session, so the student can come back.
  function pause() { clearInterval(T.poll); pita(false); if (T.flush) T.flush(); T.flush = null; T.st = null; T.key = ""; window.TEAM_ON = false; }

  window.TeamPlay = { open: open, pause: pause, hasServer: function () { return !!SERVER_URL; } };

  // After a refresh, go straight back to the class game if this device already joined one.
  var saved = load();
  if (saved && saved.token && SERVER_URL) open();
  else if (window.TEAM_ON) { window.TEAM_ON = false; A.home(); }
})();
