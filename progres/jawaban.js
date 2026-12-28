/* Halaman dosen, tab Jawaban: turns a student's save into something to read.
   Only the lecturer's page loads this. It works out nothing the game does not
   already know: the questions, the right answers and the checks of Sehari Jadi
   Sekretaris come from that game's own engine, which the page hands over as E.
   A save comes from the student's device, so nothing in it is trusted. */
(function (root) {
  "use strict";
  function am(s) { return String(s === undefined || s === null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function larik(a) { return Array.isArray(a) ? a : []; }
  function obj(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
  function punya(o, k) { return typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k); }
  function urai(t) { try { return typeof t === "string" ? JSON.parse(t) : null; } catch (e) { return null; } }
  function angka(n) { return typeof n === "number" && isFinite(n) ? n : null; }
  /* One line: what was asked, what the student chose, the right answer, ok (true, false, or null when it is not a matter of right or wrong), a note. */
  function b(apa, jawab, kunci, ok, ket) { return { apa: apa, jawab: jawab === "" || jawab === undefined || jawab === null ? "belum dijawab" : jawab, kunci: kunci || "", ok: ok === undefined ? null : ok, ket: ket || "" }; }

  /* ---- Sehari Jadi Sekretaris ---- */
  var PESAN = { kirim: "Mengirim PIN dan kode token", separuh: "Mengirim PIN saja", telepon: "Menelepon bagian keuangan ke nomor yang lama", abai: "Mengabaikan pesan itu" };
  var GANTI = { pesanan: "Surat pesanan", kontrak: "Perjanjian kerja sama", nota: "Nota", kuasa: "Surat kuasa" };
  var BAGIAN = { jenis: "Jenis dokumen", pihak: "Diterima dari", tanggal: "Tanggal", uang: "Uang muka", guna: "Untuk", ttd: "Tanda tangan" };
  var PINDAH = { brosur: "Rak brosur", monitor: "Monitor komputer", filing: "Filing cabinet", bawah: "Meja bawah" };
  var FAKTUR = { harga: "Harga per unit", jumlah: "Jumlah unit", nomor: "Nomor pesanan" };
  var KELUHAN = { darurat: "Pintu darurat terhalang", laci: "Laci filing cabinet terhalang", bising: "Printer dekat meja telepon", silau: "Layar komputer silau", tamu: "Tamu melewati ruang kerja", buntu: "Ada meja yang tidak bisa dicapai" };
  function nama(o, k) { return punya(o, k) ? (Array.isArray(o[k]) ? o[k][0] : o[k]) : "?"; }

  var BACA = {
    dokumen: function (E, d, j) {
      var o = [], U = larik(j.urutan), K = E.KERTAS, urut = function (a) { return larik(a).map(function (k) { return nama(K, k); }).join(" → "); }, benar = urut(E.ALUR);
      U.forEach(function (a, i) { var ok = larik(a).join() === E.ALUR.join(); if (!ok) o.push(b("Urutan dokumen, percobaan " + (i + 1), urut(a), "", false)); });
      o.push(b("Urutan dokumen" + (U.length ? ", akhir" : ""), j.runut ? benar : urut(j.tali), benar, !!j.runut, j.salahRunut ? "Salah " + (angka(j.salahRunut) || "") + " kali sebelum benar." : j.runut ? "Benar pada percobaan pertama." : ""));
      larik(j.cocok).forEach(function (c) {
        if (!Array.isArray(c) || c[2]) return; function data(t) { var p = String(t).split("."); if (!punya(K, p[0])) return "?"; var f = larik(E.isiKertas(d, p[0])).filter(function (x) { return x[0] === p[1]; })[0]; return K[p[0]][0] + ": " + (f ? f[1].toLowerCase() + " " + f[2] : "?"); }
        o.push(b("Mencocokkan faktur, pilihan yang keliru", data(c[0]) + " dengan " + data(c[1]), "", false)); });
      d.salah.forEach(function (s) { var t = larik(j.temu).indexOf(s) >= 0, x = { harga: E.rp(d.fp) + ", seharusnya " + E.rp(d.p), jumlah: d.fq + " unit, seharusnya " + (d.q - d.rusak) + " unit yang diterima baik", nomor: "SP-" + d.fno + ", seharusnya SP-" + d.no }[s]; o.push(b("Kesalahan faktur: " + FAKTUR[s].toLowerCase(), t ? "Ditemukan" : "Belum ditemukan", x, t)); });
      var uang = E.harusBayar(d); larik(j.uang).forEach(function (n, i) { if (n !== uang && n !== j.bayar) o.push(b("Jumlah pembayaran, percobaan " + (i + 1), E.rp(angka(n) || 0), "", false, n === d.fq * d.fp ? "Diambil dari faktur yang masih salah." : "")); });
      o.push(b("Jumlah pembayaran", angka(j.bayar) === null ? "" : E.rp(j.bayar), E.rp(uang) + " (" + (d.q - d.rusak) + " × " + E.rp(d.p) + ")", j.bayar === uang));
      var L = larik(j.lingkar), C = E.CACAT; o.push(b("Bagian kuitansi yang bermasalah", L.map(function (k) { return nama(BAGIAN, k); }).join(", "), C.map(function (k) { return BAGIAN[k]; }).join(", "), L.length === C.length && C.every(function (k) { return L.indexOf(k) >= 0; })));
      o.push(b("Dokumen yang seharusnya dibuat", j.ganti ? nama(GANTI, j.ganti) : "", GANTI.kontrak, j.ganti === "kontrak")); return o;
    },
    bank: function (E, d, j) {
      var o = [], B = obj(j.beres), S = obj(j.salah);
      d.perlu.forEach(function (p, i) {
        var pilih = larik(j.loket).filter(function (x) { return Array.isArray(x) && x[0] === p.id; }).map(function (x) { return nama(E.LOKET, x[1]); }), n = angka(S[p.id]) || 0, kunci = E.LOKET[p.id][0];
        o.push(b("Keperluan " + (i + 1) + ": " + p.teks, pilih.length ? pilih.join(" → ") : B[p.id] ? kunci : "", kunci, !!B[p.id] && !n, n ? "Salah loket " + n + " kali." : "")); });
      function isi(a) { return larik(a).map(function (id) { var x = punya2(E.BERKAS, id); return x ? x.nm + (x.ok ? "" : " (tidak berlaku)") : "?"; }).join(", "); }
      function punya2(a, id) { return a.filter(function (x) { return x.id === id; })[0]; }
      var pas = E.BERKAS.filter(function (x) { return x.ok; }), P = larik(j.kirim1);
      o.push(b("Dokumen bank garansi yang pertama diserahkan", isi(P), pas.map(function (x) { return x.nm; }).join(", ") + ", semuanya atas nama direktur sekarang", P.length === pas.length && pas.every(function (x) { return P.indexOf(x.id) >= 0; }), larik(j.serahan).length > 1 ? "Menyerahkan " + j.serahan.length + " kali." : ""));
      o.push(b("Pesan yang meminta PIN dan kode token", j.pesan ? nama(PESAN, j.pesan) : "", PESAN.telepon, j.pesan === "telepon")); return o;
    },
    mesin: function (E, d, j) {
      var m = punya(d.mesin, j.pilih) ? d.mesin[j.pilih] : null, t = d.mesin.sedang, bm = m ? E.balik(d, j.pilih) : 0, s = Math.abs((bm || E.BULAN + 1) - (angka(j.bendera) || 0));
      function sebut(x) { return x.nm + " (" + E.rp(x.harga) + ", mampu " + E.rb(x.muat) + " lembar per bulan)"; }
      return [b("Mesin yang diusulkan", m ? sebut(m) : "", sebut(t), j.pilih === "sedang", "Kebutuhan bulan tersibuk " + E.rb(d.puncak) + " lembar."),
        b("Perkiraan balik modal", angka(j.bendera) === null ? "" : "Bulan ke-" + j.bendera, m ? (bm ? "Bulan ke-" + bm + " untuk mesin yang dipilih" : "Tidak balik modal dalam lima tahun") : "", m ? s <= 3 : false, m && s ? "Selisih " + s + " bulan." : ""),
        b("Tindakan pencegahan", larik(j.bekal).map(function (k) { return nama(E.BEKAL, k); }).join(", "), d.masalah.map(function (k) { return E.BEKAL[k][0]; }).join(", "), d.masalah.every(function (k) { return larik(j.bekal).indexOf(k) >= 0; }))];
    },
    ruang: function (E, d, j) {
      var l = letak(E, j.ltk); if (!l) return [b("Tata ruang", "", "", false)];
      var a = E.hitungJarak(d.awal, d.kali).total, k = E.hitungJarak(l, d.kali).total, K = E.keluhan(l), o = [];
      larik(j.uji).forEach(function (u, i) { o.push(b("Uji tata ruang ke-" + (i + 1), larik(u).length ? larik(u).map(function (x) { return nama(KELUHAN, x); }).join(", ") : "Tidak ada keluhan", "", !larik(u).length)); });
      o.push(b("Keluhan pada tata ruang akhir", K.length ? K.map(function (x) { return KELUHAN[x.id]; }).join(", ") : "Tidak ada keluhan", "Tidak ada keluhan", !K.length, K.map(function (x) { return x.asas; }).join(" ")));
      o.push(b("Jarak tempuh pegawai per hari", E.rb(k) + " m", "", null, "Awalnya " + E.rb(a) + " m. Makin pendek makin baik.")); return o;
    },
    gambar: function (E, d, j) {
      var o = [], c = obj(j.cap), kata = { ok: "Sesuai", no: "Tidak sesuai" };
      ["A", "B"].forEach(function (x) { Object.keys(E.TITIK).forEach(function (t) { var v = c[x + t], y = E.lolos(d, x, t) ? "ok" : "no", p = E.rancangan(d, x), u = t === "jalur" || t === "laci" ? Math.round(p[t] * d.S / 10) + " cm, paling sedikit " + (t === "jalur" ? E.MIN_JALUR : E.MIN_LACI) + " cm" : ""; o.push(b("Rancangan " + x + ", " + E.TITIK[t].toLowerCase(), punya(kata, v) ? kata[v] : "", kata[y] + (u ? " (" + u + ")" : ""), v === y)); }); });
      o.push(b("Rancangan yang dipilih", j.pilih === "A" || j.pilih === "B" ? "Rancangan " + j.pilih : "", "Rancangan " + d.unggul, j.pilih === d.unggul));
      o.push(b("Yang harus dipindahkan", j.pindah ? nama(PINDAH, j.pindah) : "", PINDAH[E.perluPindah(d)], j.pilih === d.unggul && j.pindah === E.perluPindah(d))); return o;
    }
  };
  // The furniture as the student left it, or null when the save does not hold a possible room.
  function letak(E, l) {
    var o = {}, ok = l && typeof l === "object" && Object.keys(E.PERABOT).every(function (id) { var p = l[id]; if (!Array.isArray(p) || p.length < 3 || !p.slice(0, 3).every(function (n) { return n === Math.floor(n) && n >= 0 && n < 12; })) return false; o[id] = p.slice(0, 3); return true; });
    return ok && Object.keys(o).every(function (id) { return E.muat(o, id, o[id]); }) ? o : null;
  }
  function tulisan(E, id, H, j) {
    var w = obj(j.tulis), q = E.soalTulis(id, H, j), v = larik(w.versi).filter(function (x) { return x && typeof x.t === "string"; }).map(function (x) { return { t: x.t, b: larik(x.b) }; });
    if (!v.length && w.bagian && typeof w.teks === "string") v = [{ t: w.teks, b: larik(w.bagian) }];
    return { tanya: q.tanya, kutip: q.kutip || "", versi: v, konsep: !v.length && typeof w.teks === "string" ? w.teks : "", contoh: q.contoh.map(function (c) { return c[0]; }).join("") };
  }
  /* Every play in the save, the newest first: { h, w, tugas: { id: { nilai, jam, telat, selesai, baris, tulis, denah, kali } } }. */
  function sehari(E, s) {
    s = obj(s); var main = {}, urut = [];
    function catat(h, benih, id, j, x) {
      if (!punya(E.TUGAS, id) || !angka(benih) || !j || typeof j !== "object") return;
      var k = h + ":" + benih; if (!main[k]) { main[k] = { h: h, w: 0, tugas: {} }; urut.push(main[k]); }
      var m = main[k], H, t = { nilai: angka(x.n), jam: angka(x.jam), telat: !!x.telat, selesai: !!x.selesai, baris: [], tulis: null, denah: null };
      if (m.tugas[id] && m.tugas[id].selesai) return;
      try { H = E.buatHari(benih); t.baris = BACA[id](E, H[id], j); t.tulis = tulisan(E, id, H, j); if (id === "ruang") t.denah = letak(E, j.ltk); } catch (e) { t.rusak = true; }
      if (angka(x.w)) m.w = Math.max(m.w, x.w); m.tugas[id] = t;
    }
    larik(s.arsip).forEach(function (a) { a = obj(a); catat(angka(a.h) || 0, a.b, a.id, a.j, { n: a.n, jam: a.jam, telat: a.telat, w: a.w, selesai: true }); });
    Object.keys(obj(s.j)).forEach(function (id) { var r = obj(obj(s.hasil)[id]); catat(angka(s.hari) || 0, s.benih, id, s.j[id], { n: r.nilai, jam: r.jam, telat: r.telat, selesai: angka(r.nilai) !== null }); });
    return urut.sort(function (a, c) { return c.h - a.h; });
  }

  /* ---- The other games: what their saves can tell ---- */
  var ALASAN = { pinjam: "kas kecil tidak boleh dipinjam", bukti: "tidak ada bukti transaksi", tidaksah: "bukti tidak sah", batas: "melebihi batas per transaksi", pribadi: "untuk keperluan pribadi", pecah: "transaksi dipecah", ganda: "bukti sudah pernah dibayar", setuju: "belum ada persetujuan atasan" };
  var RISIKO = { biaya: "Biaya bahan dan perawatan membengkak", mahir: "Tidak ada lagi yang mahir memakai mesin", rusak: "Pekerjaan berhenti saat mesin rusak", data: "Isi dokumen bocor", puncak: "Pekerjaan menumpuk di bulan puncak" };
  function rp(n) { n = angka(n); return n === null ? "" : "Rp" + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  /* { langkah: [[title, lines]], benar: [], salah: [], teks: [] } from any game's save. halaman(t) says whether a text is the game's own. */
  function umum(lab, k, milikGame) {
    var o = { langkah: [], benar: [], salah: [], teks: [] }; k = obj(k);
    Object.keys(k).forEach(function (kunci) {
      var s = urai(k[kunci]); if (!s || typeof s !== "object") return;
      if (kunci.indexOf("labkit.") === 0) {
        Object.keys(obj(s.benar)).forEach(function (x) { var e = obj(s.benar[x]); o.benar.push({ apa: String(e.apa || ""), n: angka(e.n) || 1 }); });
        Object.keys(obj(s.salah)).forEach(function (x) { var e = obj(s.salah[x]); o.salah.push({ apa: String(e.apa || ""), judul: String(e.judul || ""), n: angka(e.n) || 1, saran: String(e.saran || "") }); });
        return;
      }
      if (lab === "mesin-kantor") larik(s.log).forEach(function (L, i) { L = obj(L); o.langkah.push(["Usulan " + (i + 1) + ": " + (L.judul || ""), [b("Mesin atau jasa yang dipilih", L.nm, "", angka(L.poin) === null ? null : L.poin >= 6, "Poin " + (angka(L.poin) || 0) + " dari 8."), b("Kelompok mesin", L.kel ? "Tepat" : "Belum tepat", "", !!L.kel), b("Kebutuhan bulan puncak", L.puncak ? "Dihitung benar" : "Salah hitung", "", !!L.puncak), b("Biaya total", rp(L.isiBiaya), rp(L.biayaBenar), !!L.biaya), b("Risiko yang diantisipasi", nama(RISIKO, L.risikoPilih), nama(RISIKO, L.risikoUtama), !!L.risiko)]]); });
      if (lab === "kas-kecil" && larik(s.log).length) o.langkah.push(["Permintaan uang kas", larik(s.log).map(function (L, i) { L = obj(L); return b("Permintaan " + (i + 1), ({ lewat: "Tidak dilayani", bayar: "Dibayar", tolak: "Ditolak", cek: "Diperiksa dulu" }[L.aksi] || L.aksi) + (L.alasan ? ", " + nama(ALASAN, L.alasan) : ""), "", !!L.benar, "Poin " + (angka(L.poin) || 0) + "."); })]);
      var m = obj(s.m), nl = Object.keys(m).filter(function (x) { return angka(obj(m[x]).score) !== null && (m[x].score || m[x].attempts); });
      if (nl.length) o.langkah.push(["Nilai per bagian", nl.map(function (x) { var a = angka(m[x].attempts); return b("Bagian " + (x.replace(/\D/g, "") || x), "Nilai " + Math.round(m[x].score), "", null, a ? a + " kali mencoba." : ""); })]);
      // Ruang Mesin keeps its own event messages in the save too; the student writes only the letter.
      if (lab === "mesin-kantor") { var surat = obj(s.tulis).teks; if (typeof surat === "string" && surat.trim()) o.surat = surat.trim().slice(0, 6000); return; }
      var ada = {}; (function cari(v, d) {
        if (d > 9 || o.teks.length >= 60) return;
        if (typeof v === "string") { var t = v.trim(); if (t.length >= 25 && t.split(/\s+/).length >= 4 && !/^[<{[]|https?:\/\//.test(t) && !ada[t] && !milikGame(t)) { ada[t] = 1; o.teks.push(t.slice(0, 3000)); } }
        else if (v && typeof v === "object") Object.keys(v).slice(0, 400).forEach(function (x) { cari(v[x], d + 1); });
      })(s, 0);
    });
    return o;
  }

  /* ---- To HTML ---- */
  function tabel(B) {
    return '<div class="jwb">' + B.map(function (x) { return '<div class="' + (x.ok === null ? "" : x.ok ? "ya" : "tdk") + '"><b>' + (x.ok === null ? "" : '<i aria-hidden="true">' + (x.ok ? "✓" : "✗") + '</i><span class="sr">' + (x.ok ? "Benar. " : "Belum tepat. ") + "</span>") + am(x.apa) + "</b><p>" + am(x.jawab) + "</p>" + (x.kunci && x.ok !== true ? '<p class="mut">Jawaban yang tepat: ' + am(x.kunci) + "</p>" : "") + (x.ket ? '<p class="mut">' + am(x.ket) + "</p>" : "") + "</div>"; }).join("") + "</div>";
  }
  function denah(E, l) {
    if (!l) return ""; var u = 40, W = E.LB * u, T = E.TG * u, s = '<svg class="dnh" viewBox="-4 -24 ' + (W + 32) + " " + (T + 48) + '" role="img" aria-label="Denah akhir buatan mahasiswa"><rect width="' + W + '" height="' + T + '" fill="#fff" stroke="#121212" stroke-width="5"/><path d="M' + 7 * u + " 0H" + 11 * u + '" stroke="#7aa2ff" stroke-width="8"/><path d="M0 ' + T + "H" + 2 * u + '" stroke="#ffd23f" stroke-width="8"/><path d="M' + W + " " + 2 * u + "V" + 4 * u + '" stroke="#1f9a4f" stroke-width="8"/><g font-size="15" font-weight="700"><text x="' + 9 * u + '" y="-9" text-anchor="middle">jendela</text><text x="' + u + '" y="' + (T + 19) + '" text-anchor="middle">pintu masuk</text><text transform="translate(' + (W + 19) + " " + 3 * u + ') rotate(-90)" text-anchor="middle">darurat</text></g>';
    Object.keys(l).forEach(function (id) { var p = l[id], d = E.PERABOT[id], r = p[2] % 2, w = (r ? d.h : d.w) * u, h = (r ? d.w : d.h) * u, cx = p[0] * u + w / 2, cy = p[1] * u + h / 2; s += '<rect x="' + (p[0] * u + 3) + '" y="' + (p[1] * u + 3) + '" width="' + (w - 6) + '" height="' + (h - 6) + '" rx="6" fill="' + (/Meja/.test(d.nm) ? "#ffd9a0" : "#cfe0ff") + '" stroke="#121212" stroke-width="2"/><text transform="translate(' + cx + " " + cy + ")" + (r ? " rotate(-90)" : "") + '" text-anchor="middle" dominant-baseline="central" font-size="' + (w === h ? 12 : 17) + '" font-weight="700">' + am(d.pdk || d.nm.replace("Meja ", "")) + "</text>"; });
    return s + "</svg>";
  }
  function htmlTulis(t) {
    if (!t) return ""; var n = t.versi.length, BG = ["keputusan", "data", "penghubung"];
    return '<div class="tls"><h4>Alasan yang ditulis</h4><p class="mut">Pertanyaan: ' + am(t.tanya) + (t.kutip ? " Keperluannya: " + am(t.kutip) : "") + "</p>" + (n ? t.versi.map(function (v, i) { var kr = BG.filter(function (x, k) { return !v.b[k]; }); return "<blockquote>" + (n > 1 ? "<small>" + (i === n - 1 ? "Jawaban terakhir" : "Percobaan " + (i + 1)) + "</small>" : "") + am(v.t) + '<small class="' + (kr.length ? "tdk" : "ya") + '">' + (kr.length ? "Belum memuat: " + kr.join(", ") : "Memuat keputusan, data, dan kata penghubung") + "</small></blockquote>"; }).join("") : "<p>" + (t.konsep ? "Belum dikirim. Konsepnya: " + am(t.konsep) : "Tidak menulis alasan.") + "</p>") + "<details><summary>Contoh jawaban</summary><p>" + am(t.contoh) + "</p></details></div>";
  }
  function htmlTugas(E, t) {
    if (!t) return '<p class="mut">Belum dikerjakan pada permainan ini.</p>'; if (t.rusak) return '<p class="mut">Data tugas ini tidak terbaca.</p>';
    return "<p>" + (t.selesai ? "Nilai dari permainan <b>" + am(t.nilai) + "</b>, selesai pukul " + E.jam(t.jam || 0) + (t.telat ? ", terlambat" : "") + "." : "Sedang dikerjakan, belum selesai.") + "</p>" + tabel(t.baris) + denah(E, t.denah) + htmlTulis(t.tulis);
  }
  function htmlUmum(o) {
    function dft(a, f) { return '<div class="jwb">' + a.map(f).join("") + "</div>"; }
    var h = o.langkah.map(function (x) { return "<h3>" + am(x[0]) + "</h3>" + tabel(x[1]); }).join("");
    if (o.salah.length) h += "<h3>Yang masih salah</h3>" + dft(o.salah.sort(function (a, c) { return c.n - a.n; }), function (e) { return '<div class="tdk"><b><i aria-hidden="true">✗</i>' + am(e.apa) + "</b><p class=\"mut\">" + (e.judul ? am(e.judul) + ", " : "") + "salah " + e.n + " kali</p></div>"; });
    if (o.benar.length) h += "<h3>Yang sudah benar</h3>" + dft(o.benar, function (e) { return '<div class="ya"><b><i aria-hidden="true">✓</i>' + am(e.apa) + '</b><p class="mut">benar ' + e.n + " kali</p></div>"; });
    if (o.surat) h = "<h3>Surat rekomendasi untuk pimpinan</h3><blockquote>" + am(o.surat) + "</blockquote>" + h;
    if (o.teks.length) h += '<h3>Teks yang tersimpan</h3><p class="mut">Diambil dari simpanan mahasiswa. Sebagian bisa berupa teks yang disusun dari pilihan di permainan.</p>' + o.teks.map(function (t) { return "<blockquote>" + am(t) + "</blockquote>"; }).join("");
    return h || '<p>Permainan ini tidak menyimpan pilihan satu per satu. Yang tercatat hanya progres di atas.</p>';
  }
  var api = { sehari: sehari, umum: umum, htmlTugas: htmlTugas, htmlUmum: htmlUmum };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  var doc = root.document, D = urai(doc.getElementById("simpanan").textContent) || {}, k = obj(obj(urai(D.data)).k);
  if (D.lab === "sehari-sekretaris" && root.MESIN) {
    var E = root.MESIN, M = sehari(E, urai(k["sehari-sekretaris-v1"])), pil = doc.getElementById("pilihmain");
    var tampil = function (i) {
      Array.prototype.forEach.call(doc.querySelectorAll("[data-t]"), function (e) { e.innerHTML = M[i] ? htmlTugas(E, M[i].tugas[e.dataset.t]) : '<p class="mut">Belum ada jawaban yang tersimpan.</p>'; });
      Array.prototype.forEach.call(pil.children, function (x, n) { x.setAttribute("aria-pressed", n === i); });
    };
    if (M.length > 1) M.forEach(function (m, i) { var t = doc.createElement("button"), n = Object.keys(m.tugas).filter(function (x) { return m.tugas[x].selesai; }).length; t.type = "button"; t.className = "k"; t.textContent = "Permainan ke-" + m.h + " (" + n + " dari 5 tugas)"; t.onclick = function () { tampil(i); }; pil.appendChild(t); });
    tampil(0);
  } else {
    // What stands in the game's own page is not the student's writing.
    var isi = function (hal) { doc.getElementById("isijawaban").innerHTML = htmlUmum(umum(D.lab, k, function (t) { return hal.indexOf(t) >= 0 || hal.indexOf(am(t)) >= 0; })); };
    root.fetch("../" + D.lab + "/index.html").then(function (r) { return r.ok ? r.text() : ""; }).then(isi, function () { isi(""); });
  }
  // Marks typed but not saved are not lost by a wrong tap.
  var f = doc.getElementById("fnilai"), ubah = false; f.addEventListener("input", function () { ubah = true; }); f.addEventListener("submit", function () { ubah = false; });
  root.addEventListener("beforeunload", function (e) { if (ubah) { e.preventDefault(); e.returnValue = ""; } });
})(typeof window !== "undefined" ? window : globalThis);
