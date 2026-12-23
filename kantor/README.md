# Kantor Lab Bisnis

Folder ini berisi kantor 3D yang dibuka dari halaman menu (`index.html` di
folder utama) lewat tombol **Masuk ke Kantor Lab Bisnis**. Rancangannya ada di
`KANTOR.md`. Lab-lab di folder lain tidak diubah: kantor hanya membukanya.

| Berkas | Isi |
| --- | --- |
| `map.js` | Denah gedung sebagai data: ruangan, pintu, perabot, batas ukuran unduhan, dan cara tokoh berjalan. Tidak berisi gambar. |
| `cerita.js` | Alur cerita yang menghubungkan semua permainan: tokoh, bab, pekerjaan, dan aturan kapan ceritanya lanjut. Kalimatnya boleh diubah di sini. |
| `office.js` | Gambar 3D-nya: memuat model, berjalan, kamera, dan kotak yang muncul di atas gambar. |
| `music.js` | Musik latar. Bukan rekaman: lagunya ditulis sebagai not, lalu dimainkan sendiri oleh halaman. Dimuat setelah sentuhan pertama, dan hanya kalau suara menyala. |
| `tests.js` | Tes. Jalankan `node kantor/tests.js` dari folder utama. |
| `labs.sha256` | Sidik berkas sembilan lab, supaya ketahuan kalau ada lab yang berubah. Setelah sengaja mengubah lab: `node kantor/tests.js --record-labs nama-folder`, satu lab sekali jalan. |
| `paket/` | Model 3D yang sudah digabung supaya cepat diunduh. Dibuat oleh `tools/pack.js`, jangan disunting. |
| `tools/` | Alat bantu untuk yang mengembangkan: membaca ukuran model, dan mengubah suara dari paket Kenney menjadi WAV (`node kantor/tools/sounds.js`, lalu buka alamat yang ditampilkannya). Tidak dimuat di HP mahasiswa. |
| `assets/` | Model 3D yang hanya dipakai kantor ini, dan enam gambar kecil untuk memilih tokoh. Model lain dipakai langsung dari `agensi-pemasaran/assets/`, jadi tidak diunduh dua kali. |

Setelah menambah atau membuang model di `map.js`, jalankan
`node kantor/tools/sizes.js`, `node kantor/tools/slim.js`, lalu
`node kantor/tests.js`. Setelah mengubah model, `map.js`, atau `office.js`, jalankan
`node kantor/tools/pack.js` supaya paket di `paket/` dan alamatnya ikut baru.

## Yang disimpan di perangkat mahasiswa

Mahasiswa masuk lewat buku tamu dengan NPM dan PIN (lihat `progres/README.md`).
Kalau masuk, kemajuan, cerita, dan tanda tugas juga tersimpan di database. Yang
diingat di perangkat mahasiswa:

| Kunci | Isi |
| --- | --- |
| `kantor-lab-bisnis` | Pilihan terakhir: kantor atau menu biasa. |
| `kantor-lab-bisnis-tamu` | Buku tamu: nama, NPM, kelas, dan tokoh yang dipilih. |
| `kantor-lab-bisnis-tugas` | Tugas yang sudah diberi tanda oleh mahasiswa. |
| `kantor-lab-bisnis-cerita` | Adegan cerita yang sudah dilihat dan pekerjaan yang dilewati. |
| `agensi-pemasaran-suara` | Suara menyala atau mati (dipakai bersama Agensi Pemasaran). |

Kemajuan tiap lab tetap disimpan oleh lab itu sendiri. Kantor hanya membacanya
untuk papan kemajuan, tidak pernah mengubahnya.

## Tautan langsung

Alamat halaman menu yang diakhiri `#kantor` langsung membuka kantor. Kalau
diakhiri `#kantor=nama-folder`, kantor terbuka di ruangan lab itu dengan
kartunya, misalnya `.../#kantor=kas-kecil`. Cocok untuk dibagikan ke kelas.

## Papan tugas

Tugas ditulis dosen di `index.html` (folder utama), di blok **PAPAN TUGAS**.
Petunjuk dan contohnya ada di sana. Daftar itu tampil di halaman menu dan di
papan tugas di resepsionis, untuk kelas yang ditulis mahasiswa di buku tamu.

## Musik

Musik latar kantor mengikuti tombol **Suara: nyala / mati** dan berhenti
sendiri selama sebuah lab dibuka. Lagunya dibuat untuk kantor ini, jadi tidak
ada yang perlu dikreditkan. Untuk mengubahnya, sunting not di `music.js`
(`MELODY` untuk melodi, `BARS` untuk akor tiap birama, `BPM` untuk tempo,
`LEVEL` untuk keras-pelannya), lalu jalankan tes.

## Kredit

Semua model 3D dibuat oleh **Kenney** ([kenney.nl](https://www.kenney.nl)) dan
dilepas dengan lisensi Creative Commons Zero (CC0). Terima kasih, Kenney.

| Paket | Dipakai untuk | Berkas |
| --- | --- | --- |
| City Kit (Commercial) | Gedung kantor dan tenda di atas pintunya | `assets/city/` |
| Platformer Kit | Pohon dan pagar tanaman di jalan | `assets/nature/` |
| Car Kit | Mobil yang parkir dan mobil yang lewat di jalan | `assets/car/` |
| Mini Market | Pagar antrean di Laci Kas Kecil | `assets/market/` |
| Mini Characters | Lima tokoh pilihan di buku tamu dan gambar kecilnya | `assets/people/`, `assets/avatars/` |
| Interface Sounds | Suara membuka dan menutup lab, pintu, dan tanda salah (diubah dari OGG ke WAV supaya bisa diputar di semua HP) | `assets/sounds/` |
| Furniture Kit, Mini Characters, Mini Market, Food Kit, City Kit (Commercial) | Perabot, tokoh, mesin kasir, kopi dan roti di meja kopi, dan gedung-gedung kecil | dipakai dari `agensi-pemasaran/assets/` (kreditnya ada di `agensi-pemasaran/README.md`) |
