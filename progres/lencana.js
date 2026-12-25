/* Lencana Lab: badges that say how good a student is, and at what.
   Each game is measured from its own save (UKUR): one mark (n, 0 to 100) and a
   mark for each skill it asks for (j). A game well done gives a badge named
   after the strongest skill in it; a mata kuliah well done gives the title
   Master with the strongest path (jalur). So two masters are rarely the same.
   Loaded by progres.js in every game, by the page lencana/ and by the office.
   It only reads the games' saves. Guide: progres/README.md, "Lencana". */
(function (root) {
  "use strict";

  /* The rules, as strict JSON: dosen.php reads this block too, so that the
     lecturer's page and the student's page can never disagree.
     mk: each mata kuliah with its jalur: [name, what it says about the student, where it leads, icon].
     direktur, utama: the title for finishing every game of the office: it follows the strongest mata kuliah, and is utama when all five are Master.
     lab: each game: j lists its skills as [title, jalur]. A game without j has no
     mark of its own; it is only finished or not, and does not count for Master. */
  var ATURAN = JSON.parse(String.raw`/*ATURAN*/
{
  "utama": "Direktur Utama", "mahir": 70, "master": 85,
  "mk": {
    "Copywriting dan SEO": { "c": "#7B2D7A", "direktur": "Direktur Konten", "jalur": {
      "seo":  ["Pemburu Peringkat", "Tulisanmu gampang ditemukan di Google dan dikutip AI.", "SEO specialist", "cari"],
      "kata": ["Peracik Kata", "Kamu tahu kalimat apa yang membuat orang berhenti lalu membaca.", "copywriter atau penulis konten", "pena"],
      "data": ["Pembaca Data", "Kamu mengecek angkanya dulu, baru memutuskan.", "content analyst", "batang"] } },
    "Pemasaran Digital": { "c": "#2547C8", "direktur": "Direktur Pemasaran", "jalur": {
      "strategi": ["Perancang Strategi", "Kamu paham siapa pembelinya dan apa yang klien butuhkan.", "brand strategist atau account executive", "kompas"],
      "konten":   ["Pencipta Konten", "Kamu bisa mengubah rencana menjadi konten yang rapi.", "content creator", "putar"],
      "angka":    ["Penguasa Angka", "Kamu tahu budget mana yang menghasilkan dan mana yang terbuang.", "performance marketer", "naik"] } },
    "Desain Website": { "c": "#0F6070", "direktur": "Direktur Digital", "jalur": {
      "tampilan": ["Arsitek Tampilan", "Halaman buatanmu enak dilihat dan gampang dibaca di HP.", "UI designer", "tata"],
      "kode":     ["Perajin Kode", "HTML buatanmu rapi, jadi orang lain mudah melanjutkannya.", "front-end developer", "kode"],
      "situs":    ["Penjaga Situs", "Kamu bisa mencari penyebab masalah dan membuat situs jalan lagi.", "web administrator atau QA tester", "kunci"] } },
    "Kesekretariatan 2": { "c": "#B4700E", "direktur": "Direktur Operasional", "jalur": {
      "kas":      ["Penjaga Kas", "Hitunganmu pas, dan kamu berani menolak bukti yang cacat.", "staf keuangan atau kasir", "koin"],
      "ruang":    ["Penata Kantor", "Kamu paham ukuran, mesin, dan cara membuat kantor nyaman dipakai.", "staf umum atau general affairs", "siku"],
      "pimpinan": ["Andalan Pimpinan", "Pimpinan bisa menyerahkan agenda dan usulan kepadamu.", "sekretaris atau asisten pimpinan", "bintang"] } },
    "Manajemen dan Kewirausahaan": { "c": "#8C3A2B", "direktur": "Direktur Usaha", "jalur": {
      "peluang": ["Penemu Peluang", "Kamu melihat ide usaha di masalah yang orang lain lewati.", "pendiri usaha atau pengembang produk", "lampu"],
      "hitung":  ["Ahli Hitung Usaha", "Kamu tahu kapan sebuah usaha mulai untung.", "staf keuangan usaha", "hitung"],
      "rancang": ["Perancang Usaha", "Kamu bisa menyusun rencana usaha yang masuk akal dari awal sampai modalnya.", "business development", "balok"] } }
  },
  "lab": {
    "copywriting-seo": { "nm": "Lab Tiga Engine", "mk": "Copywriting dan SEO", "j": { "jawaban": ["Juru Jawaban", "seo"], "judul": ["Juru Judul", "seo"], "bujuk": ["Juru Bujuk", "kata"], "audit": ["Juru Audit", "data"] } },
    "agensi-kata": { "nm": "Agensi Kata", "mk": "Copywriting dan SEO", "j": { "seo": ["Penembus Halaman Satu", "seo"], "juri": ["Favorit Juri", "kata"], "target": ["Pengejar Target", "data"] } },
    "lintas-platform": { "nm": "Studio Lintas", "mk": "Copywriting dan SEO", "j": { "tulis": ["Penulis Lintas Kanal", "kata"], "pilar": ["Penyusun Pilar", "seo"], "rencana": ["Penyusun Rencana", "data"] } },
    "analitik-prepost": { "nm": "Lab Analitik & Pre-Post", "mk": "Copywriting dan SEO" },
    "pemasaran-digital": { "nm": "Studio UMKM", "mk": "Pemasaran Digital", "j": { "merek": ["Perancang Merek", "strategi"], "konten": ["Pembuat Konten", "konten"], "analitik": ["Pengolah Analitik", "angka"] } },
    "agensi-pemasaran": { "nm": "Agensi Pemasaran", "mk": "Pemasaran Digital", "j": { "pasar": ["Penguasa Pasar", "angka"], "klien": ["Kesayangan Klien", "strategi"] } },
    "perancangan-web": { "nm": "Ruang Rancang", "mk": "Desain Website", "j": { "layar": ["Penata Antarmuka", "tampilan"], "markah": ["Penulis Markah", "kode"], "proyek": ["Pengelola Proyek", "situs"] } },
    "perancangan-web-lanjutan": { "nm": "Studio Kode", "mk": "Desain Website", "j": { "gaya": ["Peracik CSS", "tampilan"], "html": ["Penulis HTML Rapi", "kode"], "montir": ["Montir Situs", "situs"] } },
    "detektif-deploy": { "nm": "Detektif Deploy", "mk": "Desain Website", "j": { "kilat": ["Detektif Kilat", "situs"], "teliti": ["Detektif Teliti", "situs"] } },
    "revisi-wix": { "nm": "Revisi Mockup ke Wix", "mk": "Desain Website" },
    "website-claude": { "nm": "Website bareng Claude", "mk": "Desain Website" },
    "misi-terindeks": { "nm": "Misi Terindeks", "mk": "Desain Website" },
    "kesekretariatan": { "nm": "Meja Sekretaris", "mk": "Kesekretariatan 2", "j": { "kas": ["Juru Kas", "kas"], "tata": ["Juru Tata", "ruang"], "agenda": ["Juru Agenda", "pimpinan"] } },
    "kas-kecil": { "nm": "Laci Kas Kecil", "mk": "Kesekretariatan 2", "j": { "buku": ["Tangan Teliti", "kas"], "putus": ["Tahan Godaan", "kas"], "nama": ["Disayang Kantor", "pimpinan"] } },
    "denah-berskala": { "nm": "Lab Denah Berskala", "mk": "Kesekretariatan 2", "j": { "ukur": ["Juru Ukur", "ruang"], "gambar": ["Juru Gambar", "ruang"] } },
    "mesin-kantor": { "nm": "Ruang Mesin", "mk": "Kesekretariatan 2", "j": { "usul": ["Penasihat Belanja", "pimpinan"], "rawat": ["Perawat Mesin", "ruang"] } },
    "kewirausahaan": { "nm": "Ruang Usaha", "mk": "Manajemen dan Kewirausahaan", "j": { "ide": ["Penemu Ide", "peluang"], "angka": ["Juru Hitung", "hitung"], "rencana": ["Penyusun Rencana Usaha", "rancang"] } },
    "hitung-kios": { "nm": "Hitung Kios", "mk": "Manajemen dan Kewirausahaan", "j": { "harga": ["Penentu Harga", "hitung"], "biaya": ["Pengendali Biaya", "hitung"], "modal": ["Pemilih Modal", "rancang"] } }
  }
}
/*AKHIR*/`.replace(/\/\*(ATURAN|AKHIR)\*\//g, ""));
  var LAB = ATURAN.lab, MK = ATURAN.mk;

  /* ---- How each game is measured ------------------------------------------
     Takes the parsed save, gives { n, j, c }: the mark, the skills, and how many
     tries a mission took on average (only where the game counts them). */
  function n(v) { return typeof v === "number" && isFinite(v) ? v : 0; }
  function batas(x) { return Math.max(0, Math.min(100, Math.round(x))); }
  function rata(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; }
  // A lab of missions: k says which mission numbers belong to which skill. A mission not played yet counts as 0.
  function misi(awal, total, k, bobot) {
    return function (s) {
      if (!s.m || typeof s.m !== "object") return null;
      function nilai(i) { return n((s.m[awal + i] || {}).score); }
      var semua = 0, coba = [], j = {};
      for (var i = 1; i <= total; i++) { semua += nilai(i) * (bobot ? bobot[i - 1] / 100 : 1 / total); if (s.m[awal + i] && s.m[awal + i].attempts >= 1) coba.push(s.m[awal + i].attempts); }
      Object.keys(k).forEach(function (x) { j[x] = rata(k[x].map(nilai)); });
      return { n: semua, j: j, c: coba.length === total ? rata(coba) : 0 };
    };
  }
  var UKUR = {
    "copywriting-seo": misi("m", 10, { judul: [1, 2], jawaban: [4, 5, 6, 7], bujuk: [3, 8], audit: [9, 10] }),
    "perancangan-web": misi("r", 8, { layar: [2, 4], markah: [3, 6], proyek: [1, 5, 7, 8] }, [8, 10, 14, 18, 10, 14, 14, 12]),
    "perancangan-web-lanjutan": misi("k", 10, { gaya: [4, 5, 6], html: [1, 2, 3, 7, 8], montir: [9, 10] }),
    "kesekretariatan": misi("t", 7, { kas: [3, 4], tata: [5, 6], agenda: [1, 2, 7] }, [11, 11, 16, 18, 18, 13, 13]),
    "kewirausahaan": misi("w", 10, { ide: [3, 4, 5], angka: [2, 8], rencana: [1, 6, 7, 9, 10] }),
    // The average of the rounds; at most 3 are played. The simulated judges never go above 98.
    "agensi-kata": function (s) {
      var h = Array.isArray(s.history) ? s.history : []; if (!h.length) return null;
      var a = rata(h.map(function (x) { return n(x.S); })), b = Math.min(100, rata(h.map(function (x) { return n(x.Q); })) / 0.95), t = rata(h.map(function (x) { return Math.min(1, n(x.att)) * 100; }));
      return { n: (a + b + t) / 3 * Math.min(3, h.length) / 3, j: { seo: a, juri: b, target: t } };
    },
    "lintas-platform": function (s) {
      if (!s.poin) return null;
      function p(k, m) { return Math.max(0, Math.min(m, n(s.poin[k]))); }
      var a = p("tulis", 20) + p("utas", 15), b = p("pilar", 20), d = p("bedah", 10) + p("analitik", 15) + p("rencana", 10) + p("tantangan", 10);
      return { n: (a + b + d) * (0.7 + 0.3 * Math.max(0, Math.min(100, n(s.percaya))) / 100), j: { tulis: a / 35 * 100, pilar: b / 20 * 100, rencana: d / 45 * 100 } };
    },
    "pemasaran-digital": function (s) {
      if (!s.skor || !s.mitraId) return null;
      function p(k) { var x = s.skor[k]; return x && n(x.m) > 0 ? n(x.p) / x.m * 100 : 0; }
      var B = { "1.1": 11, "1.2": 11, "2.1": 14, "2.2": 14, "3.1": 17, "3.2": 17, "4.1": 8, "4.2": 8 };
      return { n: Object.keys(B).reduce(function (t, k) { return t + p(k) * B[k] / 100; }, 0), j: { merek: rata([p("1.1"), p("2.1"), p("2.2")]), konten: rata([p("1.2"), p("3.1"), p("4.1")]), analitik: rata([p("3.2"), p("4.2")]) } };
    },
    "detektif-deploy": function (s) {
      var h = s.hasil && typeof s.hasil === "object" ? Object.keys(s.hasil).map(function (k) { return s.hasil[k] || {}; }) : []; if (!h.length) return null;
      var a = rata(h.map(function (x) { return Math.min(100, n(x.total)); }));
      return { n: a * Math.min(5, h.length) / 5, j: { kilat: a, teliti: rata(h.map(function (x) { return Math.max(0, 100 - 40 * n(x.salah)); })) } };
    },
    // The same marks as skor() in the lab: decisions 50, bookkeeping 30, reputation 20. Only a whole week counts.
    "kas-kecil": function (s) {
      if (s.tahap !== "selesai" || !Array.isArray(s.plan) || !s.plan.length || !Array.isArray(s.log)) return null;
      var k = s.log.reduce(function (t, x) { return t + n(x.poin); }, 0) / (s.plan.length * 10), b = [];
      Object.keys(s.tutup || {}).forEach(function (h) { b = b.concat(s.tutup[h].ok || []); });
      ["rabu", "jumat"].forEach(function (h) { var a = (s.audit || {})[h]; if (a) b = b.concat(a.ok || [], a.qok || []); });
      b = b.filter(Boolean).length / 17;
      var sp = n(s.sp), v = Math.round(k * 50) + Math.round(b * 30) + Math.round(n(s.rep) / 5) - Math.min(30, Math.round(n(s.ditanggung) / 25000)) - sp * 12;
      return { n: Math.min(sp >= 2 ? 74 : sp === 1 ? 89 : 100, v), j: { putus: k * 100, buku: b * 100, nama: n(s.rep) } };
    },
    "denah-berskala": function (s) {
      var a = s.ST; if (!a || !a.s1 || !a.s2 || !a.s3) return null;
      return { n: (n(a.s1.score) + n(a.s2.score) + n(a.s3.score)) / 2, j: { ukur: (n(a.s1.score) + n(a.s2.score)) / 1.4, gambar: n(a.s3.score) / 0.6 } };
    },
    "mesin-kantor": function (s, r) {
      var L = s.log; if (s.tahap !== "selesai" || !Array.isArray(L) || !L.length) return null;
      function f(g) { return rata(L.map(g)); } function ya(k) { return f(function (x) { return x[k] ? 1 : 0; }); }
      var rw = (s.rawat || []).filter(function (x) { return x.ok; }).length + (s.riwayat && s.riwayat.ok ? 1 : 0);
      return { n: r && r.skor !== null ? r.skor : 0, j: { usul: rata([ya("puncak"), f(function (x) { return n(x.poin) / 8; }), ya("risiko"), ya("biaya")]) * 100, rawat: rata([ya("kel"), ya("bersih"), Math.min(1, rw / 4)]) * 100 } };
    },
    "hitung-kios": function (s) {
      if (!s.hasil) return null;
      function b(i) { return Math.min(3, n((s.hasil["r" + i] || {}).bintang)) / 3 * 100; }
      return { n: rata([1, 2, 3, 4, 5, 6].map(b)), j: { harga: rata([b(1), b(2)]), biaya: rata([b(3), b(4)]), modal: rata([b(5), b(6)]) } };
    }
  };
  // What one game's save is worth now. r: its summary from Progres Lab, which knows whether it is finished.
  function ukur(lab, mentah, r) {
    if (!LAB[lab] || !r) return null;
    var u = r.mutu || null, s = null;
    if (!u && UKUR[lab]) { try { s = JSON.parse(mentah); u = s && typeof s === "object" ? UKUR[lab](s, r) : null; } catch (e) { u = null; } }
    return bersih(lab, { n: u ? u.n : 0, j: u ? u.j : {}, c: u ? u.c : 0, t: r.status === "selesai" ? 1 : 0 });
  }
  function bersih(lab, m) {
    var o = { n: 0, j: {}, c: 0, t: 0 };
    if (!LAB[lab]) return o;
    if (!m || typeof m !== "object") m = {};
    o.t = m.t ? 1 : 0; o.n = LAB[lab].j ? batas(n(m.n)) : 0; o.c = Math.round(Math.max(0, Math.min(99, n(m.c))) * 10) / 10;
    Object.keys(LAB[lab].j || {}).forEach(function (k) { o.j[k] = batas(n((m.j || {})[k])); });
    return o;
  }
  // The best of two: a badge is never lost by playing again or on another phone.
  function terbaik(lab, a, b) {
    a = bersih(lab, a); b = bersih(lab, b);
    var o = { n: Math.max(a.n, b.n), j: {}, c: b.c || a.c, t: a.t || b.t };
    Object.keys(a.j).forEach(function (k) { o.j[k] = Math.max(a.j[k], b.j[k]); });
    return o;
  }

  /* ---- What it adds up to -------------------------------------------------- */
  function tingkat(selesai, nilai) { return !selesai ? 0 : nilai >= ATURAN.master ? 3 : nilai >= ATURAN.mahir ? 2 : 1; }
  function puncak(o) { return Object.keys(o).reduce(function (a, k) { return a === null || o[k] > o[a] ? k : a; }, null); }
  /* One game: { t: 0 none, 1 Tuntas, 2 Mahir, 3 Master; judul: the title of the strongest skill }.
     Games without a mark stop at Tuntas. */
  function lencanaLab(lab, m) {
    m = bersih(lab, m); var L = LAB[lab], k = puncak(m.j), ada = !!k && m.j[k] > 0;
    var t = L.j ? tingkat(m.t, m.n) : m.t;
    return { lab: lab, nm: L.nm, mk: L.mk, nilai: L.j ? m.n : null, t: t, j: m.j, kuat: ada ? k : null, judul: ada ? L.j[k][0] : "", jalur: ada ? L.j[k][1] : "", main: m.t || m.n > 0 || ada,
             gaya: t === 3 && m.c ? (m.c <= 1.3 ? "Sekali coba langsung bisa." : m.c >= 2 ? "Pantang menyerah: kamu mengulang sampai bagus." : "") : "" };
  }
  /* One mata kuliah: level from the average of its games with a mark, all of
     which must be finished; jalur from the skills, over the games played. */
  function lencanaMk(mk, semua) {
    var labs = Object.keys(LAB).filter(function (l) { return LAB[l].mk === mk; }).map(function (l) { return lencanaLab(l, semua[l]); });
    var ber = labs.filter(function (l) { return l.nilai !== null; }), beres = ber.filter(function (l) { return l.t > 0; }), rerata = Math.floor(rata(ber.map(function (l) { return l.nilai; })) + 1e-9), jalur = {}, isi = {};
    Object.keys(MK[mk].jalur).forEach(function (j) { isi[j] = []; });
    ber.forEach(function (l) { if (l.main) Object.keys(l.j).forEach(function (k) { isi[LAB[l.lab].j[k][1]].push(l.j[k]); }); });
    Object.keys(isi).forEach(function (j) { jalur[j] = Math.floor(rata(isi[j]) + 1e-9); });
    var k = puncak(jalur), t = tingkat(beres.length === ber.length, rerata), kuasai = Object.keys(jalur).filter(function (j) { return jalur[j] >= ATURAN.master; });
    return { mk: mk, c: MK[mk].c, labs: labs, total: ber.length, beres: beres.length, nilai: rerata, t: t, jalur: jalur, kuat: jalur[k] > 0 ? k : null, kuasai: kuasai, utama: t === 3 && kuasai.length === Object.keys(jalur).length };
  }
  function ringkas(semua) {
    var mk = Object.keys(MK).map(function (m) { return lencanaMk(m, semua); }), lab = [];
    mk.forEach(function (m) { lab = lab.concat(m.labs); });
    return { kantor: kantor(mk, lab), mk: mk, masterMk: mk.filter(function (m) { return m.t === 3; }).length, masterLab: lab.filter(function (l) { return l.t === 3; }).length, lencana: lab.filter(function (l) { return l.t > 0; }).length, lab: lab.length };
  }
  // The title for whoever has finished every game of the office: { n, dari, gelar, mk }. gelar is "" until then.
  function kantor(mk, lab) {
    var n1 = lab.filter(function (l) { return l.t > 0; }).length, k = mk.reduce(function (a, m) { return m.nilai > a.nilai ? m : a; });
    return { n: n1, dari: lab.length, mk: k.mk, c: k.c, gelar: n1 < lab.length ? "" : mk.every(function (m) { return m.t === 3; }) ? ATURAN.utama : MK[k.mk].direktur };
  }
  function namaMaster(m) { return m.utama ? "Master Utama" : m.kuat ? MK[m.mk].jalur[m.kuat][0] : ""; }
  // What to do next for this mata kuliah: { teks, lab }.
  function lanjut(m) {
    var L = m.labs.filter(function (l) { return l.nilai !== null; }), belum = L.filter(function (l) { return !l.t; });
    if (belum.length) { var x = belum.filter(function (l) { return l.main; })[0] || belum[0]; return { lab: x.lab, teks: (x.main ? "Selesaikan " : "Mulai ") + x.nm + ". " + (belum.length > 1 ? "Masih " + belum.length + " lab lagi sebelum gelarmu keluar." : "Tinggal ini sebelum gelarmu keluar.") }; }
    var rendah = L.slice().sort(function (a, b) { return a.nilai - b.nilai; })[0];
    if (m.t < 3) return { lab: rendah.lab, teks: "Rata-ratamu " + m.nilai + ". " + (m.t < 2 ? "Mahir butuh " + ATURAN.mahir : "Master butuh " + ATURAN.master) + ", jadi ulangi " + rendah.nm + " yang nilainya " + rendah.nilai + "." };
    if (m.utama) return null;
    var j = Object.keys(m.jalur).sort(function (a, b) { return m.jalur[a] - m.jalur[b]; })[0], cari = null;
    L.forEach(function (l) { Object.keys(l.j).forEach(function (k) { if (LAB[l.lab].j[k][1] === j && (!cari || l.j[k] < cari.v)) cari = { v: l.j[k], lab: l.lab, nm: l.nm, judul: LAB[l.lab].j[k][0] }; }); });
    return { lab: cari.lab, teks: "Kuasai semua jalur untuk jadi Master Utama. Mulai dari " + MK[m.mk].jalur[j][0] + ": naikkan " + cari.judul + " di " + cari.nm + "." };
  }

  var inti = { ATURAN: ATURAN, UKUR: UKUR, ukur: ukur, terbaik: terbaik, lencanaLab: lencanaLab, lencanaMk: lencanaMk, ringkas: ringkas, lanjut: lanjut, namaMaster: namaMaster };
  if (typeof module !== "undefined" && module.exports) { module.exports = inti; return; }

  /* ---- On the page: the best so far, kept on the device -------------------- */
  var doc = root.document, KUNCI = "lencana-lab.v1", TINGKAT = ["", "Tuntas", "Mahir", "Master"];
  function simpanan() {
    var c = null; try { c = JSON.parse(root.localStorage.getItem(KUNCI)); } catch (e) { c = null; }
    return { v: 1, lab: c && c.lab && typeof c.lab === "object" ? c.lab : {}, kabar: c && c.kabar && typeof c.kabar === "object" ? c.kabar : {} };
  }
  function tulis(c) { try { root.localStorage.setItem(KUNCI, JSON.stringify(c)); } catch (e) { /* private mode */ } }
  // Takes in what a game's save is worth now, or what the database remembers (jauh). True when something got better.
  function catat(lab, m) {
    if (!LAB[lab] || !m) return false;
    var c = simpanan(), dulu = JSON.stringify(c.lab[lab] || null), baru = terbaik(lab, c.lab[lab], m);
    if (!baru.t && !baru.n && !puncak(baru.j)) return false;
    if (JSON.stringify(baru) === dulu) return false;
    c.lab[lab] = baru; tulis(c); return true;
  }
  // The badges the student has not been told about yet. Asking marks them as told.
  function kabar() {
    var c = simpanan(), r = ringkas(c.lab), out = [];
    r.mk.forEach(function (m) {
      m.labs.forEach(function (l) { if (l.t > (c.kabar[l.lab] || 0)) { out.push({ jenis: "lab", x: l, m: m }); c.kabar[l.lab] = l.t; } });
      var tanda = m.t < 2 ? "" : m.t + (m.t === 3 ? ":" + (m.utama ? "utama" : m.kuat) : "");
      if (tanda && tanda !== c.kabar[m.mk]) { out.push({ jenis: "mk", x: m, m: m }); c.kabar[m.mk] = tanda; }
    });
    if (r.kantor.gelar && c.kabar.kantor !== r.kantor.gelar) { out.push({ jenis: "kantor", x: r.kantor }); c.kabar.kantor = r.kantor.gelar; }
    if (out.length) tulis(c);
    return out;
  }

  /* ---- Drawing -------------------------------------------------------------- */
  var IKON = {
    cari: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.3 15.3 20 20M8 11.5l2.5-3 2.5 3",
    pena: "M4 20l1.2-4.6L16.5 4.1a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8 4 20zM14 6.6l3.4 3.4",
    batang: "M4 20h16M6.5 20v-6M12 20V6M17.5 20v-9.5",
    kompas: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.8 8.2l-2.2 5.4-5.4 2.2 2.2-5.4 5.4-2.2z",
    putar: "M4 5.5h16v13H4zM10 9l5 3-5 3z",
    naik: "M4 17l5.5-6 3.5 3.5L20 7M15 7h5v5",
    tata: "M4 4.5h16v15H4zM4 9.5h16M10 9.5v10",
    kode: "M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5M13.5 5l-3 14",
    kunci: "M12 3l7.5 3v5.5c0 4.6-3.2 8-7.5 9.5-4.3-1.5-7.5-4.9-7.5-9.500V6L12 3zM8.5 12l2.5 2.5 4.5-5",
    koin: "M12 4c4 0 7 1.3 7 3s-3 3-7 3-7-1.3-7-3 3-3 7-3zM5 7v5c0 1.7 3 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3 3 7 3s7-1.3 7-3v-5",
    siku: "M4 4v16h16L4 4zM8 13.500V16h2.500M4 9h2M4 13h1.5",
    bintang: "M12 3.500l2.6 5.4 5.9.8-4.3 4.1 1 5.900L12 16.900l-5.2 2.8 1-5.900L3.5 9.700l5.9-.8L12 3.500z",
    lampu: "M9 17h6M10 20.500h4M12 3a6 6 0 0 0-3.5 10.900c.6.5 1 1.2 1 2V17h5v-1.100c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z",
    hitung: "M6 3.500h12v17H6zM9 7h6M9 11.500h.01M12 11.500h.01M15 11.500h.01M9 14.500h.01M12 14.500h.01M15 14.500h.01M9 17.500h.01M12 17.500h3",
    balok: "M4 4h7v7H4zM13.5 4H20v4.500h-6.500zM13.5 11.500H20V20h-6.500zM4 14h7v6H4z",
    gedung: "M5 21V4h9v17M14 10h5v11M3 21h18M8 8h3M8 12h3M8 16h3",
    centang: "M5 12.500l4.5 4.500L19 7.5", mahkota: "M4 18h16M4.5 15.5 3.5 7l5 4L12 5l3.5 6 5-4-1 8.500z"
  };
  function sudut(n0, r1, r2) { var p = []; for (var i = 0; i < n0; i++) { var a = i * 2 * Math.PI / n0 - Math.PI / 2, r = i % 2 && r2 ? r2 : r1; p.push((50 + r * Math.cos(a)).toFixed(1) + "," + (50 + r * Math.sin(a)).toFixed(1)); } return p.join(" "); }
  /* The shape says the level (dashed ring, ring, hexagon, golden burst), the
     picture says the path, the colour says the mata kuliah. besar: with ribbons. */
  function medali(t, ikon, warna, besar) {
    var g = "", c = t ? "#fff" : "#77716a";
    if (besar && t === 3) g += '<path d="M30 70 22 108l14-8 8 12 6-34zM70 70l8 38-14-8-8 12-6-34z" fill="' + warna + '" stroke="#121212" stroke-width="3" stroke-linejoin="round"/>';
    if (t === 3) g += '<polygon points="' + sudut(24, 47, 40) + '" fill="#ffd23f" stroke="#121212" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="50" r="31" fill="' + warna + '" stroke="#121212" stroke-width="3"/>';
    else if (t === 2) g += '<polygon points="' + sudut(6, 46) + '" fill="#d5dbe3" stroke="#121212" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="50" r="31" fill="' + warna + '" stroke="#121212" stroke-width="3"/>';
    else if (t === 1) g += '<circle cx="50" cy="50" r="40" fill="#fff" stroke="' + warna + '" stroke-width="6"/>', c = warna;
    else g += '<circle cx="50" cy="50" r="40" fill="#f3f0e8" stroke="#a39d8f" stroke-width="4" stroke-dasharray="7 7"/>';
    g += '<g transform="translate(29 29) scale(1.75)" fill="none" stroke="' + c + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + (IKON[ikon] || IKON.centang) + '"/></g>';
    return '<svg viewBox="0 0 100 ' + (besar ? 114 : 100) + '" aria-hidden="true" focusable="false">' + g + "</svg>";
  }
  function el(tag, kelas, isi) { var e = doc.createElement(tag); if (kelas) e.className = kelas; if (isi !== undefined) e.textContent = isi; return e; }
  function gambarMedali(kelas, t, ikon, warna, besar) { var e = el("span", kelas); e.innerHTML = medali(t, ikon, warna, besar); return e; }
  function ikonLab(l) { return l.nilai === null ? "centang" : l.jalur ? MK[l.mk].jalur[l.jalur][3] : Object.keys(MK[l.mk].jalur).map(function (j) { return MK[l.mk].jalur[j][3]; })[0]; }
  function garis(nama, v, warna, kuat) {
    var d = el("div", "ln-garis" + (kuat ? " kuat" : "")), b = el("span", "ln-rel"), i = el("i");
    i.style.width = v + "%"; i.style.background = warna; b.appendChild(i);
    d.appendChild(el("span", "ln-nama", nama)); d.appendChild(el("b", "", String(v))); d.appendChild(b); return d;
  }
  var GAYA = ".ln{font-family:Inter,'Segoe UI',system-ui,Roboto,Arial,sans-serif;color:#121212;font-size:16px;line-height:1.45}.ln *{box-sizing:border-box}.ln h3{font-size:1.15rem;line-height:1.2;margin:0}.ln p{margin:0;max-width:62ch}" +
    ".ln-mk{background:#fff;border:2.5px solid #121212;border-radius:18px;padding:16px;margin:0 0 16px}.ln-atas{display:flex;gap:14px;align-items:center}.ln-besar{flex:none;width:92px}.ln-besar svg,.ln-kecil svg{display:block;width:100%}" +
    ".ln .ln-gelar{font-family:inherit;color:#121212;font-size:1.4rem;font-weight:800;line-height:1.15;margin:3px 0 4px!important}.ln-ket{font-size:.95rem}.ln-ke{font-size:.88rem;color:#4d4943;margin-top:4px!important}" +
    ".ln-jalur{display:grid;gap:8px;margin:14px 0}.ln-garis{display:grid;grid-template-columns:1fr auto;gap:2px 10px;font-size:.95rem}.ln-garis.kuat .ln-nama{font-weight:800}.ln-rel{grid-column:1/-1;height:10px;border-radius:6px;background:#ebe7dc;overflow:hidden;position:relative}.ln-rel:after{content:'';position:absolute;left:85%;top:0;bottom:0;width:2px;background:#121212}.ln-rel i{display:block;height:100%}" +
    ".ln-kantor{background:#fff8dc}.ln-penuh .ln-rel:after{display:none}.ln-labs{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;margin:0 0 4px}.ln .ln-lab{font:inherit;background:none;border:2px solid transparent;border-radius:14px;padding:8px 4px;min-height:44px;cursor:pointer;text-align:center;color:inherit;box-shadow:none;transform:none}.ln .ln-lab[aria-expanded=true]{border-color:#121212;background:#fff8dc}.ln-kecil{display:block;width:58px;margin:0 auto 4px}.ln-lab b,.ln-lab small{display:block;font-size:.84rem;line-height:1.2}.ln-lab small{color:#4d4943;margin-top:2px}" +
    ".ln-rinci{border:2px solid #121212;border-radius:14px;background:#fff8dc;padding:12px 14px;margin:8px 0 4px;display:grid;gap:8px}.ln-lanjut{margin-top:12px!important;font-size:.95rem}.ln a.ln-buka{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border:2px solid #121212;border-radius:12px;background:#b9f45c;color:#121212;font-weight:800;text-decoration:none;margin-top:8px;justify-self:start}.ln a:focus-visible,.ln button:focus-visible{outline:3px solid #7aa2ff;outline-offset:2px}" +
    ".ln-total{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 16px}.ln-total div{flex:1 1 130px;border:2.5px solid #121212;border-radius:16px;padding:10px 14px;background:#ffd23f;font-size:.92rem;line-height:1.25}.ln-total div+div{background:#b9f45c}.ln-total div+div+div{background:#fff}.ln-total b{display:block;font-size:1.7rem;line-height:1.1}";
  function gaya(ke) { if (!ke.querySelector("style[data-ln]")) { var s = el("style"); s.setAttribute("data-ln", ""); s.textContent = GAYA; ke.appendChild(s); } }

  // Everything, drawn into one element. dasar: the way to the lab folders ("" or "../"). buka(lab): instead of a link.
  function gambar(wadah, o) {
    o = o || {}; gaya(doc.head);
    var r = ringkas(simpanan().lab), w = el("div", "ln"), t = el("div", "ln-total");
    [[r.masterMk + " dari " + r.mk.length, "Master mata kuliah"], [String(r.masterLab), "Master lab"], [r.lencana + " dari " + r.lab, "lab selesai"]].forEach(function (x) { var d = el("div"); d.appendChild(el("b", "", x[0])); d.appendChild(doc.createTextNode(x[1])); t.appendChild(d); });
    w.appendChild(t);
    // The title for the whole office, on top; until then, how many games are left and which one is next.
    var K = r.kantor, s0 = el("section", "ln-mk ln-kantor"), a0 = el("div", "ln-atas"), k0 = el("div");
    a0.appendChild(gambarMedali("ln-besar", K.gelar ? 3 : 0, "gedung", "#121212", true));
    k0.appendChild(el("h3", "", "Gelar Kantor Lab Bisnis")); k0.appendChild(el("p", "ln-gelar", K.gelar || K.n + " dari " + K.dari + " permainan"));
    k0.appendChild(el("p", "ln-ket", K.gelar ? alasan(K) : "Selesaikan semua permainan di kantor untuk diangkat jadi Direktur. Bidangnya mengikuti nilaimu yang paling kuat."));
    a0.appendChild(k0); s0.appendChild(a0);
    if (!K.gelar) {
      var g0 = el("div", "ln-jalur"), baris = garis("Permainan selesai", Math.round(K.n / K.dari * 100), "#121212"); baris.className += " ln-penuh"; baris.querySelector("b").textContent = K.n + "/" + K.dari; g0.appendChild(baris); s0.appendChild(g0);
    } else if (K.gelar !== ATURAN.utama) s0.appendChild(el("p", "ln-lanjut", "Jadi Master di kelima mata kuliah untuk naik menjadi " + ATURAN.utama + "."));
    w.appendChild(s0);
    function tombolLab(lab, kata) {
      var a = el("a", "ln-buka", kata); a.href = (o.dasar || "") + lab + "/";
      if (o.buka) a.onclick = function (e) { e.preventDefault(); o.buka(lab + "/"); };
      return a;
    }
    // The mata kuliah played most recently gained first: those with something in them on top.
    r.mk.slice().sort(function (a, b) { return b.t - a.t || (b.kuat ? 1 : 0) - (a.kuat ? 1 : 0); }).forEach(function (m) {
      var J = MK[m.mk].jalur, k = m.kuat && J[m.kuat], s = el("section", "ln-mk"), atas = el("div", "ln-atas"), kata = el("div"), rinci = el("div");
      atas.appendChild(gambarMedali("ln-besar", m.t, m.utama ? "mahkota" : k ? k[3] : J[Object.keys(J)[0]][3], m.c, true));
      kata.appendChild(el("h3", "", (m.t > 1 ? TINGKAT[m.t] + " " : "") + m.mk));
      if (m.t < 2 && k) kata.appendChild(el("p", "ln-ke", "Paling kuat sejauh ini:"));
      kata.appendChild(el("p", "ln-gelar", namaMaster(m) || "Belum ada jalur"));
      kata.appendChild(el("p", "ln-ket", m.utama ? "Semua jalur sudah kamu kuasai. Yang paling kuat: " + k[0] + "." : k ? k[1] : "Main satu lab dulu. Jalurmu muncul dari nilai yang paling kuat."));
      if (k) kata.appendChild(el("p", "ln-ke", "Bakat ini dipakai " + k[2] + "."));
      atas.appendChild(kata); s.appendChild(atas);
      if (k) { var g = el("div", "ln-jalur"); Object.keys(J).forEach(function (j) { g.appendChild(garis(J[j][0], m.jalur[j], m.c, j === m.kuat)); }); s.appendChild(g); }
      else s.appendChild(el("div", "ln-jalur"));
      var daftar = el("div", "ln-labs"), aktif = null;
      m.labs.forEach(function (l) {
        var b = el("button", "ln-lab"); b.type = "button"; b.setAttribute("aria-expanded", "false");
        b.appendChild(gambarMedali("ln-kecil", l.t, ikonLab(l), m.c)); b.appendChild(el("b", "", l.nm)); b.appendChild(el("small", "", l.t > 1 ? TINGKAT[l.t] + " " + l.nilai : l.t ? "Tuntas" : l.main ? "Belum selesai" : "Belum main"));
        b.onclick = function () {
          rinci.textContent = ""; if (aktif) aktif.setAttribute("aria-expanded", "false");
          if (aktif === b) { aktif = null; return; }
          aktif = b; b.setAttribute("aria-expanded", "true");
          var d = el("div", "ln-rinci"); d.appendChild(el("h3", "", l.t && l.judul ? TINGKAT[l.t] + ": " + l.judul : l.nm));
          if (l.nilai === null) d.appendChild(el("p", "", l.t ? "Sudah kamu selesaikan. Lab ini tidak memberi nilai." : "Lab ini tidak memberi nilai. Selesaikan untuk mendapat tanda Tuntas."));
          else {
            d.appendChild(el("p", "", !l.main ? "Belum kamu mainkan. Ini keahlian yang dinilai:" : "Nilai terbaikmu " + l.nilai + ". " + (l.t === 3 ? (l.gaya || "Kamu menguasai lab ini.") : !l.t ? "Lencananya keluar setelah lab ini selesai." : (l.t === 2 ? "Master" : "Mahir") + " butuh " + (l.t === 2 ? ATURAN.master : ATURAN.mahir) + ".")));
            Object.keys(l.j).forEach(function (x) { d.appendChild(garis(LAB[l.lab].j[x][0], l.j[x], m.c, x === l.kuat)); });
          }
          d.appendChild(tombolLab(l.lab, l.main ? "Main lagi" : "Buka lab")); rinci.appendChild(d);
        };
        daftar.appendChild(b);
      });
      s.appendChild(daftar); s.appendChild(rinci);
      var x = lanjut(m); if (x) { s.appendChild(el("p", "ln-lanjut", x.teks)); if (m.kuat) s.appendChild(tombolLab(x.lab, "Buka " + LAB[x.lab].nm)); }
      w.appendChild(s);
    });
    wadah.textContent = ""; wadah.appendChild(w);
  }

  /* ---- A new badge, told on the spot --------------------------------------- */
  var antre = [], tampil = null;
  function alasan(k) { return k.gelar === ATURAN.utama ? "Semua permainan selesai, dan kamu Master di semua mata kuliah." : "Semua permainan selesai. Nilaimu paling kuat di " + k.mk + "."; }
  function kata(k) {
    if (k.jenis === "kantor") return { t: 3, i: "gedung", a: "Gelar Kantor Lab Bisnis", b: k.x.gelar, d: alasan(k.x), c: "#121212", mk: true };
    if (k.jenis === "mk") return { t: k.x.t, i: k.x.utama ? "mahkota" : k.x.kuat && MK[k.x.mk].jalur[k.x.kuat][3], a: TINGKAT[k.x.t] + " " + k.x.mk, b: namaMaster(k.x), d: k.x.utama ? "Semua jalur sudah kamu kuasai. Yang paling kuat: " + MK[k.x.mk].jalur[k.x.kuat][0] + "." : MK[k.x.mk].jalur[k.x.kuat][1], c: k.m.c, mk: true };
    return { t: k.x.t, i: ikonLab(k.x), a: TINGKAT[k.x.t] + " " + k.x.nm, b: k.x.judul || "Lab selesai", d: k.x.gaya || (k.x.nilai === null ? "Satu lab lagi selesai." : "Nilai terbaikmu " + k.x.nilai + "."), c: k.m.c };
  }
  function umumkan(daftar, dasar) {
    if (!daftar.length || !doc.body) return;
    // Many at once, the first time a student with older progress comes by: one card for all of them.
    var puncaknya = daftar.filter(function (k) { return k.jenis === "kantor"; }); daftar = daftar.filter(function (k) { return k.jenis !== "kantor"; });
    antre = antre.concat(daftar.length > 3 ? [{ t: 3, i: "bintang", a: "Lencana baru", b: daftar.length + " lencana sekaligus", d: "Dihitung dari permainan yang sudah kamu mainkan.", c: "#2547C8" }] : daftar.map(kata), puncaknya.map(kata));
    if (!tampil) berikut(dasar);
  }
  function berikut(dasar) {
    var k = antre.shift(); if (!k) return;
    tampil = doc.createElement("div"); var a = tampil.attachShadow({ mode: "open" }), s = el("style"), d = el("div", "k"), isi = el("div", "i"), x = el("button", "x", "\u00d7"), l = el("a", "", "Lihat lencana");
    s.textContent = "*{box-sizing:border-box;font-family:Inter,'Segoe UI',system-ui,Roboto,Arial,sans-serif}.k{position:fixed;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147482000;width:min(420px,calc(100vw - 24px));display:flex;gap:12px;align-items:center;background:#fff;color:#121212;border:3px solid #121212;border-radius:20px;padding:14px 48px 14px 14px;font-size:15px;line-height:1.35;animation:n .45s cubic-bezier(.2,1.4,.4,1)}.k>span{flex:none;width:76px}svg{display:block;width:100%}p{margin:0}.a{font-weight:700;font-size:14px}.b{font-size:20px;font-weight:800;line-height:1.15;margin:1px 0 3px}a{display:inline-flex;align-items:center;min-height:44px;color:#121212;font-weight:800}button{position:absolute;right:4px;top:4px;width:44px;height:44px;border:0;background:none;font-size:26px;color:#121212;cursor:pointer}a:focus-visible,button:focus-visible{outline:3px solid #7aa2ff}@keyframes n{from{transform:translate(-50%,120%)}}@media(prefers-reduced-motion:reduce){.k{animation:none}}@media print{.k{display:none}}";
    d.setAttribute("role", "status"); d.appendChild(gambarMedali("", k.t, k.i, k.c, k.mk));
    isi.appendChild(el("p", "a", k.a)); isi.appendChild(el("p", "b", k.b)); isi.appendChild(el("p", "", k.d));
    if (dasar !== null) { l.href = (dasar === undefined ? "../" : dasar) + "lencana/"; l.target = "_top"; isi.appendChild(l); }
    x.type = "button"; x.setAttribute("aria-label", "Tutup");
    function habis() { if (!tampil) return; root.clearTimeout(jam); tampil.remove(); tampil = null; berikut(dasar); }
    var jam = root.setTimeout(habis, 12000); x.onclick = habis;
    d.appendChild(isi); d.appendChild(x); a.appendChild(s); a.appendChild(d); doc.body.appendChild(tampil);
  }

  inti.KUNCI = KUNCI; inti.catat = catat; inti.gambar = gambar; inti.kabar = kabar; inti.umumkan = umumkan; inti.medali = medali;
  inti.mutu = function (lab) { return simpanan().lab[lab] || null; };
  inti.jumlah = function () { return ringkas(simpanan().lab); };
  root.Lencana = inti;
})(typeof window !== "undefined" ? window : this);
