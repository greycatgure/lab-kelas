<?php
/* Halaman dosen, tab Jawaban dan penilaian. Part of dosen.php, which has already checked who is looking. */
if (!isset($tab, $semuaLab)) { http_response_code(404); exit; }
if ($game === '') $game = labAda(SEHARI) ? SEHARI : (string) array_key_first($semuaLab);
$bagian = bagianNilai($game);
// Who has played, in the order of the list: also for "berikutnya".
$main = array_values(array_filter($orang, fn($m) => isset($prog[$m['id']][$game])));
$nilaiDari = fn(int $id) => $pn[$id][$game] ?? ['b' => [], 'n' => 0, 'rata' => null];
$ke = fn(int $id) => $url(['tab' => 'jawaban', 'lab' => $game, 'kelas' => $kelas, 'id' => $id]);
$m = $satu ? q('SELECT id, npm, nama, kelas FROM mahasiswa WHERE id = ?', [$satu])->fetch() : null;
if (!$m): ?>
<h1>Jawaban dan penilaian</h1><p class="mut">Pilih permainan, lalu tekan nama mahasiswa untuk membaca pilihan dan jawabannya. Nilai dan catatanmu tidak terlihat oleh mahasiswa.</p>
<form class="bar" method="get"><input type="hidden" name="tab" value="jawaban"><label>Permainan<select name="lab"><?php foreach ($semuaLab as $k => $nm) if ($k !== KANTOR) echo '<option value="' . e($k) . '"' . ($k === $game ? ' selected' : '') . '>' . e($nm) . '</option>'; ?></select></label>
<label>Kelas<select name="kelas"><option value="">Semua</option><?php foreach ($semuaKelas as $k) echo '<option' . ($k === $kelas ? ' selected' : '') . '>' . e($k) . '</option>'; ?></select></label><button>Tampilkan</button><a class="btn l" href="<?= e($url(['kelas' => $kelas, 'excel' => 1])) ?>">Unduh Excel</a></form>
<?php $sudah = count(array_filter($main, fn($x) => $nilaiDari($x['id'])['n'] === count($bagian))); ?>
<h2><?= e($semuaLab[$game] ?? namaLab($game)) ?></h2><p><b><?= count($main) ?></b> mahasiswa punya jawaban, <b><?= $sudah ?></b> sudah selesai dinilai.</p>
<?php if ($main): ?><div class="gulir"><table><thead><tr><th>Nama</th><th>Kelas</th><th>Nilai dosen</th><th>Progres</th><th>Nilai permainan</th><th>Terakhir main</th></tr></thead><tbody>
<?php foreach ($main as $x) { $r = $prog[$x['id']][$game]; $n = $nilaiDari($x['id']);
  echo '<tr><td class="n"><a href="' . e($ke($x['id'])) . '">' . e($x['nama']) . '</a></td><td>' . e($x['kelas']) . '</td><td style="white-space:nowrap">' . ($n['n'] === count($bagian) ? '<span class="ok">' . $n['rata'] . '</span>' : ($n['n'] ? "$n[n] dari " . count($bagian) . ' bagian' : 'Belum dinilai')) . '</td><td class="g">' . e($r['ringkas']) . '</td><td>' . e($r['terbaik_skor'] ?? '') . '</td><td>' . e(tgl($r['diperbarui'])) . '</td></tr>'; } ?></tbody></table></div>
<?php else: ?><p>Belum ada mahasiswa yang memainkan permainan ini<?= $kelas !== '' ? ' di kelas ' . e($kelas) : '' ?>. Jawaban masuk ke sini setelah mahasiswa menekan Masuk di permainan.</p><?php endif;
else:
$ids = array_column($main, 'id'); $i = array_search($satu, $ids); $lalu = $i ? $ids[$i - 1] : 0; $nanti = $i !== false ? ($ids[$i + 1] ?? 0) : 0; $n = $nilaiDari($satu);
$r = q('SELECT * FROM progres WHERE mahasiswa_id = ? AND lab = ?', [$satu, $game])->fetch();
$isian = function (string $k, string $nm) use ($n) { $x = $n['b'][$k] ?? ['nilai' => null, 'catatan' => '']; $f = $k ?: '_';
  return '<div class="nil"><label>Nilai (0 sampai 100)<input name="nilai[' . $f . ']" type="number" inputmode="numeric" min="0" max="100" step="1" value="' . e($x['nilai'] ?? '') . '" aria-label="Nilai ' . e($nm) . '"></label><label>Catatan<textarea name="catatan[' . $f . ']" maxlength="2000" rows="2" aria-label="Catatan ' . e($nm) . '">' . e($x['catatan']) . '</textarea></label></div>'; }; ?>
<style>.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.sek{background:#fff;border:2px solid var(--ink);border-radius:14px;padding:14px 16px;margin:16px 0}.sek h2{margin:0 0 6px}.jwb>div{padding:9px 0 9px 12px;border-left:5px solid #cfc9bb;margin:8px 0}.jwb .ya{border-color:#1f7a45}.jwb .tdk{border-color:#c2410c}.jwb p{margin:2px 0 0;overflow-wrap:anywhere}.jwb b{font-size:15px}.jwb i{font-style:normal;margin-right:6px}.ya i{color:#1f7a45}.tdk i{color:#c2410c}
.tls h4{margin:16px 0 4px;font-size:16px}blockquote{margin:8px 0;padding:10px 12px;background:#faf8f2;border-radius:10px;white-space:pre-wrap;overflow-wrap:anywhere}blockquote small{display:block;color:var(--mut)}blockquote small.ya{color:#1f7a45}blockquote small.tdk{color:#a8380a}.sek details{border:0;padding:0;margin:8px 0 0}.dnh{display:block;width:100%;max-width:520px;margin:10px 0}.nil{display:grid;grid-template-columns:170px 1fr;gap:10px;border-top:2px dashed var(--rule);margin-top:14px;padding-top:12px}.nil label{font-weight:700;font-size:14px;display:grid;gap:3px;align-content:start}.nil input{width:110px}.nil textarea{font:400 16px/1.5 inherit;font-family:inherit;font-weight:400;font-size:16px;min-height:70px}#pilihmain{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}#pilihmain [aria-pressed=true]{background:var(--ink);color:#fff}
.bawah{position:sticky;bottom:0;background:#f6f4ee;border-top:2px solid var(--ink);padding:10px 0;display:flex;gap:8px;flex-wrap:wrap;align-items:center}@media(max-width:560px){.nil{grid-template-columns:1fr}}</style>
<p><a href="<?= e($url(['tab' => 'jawaban', 'lab' => $game, 'kelas' => $kelas])) ?>">← Daftar mahasiswa</a></p>
<h1><?= e($m['nama']) ?></h1><p><?= e($semuaLab[$game] ?? namaLab($game)) ?>. NPM <?= e($m['npm']) ?><?= $m['kelas'] !== '' ? ', kelas ' . e(kelas($m['kelas'])) : '' ?>. <a href="dosen.php?id=<?= $satu ?>">Semua progresnya</a></p>
<?php if (!$r): ?><p>Mahasiswa ini belum memainkan permainan ini.</p><?php else: ?>
<p class="mut"><?= e($r['ringkas']) ?>. Terakhir main <?= e(tgl($r['diperbarui'])) ?>.<?= $n['rata'] !== null ? ' Rata-rata nilaimu <b>' . $n['rata'] . "</b> ($n[n] dari " . count($bagian) . ' bagian).' : '' ?></p>
<form id="fnilai" method="post" action="<?= e($ke($satu)) ?>"><?php wp_nonce_field('progres-lab') ?><input type="hidden" name="aksi" value="nilai"><input type="hidden" name="id" value="<?= $satu ?>"><input type="hidden" name="lab" value="<?= e($game) ?>">
<div id="pilihmain" role="group" aria-label="Pilih permainan yang dibaca"></div>
<?php if ($game === SEHARI) foreach ($bagian as $k => $nm) echo '<section class="sek"><h2>' . e($nm) . '</h2><div data-t="' . e($k) . '"></div>' . $isian($k, $nm) . '</section>';
else echo '<section class="sek"><h2>Yang dikerjakan</h2><div id="isijawaban">' . ($r['data'] === null ? '' : 'Memuat jawaban.') . '</div>' . $isian('', 'permainan ini') . '</section>'; ?>
<div class="bawah"><button>Simpan</button><?php if ($nanti) echo '<button class="k" name="lanjut" value="' . $nanti . '">Simpan, berikutnya</button>'; if ($lalu) echo '<a href="' . e($ke($lalu)) . '">Sebelumnya</a>'; if ($i !== false) echo '<span class="mut">' . ($i + 1) . '/' . count($ids) . '</span>'; ?></div></form>
<script type="application/json" id="simpanan"><?= json_encode(['lab' => $game, 'data' => $r['data']], JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE) ?></script>
<?php // The game's own engine, so that questions, answers and checks are exactly those the student had.
if ($game === SEHARI && preg_match('~/\* ==JAM-ENGINE==.*?/\* ==END-JAM-ENGINE== \*/~s', (string) file_get_contents(dirname(__DIR__) . '/' . SEHARI . '/index.html'), $E))
  echo "<script>(function(){\n$E[0]\nwindow.MESIN={TUGAS,KERTAS,ALUR,CACAT,LOKET,BERKAS,BEKAL,BULAN,PERABOT,TITIK,MIN_JALUR,MIN_LACI,LB,TG,rp,rb,jam,isiKertas,harusBayar,balik,muat,hitungJarak,keluhan,lolos,rancangan,perluPindah,soalTulis,buatHari};\n})()</script>"; ?>
<script src="jawaban.js?<?= filemtime(__DIR__ . '/jawaban.js') ?>"></script>
<?php endif; endif ?>
