# Agensi Kata

Simulasi agensi SEO dan copywriting. Mahasiswa mengirim pitch ke klien fiktif,
membeli riset, menulis artikel lengkap sendiri, menilai tulisan agensi lain
tanpa nama, lalu membaca laporan seperti Google Search Console.

Dua mode di halaman yang sama (`index.html`):

- **Latihan sendiri**: bisa dimainkan kapan saja. Rekan tim, empat agensi
  pesaing, dan juri disimulasikan. Progres tersimpan di perangkat mahasiswa.
- **Main tim di kelas**: satu kelas, lima agensi. Dosen membuka dan menutup
  setiap tahap dari `dosen/`. Semua juri adalah mahasiswa. Sejak 23 Des 2026
  data tersimpan di database MySQL hosting lewat `api.php`; sebelumnya di
  Google Sheet. Aturan lengkap ada di `GDD.md`.

## Berkas

| Berkas | Isi |
|---|---|
| `index.html` | Halaman mahasiswa: latihan sendiri dan main tim. |
| `team.js` | Layar main tim (mahasiswa), termasuk sambung ulang dan masuk kembali. |
| `dosen/index.html` | Halaman dosen: buat kelas, buka tahap, papan skor, ekspor nilai. Masuk dengan login admin WordPress. |
| `data.js` | Delapan klien fiktif, toko riset, contoh pitch dan tulisan untuk latihan. |
| `engine.js` | Penilaian: skor SEO, skor juri, posisi, tayangan, klik, konversi, email klien. |
| `example100.js` | Contoh artikel dengan skor SEO 100. |
| `server.js` | Aturan kelas: siapa boleh melakukan apa, alokasi klien, pembagian juri, nilai akhir. |
| `api.php` | Server main tim di hosting. Satu baris per mahasiswa, tulisan, dan nilai di tabel `ak_baris`. |
| `kelas.php`, `mesin.php` | Terjemahan PHP dari `server.js` dan `engine.js`. Hasilnya harus sama persis. |
| `data.json` | Isi `data.js` untuk PHP. Dibuat ulang dengan perintah di bawah. |
| `tes-php.js`, `tes-php.php` | Memainkan kelas acak di kedua server dan membandingkan setiap jawaban. |
| `apps-script/Code.gs` | Server lama (Google Sheet), hanya untuk kelas yang dibuat sebelum 23 Des 2026. |
| `apps-script/Bundle.gs` | Satu berkas untuk ditempel ke Apps Script. Dibuat oleh `node agensi-kata/apps-script/build.js`. |
| `tests.js` | Uji server: satu kelas berisi 20 mahasiswa dimainkan tiga ronde. `node agensi-kata/tests.js` |
| `dev-server.js` | Server lokal untuk mencoba main tim tanpa Google. |

## Mencoba di komputer sendiri

```
node agensi-kata/dev-server.js
```

Buka `http://localhost:8766/agensi-kata/?api=1` (mahasiswa) dan
`http://localhost:8766/agensi-kata/dosen/?api=1` (dosen, kode dosen: `dosen`).
Datanya hilang saat server dimatikan.

## Server main tim

Tidak ada yang perlu dipasang. `api.php` memakai login database yang sama
dengan Progres Lab (`progres/README.md`) dan membuat tabelnya sendiri saat
pertama dipakai.

Hosting hanya menjawab sekitar 3 permintaan program per detik untuk satu alamat
internet, dan satu kelas di satu Wi-Fi adalah satu alamat. Karena itu, setiap
ada perubahan, `api.php` menulis tampilan tiap mahasiswa ke file biasa di
`langsung/`. HP membaca file itu setiap 5 detik, dan hanya bertanya ke
`api.php` untuk mengirim pekerjaan atau sekali semenit. Jangan ganti kembali ke
polling langsung. Aturan yang sama berlaku untuk permainan kelas berikutnya.

Setelah mengubah `data.js`, `engine.js`, atau `server.js`, ubah juga pasangan
PHP-nya, lalu:

```
node -e 'require("fs").writeFileSync("agensi-kata/data.json",JSON.stringify(require("./agensi-kata/data.js")))'
node agensi-kata/apps-script/build.js
node agensi-kata/tests.js
node agensi-kata/tes-php.js 25
```

Kelas lama di Google Sheet dibuka lewat `dosen/?lama=1` dengan kode dosen lama.

## Menjalankan kelas

1. Buka `/lab/agensi-kata/dosen/`, masuk dengan login WordPress, isi nama lima
   agensi mahasiswa, lalu **Buat kelas**. Kode kelas muncul di atas.
2. Mahasiswa membuka `/lab/agensi-kata/` → **Main tim di kelas** → kode kelas →
   pilih agensi → nama lengkap. Urutan masuk menentukan account lead: orang
   pertama di agensinya memimpin ronde 1, orang kedua ronde 2, dan seterusnya.
   Kalau lead keluar atau tidak hadir, pilih penggantinya di kartu agensi, bagian
   **Account lead**. Bisa untuk ronde ini atau ronde berikutnya.
3. Tekan **Tutup tahap ini** untuk pindah tahap. Penutupan tahap juri pitch
   mengalokasikan klien; penutupan tahap menulis mengirim semua draf dan
   membagikan juri; penutupan tahap juri menghitung laporan.
4. **Tampilan proyektor** menampilkan tahap, waktu, dan papan skor.
5. Di akhir, **Ekspor nilai dan tulisan** memberi dua CSV (nilai dan semua
   tulisan beserta deklarasi AI), dengan tombol Copy dan Unduh.

Mahasiswa yang tertutup tabnya cukup membuka halaman lagi: sesi dan draf
tersimpan di perangkat. Di HP lain atau mode incognito, masuk lagi dengan kode
kelas dan nama yang sama. Kursinya kembali, agensi mana pun yang dipilih.
