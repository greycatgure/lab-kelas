# Papan Skor

Satu papan skor untuk lab yang dimainkan sendiri. Pemakai pertama: Ruang Mesin
(`mesin-kantor/`).

- Setiap tahun yang selesai dikirim sekali dan disimpan sebagai satu baris di
  tab **Skor** di Google Sheet **Papan Skor Lab**. Semua percobaan tersimpan,
  jadi percobaan pertama tiap mahasiswa tetap terlihat (kolom `ke`).
- Papan menampilkan skor **terbaik** tiap mahasiswa, dengan **nama saja**.
  NPM hanya ada di Sheet dosen.
- Kalau HP mahasiswa sedang tanpa koneksi, skor menunggu di perangkat itu dan
  dikirim saat lab dibuka lagi.

## Berkas

| Berkas | Isi |
| --- | --- |
| `apps-script/Code.gs` | Server: aturan papan (`Papan`) dan sambungan ke Sheet |
| `tests.js` | `node papan-skor/tests.js` menjalankan aturan papan tanpa Google |

## Memasang ulang (kalau perlu)

1. Buat Google Sheet baru, lalu **Extensions > Apps Script**.
2. Tempel isi `apps-script/Code.gs`, simpan, lalu jalankan `setup`.
3. **Deploy > New deployment > Web app**: Execute as **Me**, Who has access
   **Anyone**.
4. Salin alamat `/exec` ke `SKOR_URL` di `mesin-kantor/index.html`.

Kalau `Code.gs` berubah, pakai **Deploy > Manage deployments > Edit > New
version** supaya alamatnya tetap sama.

## Menambah lab lain

Tambahkan id lab ke `LAB` di `Code.gs` (misalnya `lacikaskecil: "Laci Kas
Kecil"`), terbitkan versi baru, lalu salin cara kirim dan papan dari Ruang
Mesin (`aksi`, `kirimSkor`, `papanHTML`).

## Batas

Skor dihitung di HP mahasiswa. Server menolak skor di luar 0 sampai 100 dan
skor yang lebih besar dari jumlah rinciannya, tetapi mahasiswa yang paham kode
tetap bisa mengirim skor palsu. Untuk nilai resmi, pakai laporan yang
dikumpulkan dan kolom `ke` = 1 di Sheet.
