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
  /* Everybody in the office: [name, what they do, colour, room, what they say when you
     stop for a chat]. Who sits where in the picture is in map.js (folk). */
  var ORANG = {
    wati: ["Bu Wati", "Pemilik kios", "#6E2C21", "hitung-kios",
      ["Kalau haus, mampir saja. Es tehnya baru.", "Dulu saya menulis pemasukan di kardus. Sekarang di buku, rapi.", "Anak saya bertanya, kenapa kios kita jadi terkenal? Saya jawab, tanya anak magang."]],
    darto: ["Pak Darto", "Pemilik kios servis", "#5C3519", "hitung-kios",
      ["Kios saya sebelah sini. Laptop rusak, saya. Hati rusak, bukan saya.", "Ramai belum tentu untung. Hitung dulu, baru senyum.", "Biaya sewa tetap datang walau pelanggan tidak datang."]],
    sinta: ["Sinta", "Resepsionis", "#A8326E", "resepsionis",
      ["Hai! Papan tugas dan papan kemajuan ada di sebelahku.", "Aku hafal semua nama di sini. Kamu sudah hafal berapa?", "Kalau tersesat, balik saja ke mejaku."]],
    hadi: ["Pak Wira", "Kepala kantor", "#17202B", "resepsionis",
      ["Magang yang baik banyak bertanya. Magang yang hebat juga mencatat.", "Saya sudah kenal semua ruangan. Lift paling sering bikin orang nyasar.", "Kopi di sini enak karena Mas Seno yang membuatnya."]],
    tari: ["Tari", "Bagian penulisan", "#7B2D7A", "copywriting-seo",
      ["Judul yang baik itu janji. Isinya harus menepati.", "Aku pernah menulis 'terbaik di kota'. Lalu ditanya, buktinya mana?", "Baca tulisanmu keras-keras. Kalau kamu kehabisan napas, kalimatnya terlalu panjang."]],
    nadia: ["Nadia", "Bagian data", "#1B6B4A", "analitik-prepost",
      ["Angka naik itu kabar baik. Tahu kenapa naik, itu kabar lebih baik.", "Jangan ubah tiga hal sekaligus. Nanti kamu tidak tahu mana yang berhasil.", "Aku suka hari Senin. Datanya baru semua."]],
    bima: ["Bima", "Bagian pemasaran", "#2547C8", "pemasaran-digital",
      ["Konten bagus untuk orang yang salah tetap sepi.", "Tadi aku memotret gorengan 40 kali. Yang dipakai foto pertama.", "Tanya dulu siapa pembelinya. Jangan langsung bikin video."]],
    raka: ["Raka", "Bagian website", "#0F6070", "perancangan-web",
      ["Kalau tombolnya harus dicari, berarti tombolnya salah tempat.", "Aku selalu cek di HP dulu. Pembeli juga begitu.", "Putih itu bukan kosong. Putih itu tempat mata beristirahat."]],
    galih: ["Galih", "Penulis kode", "#17607A", "perancangan-web-lanjutan",
      ["Satu tanda kurang bisa menghabiskan satu sore. Percayalah.", "Aku tidak marah. Wajahku memang begini saat membaca kode.", "Pesan error itu petunjuk, bukan omelan."]],
    seno: ["Mas Seno", "Barista Kopi Senja", "#8A4B12", "sayap",
      ["Satu kopi susu? Sebentar, timmu sudah pasang iklan belum?", "Pelanggan datang karena iklan. Mereka kembali karena rasa.", "Diskon terus-menerus bikin ramai, tapi laci saya sedih."]],
    dewi: ["Laras", "Pemegang kas", "#8C5709", "kas-kecil",
      ["Tidak ada bukti, tidak ada uang. Teman baik pun sama.", "Aku menghitung laci dua kali. Yang ketiga hanya karena senang.", "Selisih seribu itu kecil. Mencarinya bisa sampai malam."]],
    lina: ["Bu Lina", "Bagian sekretariat", "#8C5709", "kesekretariatan",
      ["Surat yang baik selesai dibaca dalam satu menit.", "Saya simpan jadwal semua orang. Termasuk jadwal makan siang Pak Wira.", "Pesan tiketnya setelah surat tugas ada, jangan dibalik."]],
    yoga: ["Yoga", "Bagian usaha", "#8C3A2B", "kewirausahaan",
      ["Ide itu murah. Mengujinya yang butuh keberanian.", "Ibuku mengeluh antre galon. Dari situ aku dapat ide usaha.", "Aku pernah rugi karena tidak bertanya ke pembeli dulu."]],
    putri: ["Putri", "Account lead", "#7B2D7A", "agensi-kata",
      ["Aku latihan pitch di depan cermin. Cermin selalu setuju.", "Klien tidak membeli kata. Klien membeli masalahnya yang selesai.", "Harga paling murah belum tentu menang."]],
    arif: ["Arif", "Tim konten", "#6A4FC8", "lintas-platform",
      ["Artikelku panjang, utasku pendek, tidurku lebih pendek lagi.", "Tautan afiliasi harus diberi tahu. Pembaca suka orang jujur.", "Kalimat pertama utas itu seperti ketukan pintu."]],
    maya: ["Maya", "Desainer", "#0F7A6B", "revisi-wix",
      ["Lima jenis huruf dalam satu halaman? Aku perlu duduk dulu.", "Yang penting dibuat besar. Kalau semua besar, tidak ada yang penting.", "Revisi ketujuh biasanya kembali ke revisi kedua."]],
    fajar: ["Fajar", "Penulis prompt", "#B4570E", "website-claude",
      ["AI itu cepat, tapi tidak tahu harga donat di kiosmu. Beri tahu dia.", "Satu prompt, satu perubahan. Kalau banyak, semuanya berantakan.", "Aku tetap membaca hasilnya. AI kadang terlalu percaya diri."]],
    joko: ["Pak Joko", "Juru gambar", "#4F6B1F", "denah-berskala",
      ["Ukur dua kali, gambar satu kali.", "Dulu saya lupa menggambar pintu. Ruangannya jadi penjara.", "Orang butuh ruang untuk lewat. Kursi juga."]],
    rizal: ["Rizal", "Staf IT", "#4A5563", "mesin-kantor",
      ["Sudah coba dimatikan lalu dinyalakan lagi?", "Mesin fotokopi ini umurnya lebih tua dari kariernya Fajar.", "Murah saat dibeli, mahal saat rusak. Itu namanya mesin."]],
    intan: ["Intan", "Bagian pencarian", "#1F6FA8", "misi-terindeks",
      ["Google tidak malas. Dia hanya belum diberi tahu alamatmu.", "Aku mengecek Search Console sebelum mengecek pesan. Jangan bilang siapa-siapa.", "Terindeks itu maraton. Sabar, lalu perbaiki lagi."]],
    surya: ["Surya", "Detektif situs", "#2B3440", "detektif-deploy",
      ["Topi ini membantuku berpikir. Jangan dibantah.", "Tersangka utama hampir selalu cache.", "Jangan panik. Lihat log dulu, baru bertindak."]]
  };

  var PROLOG = [
    ["hadi", "Selamat datang di Kantor Lab Bisnis. Mulai hari ini kamu magang di sini."],
    ["wati", "Pak Wira, tolong saya. Pemilik tempat mau menyewakan kios saya ke toko besar."],
    ["wati", "Saya diberi waktu satu semester. Kios ini harus terbukti bisa bertahan."],
    ["hadi", "Kita bantu, Bu. Tiap bagian di kantor ini punya satu cara untuk menolong."],
    ["hadi", "Kamu ikut dari bagianmu dulu. Pekerjaan pertamamu sudah menunggu."],
    ["hadi", "Oh ya, kenalan dengan semua orang di sini. Mereka suka memberi teka-teki."]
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
          minta: ["Pak Wira akan menemui pemilik tempat.", "Siapkan perjalanan, layanan bank, dan surat-suratnya dari meja sekretaris."],
          hasil: ["Berkasnya lengkap. Pak Wira berangkat tanpa ada yang tertinggal."] },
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

  // Every game of the office is finished: the head of the office gives the title (progres/lencana.js). mk: the strongest mata kuliah, or "" when all are Master.
  function angkat(gelar, mk) {
    return { id: "gelar:" + gelar, gelar: gelar, baris: [
      ["hadi", "Semua permainan di kantor ini sudah kamu selesaikan. Saya sudah memeriksa hasilnya."],
      ["sinta", mk ? "Nilai yang paling kuat ada di " + mk + ". Semua orang di sini setuju." : "Kamu Master di semua mata kuliah. Aku sampai mengecek dua kali."],
      ["hadi", "Mulai hari ini kamu " + gelar + " di Kantor Lab Bisnis. Selamat!"]
    ] };
  }

  /* ---- Teka-teki ----------------------------------------------------------------
     A trail through the office. Each person gives a riddle that means somebody else;
     the student walks there and says so. The list is one round: the riddle about
     TEKA[n] is given by the person of TEKA[n - 1], so whoever is found has the next
     one. Every riddle is about a game (or about somebody without one), and `bukti`
     says in one or two sentences what the game teaches. */
  var TEKA = [
    { jawab: "tari", teks: "Tiga juri membaca tulisanku. Satu mesin pencari, satu penjawab, satu lagi AI. Aku harus membuat ketiganya senang.",
      petunjuk: "Ada tiga layar di dinding ruangannya.", bukti: "SEO supaya ditemukan, AEO supaya menjadi jawaban, GEO supaya dikutip AI." },
    { jawab: "rizal", teks: "Aku bisa dibeli, disewa, atau dipanggil saat perlu. Salah hitung, dan anggaran kantor habis karena aku. Siapa yang mengurusku?",
      petunjuk: "Ada mesin besar yang menggandakan kertas di ruangannya.", bukti: "Itu mesin kantor. Jangan lihat harga belinya saja. Hitung juga biaya tiap bulannya." },
    { jawab: "wati", teks: "Seisi kantor sibuk menolongku, tapi aku tidak punya ruangan. Aku berjualan dari pagi. Di mana aku berdiri?",
      petunjuk: "Keluar lewat pintu depan, lalu cari payung.", bukti: "Iya, itu saya. Kios ini bertahan karena kalian mau menghitung, menulis, dan mempromosikannya." },
    { jawab: "galih", teks: "Tanpa CSS aku polos. Lupa satu tag penutup, susunanku berantakan. Siapa yang menulisku dari nol?",
      petunjuk: "Dia menulis kode sendiri, tanpa Wix dan tanpa AI.", bukti: "Itu halaman web. HTML menyusun isinya, CSS mengatur tampilannya." },
    { jawab: "putri", teks: "Lima agensi berebut dua klien. Satu pitch darinya menentukan nasib timku. Siapa dia?",
      petunjuk: "Dia memimpin tim penulis di lantai 2.", bukti: "Itu account lead. Pitch yang baik menyebut masalah klien, rencana, dan alasan memilihmu." },
    { jawab: "dewi", teks: "Isiku harus pas sampai rupiah terakhir. Ada bukti, aku terbuka. Tanpa bukti, aku tertutup rapat.",
      petunjuk: "Cari laci uang di sebelah resepsionis.", bukti: "Itu kas kecil. Uang tunai ditambah bukti harus sama dengan dana awal." },
    { jawab: "maya", teks: "Versi pertamaku jelek, dan itu wajar. Enam prinsip menyelamatkanku. Siapa yang menggambarku ulang?",
      petunjuk: "Tanya soal Wix di lantai 2.", bukti: "Itu mockup. Yang paling penting dibuat menonjol, dan ruang kosong membantu mata." },
    { jawab: "nadia", teks: "Aku selalu butuh dua angka, satu sebelum dan satu sesudah. Kalau cuma satu, aku diam.",
      petunjuk: "Ada diagram batang di dindingnya.", bukti: "Itu uji pre-post. Ubah satu hal saja, supaya kamu tahu penyebabnya." },
    { jawab: "surya", teks: "Aku sudah diganti, tapi semua orang masih melihat yang lama. Aku tersangkut di jalan. Siapa yang melacakku?",
      petunjuk: "Dia memakai topi, padahal di dalam ruangan.", bukti: "Itu file yang tersangkut. Periksa urut: laptop, GitHub, hosting, lalu cache." },
    { jawab: "bima", teks: "Enam belas minggu menemani satu mitra. Salah pilih target, kontennya hanya lewat. Siapa dia?",
      petunjuk: "Di dindingnya ada kalender konten.", bukti: "Itu studio untuk mitra UMKM. Tentukan dulu pembelinya, baru buat kontennya." },
    { jawab: "joko", teks: "Satu sentimeter di kertasku sama dengan setengah meter di lantai. Siapa yang menggambarku?",
      petunjuk: "Dia dipanggil Pak, dan ruangannya di lantai 2.", bukti: "Itu denah skala 1 : 50. Ukuran asli dibagi 50 menjadi ukuran di kertas." },
    { jawab: "lina", teks: "Direktur berangkat pagi. Dia tahu jamnya, hotelnya, dan suratnya. Tanpa dia, kopernya pun tertinggal.",
      petunjuk: "Di ruangannya ada peta dinas.", bukti: "Itu sekretaris. Perjalanan yang rapi dimulai dari dokumen yang lengkap." },
    { jawab: "intan", teks: "Aku sudah online, tapi Google belum kenal namaku. Aku butuh peta dan izin. Siapa yang mengenalkanku?",
      petunjuk: "Petanya bernama sitemap. Izinnya bernama robots.txt.", bukti: "Itu situs yang belum terindeks. Daftarkan di Search Console, lalu kirim sitemap." },
    { jawab: "darto", teks: "Di bawah garisku kamu rugi. Di atasnya kamu untung. Tepat di garisku, kamu impas. Siapa yang bisa menghitungku?",
      petunjuk: "Dia tetangga Bu Wati.", bukti: "Itu titik impas atau BEP. Biaya tetap dibagi sisa uang dari tiap pelanggan." },
    { jawab: "raka", teks: "Sebelum aku dibangun, orang sudah harus tahu tombol mana yang ditekan. Aku digambar dulu, baru dibuat.",
      petunjuk: "Di dindingnya tertulis BERANDA.", bukti: "Itu rancangan website. Putuskan dulu tujuan halamannya, baru warnanya." },
    { jawab: "arif", teks: "Aku satu cerita di tiga tempat. Di artikel aku panjang, di Threads aku berutas, di tautan aku memberi komisi.",
      petunjuk: "Timnya bekerja di lantai 2.", bukti: "Itu konten lintas platform. Ceritanya sama, bentuknya mengikuti tempatnya." },
    { jawab: "hadi", teks: "Dia menerima semua magang, tapi tidak pernah memberi nilai. Dia hafal semua ruangan di sini.",
      petunjuk: "Dia berjas dan berdiri di dekat papan.", bukti: "Itu saya. Nilaimu datang dari tiap lab, bukan dari saya." },
    { jawab: "fajar", teks: "Aku membuat halaman dalam semenit, asal kamu bicara jelas. Kamu bingung, aku ikut bingung. Siapa yang mengajakku bicara?",
      petunjuk: "Yang diketik di ruangannya bernama prompt.", bukti: "Itu AI. Minta satu perubahan setiap kali, lalu periksa sendiri hasilnya." },
    { jawab: "seno", teks: "Delapan minggu, banyak tim, satu pasar. Timmu berebut pelanggannya. Dia hanya ingin kopinya habis.",
      petunjuk: "Ikuti bau kopi sampai ujung barat koridor.", bukti: "Itu Kopi Senja. Budget iklan harus sampai ke orang yang tepat." },
    { jawab: "yoga", teks: "Bahan bakuku adalah masalah orang lain. Kalau aku diuji dulu, uangmu selamat. Siapa yang mencariku?",
      petunjuk: "Ruangannya di ujung timur kantor.", bukti: "Itu peluang usaha. Mulai dari masalah nyata, lalu uji kecil dulu." },
    { jawab: "sinta", teks: "Namamu ada di bukunya sebelum kamu masuk lebih jauh. Dia orang pertama yang menyapamu di dalam.",
      petunjuk: "Dia berdiri di belakang meja depan.", bukti: "Itu aku. Terima kasih sudah berkeliling dan mengenal semua orang di sini." }
  ];
  // Hats for the student's figure, by how many people were found.
  var TOPI = [ { id: "pesta", nama: "Topi pesta", butuh: 3 }, { id: "detektif", nama: "Topi detektif", butuh: 9 },
               { id: "toga", nama: "Topi toga", butuh: 15 }, { id: "mahkota", nama: "Mahkota emas", butuh: 21 } ];
  var KATA = {
    minta: "Minta teka-teki", ngobrol: "Ngobrol", jawab: "Kamu jawabannya!", petunjuk: "Petunjuk", lepas: "Lepas dulu", cari: "Cari orangnya", baca: "Baca", lagi: "Cari lagi",
    berikut: "Teka-teki berikutnya", judul: "Siapa yang dimaksud?", dari: "Teka-teki dari ", betul: "Betul, ", buku: "Buku cap", terdekat: "Cari teka-teki",
    emas: "Cap emas! Langsung benar tanpa petunjuk.", biasa: "Satu cap masuk ke Buku cap.", topi: "Topi baru: ", pakai: "Pakai lewat tombol Teka-teki.", habis: "Semua orang sudah kamu temukan. Seluruh kantor bertepuk tangan!",
    isi: "Ketuk orang di kantor dan minta teka-teki. Lalu cari siapa yang dimaksud.", kosong: "Orang di lantai ini sudah kamu temukan semua. Coba lantai lain.", tanpa: "Tanpa topi", cap: " cap",
    bawa: "Kamu masih membawa teka-teki lain. Apakah aku jawabannya?", ketemu: "Kita sudah kenal!",
    salah: ["Bukan aku, tapi terima kasih sudah mengira.", "Salah orang. Aku tersanjung, sih.", "Hmm, bukan aku. Baca lagi teka-tekinya.", "Aku? Bukan. Coba yang lain."],
    lantai: "Dingin! Bukan di lantai ini.", panas: "Panas! Orangnya dekat sekali.", hangat: "Hangat. Masih di lantai ini.", dingin: "Agak dingin, tapi lantainya sudah benar."
  };
  function teka(jawab) { return TEKA.filter(function (t) { return t.jawab === jawab; })[0] || null; }
  function pemberi(jawab) { for (var i = 0; i < TEKA.length; i++) if (TEKA[i].jawab === jawab) return TEKA[(i + TEKA.length - 1) % TEKA.length].jawab; return ""; }
  // The riddle this person gives.
  function tekaMilik(id) { return TEKA.filter(function (t) { return pemberi(t.jawab) === id; })[0] || null; }
  function jumlahCap(s) { return Object.keys(s.cap).length; }
  // The student says "it is you". Changes s; gives { benar, emas, topi }.
  function tebak(s, id) {
    if (!s.teka) return null;
    if (s.teka.jawab !== id) { s.teka.salah++; return { benar: false }; }
    var emas = !s.teka.salah && !s.teka.petunjuk, n = jumlahCap(s);
    s.cap[id] = Math.max(s.cap[id] || 0, emas ? 2 : 1); s.teka = null;
    var kini = jumlahCap(s), baru = kini > n ? TOPI.filter(function (x) { return x.butuh === kini; })[0] : null;
    if (baru) s.topi = baru.id;
    return { benar: true, emas: emas, topi: baru || null };
  }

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
    var cap = {}, bawa = s.teka && typeof s.teka === "object" && teka(s.teka.jawab) ? { jawab: s.teka.jawab, salah: Number(s.teka.salah) || 0, petunjuk: s.teka.petunjuk ? 1 : 0 } : null;
    if (s.cap && typeof s.cap === "object") TEKA.forEach(function (t) { if (s.cap[t.jawab]) cap[t.jawab] = s.cap[t.jawab] === 2 ? 2 : 1; });
    return { v: 1, cap: cap, teka: bawa, topi: TOPI.some(function (x) { return x.id === s.topi && jumlahCap({ cap: cap }) >= x.butuh; }) ? s.topi : "",
             lengkap: jumlahCap({ cap: cap }) === TEKA.length && /^\d{4}-\d\d-\d\d$/.test(s.lengkap) ? s.lengkap : "", lihat: daftar(s.lihat), lewat: daftar(s.lewat), hari: typeof s.hari === "string" ? s.hari.slice(0, 10) : "", mk: typeof s.mk === "string" ? s.mk : "" };
  }
  // Two devices of one student: everything either of them has seen.
  function gabung(a, b) {
    var out = buka(JSON.stringify(a));
    Object.keys(b.lihat).forEach(function (k) { out.lihat[k] = 1; });
    Object.keys(b.lewat).forEach(function (k) { out.lewat[k] = 1; });
    Object.keys(b.cap).forEach(function (k) { out.cap[k] = Math.max(out.cap[k] || 0, b.cap[k]); });
    if (!out.teka && b.teka) out.teka = b.teka;
    if (out.teka && out.cap[out.teka.jawab]) out.teka = null;
    if (!out.topi) out.topi = b.topi;
    // The day the last cap was found, the earlier of the two; two devices together may have them all without either having a day.
    out.lengkap = [a.lengkap, b.lengkap].filter(Boolean).sort()[0] || "";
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
  function ringkas(k, tugas, cap) {
    var bab = k.bab.filter(function (b) { return b.beres; }).length;
    return "Cerita " + k.beres + " dari " + k.total + " pekerjaan" + (bab ? ", " + bab + " bab selesai" : "") + (tugas ? ", " + tugas + " tugas ditandai" : "") + (cap ? ", " + cap + " dari " + TEKA.length + " teka-teki" : "");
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

  var api = { TEKA: TEKA, TOPI: TOPI, KATA: KATA, teka: teka, pemberi: pemberi, tekaMilik: tekaMilik, tebak: tebak, jumlahCap: jumlahCap, KUNCI: KUNCI, ORANG: ORANG, PROLOG: PROLOG, BAB: BAB, TAMAT: TAMAT, angkat: angkat, KIOS: KIOS, semua: semua, kerjaDari: kerjaDari, babDari: babDari, urutan: urutan,
              buka: buka, gabung: gabung, beres: beres, keadaan: keadaan, adegan: adegan, ringkas: ringkas };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  return api;
})();
