# Progres Lab

Menyimpan progres mahasiswa dari semua permainan ke database di hosting, dan
mengembalikannya kalau mereka pindah perangkat.

| Berkas | Isi |
| --- | --- |
| `progres.js` | Dimuat oleh tiap permainan: tombol Masuk, membaca progres, mengirimnya |
| `api.php` | Menerima progres dari permainan |
| `dosen.php` | Halaman dosen (memakai login admin WordPress) dan unduh Excel |
| `masuk-dosen.php` | Memberi kunci 14 jam ke admin WordPress, dipakai halaman dosen Agensi Kata |
| `lib.php`, `tabel.php` | Kode bersama dan pembuat tabel |
| `tests.js` | `node progres/tests.js` |

Login database ada di `~/lab-data/config.php` di hosting, di luar folder publik.
Jangan pernah menaruhnya di repo ini.

## Menambah permainan baru

Database dan halaman dosen tidak perlu diubah. Buat foldernya seperti biasa,
lalu tambahkan satu baris sebelum `</body>`. `data-kunci` adalah kunci
`localStorage` tempat permainan itu menyimpan:

    <script src="../progres/progres.js" data-kunci="nama-permainan-v1"></script>

Setiap kali pemain maju, laporkan progresnya:

    if (window.Progres) Progres.lapor({ selesai: 2, total: 5, skor: 40, ringkas: "2 dari 5 level, nilai 40" });

`ringkas` adalah kalimat yang dibaca dosen. `tuntas: true` menandai selesai
kalau tidak sama dengan `selesai` = `total`. Namanya di halaman dosen diambil
dari `<title>`, sampai tanda titik dua.

## Masuk

Mahasiswa bisa masuk di dua tempat: buku tamu di Kantor Lab Bisnis, atau lembar
yang muncul sekali tiap kunjungan di tiap permainan. "Nanti saja" selalu boleh.
Sekali masuk di satu perangkat berlaku untuk semua permainan di perangkat itu.

Kalau simpanan permainan memakai lebih dari satu kunci, tulis kunci tambahannya
di `data-ikut`, dipisah spasi.

## Halaman dosen

Belum mulai: belum ada permainan yang dibuka. Macet: ada yang belum selesai, dan
tidak ada kemajuan lebih dari 7 hari (`MACET_HARI` di `dosen.php`).

**Teka-teki kantor** menampilkan siapa yang sudah menemukan semua 21 orang di
Kantor Lab Bisnis, tanggalnya, dan siapa yang masih mencari. Datanya dibaca dari
simpanan kantor (`cap` dan `lengkap`, lihat `KANTOR.md` bagian 16). Kalau jumlah
teka-teki berubah, ubah juga `TEKA_TOTAL` di `dosen.php`.

## Aturan

- Permainan harus tetap bisa dimainkan penuh tanpa berkas ini.
- Permainan yang simpanannya tidak boleh keluar dari perangkat diberi
  `tanpaData: true` di `progres.js`: hanya ringkasannya yang dikirim.
- Skor dihitung di perangkat mahasiswa, jadi bukan bukti nilai resmi.
