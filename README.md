# Lab Kelas

Kumpulan lab dan simulasi kelas berbasis browser untuk mahasiswa. Tiap lab satu berkas HTML, ditambah satu berkas
bersama, `lab-kit/kit.js`. Semuanya berjalan tanpa internet setelah halaman
terbuka, dan menyimpan kemajuan di perangkat mahasiswa masing-masing.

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

Setiap push ke `main` terbit di dua tempat:

- GitHub Pages menerbitkan `main` seperti biasa, di
  <https://greycatgure.github.io/lab-kelas/>.
- Workflow `.github/workflows/deploy-hosting.yml` menjalankan tiga test suite.
  Hanya kalau semuanya lulus, situs diunggah lewat FTPS ke
  <https://bertliussaza.me/lab/> (folder `public_html/lab/`).

Workflow itu membaca tiga secret repo: `FTP_SERVER`, `FTP_USERNAME`, dan
`FTP_PASSWORD` (Settings > Secrets and variables > Actions). Nilainya tidak
pernah ditulis di kode. Workflow memeriksa sertifikat server FTP, jadi
`FTP_SERVER` harus nama yang tertulis di sertifikat itu, yaitu nama server
hosting, bukan `ftp.` + domain. Catatan (`*.md`), test, skrip balance, alat
dev, dan `apps-script/` tidak ikut diunggah; daftar lengkapnya ada di bagian
`exclude` workflow. Semua link di halaman relatif, jadi situs jalan di folder
mana pun.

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
