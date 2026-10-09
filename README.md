# Lab Kelas

Kumpulan lab dan simulasi kelas berbasis browser untuk mahasiswa
Politeknik Negeri Sriwijaya. Semuanya satu berkas HTML, berjalan tanpa
internet setelah halaman terbuka, dan menyimpan kemajuan di perangkat
mahasiswa masing-masing.

| Folder | Lab | Mata kuliah |
| --- | --- | --- |
| `copywriting-seo/` | Lab Tiga Engine | Copywriting dan SEO |
| `analitik-prepost/` | Lab Analitik & Pre-Post | Copywriting dan SEO |
| `pemasaran-digital/` | Studio UMKM | Pemasaran Digital |
| `perancangan-web/` | Ruang Rancang | Perancangan Web |
| `perancangan-web-lanjutan/` | Studio Kode | Perancangan Web |
| `kesekretariatan/` | Meja Sekretaris | Kesekretariatan 2 |
| `kas-kecil/` | Laci Kas Kecil | Kesekretariatan 2 |
| `kewirausahaan/` | Ruang Usaha | Manajemen dan Kewirausahaan |
| `hitung-kios/` | Hitung Kios | Manajemen dan Kewirausahaan |

Halaman `index.html` di akar adalah menu yang menautkan seluruh lab.

## Kantor Lab Bisnis

Dari menu, mahasiswa juga bisa menekan **Masuk ke Kantor Lab Bisnis**: sebuah
kantor 3D dengan satu ruangan untuk tiap lab. Di resepsionis ada buku tamu,
papan tugas minggu ini, dan papan kemajuan. Masuk ke sebuah ruangan membuka
lab itu apa adanya; lab-labnya sendiri tidak diubah. Kalau kantor tidak bisa
dimuat, menu tetap berfungsi seperti biasa.

- Kodenya ada di folder `kantor/`; penjelasan berkasnya di `kantor/README.md`.
- Rancangan dan daftar pekerjaannya ada di `KANTOR.md`.
- Tugas mingguan ditulis dosen di `index.html`, di blok **PAPAN TUGAS**.
- Tes: `node kantor/tests.js`.

## Menambah lab baru

1. Buat folder baru, beri nama berkasnya `index.html`.
2. Buka `index.html` di akar, cari blok `DAFTAR LAB`, salin satu entri
   dan ubah isinya.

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
