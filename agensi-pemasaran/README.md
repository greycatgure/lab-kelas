# Agensi Pemasaran

Simulasi kelas untuk mata kuliah Pemasaran Digital. Tiap tim menjadi agensi
pemasaran digital untuk Kopi Senja selama 8 minggu, dan semua tim berebut pasar
yang sama. Aturan lengkap ada di `GDD.md`, urutan pengerjaan di `PLAN.md`.

**Status:** masih dibangun. Halaman mahasiswa sudah bisa dicoba dengan data
contoh. Sambungan ke Google Sheet sudah ditulis, tetapi **belum pernah dijalankan
di Google Sheet sungguhan**.

## Isi folder

| Berkas | Untuk apa |
| --- | --- |
| `index.html` | Halaman mahasiswa (permainannya), dengan kantor 3D dalam satu peta. Kantor 3D memakai Three.js dari internet dan model di `assets/`; kalau gagal dimuat, permainan tetap jalan lewat daftar di bawah layar. |
| `assets/` | Yang dipakai permainan: 77 model 3D (GLB), tiga tekstur kecil, dan empat suara pendek (WAV), sekitar 2,3 MB. Harus ikut diterbitkan bersama `index.html`. |
| `dosen/index.html` | Halaman dosen: membuat kelas, menutup dan membuka minggu, melihat hasil. |
| `playtest.html` | Uji kelas dengan proyektor: dosen mengetik keputusan tiap tim. Tidak perlu Google Sheet. |
| `engine.js` | Rumus dan aturan permainan. Di permainan kelas tidak pernah dimuat di HP mahasiswa. |
| `solo.js` | Main sendiri: lima agensi komputer, memakai `engine.js` dan `server.js` di HP mahasiswa. Dimuat hanya kalau mahasiswa memilih Main sendiri. |
| `server.js` | Aturan kelas: siapa boleh melakukan apa. Dipakai di Apps Script. |
| `apps-script/Code.gs` | Penghubung ke Google Sheet. |
| `apps-script/Bundle.gs` | Satu berkas untuk ditempel ke Apps Script: gabungan `engine.js`, `server.js`, dan `Code.gs`. Dibuat oleh `node apps-script/build.js`. |
| `tests.js`, `tests.html`, `fixtures.js` | Tes. Jalankan `node tests.js`. |
| `balance.js`, `balance.py` | Simulasi untuk memeriksa keseimbangan angka. |
| `balance-solo.js` | Simulasi seberapa sulit tiap tingkat lawan di Main sendiri. |
| `dev-server.js` | Server percobaan di komputer sendiri. |
| `trial/` | Empat percobaan tampilan 3D: A (CSS), B (Three.js dengan kotak-kotak, yang dipakai permainan sekarang), C (model jadi dari Kenney, pindah dari ruangan ke ruangan), D (model Kenney, seluruh kantor dalam satu peta). |
| `trial/models/` | Hanya model yang dipakai percobaan C dan D: 60 berkas GLB dan satu tekstur, sekitar 1,9 MB. |
| `models/` | Paket Kenney yang lengkap (sekitar 90 MB), sebagai sumber. Tidak dipakai langsung oleh halaman mana pun dan tidak perlu ikut diterbitkan. |

## Main sendiri

Mahasiswa bisa bermain tanpa kode kelas dan tanpa dosen: buka `index.html`, pilih
**Main sendiri**, isi nama dan nama agensi, lalu pilih lawan (Santai, Seimbang,
Ketat). Aturan dan kartunya sama dengan di kelas. Bedanya:

- Mahasiswa sendiri yang menutup minggu, di Ruang Tim.
- **Ulangi minggu ini**: minggu yang baru ditutup boleh diulang, tiga kali dalam
  satu permainan. Pilihan lawan tetap sama, jadi terlihat apa pengaruh keputusannya.
- Permainannya tersimpan di HP itu. Ringkasannya (minggu, peringkat, tingkat lawan,
  berapa kali mengulang) masuk ke Progres Lab kalau mahasiswa sudah masuk.

Kelas di HP yang sama tidak terganggu: simpanannya terpisah.

## Mencoba tanpa Google Sheet

- **Sebagai mahasiswa:** buka `index.html`, pakai kode kelas `CONTOH`. Angkanya
  hanya contoh dan tersimpan di perangkat itu saja.
- **Uji kelas dengan proyektor:** buka `playtest.html`. Angkanya dari rumus
  permainan yang sebenarnya.
- **Mencoba alur kelas lengkap di komputer sendiri:**

  ```bash
  node dev-server.js
  ```

  Lalu buka `http://localhost:8765/agensi-pemasaran/dosen/?api=1` (dosen) dan
  `http://localhost:8765/agensi-pemasaran/?api=1` (mahasiswa). Kode dosen untuk
  percobaan ini tertulis di `dev-server.js`. Datanya hilang saat server dimatikan.

## Menyiapkan Google Sheet (sekali saja)

1. Buat Google Sheet baru. Buka **Extensions → Apps Script**.
2. Hapus isi `Code.gs` yang kosong, lalu tempel **seluruh isi `apps-script/Bundle.gs`**
   ke sana. Simpan. (Berkas itu berisi rumus permainan, aturan kelas, dan
   penghubung ke Sheet sekaligus.)
3. Jalankan fungsi **`setup`** (pilih `setup` di daftar fungsi, tekan Run, izinkan
   aksesnya). Lima tab dibuat (Kelas, Tim, Keputusan, Hasil, Riset), dan
   **kode dosen** tertulis di log. Catat kode itu. Kode bisa diganti di
   **Project Settings → Script Properties → `KODE_DOSEN`**.
4. **Deploy → New deployment → Web app.** *Execute as:* Me. *Who has access:*
   Anyone. Salin alamat web app (berakhiran `/exec`).
5. Tempel alamat itu ke `SERVER_URL` di **dua** berkas: `index.html` dan
   `dosen/index.html`. Lalu terbitkan kedua halaman beserta folder `assets/`.

Kalau `engine.js`, `server.js`, atau `apps-script/Code.gs` berubah, jalankan
`node apps-script/build.js`, tempel lagi `Bundle.gs` ke Apps Script, dan buat
versi baru pada deployment yang sama.

## Menjalankan satu kelas

1. Buka halaman dosen, masuk dengan kode dosen.
2. **Buat kelas baru:** isi kode kelas (misalnya `BDB5A`) dan nama tim, satu
   baris satu tim, 4 sampai 8 tim. Minggu 1 langsung terbuka.
3. Mahasiswa membuka halaman permainan, mengisi kode kelas, nama tim, dan nama.
4. Tiap tim membuat lima keputusan, lalu satu anggota menekan **Kunci keputusan**.
5. Di halaman dosen terlihat tim mana yang sudah mengunci. Tekan **Tutup minggu**.
   Hasil langsung muncul di Aula Pasar tiap tim.
6. Bahas hasilnya di kelas, lalu tekan **Buka minggu berikutnya**.
7. Setelah minggu 8 ditutup, tiap tim melihat hasil akhirnya dan menekan
   **Copy semua teks** untuk mengumpulkan.

## Kalau ada yang salah

| Masalah | Yang dilakukan |
| --- | --- |
| Minggu tertutup terlalu cepat | **Buka lagi minggu ini**. Hasil minggu itu dihapus, keputusan tim tetap ada. Tutup lagi kalau sudah. |
| Satu tim salah mengunci | **Buka kunci** di baris tim itu, atau anggota tim menekan Buka kunci di Ruang Tim. |
| Tim tidak mengunci sampai minggu ditutup | Tim itu tidak beriklan minggu itu dan Kepuasan klien turun 15. Ini memang aturannya. |
| Mahasiswa salah nama tim | Ia menekan **Keluar dari kelas ini** di Ruang Tim, lalu masuk lagi. |
| Kelas percobaan mau dibuang | **Hapus kelas ini** di halaman dosen. Tidak bisa dibatalkan. |
| HP tidak tersambung | Halaman menampilkan pesan dan tombol **Coba lagi**. Pilihan terakhir tetap terlihat. |

## Kredit

Model 3D dan suara dalam permainan ini dibuat oleh **Kenney**
([www.kenney.nl](https://www.kenney.nl)) dan berlisensi Creative Commons Zero
(CC0). Terima kasih, Kenney.

| Paket Kenney | Dipakai untuk | Di mana |
| --- | --- | --- |
| Furniture Kit | Dinding, pintu, dan semua perabot kantor | `assets/`, `trial/models/` |
| Mini Characters | Tokoh pemain, klien, dan rekan kerja | `assets/`, `trial/models/` |
| Mini Market | Pojok pasar di Aula Pasar: kasir dan mesin kasir, kulkas minuman, rak roti, troli belanja; juga rak roti di samping bar kopi Lobi Klien | `assets/` |
| Food Kit | Cangkir kopi, mug, croissant, donat, cupcake, piring, kantong kopi | `assets/food/` |
| City Kit Commercial | Gedung-gedung di luar kantor dan payung teras | `assets/city/` |
| Interface Sounds | Suara klik, tugas selesai, kunci keputusan, dan kartu kejadian (diubah dari OGG ke WAV supaya bisa diputar di semua HP) | `assets/sounds/` |

Hanya berkas yang benar-benar dipakai yang disalin ke `assets/`.

## Catatan

- Siapa pun yang tahu kode kelas dan nama tim bisa masuk ke tim itu. Ini cukup
  untuk kelas, tetapi jangan pakai kode kelas yang mudah ditebak.
- Nama mahasiswa tersimpan di Google Sheet milik dosen.
- Nilai dari permainan ini adalah alat bantu ajar, bukan nilai mata kuliah.
