# Lab Kelas

**18 learning games for business students, in one 3D office. They run in a phone's browser, with nothing to install.**

[Play it](https://bertliussaza.me/lab/) · [Website](https://bertliussaza.me/) · A project by **Bertliussaza**, lecturer in digital marketing, copywriting and SEO

![Three phone screens: the 3D office from the street, a room inside it, and a petty cash game](.github/gambar/kantor-dan-permainan.jpg)

## The idea

Students learn more from a decision that goes wrong than from a slide that says
what is right. So each topic here is a job: run a marketing agency for eight
weeks, pitch for a client, guard a petty cash drawer, find out why a website will
not open. The game shows what each choice led to, and students can try again.

The games are in Indonesian and made for the phones and tablets that students
already own.

## What is inside

| Subject | Games | What students practise |
| --- | --- | --- |
| Digital marketing | Agensi Pemasaran, Studio UMKM | Budget, channels, content, reading results against rival agencies |
| Copywriting and SEO | Agensi Kata, Lab Tiga Engine, Studio Lintas, Analitik & Pre-Post | Writing for people, search engines and AI answers |
| Web design | Ruang Rancang, Studio Kode, Detektif Deploy, Misi Terindeks and two more | Planning, HTML and CSS, publishing, getting indexed |
| Office administration | Laci Kas Kecil, Ruang Mesin, Meja Sekretaris, Denah Berskala | Petty cash, office machines, agendas, floor plans |
| Entrepreneurship | Ruang Usaha, Hitung Kios | Finding an idea, prices, break-even, funding |

- **A 3D office** joins the games with one story, 21 people to meet and a trail of riddles.
- **Badges that differ per student.** Two students with the same average can earn
  different titles, because the title follows their strongest skill.
- **Alone or as a class.** The two agency games can be played solo or live, team against team.
- **Progress for the lecturer**: one page with every student's results, and an Excel file.

![The badge page: a Master title in Copywriting and SEO, with a score for each path](.github/gambar/lencana.jpg)

## How it is built

- Plain HTML, CSS and JavaScript, with no framework and no build step. Three.js draws the 3D office.
- A small PHP and MySQL service keeps progress. Every game still works without it, and without the 3D.
- More than 400 automated checks. An update reaches the website only when all of them pass.
- Light on purpose: phones on mobile data are the first target, not an afterthought.

Bertliussaza designs the games and the teaching in them, and develops them with
Claude, an AI model by Anthropic.

## Using this work

© 2026 Bertliussaza. All rights reserved. You are welcome to play the games and
read the code. To use them in your own class, or to work together, please get in
touch through [bertliussaza.me](https://bertliussaza.me/). The 3D models and
sounds by Kenney are CC0 and stay free for everyone (see Kredit).

---

# Catatan teknis

Bagian ini untuk pengembangan, dalam Bahasa Indonesia. Tiap lab satu berkas HTML,
ditambah berkas bersama di `lab-kit/` dan `progres/`. Lab tetap bisa dimainkan
tanpa berkas bersama itu, dan menyimpan kemajuan di perangkat mahasiswa.

| Folder | Lab | Mata kuliah |
| --- | --- | --- |
| `copywriting-seo/` | Lab Tiga Engine | Copywriting dan SEO |
| `analitik-prepost/` | Lab Analitik & Pre-Post | Copywriting dan SEO |
| `pemasaran-digital/` | Studio UMKM | Pemasaran Digital |
| `perancangan-web/` | Ruang Rancang | Desain Website |
| `perancangan-web-lanjutan/` | Studio Kode | Desain Website |
| `kesekretariatan/` | Meja Sekretaris | Kesekretariatan 2 |
| `kas-kecil/` | Laci Kas Kecil | Kesekretariatan 2 |
| `kewirausahaan/` | Ruang Usaha | Manajemen dan Kewirausahaan |
| `hitung-kios/` | Hitung Kios | Manajemen dan Kewirausahaan |
| `agensi-kata/` | Agensi Kata | Copywriting dan SEO |
| `lintas-platform/` | Studio Lintas | Copywriting dan SEO |
| `agensi-pemasaran/` | Agensi Pemasaran | Pemasaran Digital |
| `revisi-wix/` | Revisi Mockup ke Wix | Desain Website |
| `website-claude/` | Website bareng Claude | Desain Website |
| `misi-terindeks/` | Misi Terindeks | Desain Website |
| `detektif-deploy/` | Detektif Deploy | Desain Website |
| `denah-berskala/` | Lab Denah Berskala | Kesekretariatan 2 |
| `mesin-kantor/` | Ruang Mesin | Kesekretariatan 2 |
| `sehari-sekretaris/` | Sehari Jadi Sekretaris (latihan UAS, tanpa ruangan di kantor dan tanpa lencana) | Kesekretariatan 2 |

Halaman `index.html` di akar adalah menu yang menautkan seluruh lab.

## Lab Kit

Setiap lab memuat satu berkas bersama, `lab-kit/kit.js`, dengan satu baris.
Dari situ setiap lab mendapat empat hal, dengan tampilan yang sama:

- **Cara bermain**: langkah singkat yang muncul sendiri saat lab pertama kali
  dibuka. Bisa dibuka lagi dengan tombol **Cara bermain** atau tombol bulat
  **?**. Aturan lengkapnya ada di bawah langkah-langkah itu.
- **Kamus**: istilah-istilah lab itu, masing-masing dengan arti singkat.
- **Umpan balik**: satu kartu sesudah misi dinilai. Isinya: hasilnya, kenapa
  begitu, satu tips, dan apa yang berubah. Kartu ini tidak pernah memberi
  kunci jawaban.
- **Rapor akhir**: yang sudah bagus, tiga kesalahan terbesar beserta apa yang
  sebaiknya dilakukan, pertanyaan refleksi, dan **Copy semua teks**.

Kata-kata tiap lab tetap di halaman lab itu, di blok `PANDUAN`. Kalau
`kit.js` tidak termuat, lab tetap bisa dimainkan dan memberi nilai yang sama.
Catatan kit ikut di dalam berkas Export tiap lab.

- Cara memasang dan contohnya ada di `lab-kit/README.md`. Rancangannya ada di
  `PANDUAN.md`.
- Tes: `node lab-kit/tests.js`, dan `lab-kit/tests.html` lewat server lokal.

## Kantor Lab Bisnis

Dari menu, mahasiswa juga bisa menekan **Masuk ke Kantor Lab Bisnis**: sebuah
kantor 3D dengan satu ruangan untuk tiap lab. Di resepsionis ada buku tamu,
papan tugas minggu ini, dan papan kemajuan. Masuk ke sebuah ruangan membuka
lab itu apa adanya, tanpa diubah oleh kantor. Kalau kantor tidak bisa dimuat,
menu tetap berfungsi seperti biasa.

- Kodenya ada di folder `kantor/`; penjelasan berkasnya di `kantor/README.md`.
- Rancangan dan daftar pekerjaannya ada di `KANTOR.md`.
- Tugas mingguan ditulis dosen di `index.html`, di blok **PAPAN TUGAS**.
- Tes: `node kantor/tests.js`.

## Menambah lab baru

1. Buat folder baru, beri nama berkasnya `index.html`.
2. Muat Lab Kit dengan satu baris, lalu isi blok `PANDUAN`. Caranya ada di
   `lab-kit/README.md`.
3. Buka `index.html` di akar, cari blok `DAFTAR LAB`, salin satu entri
   dan ubah isinya.
4. Tambahkan satu baris untuk lab itu ke tabel di atas.

## Terbit otomatis

Setiap push ke `main` menjalankan semua test. Kalau semuanya lulus, workflow
`.github/workflows/deploy-hosting.yml` memindahkan branch `live` ke versi itu.
Hosting memeriksa `live` tiap lima menit dan mengambil sendiri berkas yang berubah
ke <https://bertliussaza.me/lab/> (`server/tarik.sh`). Catatan, test, dan alat
pengembangan tidak ikut terbit. GitHub Pages tetap menerbitkan `main` di
<https://greycatgure.github.io/lab-kelas/>.

## Kredit

Model 3D, gambar tokoh, dan suara di Kantor Lab Bisnis dibuat oleh **Kenney**
([kenney.nl](https://www.kenney.nl)) dan dilepas dengan lisensi Creative
Commons Zero (CC0). Terima kasih, Kenney. Musik latar kantor ditulis khusus
untuk kantor ini dan dimainkan sendiri oleh halaman, jadi bukan rekaman.

| Paket Kenney | Dipakai untuk | Berkas |
| --- | --- | --- |
| City Kit (Commercial) | Gedung kantor, tenda pintu, gedung-gedung kecil, payung kios | `kantor/assets/city/`, `agensi-pemasaran/assets/city/` |
| Platformer Kit | Pohon dan pagar tanaman di jalan | `kantor/assets/nature/` |
| Car Kit | Mobil di jalan | `kantor/assets/car/` |
| Mini Characters | Tokoh mahasiswa, resepsionis, dan gambar kecil untuk memilih tokoh | `kantor/assets/people/`, `kantor/assets/avatars/`, `agensi-pemasaran/assets/` |
| Mini Market | Mesin kasir, lemari minuman, etalase roti, penjual kios, pagar antrean | `kantor/assets/market/`, `agensi-pemasaran/assets/` |
| Furniture Kit | Meja, kursi, rak, dan perabot lain di semua ruangan | `agensi-pemasaran/assets/` |
| Food Kit | Kopi, roti, dan kue di atas meja | `agensi-pemasaran/assets/food/` |
| Interface Sounds | Suara klik, pintu, membuka dan menutup lab, tugas selesai (diubah dari OGG ke WAV supaya bisa diputar di semua HP) | `kantor/assets/sounds/`, `agensi-pemasaran/assets/sounds/` |

Model yang juga dipakai lab Agensi Pemasaran tidak disalin: kantor memakainya
langsung dari `agensi-pemasaran/assets/`, supaya HP mengunduhnya satu kali.

## Catatan

Nilai yang diberikan lab ini adalah alat bantu ajar, bukan nilai mata
kuliah dan bukan tiruan algoritma mesin pencari atau model AI mana pun.

## Keamanan situs

`server/wp/bertliussaza-aman/` adalah plugin WordPress "Bertliussaza Aman". Isinya:
batas tebakan kata sandi, daftar nama akun yang ditutup, header keamanan lewat
`.htaccess` (berlaku juga untuk semua lab), catatan login, dan cache halaman utama
yang disiapkan sendiri, dan teks pertama yang muncul lebih cepat (font, Analytics,
kartu contoh di beranda). Hasilnya terlihat di dasbor, Peralatan > Keamanan Situs.
Plugin ini tidak ikut terbit otomatis. Untuk memperbarui, naikkan nomor versinya,
jadikan foldernya zip, lalu unggah di Plugin > Tambahkan Plugin.

Karena header itu, sebuah lab tidak bisa memakai kamera, mikrofon atau lokasi, dan
tidak bisa ditampilkan di dalam situs lain.
