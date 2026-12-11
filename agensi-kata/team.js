/* Agensi Kata — team play in class (student side).
   The lecturer opens and closes each phase; this page asks the server for the
   class's state every few seconds and shows the screen for the current phase. */
(function () {
  "use strict";
  var SERVER_URL = "https://script.google.com/macros/s/AKfycbwxcNzvbyd-QD3jsJCB3JkG47xYqBtjCrY3EG2VaaagnTgkF_OHn_ZyiETHpxwkYwUb/exec";   // Apps Script web-app address; see README.md
  if (!SERVER_URL && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]api=1/.test(location.search)) SERVER_URL = "/api";
  var A = window.AK, D = window.GAME_DATA, E = window.ENGINE, app = document.getElementById("app");
  var esc = A.esc, fmt = A.fmt, pct = A.pct, toast = A.toast, brief = A.brief;
  var KEY = "agensi-kata-tim", T = { sess: null, st: null, key: "", offset: 0, poll: null, saveT: null, draft: null, busy: false };
  var STEPS12 = [["bid", "Pitch"], ["pj", "Juri pitch"], ["shop", "Riset"], ["write", "Tulis"], ["review", "Juri"], ["report", "Laporan"]];
  var STEPS3 = [["email", "Email klien"], ["shop", "Riset"], ["write", "Revisi"], ["review", "Juri"], ["report", "Laporan"]];

  function call(action, params) {
    if (!SERVER_URL) return Promise.reject(new Error("Mode tim belum aktif: alamat server belum diisi oleh dosen."));
    return fetch(SERVER_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: action, params: params }) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j.ok) throw new Error(j.error || "Server bermasalah."); return j.data; });
  }
  function auth(extra) { var o = { kode: T.sess.kode, token: T.sess.token }; for (var k in extra) o[k] = extra[k]; return o; }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(T.sess)); } catch (e) {} }
  function fail(e) { toast(e.message || "Koneksi bermasalah. Coba lagi."); }

  /* ---- join ------------------------------------------------------------- */
  function open() {
    window.TEAM_ON = true;
    T.sess = load();
    if (T.sess && T.sess.token) return start();
    vJoin();
  }
  function vJoin(info) {
    bar(null);
    app.innerHTML = '<div class="card" style="max-width:560px;margin:0 auto"><h2 style="font-size:28px">Main tim di kelas</h2>' +
      (SERVER_URL ? "" : '<p class="mut">Mode tim belum aktif di halaman ini. Dosen perlu mengisi alamat server (lihat README).</p>') +
      '<div class="field"><label for="tk">Kode kelas</label><input id="tk" autocomplete="off" style="text-transform:uppercase" value="' + esc(info ? info.kode : "") + '"></div>' +
      (info ? '<div class="field"><label for="tag">Agensimu</label><select id="tag" style="min-height:48px;border:2px solid var(--ink);border-radius:12px;padding:0 12px;background:var(--paper);font-size:16px">' + info.agensi.map(function (a) { return "<option>" + esc(a) + "</option>"; }).join("") + '</select></div>' +
        '<div class="field"><label for="tn2">Nama lengkap</label><input id="tn2" maxlength="40" autocomplete="name"></div>' : "") +
      '<div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" id="tgo">' + (info ? "Masuk" : "Cari kelas") + '</button><button class="btn ghost" id="tback">Kembali</button></div></div>';
    document.getElementById("tback").onclick = function () { window.TEAM_ON = false; A.home(); };
    document.getElementById("tgo").onclick = function () {
      var kode = document.getElementById("tk").value.trim().toUpperCase();
      if (!info) return call("classInfo", { kode: kode }).then(function (i) { vJoin(i); }).catch(fail);
      call("join", { kode: kode, nama: document.getElementById("tn2").value, agensi: document.getElementById("tag").value }).then(function (r) {
        T.sess = { kode: kode, token: r.token, nama: r.nama, agensi: r.agensi }; keep(); start();
      }).catch(fail);
    };
  }
  function start() { refresh(true); clearInterval(T.poll); T.poll = setInterval(function () { if (!document.hidden) refresh(false); }, 6000); }
  function leave() { clearInterval(T.poll); T.sess = null; try { localStorage.removeItem(KEY); } catch (e) {} window.TEAM_ON = false; A.home(); }

  function refresh(force) {
    if (T.busy) return;
    T.busy = true;
    call("state", auth({})).then(function (s) {
      T.busy = false;
      if (!window.TEAM_ON) return;   // the student opened the menu while this request was on its way T.offset = Date.parse(s.now) - Date.now();
      var key = s.ronde + "|" + s.tahap + "|" + (s.isLead ? 1 : 0), changed = key !== T.key, prev = T.st;
      T.st = s; bar(s);
      if (force || changed) { T.key = key; T.draft = null; render(); window.scrollTo(0, 0); }
      else if (s.tahap === "shop" || s.tahap === "join" || (s.tahap === "bid" && !s.isLead) || s.tahap === "report") { if (JSON.stringify(prev) !== JSON.stringify(s)) render(); }
    }).catch(function (e) { T.busy = false; if (/Sesi tidak dikenali|Kode kelas tidak ditemukan|sudah ditutup/.test(e.message)) { toast(e.message); leave(); } });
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
        call("bid", auth({ klien: document.getElementById("bk").value, fee: +document.getElementById("bf").value, pitch: document.getElementById("bp").value })).then(function () { toast("Penawaran terkirim."); T.key = ""; refresh(false); }).catch(fail);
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
        call("vote", auth({ pitch: p.kode, jawab: p.jawab })).catch(fail);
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
    app.querySelectorAll("[data-buy]").forEach(function (el) { el.onclick = function () { el.disabled = true; call("buy", auth({ item: el.dataset.buy })).then(function () { refresh(false); }).catch(fail); }; });
  }

  function vWrite() {
    var s = T.st, b = brief(s.alokasi.client), dkey = "ak-draft-" + s.kelas + "-" + s.ronde, local = null;
    try { local = JSON.parse(localStorage.getItem(dkey)); } catch (e) {}
    var serverWords = (s.post.body || "").length, p = T.draft || (T.draft = JSON.parse(JSON.stringify(local && (local.body || "").length > serverWords ? local : s.post))), ai = { v: s.ai || "" };
    var mail = s.ronde === 3 && s.email ? '<div class="mail" style="margin-bottom:16px"><div class="h"><b>Dari: ' + esc(b.brand) + "</b> · " + esc(s.email.subj) + '</div><div class="b">' + esc(s.email.body) + '<p class="mut" style="margin:8px 0 0;font-size:14px">Yang perlu diperbaiki: ' + esc(s.email.fix) + "</p></div></div>" : "";
    app.innerHTML = mail + '<div class="desk"><div class="card editor"><h2 style="font-size:24px">' + (s.ronde === 3 ? "Revisi artikel" : "Artikel untuk " + esc(b.brand)) + '</h2><p class="mut" style="margin:6px 0 0;font-size:15px">' + esc(b.goal) + " Nada: " + esc(b.tone) + "</p>" +
      A.FIELDS.map(function (f) { var k = f[0]; return '<div class="field"><label for="f-' + k + '">' + f[1] + "</label>" + (f[2] === "input" ? '<input id="f-' + k + '" data-k="' + k + '" value="' + esc(p[k]) + '" autocomplete="off">' : '<textarea id="f-' + k + '" data-k="' + k + '" style="min-height:' + (k === "body" ? 340 : 110) + 'px">' + esc(p[k]) + "</textarea>") + '<span class="hint">' + f[3] + "</span>" + (k === "title" || k === "meta" || k === "body" ? '<span class="count" id="c-' + k + '"></span>' : "") + "</div>"; }).join("") +
      '<div class="field"><label for="f-ai">Deklarasi AI untuk riset</label><textarea id="f-ai" style="min-height:70px" placeholder="Contoh: ChatGPT untuk mencari ide subtopik. Kosongkan jika tidak memakai AI.">' + esc(ai.v) + '</textarea><span class="hint">AI boleh untuk riset jika dideklarasikan. Tulisan harus ketikanmu sendiri.</span></div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><button class="btn" id="done">' + (s.kirim ? "Simpan perubahan" : "Tandai selesai") + '</button><button class="btn ghost" id="ex" type="button" style="min-height:44px;font-size:14px">Lihat contoh skor SEO 100</button><span class="mut" id="sv" style="font-size:14px"></span></div><div id="exbox"></div></div>' +
      '<aside class="check card"><h3 style="font-size:19px">Cek SEO</h3><div id="chk"></div><div class="serp" id="prev"></div>' + A.researchPanels(b, s.riset).replace('class="shop"', 'style="display:grid;gap:10px;margin-top:12px"') + "</aside></div>";
    var upd = A.liveCheck(p, b, s.riset);
    var queue = function (kirim) {
      clearTimeout(T.saveT); document.getElementById("sv").textContent = "Menyimpan…";
      T.saveT = setTimeout(function () { call("save", auth({ post: p, ai: ai.v, kirim: !!kirim || s.kirim })).then(function () { var el = document.getElementById("sv"); if (el) el.textContent = "Tersimpan " + new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }); if (kirim) { s.kirim = true; toast("Artikel ditandai selesai. Kamu masih bisa mengubahnya sampai dosen menutup tahap ini."); } }).catch(function (e) { var el = document.getElementById("sv"); if (el) el.textContent = "Belum tersimpan: " + e.message; }); }, kirim ? 0 : (s.sampai && Date.parse(s.sampai) - (Date.now() + T.offset) < 120000 ? 3000 : 12000));
    };
    app.querySelectorAll("[data-k]").forEach(function (el) { el.oninput = function () { p[el.dataset.k] = el.value; try { localStorage.setItem(dkey, JSON.stringify(p)); } catch (e) {} upd(); queue(false); }; el.onblur = function () { queue(true && s.kirim); }; });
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
        call("rate", auth({ tulisan: t.kode, nilai: t.nilai })).catch(fail);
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

  // Menu button: stop asking the server but keep the session, so the student can come back.
  function pause() { clearInterval(T.poll); T.st = null; T.key = ""; window.TEAM_ON = false; }

  window.TeamPlay = { open: open, pause: pause, hasServer: function () { return !!SERVER_URL; } };

  // After a refresh, go straight back to the class game if this device already joined one.
  var saved = load();
  if (saved && saved.token && SERVER_URL) open();
  else if (window.TEAM_ON) { window.TEAM_ON = false; A.home(); }
})();
