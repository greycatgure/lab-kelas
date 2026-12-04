# Agensi Kata

Simulasi agensi SEO dan copywriting. Mahasiswa mengirim pitch ke klien fiktif,
membeli riset, menulis artikel lengkap sendiri, menilai tulisan agensi lain
tanpa nama, lalu membaca laporan seperti Google Search Console.

Dua mode di halaman yang sama (`index.html`):

- **Latihan sendiri**: bisa dimainkan kapan saja. Rekan tim, empat agensi
  pesaing, dan juri disimulasikan. Progres tersimpan di perangkat mahasiswa.
- **Main tim di kelas**: satu kelas, lima agensi. Dosen membuka dan menutup
  setiap tahap dari `dosen/`. Semua juri adalah mahasiswa. Data tersimpan di
  Google Sheet lewat Apps Script. Aturan lengkap ada di `GDD.md`.

## Berkas

| Berkas | Isi |
|---|---|
| `index.html` | Halaman mahasiswa: latihan sendiri dan main tim. |
| `team.js` | Layar main tim (mahasiswa). Berisi `SERVER_URL`. |
| `dosen/index.html` | Halaman dosen: buat kelas, buka tahap, papan skor, ekspor nilai. Berisi `SERVER_URL`. |
| `data.js` | Delapan klien fiktif, toko riset, contoh pitch dan tulisan untuk latihan. |
| `engine.js` | Penilaian: skor SEO, skor juri, posisi, tayangan, klik, konversi, email klien. |
| `example100.js` | Contoh artikel dengan skor SEO 100. |
| `server.js` | Aturan kelas: siapa boleh melakukan apa, alokasi klien, pembagian juri, nilai akhir. |
| `apps-script/Code.gs` | Google Sheet sebagai basis data dan web app Apps Script. |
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

## Menyiapkan main tim (sekali saja)

1. Buat Google Sheet baru, misalnya "Agensi Kata". Buka **Extensions → Apps Script**.
2. Hapus isi `Code.gs` di sana. Tempel seluruh isi `apps-script/Bundle.gs`. Simpan.
3. Pilih fungsi **setup** lalu **Run**. Izinkan akses ke Sheet. Di log muncul
   **kode dosen**. Simpan kode itu; bisa diubah di *Project Settings → Script
   Properties → KODE_DOSEN*.
4. **Deploy → New deployment → Web app.** *Execute as:* Me. *Who has access:*
   Anyone. Salin alamat web app (berakhiran `/exec`).
5. Tempel alamat itu ke `SERVER_URL` di `team.js` **dan** di `dosen/index.html`.
   Commit dan push.

Setelah mengubah `data.js`, `engine.js`, `server.js`, atau `apps-script/Code.gs`:
jalankan `node agensi-kata/apps-script/build.js`, tempel lagi `Bundle.gs`, lalu
**Deploy → Manage deployments → Edit → Version: New version** supaya alamatnya
tetap sama.

## Menjalankan kelas

1. Buka `/lab/agensi-kata/dosen/`, masuk dengan kode dosen, isi nama lima
   agensi mahasiswa, lalu **Buat kelas**. Kode kelas muncul di atas.
2. Mahasiswa membuka `/lab/agensi-kata/` → **Main tim di kelas** → kode kelas →
   pilih agensi → nama lengkap. Urutan masuk menentukan account lead: orang
   pertama di agensinya memimpin ronde 1, orang kedua ronde 2, dan seterusnya.
3. Tekan **Tutup tahap ini** untuk pindah tahap. Penutupan tahap juri pitch
   mengalokasikan klien; penutupan tahap menulis mengirim semua draf dan
   membagikan juri; penutupan tahap juri menghitung laporan.
4. **Tampilan proyektor** menampilkan tahap, waktu, dan papan skor.
5. Di akhir, **Ekspor nilai dan tulisan** memberi dua CSV (nilai dan semua
   tulisan beserta deklarasi AI), dengan tombol Copy dan Unduh.

Mahasiswa yang tertutup tabnya cukup membuka halaman lagi: sesi dan draf
tersimpan di perangkat.
