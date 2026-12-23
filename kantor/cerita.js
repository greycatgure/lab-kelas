/* Kantor Lab Bisnis: the story that ties every game together (KANTOR.md, section 15).

   The student is a new magang. Bu Wati's kiosk in front of the office may lose its
   place, and the office helps her keep it. Each mata kuliah is one bab, each game one
   job in it, asked for by somebody of the office. This file holds the words and the
   rules, no drawing: kantor/office.js shows it, kantor/tests.js checks it.

   Nothing is ever locked. A game opened from the menu works as always, and a job
   counts from what the game itself has saved, whether or not the story was open.

   A job:
     lab    the game's folder                 siapa  who asks (ORANG)
     minta  what they say, line by line       hasil  what they say when it is done
     dapat  what goes into the Buku cerita    cukup  how many steps of the game are enough
                                                     for the story to go on */
var KantorCerita = (function () {
  "use strict";

  var KUNCI = "kantor-lab-bisnis-cerita";
  var ORANG = {
    wati: ["Bu Wati", "Pemilik kios", "#6E2C21"], hadi: ["Pak Hadi", "Kepala kantor", "#17202B"],
    yoga: ["Yoga", "Bagian usaha", "#8C3A2B"], lina: ["Bu Lina", "Bagian sekretariat", "#8C5709"],
    bima: ["Bima", "Bagian pemasaran", "#2547C8"], tari: ["Tari", "Bagian penulisan", "#7B2D7A"], raka: ["Raka", "Bagian website", "#0F6070"]
  };

  var PROLOG = [
    ["hadi", "Selamat datang di Kantor Lab Bisnis. Mulai hari ini kamu magang di sini."],
    ["wati", "Pak Hadi, tolong saya. Pemilik tempat mau menyewakan kios saya ke toko besar."],
    ["wati", "Saya diberi waktu satu semester. Kios ini harus terbukti bisa bertahan."],
    ["hadi", "Kita bantu, Bu. Tiap bagian di kantor ini punya satu cara untuk menolong."],
    ["hadi", "Kamu ikut dari bagianmu dulu. Pekerjaan pertamamu sudah menunggu."]
  ];

  var BAB = [
    { mk: "Manajemen dan Kewirausahaan", nama: "Kios yang hampir tutup",
      tutup: [["yoga", "Angkanya sudah jelas dan rencananya sudah tertulis."], ["wati", "Sekarang saya tahu apa yang harus dijual tiap hari. Kios saya mulai saya rapikan."]],
      kerja: [
        { lab: "hitung-kios/", siapa: "wati", cukup: 2, dapat: "Hitungan titik impas kios",
          minta: ["Tiap hari ramai, tapi uang saya selalu habis.", "Pak Darto di sebelah tahu cara menghitungnya. Belajar dari dia, lalu tolong saya, ya."],
          hasil: ["Jadi itu angkanya. Selama ini saya hanya menebak.", "Bawa hitungan ini ke Yoga. Dia bisa menyusun rencananya."] },
        { lab: "kewirausahaan/", siapa: "yoga", cukup: 2, dapat: "Rencana usaha Bu Wati",
          minta: ["Hitungan dari kios sudah saya terima. Bagus.", "Sekarang kita cari peluangnya, lalu kita uji sebelum Bu Wati keluar uang."],
          hasil: ["Rencana ini bisa dipakai Bu Wati minggu depan.", "Pemilik tempat pasti mau melihatnya."] }
      ] },
    { mk: "Kesekretariatan 2", nama: "Kantor yang siap membantu",
      tutup: [["lina", "Kas cocok, surat beres, ruangan rapi. Kantor ini siap menerima Bu Wati."], ["wati", "Saya dapat meja sendiri di sini? Terima kasih. Catatan kios saya jadi rapi juga."]],
      kerja: [
        { lab: "kas-kecil/", siapa: "lina", cukup: 5, dapat: "Buku kas yang cocok",
          minta: ["PT Maju Bersama menitipkan laci kasnya kepada kita.", "Upahnya kita pakai untuk membantu Bu Wati. Jaga uangnya, ya."],
          hasil: ["Kasnya cocok. Kamu bisa dipercaya memegang uang.", "Bu Wati mau belajar cara mencatat seperti ini."] },
        { lab: "kesekretariatan/", siapa: "lina", cukup: 2, dapat: "Berkas pertemuan",
          minta: ["Pak Hadi akan menemui pemilik tempat.", "Siapkan perjalanan, layanan bank, dan surat-suratnya dari meja sekretaris."],
          hasil: ["Berkasnya lengkap. Pak Hadi berangkat tanpa ada yang tertinggal."] },
        { lab: "mesin-kantor/", siapa: "lina", cukup: 2, dapat: "Usulan mesin kantor",
          minta: ["Berkas Bu Wati harus digandakan, dan mesin kita sudah tua.", "Beli, sewa, atau pakai jasa luar? Hitung dulu sebelum mengusulkan."],
          hasil: ["Usulanmu ada hitungannya, jadi mudah disetujui."] },
        { lab: "denah-berskala/", siapa: "hadi", cukup: 4, dapat: "Denah ruangan baru",
          minta: ["Bu Wati perlu tempat bekerja di kantor kita.", "Ukur ruangannya, lalu gambar denah yang benar skalanya."],
          hasil: ["Mejanya muat, dan orang masih bisa lewat. Denahnya kita pakai."] }
      ] },
    { mk: "Pemasaran Digital", nama: "Dikenal orang",
      tutup: [["bima", "Pembeli baru mulai datang karena melihat konten kita."], ["wati", "Tadi ada yang bilang tahu kios saya dari HP. Meja di depan sampai penuh."]],
      kerja: [
        { lab: "pemasaran-digital/", siapa: "bima", cukup: 2, dapat: "Kalender konten",
          minta: ["Orang di ujung jalan saja belum tahu kios Bu Wati.", "Latihan dulu dengan satu mitra UMKM di studio, dari brief sampai konten."],
          hasil: ["Caranya sudah kamu pegang. Kita pakai juga untuk Bu Wati."] },
        { lab: "agensi-pemasaran/", siapa: "bima", cukup: 1, dapat: "Laporan pasar Kopi Senja", kelas: true,
          minta: ["Kopi Senja, tetangga Bu Wati, mencari agensi.", "Kalau timmu berhasil di sana, namanya bisa membantu kios Bu Wati."],
          hasil: ["Satu minggu di pasar yang sungguh ramai. Kopi Senja puas.", "Mereka mau menitipkan kopinya di kios Bu Wati."] }
      ] },
    { mk: "Copywriting dan SEO", nama: "Kata yang menjual",
      tutup: [["tari", "Tulisannya dibaca, ditemukan, dan angkanya terbukti naik."], ["wati", "Papan nama saya baru. Orang berhenti dan membacanya sampai habis."]],
      kerja: [
        { lab: "copywriting-seo/", siapa: "tari", cukup: 2, dapat: "Tulisan pertama",
          minta: ["Papan di kios Bu Wati hanya bertuliskan \"Jual Minuman\".", "Asah dulu tulisanmu di ruangan saya. Tiga engine akan menilainya."],
          hasil: ["Tulisanmu sudah enak dibaca, dan mudah ditemukan."] },
        { lab: "agensi-kata/", siapa: "tari", cukup: 1, dapat: "Artikel untuk klien",
          minta: ["Bagian penulisan butuh klien supaya bisa menolong Bu Wati gratis.", "Ajukan pitch, riset kata kuncinya, lalu tulis artikelnya."],
          hasil: ["Klien puas. Sekarang kita punya waktu untuk kios Bu Wati."] },
        { lab: "lintas-platform/", siapa: "tari", cukup: 2, dapat: "Satu cerita di tiga tempat",
          minta: ["Satu artikel bisa menjadi utas Threads dan tautan afiliasi.", "Coba susun bersama timmu di Studio Lintas."],
          hasil: ["Ceritanya sama, tapi tiap tempat punya bentuknya sendiri. Pas."] },
        { lab: "analitik-prepost/", siapa: "tari", cukup: 2, dapat: "Bukti sebelum dan sesudah",
          minta: ["Pemilik tempat pasti bertanya, apa buktinya?", "Bandingkan angka sebelum dan sesudah tulisan kita terbit."],
          hasil: ["Ini bukti, bukan perasaan. Simpan untuk hari terakhir."] }
      ] },
    { mk: "Desain Website", nama: "Rumah di internet",
      tutup: [["raka", "Situsnya hidup, rapi di HP, dan muncul di Google."], ["wati", "Kios saya punya alamat di internet. Anak saya sampai tidak percaya."]],
      kerja: [
        { lab: "perancangan-web/", siapa: "raka", cukup: 2, dapat: "Rancangan halaman",
          minta: ["Bu Wati belum punya website. Kita mulai dari rancangannya.", "Putuskan dulu apa yang harus dilihat pembeli."],
          hasil: ["Rancangannya jelas. Pembeli langsung tahu harus menekan apa."] },
        { lab: "perancangan-web-lanjutan/", siapa: "raka", cukup: 2, dapat: "Halaman buatan sendiri",
          minta: ["Sekarang kita tulis HTML dan CSS sendiri.", "Halamannya akan diuji di lebar HP dan lebar laptop."],
          hasil: ["Kodenya lolos uji. Kamu sudah bisa membangun, bukan hanya merancang."] },
        { lab: "revisi-wix/", siapa: "raka", cukup: 6, dapat: "Mockup yang diperbaiki",
          minta: ["Mockup pertama jarang langsung bagus.", "Perbaiki dengan enam prinsip desain, lalu bangun di Wix."],
          hasil: ["Bandingkan dengan versi pertama. Jauh lebih mudah dibaca."] },
        { lab: "website-claude/", siapa: "raka", cukup: 5, dapat: "Website UMKM",
          minta: ["Ada cara lain, yaitu bekerja bersama AI.", "Tulis prompt yang jelas, periksa hasilnya, lalu perbaiki sedikit demi sedikit."],
          hasil: ["Situsnya sudah online. Tapi Bu Wati bilang belum ada di Google."] },
        { lab: "misi-terindeks/", siapa: "raka", cukup: 5, dapat: "Situs yang siap ditemukan",
          minta: ["Situs yang tidak ada di Google sulit ditemukan pembeli.", "Buka index.html kalian, lalu perbaiki langkah demi langkah."],
          hasil: ["Google sudah bisa membaca halamannya. Tinggal menunggu."] },
        { lab: "detektif-deploy/", siapa: "raka", cukup: 1, dapat: "Kasus yang terpecahkan",
          minta: ["Gawat. Harga sudah saya ganti, tapi situsnya masih yang lama.", "Lacak di mana file itu tersangkut."],
          hasil: ["Ketemu. Lain kali kita tahu harus mencari di mana."] }
      ] }
  ];

  var TAMAT = [
    ["hadi", "Hari terakhir. Pemilik tempat datang dan membaca semua hasil kerjamu."],
    ["wati", "Beliau setuju. Kios saya tetap di sini, dan sewanya tidak naik."],
    ["hadi", "Kamu datang sebagai magang. Sekarang semua bagian mengenal namamu."],
    ["wati", "Terima kasih. Minuman pertama tiap pagi, untukmu."]
  ];

  function semua() { return [].concat.apply([], BAB.map(function (b) { return b.kerja; })); }
  function kerjaDari(lab) { return semua().filter(function (k) { return k.lab === lab; })[0] || null; }
  function babDari(lab) { return BAB.filter(function (b) { return b.kerja.some(function (k) { return k.lab === lab; }); })[0] || null; }
  // The student's own bab first, the others after it in their own order.
  function urutan(mk) { return BAB.filter(function (b) { return b.mk === mk; }).concat(BAB.filter(function (b) { return b.mk !== mk; })); }

  // What the device remembers: which scenes were shown and which jobs were put off, the last day of a visit, and the mata kuliah of the guest book. Anything unreadable is a fresh start.
  function buka(teks) {
    var s = null;
    try { s = JSON.parse(teks); } catch (e) { s = null; }
    function daftar(o) { var r = {}; if (o && typeof o === "object") Object.keys(o).forEach(function (k) { if (o[k]) r[k] = 1; }); return r; }
    s = s && typeof s === "object" && s.v === 1 ? s : {};
    return { v: 1, lihat: daftar(s.lihat), lewat: daftar(s.lewat), hari: typeof s.hari === "string" ? s.hari.slice(0, 10) : "", mk: typeof s.mk === "string" ? s.mk : "" };
  }
  // Two devices of one student: everything either of them has seen.
  function gabung(a, b) {
    var out = buka(JSON.stringify(a));
    Object.keys(b.lihat).forEach(function (k) { out.lihat[k] = 1; });
    Object.keys(b.lewat).forEach(function (k) { out.lewat[k] = 1; });
    if (b.hari > out.hari) out.hari = b.hari;
    if (!out.mk) out.mk = b.mk;
    return out;
  }

  /* maju(lab) gives { done, total } for a game, or null when nothing was played.
     A job is "selesai" once enough steps are done, whoever has seen its scene. */
  function beres(kerja, maju) { var p = maju(kerja.lab); return !!p && p.done >= Math.min(kerja.cukup, p.total || kerja.cukup); }
  function keadaan(s, maju, mk) {
    var bab = urutan(mk).map(function (b) {
      var kerja = b.kerja.map(function (k) { return { kerja: k, beres: beres(k, maju), lewat: !!s.lewat[k.lab] }; });
      return { bab: b, kerja: kerja, beres: kerja.every(function (k) { return k.beres; }), lewat: kerja.every(function (k) { return k.beres || k.lewat; }) };
    });
    var kini = null;
    bab.some(function (b) { return b.kerja.some(function (k) { if (!k.beres && !k.lewat) { kini = { bab: b.bab, kerja: k.kerja }; return true; } return false; }); });
    var n = 0, total = 0;
    bab.forEach(function (b) { b.kerja.forEach(function (k) { total++; if (k.beres) n++; }); });
    return { bab: bab, kini: kini, beres: n, total: total, tamat: n === total };
  }
  /* The scenes that should be shown now, oldest first: the opening, the end of a
     job that was finished, the end of a bab, the end of the story. Each once. */
  function adegan(s, maju, mk) {
    var out = [], k = keadaan(s, maju, mk);
    if (!s.lihat.prolog) out.push({ id: "prolog", baris: PROLOG });
    k.bab.forEach(function (b) {
      b.kerja.forEach(function (x) {
        if (x.beres && !s.lihat[x.kerja.lab]) out.push({ id: x.kerja.lab, dapat: x.kerja.dapat, baris: x.kerja.hasil.map(function (t) { return [x.kerja.siapa, t]; }) });
      });
      if (b.beres && !s.lihat["bab:" + b.bab.mk]) out.push({ id: "bab:" + b.bab.mk, bab: b.bab, baris: b.bab.tutup });
    });
    if (k.tamat && !s.lihat.tamat) out.push({ id: "tamat", baris: TAMAT });
    return out;
  }
  // What the lecturer reads.
  function ringkas(k, tugas) {
    var bab = k.bab.filter(function (b) { return b.beres; }).length;
    return "Cerita " + k.beres + " dari " + k.total + " pekerjaan" + (bab ? ", " + bab + " bab selesai" : "") + (tugas ? ", " + tugas + " tugas ditandai" : "");
  }

  /* What grows at the kiosk on the street, one thing for each finished bab:
     [model, x, z, turn, y, size] in the street's own coordinates, or a picture. */
  var KIOS = {
    "Manajemen dan Kewirausahaan": { things: [["freezers-standing", 4.45, -1.05, 0, 0, 1.0]] },
    "Kesekretariatan 2": { things: [["nature/hedge", 5.7, 1.3, 0, 0, "w0.9"], ["nature/hedge", 6.9, 1.3, 0, 0, "w0.9"]] },
    "Pemasaran Digital": { things: [["city/detail-parasol-a", 8.3, 0.85, 0, 0, "h1.4"], ["tableRound", 8.3, 0.85, 0, 0, "w0.6"], ["food/cup-coffee", 8.25, 0.9, 20, 0.28, "h0.11"]] },
    "Copywriting dan SEO": { signs: [["layar", 6.85, 1.42, -1.36, 1.5, 0.42, 0, { title: "KIOS BU WATI", colour: "#7B2D7A" }]] },
    "Desain Website": { signs: [["layar", 4.45, 1.2, -1.36, 1.0, 0.42, 0, { title: "ADA DI GOOGLE", colour: "#0F6070" }]] }
  };

  var api = { KUNCI: KUNCI, ORANG: ORANG, PROLOG: PROLOG, BAB: BAB, TAMAT: TAMAT, KIOS: KIOS, semua: semua, kerjaDari: kerjaDari, babDari: babDari, urutan: urutan,
              buka: buka, gabung: gabung, beres: beres, keadaan: keadaan, adegan: adegan, ringkas: ringkas };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  return api;
})();
