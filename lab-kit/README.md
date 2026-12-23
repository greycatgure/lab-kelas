# Lab Kit

Satu berkas, `kit.js`, yang memberi setiap lab empat hal dengan tampilan yang
sama:

- **Cara bermain**: langkah-langkah singkat yang muncul sendiri saat lab
  pertama kali dibuka di perangkat itu. Bisa dilewati, dan bisa dibuka lagi
  kapan saja dengan tombol bulat **?** di pojok kanan bawah.
- **Kamus**: istilah-istilah lab, masing-masing dengan satu kalimat arti.
- **Umpan balik**: satu kartu sesudah misi dinilai. Isinya: hasilnya, kenapa
  begitu, satu tips, dan apa yang berubah.
- **Rapor akhir**: yang sudah bagus, tiga kesalahan terbesar beserta apa yang
  sebaiknya dilakukan, pertanyaan refleksi, dan **Copy semua teks**.

Rancangannya ada di `PANDUAN.md` di folder utama.

## Memasang di sebuah lab

**1. Satu baris**, sebelum skrip lab itu sendiri:

```html
<script src="../lab-kit/kit.js"></script>
```

**2. Satu blok kata-kata**, di dalam skrip lab. Semua kata milik lab tetap di
halaman lab itu:

```js
var PANDUAN = {
  id: "labcontoh",              // nama catatan kit di perangkat; satu per lab
  nama: "Lab Contoh",
  warna: "#2547C8",             // warna lab di menu; dipakai sebagai satu garis saja
  bawah: 0,                     // naikkan tombol ? kalau lab punya bilah di bawah layar (dalam piksel)
  langkah: [                    // 4 sampai 6 langkah, masing-masing satu atau dua kalimat pendek
    { judul: "Dua misi", teks: "Ada dua misi pendek tentang untung dan harga jual." }
  ],
  aturan: function () {         // aturan lengkap, dibuat dari angka lab itu sendiri saat dibuka
    return [{ judul: "Nilai", teks: "Tiap misi dinilai 0 sampai 100." }];
  },
  kamus: [{ istilah: "Untung", arti: "Pendapatan dikurangi biaya.", contoh: "Rp50.000 dikurangi Rp30.000." }],
  refleksi: ["Pertanyaan satu?", "Pertanyaan dua?", "Pertanyaan tiga?"],
  teksRapor: function () { return "RAPOR LAB CONTOH\n..."; }   // rapor lab dalam teks biasa
};
```

Penjelasan tiap isian:

| Isian | Untuk apa |
| --- | --- |
| `id` | Nama catatan kit di perangkat. Wajib, dan berbeda untuk tiap lab |
| `nama` | Nama lab, seperti di menu |
| `warna` | Warna lab di menu |
| `bawah` | Jarak tambahan tombol **?** dari bawah layar |
| `langkah` | Langkah Cara bermain |
| `aturan` | Fungsi yang mengembalikan aturan lengkap: `[{ judul, teks, isi: [..] }]` |
| `kamus` | Daftar istilah: `{ istilah, arti, contoh }` |
| `refleksi` | Tiga pertanyaan refleksi untuk Rapor akhir |
| `teksRapor` | Fungsi yang mengembalikan rapor lab dalam teks biasa, untuk **Copy semua teks** |

**3. Panggilan ke kit**, selalu dijaga dengan `if (window.LabKit)`, supaya lab
tetap jalan dan memberi nilai yang sama kalau `kit.js` tidak termuat:

| Panggilan | Kapan |
| --- | --- |
| `LabKit.pasang(PANDUAN)` | Sekali, saat lab mulai |
| `LabKit.buka("cara")` atau `LabKit.buka("kamus")` | Dari tombol menu lab, kalau ada |
| `LabKit.umpan({ ... })` | Sesudah sebuah misi dinilai |
| `LabKit.rapor({ di: elemen })` | Saat rapor lab ditampilkan |
| `LabKit.ekspor()` dan `LabKit.impor(data)` | Di Export jawaban dan Import jawaban lab |

Isi `LabKit.umpan`:

```js
if (window.LabKit) LabKit.umpan({
  misi: "m1", judul: "Misi 1", nilai: "72 dari 100",
  butir: [                       // tiap hal yang diperiksa
    { ok: false, apa: "Menghitung untung", kenapa: "Untung adalah pendapatan dikurangi biaya.",
      bobot: 2, saran: "Tulis dua angka dulu: pendapatan dan biaya." }
  ],
  tips: "Satu kalimat.",         // boleh kosong: kit memakai saran dari kesalahan terbesar
  berubah: ["Nilai terbaikmu naik dari 50 ke 72."],
  sekali: "kelasA:minggu3",      // hanya untuk halaman yang menggambar kartu yang sama berulang kali
  di: elemen                     // atau sebelum: elemen
});
```

**Jangan pernah** memberikan jawaban yang benar kepada kartu. Kartu tidak punya
tempat untuk itu: panggilan dengan isian lain, misalnya `jawaban` atau
`kunci`, ditolak dan tidak menampilkan apa-apa. Tulis `kenapa` dan `saran`
sebagai alasan dan cara berpikir, tanpa menyebut pilihan yang benar.

## Tema: tampilan dan menu yang sama

Semua permainan memakai satu baris ini, tepat sesudah `<body>`:

```
<script src="../lab-kit/tema.js" data-nama="Laci Kas Kecil"></script>
```

- `data-nama` adalah nama di bar atas. Paling panjang 24 huruf.
- `data-beranda="1"` untuk halaman yang tidak punya ruangan di Kantor.
- Tombol di dalam `.tools`, `.railtools`, atau `.bar-aksi` otomatis masuk ke
  Menu. Untuk wadah lain, tulis selektornya di `data-menu`.
- Permainan tanpa tombol seperti itu memberi daftarnya sendiri:
  `window.MENU = [{ teks: "Export jawaban", klik: fungsi, tanya: "..." }]`.
  Dengan `tanya`, mahasiswa ditanya dulu.
- Cara bermain dan Kamus masuk sendiri ke Menu kalau `LabKit.pasang` dipakai.

Pakai nama kelas yang sudah ada supaya langsung cocok: `.card`, `.btn`
(`.go` hijau, `.ghost` putih, `.no` merah), `.note`, `.opts button`, `.chip`,
`.modal > .sheet`, `.toast`. Hurufnya Archivo Black dan Inter (lisensi OFL,
`font/LICENSE.txt`).

## Contoh dan tes

- `contoh.html` adalah lab kecil buatan yang memakai semua bagian kit. Salin
  dari sana.
- `node lab-kit/tests.js` menjalankan tes yang tidak butuh halaman.
- `tests.html` menjalankan tes yang butuh halaman sungguhan (membuka, menutup,
  fokus, kartu, Lab Contoh dengan dan tanpa kit). Buka lewat server lokal,
  misalnya `node agensi-pemasaran/dev-server.js`, lalu
  `http://localhost:8765/lab-kit/tests.html`.
- Sesudah sebuah lab diubah dengan sengaja dan tesnya lulus, catat lagi sidik
  lab itu saja: `node kantor/tests.js --record-labs nama-folder`.
