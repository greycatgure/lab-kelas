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
| `lencana.js` | Lencana dan gelar Master: aturan, pengukuran, dan gambarnya |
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
dari `lencana.js`, atau dari `<title>` sampai tanda titik dua kalau permainan itu
tidak punya lencana.

## Masuk

Mahasiswa bisa masuk di dua tempat: buku tamu di Kantor Lab Bisnis, atau lembar
yang muncul sekali tiap kunjungan di tiap permainan. "Nanti saja" selalu boleh.
Sekali masuk di satu perangkat berlaku untuk semua permainan di perangkat itu.

Kalau simpanan permainan memakai lebih dari satu kunci, tulis kunci tambahannya
di `data-ikut`, dipisah spasi.

## Halaman dosen

Belum mulai: belum ada permainan yang dibuka. Macet: ada yang belum selesai, dan
tidak ada kemajuan lebih dari 7 hari (`MACET_HARI` di `dosen.php`).

Pilihan **Permainan** menampilkan satu permainan saja: siapa yang sudah main,
sejauh apa, dan siapa yang belum. Untuk Sehari Jadi Sekretaris ada nilai tiap
tugas dan alasan yang ditulis mahasiswa (`sehari()` di `lib.php`).

Kelas disimpan dengan satu cara tulis: "5 nb" dan "Kelas 5-NB" menjadi "5NB".
Salah ketik diganti lewat **Rapikan kelas** (sekaligus menggabungkan kelas) atau
di halaman mahasiswa.

**Jawaban dan penilaian** (`jawaban.php`, `jawaban.js`) menampilkan pilihan dan
jawaban satu mahasiswa, dan tempat dosen memberi nilai serta catatan (tabel
`penilaian`, tidak pernah dikirim ke mahasiswa). Sehari Jadi Sekretaris dibaca
lengkap memakai mesin permainan itu sendiri (bagian `JAM-ENGINE`), termasuk
percobaan yang salah, perbaikan tulisan, dan permainan sebelumnya (`arsip`).
Permainan lain menampilkan apa yang ada di simpanannya: catatan kit, nilai per
bagian, dan teks yang ditulis.

**Teka-teki kantor** menampilkan siapa yang sudah menemukan semua 21 orang di
Kantor Lab Bisnis, tanggalnya, dan siapa yang masih mencari. Datanya dibaca dari
simpanan kantor (`cap` dan `lengkap`, lihat `KANTOR.md` bagian 16). Kalau jumlah
teka-teki berubah, ubah juga `TEKA_TOTAL` di `dosen.php`.

## Lencana

Lencana dihitung dari simpanan permainan, jadi permainannya tidak perlu diubah.

- **Lab**: Tuntas (selesai), Mahir (nilai 70), Master (nilai 85). Gelarnya diambil
  dari keahlian yang paling kuat, misalnya Juru Bujuk atau Juru Audit.
- **Mata kuliah**: semua lab bernilai selesai dan rata-ratanya 70 atau 85.
  Jalurnya diambil dari kelompok keahlian yang paling kuat.
- **Master Utama**: Master, dan semua jalur mencapai 85.
- **Direktur**: semua permainan di kantor selesai. Bidangnya mengikuti mata kuliah
  dengan rata-rata tertinggi (`direktur` di `ATURAN`). Direktur Utama kalau Master
  di semua mata kuliah.
- Yang dihitung nilai terbaik per keahlian, jadi mengulang tidak pernah mengurangi.
- Lab tanpa nilai (Analitik, Revisi Wix, Website bareng Claude, Misi Terindeks)
  berhenti di Tuntas dan tidak menghalangi gelar Master.
- Main bersama kelas di Agensi Kata tidak ikut dihitung. Main sendiri dihitung.

Nama, jalur, dan batas nilai ada di blok `ATURAN` di awal `lencana.js`. Halaman
dosen membaca blok yang sama, jadi isinya harus tetap JSON. Hitungannya ada dua
kali, `lencanaMk()` di `lencana.js` dan `lencana()` di `lib.php`; `tests.js`
membandingkan keduanya. Server menyimpannya di tabel `mutu`, yang dibuat sendiri
saat pertama dipakai.

Permainan baru perlu satu baris di `lab` (nama dan mata kuliah sama dengan menu)
dan satu pengukur di `UKUR`, atau kirim sendiri lewat
`Progres.lapor({ ..., mutu: { n: 80, j: { keahlian: 90 } } })`.

## Aturan

- Permainan harus tetap bisa dimainkan penuh tanpa berkas ini.
- Permainan yang simpanannya tidak boleh keluar dari perangkat diberi
  `tanpaData: true` di `progres.js`: hanya ringkasannya yang dikirim.
- Skor dihitung di perangkat mahasiswa, jadi bukan bukti nilai resmi.
