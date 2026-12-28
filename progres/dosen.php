<?php
/* Progres Lab, the lecturer's page. Only for whoever is signed in to WordPress
   as an administrator; everyone else is sent to the WordPress sign-in page. */
declare(strict_types=1);
require __DIR__ . '/lib.php';
define('DONOTCACHEPAGE', true);
require konfigurasi()['wp'] ?? dirname(__DIR__, 2) . '/wp-load.php';
nocache_headers();
header('X-Robots-Tag: noindex, nofollow');
header('X-Frame-Options: DENY');
if (!is_user_logged_in()) auth_redirect();
if (!current_user_can('manage_options')) wp_die('Halaman ini hanya untuk dosen.', '', ['response' => 403]);

function e($v): string { return htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8'); }
function tgl(?string $t): string { return $t ? date('d/m/Y H:i', strtotime($t)) : ''; }

/* ---- Import of the Google Form's answers (CSV) ---- */
function imporCSV(string $isi): array {
    $isi = (string) preg_replace('/^\xEF\xBB\xBF/', '', $isi);
    $pisah = substr_count(strtok($isi, "\n") ?: '', "\t") ? "\t" : (substr_count(strtok($isi, "\n") ?: '', ';') > 1 ? ';' : ',');
    $f = fopen('php://temp', 'r+'); fwrite($f, $isi); rewind($f);
    $kol = []; $baru = $ubah = 0; $lewat = [];
    for ($no = 1; ($b = fgetcsv($f, 0, $pisah, '"', '')) !== false; $no++) {
        if ($b === [null]) continue;
        if (!$kol) {
            foreach ($b as $i => $h) {
                $h = mb_strtolower((string) $h);
                if (str_contains($h, 'npm') || str_contains($h, 'nim')) $kol['npm'] ??= $i;
                elseif (str_contains($h, 'umkm')) $kol['umkm'] ??= $i;
                elseif (str_contains($h, 'pribadi')) $kol['pribadi'] ??= $i;
                elseif (str_contains($h, 'kelas')) $kol['kelas'] ??= $i;
                elseif (str_contains($h, 'nama')) $kol['nama'] ??= $i;
            }
            if (!isset($kol['npm'], $kol['nama'])) return ['Baris pertama harus berisi judul kolom, paling sedikit Nama dan NPM. Tidak ada yang diimpor.', false];
            continue;
        }
        $ambil = fn(string $k) => isset($kol[$k]) ? ($b[$kol[$k]] ?? '') : '';
        $npm = npm($ambil('npm')); $nama = teks($ambil('nama'), 120);
        if ($npm === '' || $nama === '') { $lewat[] = $no; continue; }
        $v = [$npm, $nama, kelas($ambil('kelas')), tautan($ambil('umkm')), tautan($ambil('pribadi'))];
        // A later answer fills in or replaces links; it never empties a field, and never touches a PIN.
        $n = q("INSERT INTO mahasiswa (npm, nama, kelas, web_umkm, web_pribadi) VALUES (?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE kelas = IF(kelas = '', VALUES(kelas), kelas),
              web_umkm = IF(VALUES(web_umkm) = '', web_umkm, VALUES(web_umkm)), web_pribadi = IF(VALUES(web_pribadi) = '', web_pribadi, VALUES(web_pribadi))", $v)->rowCount();
        if ($n === 1) $baru++; else $ubah++;
    }
    return ["$baru mahasiswa baru, $ubah sudah ada." . ($lewat ? ' Baris yang dilewati karena NPM atau nama kosong: ' . implode(', ', $lewat) . '.' : ''), true];
}

/* ---- A real .xlsx, so that Excel keeps every digit of an NPM ---- */
function xlsx(array $lembar): string {
    $x = fn($v) => htmlspecialchars((string) preg_replace('/[^\x{9}\x{A}\x{D}\x{20}-\x{D7FF}\x{E000}-\x{FFFD}]/u', '', (string) $v), ENT_XML1 | ENT_QUOTES, 'UTF-8');
    $f = tempnam(sys_get_temp_dir(), 'prg'); $z = new ZipArchive(); $z->open($f, ZipArchive::OVERWRITE);
    $h = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'; $ns = 'http://schemas.openxmlformats.org/'; $tipe = $buku = $rel = ''; $i = 0;
    foreach ($lembar as $nama => $baris) {
        $i++; $r = '';
        foreach ($baris as $k => $b) {
            $r .= '<row r="' . ($k + 1) . '">';
            foreach ($b as $c) $r .= is_int($c) || is_float($c) ? "<c><v>$c</v></c>" : '<c t="inlineStr"' . ($k ? '' : ' s="1"') . '><is><t xml:space="preserve">' . $x($c) . '</t></is></c>';
            $r .= '</row>';
        }
        $z->addFromString("xl/worksheets/sheet$i.xml", "$h<worksheet xmlns=\"{$ns}spreadsheetml/2006/main\"><sheetViews><sheetView workbookViewId=\"0\"><pane ySplit=\"1\" topLeftCell=\"A2\" activePane=\"bottomLeft\" state=\"frozen\"/></sheetView></sheetViews><cols><col min=\"1\" max=\"60\" width=\"22\" customWidth=\"1\"/></cols><sheetData>$r</sheetData></worksheet>");
        $tipe .= "<Override PartName=\"/xl/worksheets/sheet$i.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/>";
        $buku .= '<sheet name="' . $x($nama) . "\" sheetId=\"$i\" r:id=\"rId$i\"/>";
        $rel .= "<Relationship Id=\"rId$i\" Type=\"{$ns}officeDocument/2006/relationships/worksheet\" Target=\"worksheets/sheet$i.xml\"/>";
    }
    $z->addFromString('[Content_Types].xml', "$h<Types xmlns=\"{$ns}package/2006/content-types\"><Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/><Default Extension=\"xml\" ContentType=\"application/xml\"/><Override PartName=\"/xl/workbook.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml\"/><Override PartName=\"/xl/styles.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml\"/>$tipe</Types>");
    $z->addFromString('_rels/.rels', "$h<Relationships xmlns=\"{$ns}package/2006/relationships\"><Relationship Id=\"rId1\" Type=\"{$ns}officeDocument/2006/relationships/officeDocument\" Target=\"xl/workbook.xml\"/></Relationships>");
    $z->addFromString('xl/workbook.xml', "$h<workbook xmlns=\"{$ns}spreadsheetml/2006/main\" xmlns:r=\"{$ns}officeDocument/2006/relationships\"><sheets>$buku</sheets></workbook>");
    $z->addFromString('xl/_rels/workbook.xml.rels', "$h<Relationships xmlns=\"{$ns}package/2006/relationships\">$rel<Relationship Id=\"rId" . ($i + 1) . "\" Type=\"{$ns}officeDocument/2006/relationships/styles\" Target=\"styles.xml\"/></Relationships>");
    $z->addFromString('xl/styles.xml', "$h<styleSheet xmlns=\"{$ns}spreadsheetml/2006/main\"><fonts count=\"2\"><font><sz val=\"11\"/><name val=\"Calibri\"/></font><font><b/><sz val=\"11\"/><name val=\"Calibri\"/></font></fonts><fills count=\"2\"><fill><patternFill patternType=\"none\"/></fill><fill><patternFill patternType=\"gray125\"/></fill></fills><borders count=\"1\"><border/></borders><cellStyleXfs count=\"1\"><xf/></cellStyleXfs><cellXfs count=\"2\"><xf xfId=\"0\"/><xf xfId=\"0\" fontId=\"1\" applyFont=\"1\"/></cellXfs><cellStyles count=\"1\"><cellStyle name=\"Normal\" xfId=\"0\" builtinId=\"0\"/></cellStyles></styleSheet>");
    $z->close(); $isi = (string) file_get_contents($f); unlink($f); return $isi;
}

/* ---- What is asked for ---- */
$kabar = '';
try { q('SELECT 1 FROM penilaian LIMIT 0'); } catch (PDOException $x) { pasangNilai(); }
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    check_admin_referer('progres-lab');
    $id = (int) ($_POST['id'] ?? 0);
    switch ($_POST['aksi'] ?? '') {
        case 'pin': q('UPDATE mahasiswa SET pin = NULL, gagal = 0, jeda_sampai = NULL WHERE id = ?', [$id]); q('DELETE FROM sesi WHERE mahasiswa_id = ?', [$id]); $kabar = 'PIN dihapus. Mahasiswa bisa memilih Daftar lagi dengan NPM yang sama. Progresnya tetap ada.'; break;
        case 'hapus': q('DELETE FROM mahasiswa WHERE id = ?', [$id]); $kabar = 'Mahasiswa dan seluruh progresnya dihapus.'; break;
        case 'kelas': q('UPDATE mahasiswa SET kelas = ? WHERE id = ?', [kelas(wp_unslash($_POST['kelas'] ?? '')), $id]); $kabar = 'Kelas mahasiswa diperbarui.'; break;
        case 'gantikelas':
            $dari = kelas(wp_unslash($_POST['dari'] ?? '')); $jadi = kelas(wp_unslash($_POST['jadi'] ?? ''));
            if ($dari === '' || $jadi === '') { $kabar = 'Pilih kelas yang diganti dan tulis nama barunya.'; break; }
            $kabar = q('UPDATE mahasiswa SET kelas = ? WHERE kelas = ?', [$jadi, $dari])->rowCount() . " mahasiswa pindah dari $dari ke $jadi."; break;
        case 'nilai':
            $l = is_string($_POST['lab'] ?? null) ? $_POST['lab'] : '';
            if (!labAda($l) || !q('SELECT 1 FROM mahasiswa WHERE id = ?', [$id])->fetchColumn()) { $kabar = 'Mahasiswa atau permainan tidak ditemukan.'; break; }
            foreach (bagianNilai($l) as $k => $_) {
                $n = trim((string) ($_POST['nilai'][$k ?: '_'] ?? '')); $n = preg_match('/^\d{1,3}$/', $n) ? min(100, (int) $n) : null;
                $t = str_replace("\r", '', trim((string) wp_unslash((string) ($_POST['catatan'][$k ?: '_'] ?? '')))); $t = mb_substr(mb_check_encoding($t, 'UTF-8') ? $t : '', 0, 2000);
                if ($n === null && $t === '') q('DELETE FROM penilaian WHERE mahasiswa_id = ? AND lab = ? AND bagian = ?', [$id, $l, $k]);
                else q('INSERT INTO penilaian (mahasiswa_id, lab, bagian, nilai, catatan) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE nilai = VALUES(nilai), catatan = VALUES(catatan), diperbarui = NOW()', [$id, $l, $k, $n, $t]);
            }
            if (($lanjut = (int) ($_POST['lanjut'] ?? 0)) > 0) { header('Location: dosen.php?' . http_build_query(['tab' => 'jawaban', 'lab' => $l, 'kelas' => teks(wp_unslash($_GET['kelas'] ?? ''), 30), 'id' => $lanjut])); exit; }
            $kabar = 'Penilaian disimpan.'; break;
        case 'impor':
            // WordPress adds slashes to every posted value.
            $isi = is_uploaded_file($_FILES['csv']['tmp_name'] ?? '') ? (string) file_get_contents($_FILES['csv']['tmp_name']) : wp_unslash((string) ($_POST['teks'] ?? ''));
            $kabar = trim($isi) === '' ? 'Pilih file CSV atau tempel isinya dulu.' : imporCSV($isi)[0];
    }
}
$kelas = kelas(wp_unslash($_GET['kelas'] ?? '')); $cari = teks(wp_unslash($_GET['cari'] ?? ''), 60); $satu = (int) ($_GET['id'] ?? 0); $tab = ($_GET['tab'] ?? '') === 'jawaban' ? 'jawaban' : '';
$di = []; $v = [];
if ($cari !== '') { $di[] = '(nama LIKE ? OR npm LIKE ?)'; $s = '%' . addcslashes($cari, '%_\\') . '%'; array_push($v, $s, $s); }
$orang = q('SELECT id, npm, nama, kelas, web_umkm, web_pribadi, pin IS NOT NULL AS berpin, dibuat FROM mahasiswa' . ($di ? ' WHERE ' . implode(' AND ', $di) : '') . ' ORDER BY kelas, nama', $v)->fetchAll();
// Students type their class themselves: whoever signed up before there was one way of writing is put right here, for good.
foreach ($orang as $i => $m) if (($k = kelas($m['kelas'])) !== $m['kelas']) { q('UPDATE mahasiswa SET kelas = ? WHERE id = ?', [$k, $m['id']]); $orang[$i]['kelas'] = $k; }
if ($kelas !== '') $orang = array_values(array_filter($orang, fn($m) => $m['kelas'] === $kelas));
usort($orang, fn($a, $b) => [$a['kelas'], mb_strtolower($a['nama'])] <=> [$b['kelas'], mb_strtolower($b['nama'])]);
/* Where a student stands: "belum" (no game touched), "macet" (a game begun, nothing for MACET_HARI days), "jalan", "tuntas" (every game begun is finished). */
const MACET_HARI = 7;
$kini = strtotime((string) q('SELECT NOW()')->fetchColumn());
$hariLalu = fn(?string $t): ?int => $t ? (int) floor(($kini - strtotime($t)) / 86400) : null;
$lama = fn(?int $h): string => $h === null ? '' : ($h <= 0 ? 'hari ini' : ($h === 1 ? 'kemarin' : "$h hari lalu"));
$prog = []; $lab = [];
foreach (q('SELECT mahasiswa_id, lab, status, selesai, total, skor, ringkas, terbaik_selesai, terbaik_skor, mulai, diperbarui, tuntas FROM progres') as $r) { $prog[$r['mahasiswa_id']][$r['lab']] = $r; }
$ada = []; $terakhir = [];
foreach ($orang as $m) {
    $main = array_filter($prog[$m['id']] ?? [], fn($l) => $l !== KANTOR, ARRAY_FILTER_USE_KEY);
    $h = $hariLalu(max(array_column($prog[$m['id']] ?? [], 'diperbarui') ?: [null])); $terakhir[$m['id']] = $h;
    $buka = array_filter($main, fn($r) => $r['status'] !== 'selesai');
    $ada[$m['id']] = !$main ? 'belum' : (!$buka ? 'tuntas' : ($h > MACET_HARI ? 'macet' : 'jalan'));
}
$semuaOrang = $orang; $saring = in_array($_GET['ada'] ?? '', ['belum', 'macet', 'jalan', 'tuntas'], true) ? $_GET['ada'] : '';
if ($saring !== '') $orang = array_values(array_filter($orang, fn($m) => $ada[$m['id']] === $saring));
const KATA_ADA = ['belum' => 'Belum mulai', 'macet' => 'Macet', 'jalan' => 'Sedang jalan', 'tuntas' => 'Selesai semua yang dibuka'];
foreach ($orang as $m) foreach ($prog[$m['id']] ?? [] as $l => $r) { $lab[$l]['main'] = ($lab[$l]['main'] ?? 0) + 1; $lab[$l]['tuntas'] = ($lab[$l]['tuntas'] ?? 0) + ($r['tuntas'] ? 1 : 0); }
foreach ($lab as $l => $_) $lab[$l]['nama'] = namaLab($l);
uksort($lab, fn($a, $b) => [$a !== KANTOR, strtolower($lab[$a]['nama'])] <=> [$b !== KANTOR, strtolower($lab[$b]['nama'])]);
/* The riddles of Kantor Lab Bisnis (kantor/cerita.js, TEKA): how many people a student has found, how many at once, and the day of the last one. */
const TEKA_TOTAL = 21;
function teka(?string $data): ?array {
    $k = json_decode((string) $data, true)['k']['kantor-lab-bisnis-cerita'] ?? null;
    $s = is_string($k) ? json_decode($k, true) : null; $cap = is_array($s['cap'] ?? null) ? $s['cap'] : [];
    if (!$cap) return null;
    $n = min(TEKA_TOTAL, count($cap)); $hari = is_string($s['lengkap'] ?? null) && preg_match('/^\d{4}-\d\d-\d\d$/', $s['lengkap']) ? $s['lengkap'] : '';
    return ['n' => $n, 'emas' => count(array_filter($cap, fn($c) => $c === 2)), 'lengkap' => $n === TEKA_TOTAL, 'hari' => $hari !== '' ? date('d/m/Y', strtotime($hari)) : '', 'urut' => $hari];
}
$teka = [];
foreach (q('SELECT mahasiswa_id, data FROM progres WHERE lab = ?', [KANTOR]) as $r) if ($t = teka($r['data'])) $teka[$r['mahasiswa_id']] = $t;
/* The badges (lencana.js): a master of a mata kuliah carries the name of the strongest path. */
$lcn = []; foreach (mutuSemua() as $id => $s) $lcn[$id] = lencana($s);
$aturan = aturanLencana(); const KATA_TINGKAT = ['', 'Tuntas', 'Mahir', 'Master'];
$gelar = fn(array $m): string => $m['t'] < 2 ? '' : ($m['utama'] ? 'Master Utama' : KATA_TINGKAT[$m['t']]) . ', ' . $m['kuat'];
$masterLab = fn(array $l): int => array_sum(array_map(fn($m) => count(array_filter($m['labs'], fn($x) => $x['t'] === 3)), $l));
$semuaKelas = array_values(array_unique(array_filter(array_map('kelas', q('SELECT DISTINCT kelas FROM mahasiswa')->fetchAll(PDO::FETCH_COLUMN))))); sort($semuaKelas);
/* One game at a time: who has played it, how far, and who has not. */
$semuaLab = []; foreach (q('SELECT DISTINCT lab FROM progres')->fetchAll(PDO::FETCH_COLUMN) as $l) $semuaLab[$l] = namaLab($l); $semuaLab += semuaGame(); natcasesort($semuaLab);
// How many of the students in view have played each: shown next to its name in both lists.
$pemain = fn(string $l) => count(array_filter($orang, fn($m) => isset($prog[$m['id']][$l])));
$pilihGame = function (string $dipilih) use ($semuaLab, $pemain) { $h = ''; foreach ($semuaLab as $k => $nm) if ($k !== KANTOR) $h .= '<option value="' . e($k) . '"' . ($k === $dipilih ? ' selected' : '') . '>' . e($nm) . ' (' . $pemain($k) . ')</option>'; return $h; };
$game = is_string($_GET['lab'] ?? null) && isset($semuaLab[$_GET['lab']]) ? $_GET['lab'] : '';
$pn = penilaian();
$hr = []; foreach (q('SELECT mahasiswa_id, data FROM progres WHERE lab = ?', [SEHARI]) as $r) $hr[$r['mahasiswa_id']] = sehari($r['data']);

if (isset($_GET['excel'])) {
    $a = [array_merge(['NPM', 'Nama', 'Kelas', 'Website UMKM', 'Website pribadi', 'Keadaan', 'Permainan dimainkan', 'Permainan selesai', 'Teka-teki (dari ' . TEKA_TOTAL . ')', 'Cap emas', 'Semua teka-teki selesai', 'Gelar kantor', 'Master lab'], array_map(fn($x) => 'Lencana ' . $x, array_keys($aturan['mk'])), array_column($lab, 'nama'))]; $b = [['NPM', 'Nama', 'Kelas', 'Permainan', 'Sudah pernah selesai', 'Bagian selesai (terbanyak)', 'Dari', 'Skor terakhir', 'Skor terbaik', 'Keterangan terakhir', 'Mulai', 'Terakhir main', 'Selesai pertama kali']];
    $int = fn($x) => $x === null ? '' : (int) $x;
    foreach ($orang as $m) {
        $p = $prog[$m['id']] ?? [];
        $a[] = array_merge([$m['npm'], $m['nama'], $m['kelas'], $m['web_umkm'], $m['web_pribadi'], KATA_ADA[$ada[$m['id']]], count(array_diff_key($p, [KANTOR => 1])), count(array_filter(array_diff_key($p, [KANTOR => 1]), fn($r) => $r['tuntas'])), $teka[$m['id']]['n'] ?? 0, $teka[$m['id']]['emas'] ?? 0, empty($teka[$m['id']]['lengkap']) ? '' : ($teka[$m['id']]['hari'] ?: 'Ya'), isset($lcn[$m['id']]) ? gelarKantor($lcn[$m['id']])[2] : '', isset($lcn[$m['id']]) ? $masterLab($lcn[$m['id']]) : 0], array_map(function ($x) use ($lcn, $m, $gelar) { $b = $lcn[$m['id']][$x] ?? null; return !$b || $b['kuat'] === '' ? '' : ($gelar($b) ?: "$b[beres] dari $b[total] lab, paling kuat: $b[kuat]"); }, array_keys($aturan['mk'])), array_map(fn($l) => isset($p[$l]) ? $p[$l]['ringkas'] : '', array_keys($lab)));
        foreach (array_keys($lab) as $l) if (isset($p[$l])) { $r = $p[$l]; $b[] = [$m['npm'], $m['nama'], $m['kelas'], $lab[$l]['nama'], $r['tuntas'] ? 'Ya' : 'Belum', (int) $r['terbaik_selesai'], (int) $r['total'], $int($r['skor']), $int($r['terbaik_skor']), $r['ringkas'], tgl($r['mulai']), tgl($r['diperbarui']), tgl($r['tuntas'])]; }
    }
    $c = [array_merge(['NPM', 'Nama', 'Kelas'], array_map(fn($x) => 'Nilai ' . $x, array_values(SEHARI_TUGAS)), ['Kelengkapan alasan (dari 15)'], array_map(fn($x) => 'Alasan ' . $x, array_values(SEHARI_TUGAS)))];
    foreach ($orang as $m) if ($h = $hr[$m['id']] ?? null) $c[] = array_merge([$m['npm'], $m['nama'], $m['kelas']], array_map(fn($x) => $h['nilai'][$x] ?? '', array_keys(SEHARI_TUGAS)), [$h['n']], array_map(fn($x) => $h['alasan'][$x]['teks'] ?? '', array_keys(SEHARI_TUGAS)));
    $d = [['NPM', 'Nama', 'Kelas', 'Permainan', 'Bagian', 'Nilai dosen', 'Catatan dosen']];
    foreach ($orang as $m) foreach ($pn[$m['id']] ?? [] as $l => $x) foreach (bagianNilai($l) as $k => $nm) if (isset($x['b'][$k])) $d[] = [$m['npm'], $m['nama'], $m['kelas'], namaLab($l), $k === '' ? '' : $nm, $int($x['b'][$k]['nilai']), $x['b'][$k]['catatan']];
    $isi = xlsx(['Mahasiswa' => $a, 'Rincian' => $b] + (count($c) > 1 ? ['Sehari Jadi Sekretaris' => $c] : []) + (count($d) > 1 ? ['Penilaian dosen' => $d] : []));
    header('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    header('Content-Disposition: attachment; filename="progres-lab-' . q('SELECT DATE(NOW())')->fetchColumn() . '.xlsx"');
    header('Content-Length: ' . strlen($isi)); echo $isi; exit;
}
$url = fn(array $g) => 'dosen.php?' . http_build_query(array_filter($g, fn($x) => $x !== ''));
$tombol = fn(string $aksi, int $id, string $kata, string $tanya) => '<form method="post" action="dosen.php" data-tanya="' . e($tanya) . '">' . wp_nonce_field('progres-lab', '_wpnonce', false, false) . "<input type=\"hidden\" name=\"aksi\" value=\"$aksi\"><input type=\"hidden\" name=\"id\" value=\"$id\"><button class=\"k\">" . e($kata) . '</button></form>';
$link = fn(string $u) => $u === '' ? '' : '<a href="' . e($u) . '" target="_blank" rel="noopener noreferrer">' . e(mb_strimwidth((string) preg_replace('~^https?://~', '', $u), 0, 34, '…')) . '</a>';
?><!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>Progres mahasiswa</title><style>
:root{--ink:#121212;--rule:#e3dfd4;--mut:#5f5a52}*{box-sizing:border-box}body{margin:0;background:#f6f4ee;color:var(--ink);font:16px/1.5 Inter,"Segoe UI",system-ui,Roboto,Arial,sans-serif}
main{max-width:1240px;margin:0 auto;padding:20px 16px 60px}h1{font-size:28px;margin:0 0 4px}h2{font-size:20px;margin:28px 0 8px}p{margin:0 0 10px}a{color:#1a4fd6}.mut{color:var(--mut);font-size:14px}
.kabar{background:#eaffd6;border:2px solid var(--ink);border-radius:12px;padding:10px 14px;margin:12px 0}.bar{display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin:14px 0}.bar label{font-weight:700;font-size:14px;display:grid;gap:3px}
input,select,textarea{font:inherit;padding:9px 11px;border:2px solid var(--ink);border-radius:10px;background:#fff;color:var(--ink);max-width:100%}textarea{width:100%;min-height:110px;font:13px/1.45 ui-monospace,Consolas,monospace}
button,.btn{font:700 15px/1.2 inherit;font-family:inherit;font-weight:700;min-height:44px;padding:0 16px;border:2px solid var(--ink);border-radius:10px;background:var(--ink);color:#fff;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}.btn.l{background:#b9f45c;color:var(--ink)}button.k{background:#fff;color:var(--ink);font-size:14px;min-height:40px}
.gulir{overflow-x:auto;background:#fff;border:2px solid var(--ink);border-radius:14px}table{border-collapse:collapse;width:100%;font-size:14px}th,td{padding:9px 10px;border-bottom:1px solid var(--rule);text-align:left;vertical-align:top}th{background:#faf8f2;font-size:13px;white-space:nowrap}
tbody tr:last-child td{border-bottom:0}.n{min-width:170px;font-weight:700}.g{min-width:150px}.tulisan{background:#fff;border:2px solid var(--ink);border-radius:14px;padding:0 14px}.tulisan div{padding:12px 0;border-bottom:1px solid var(--rule)}.tulisan div:last-child{border-bottom:0}.tulisan p{margin:4px 0 0}td.belum,td.macet,td.jalan,td.tuntas{min-width:120px}.kartu{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0}.kartu a{flex:1 1 150px;background:#fff;border:2px solid var(--ink);border-left-width:10px;border-radius:14px;padding:10px 14px;color:var(--ink);text-decoration:none;font-size:14px;line-height:1.3}.kartu b{display:block;font-size:28px;line-height:1.1}.kartu .pilih{background:#fff3c4}
.kartu .belum{border-left-color:#8a8579}.kartu .macet{border-left-color:#c2410c}.kartu .jalan{border-left-color:#1a4fd6}.kartu .tuntas{border-left-color:#1f7a45}td.macet b{color:#c2410c}td.belum b{color:#5f5a52}td.jalan b{color:#1a4fd6}td.tuntas b{color:#1f7a45}
.gar{display:block;height:6px;margin-top:5px;background:#e9e5da;border-radius:3px;overflow:hidden}.gar i{display:block;height:100%;background:#1f7a45}.ok{color:#1f7a45;font-weight:700}form{margin:0}.tabs{display:flex;gap:8px;margin:0 0 16px;border-bottom:2px solid var(--ink)}.tabs a{padding:11px 16px;border:2px solid var(--ink);border-bottom:0;border-radius:12px 12px 0 0;background:#fff;color:var(--ink);font-weight:700;text-decoration:none}.tabs a[aria-current]{background:var(--ink);color:#fff}.dua{display:flex;gap:10px;flex-wrap:wrap}details{background:#fff;border:2px solid var(--ink);border-radius:14px;padding:12px 16px;margin-top:20px}summary{font-weight:700;cursor:pointer;min-height:28px}
</style></head><body><main>
<nav class="tabs" aria-label="Bagian halaman"><a href="<?= e($url(['kelas' => $kelas, 'lab' => $game])) ?>"<?= $tab === '' ? ' aria-current="page"' : '' ?>>Progres</a><a href="<?= e($url(['tab' => 'jawaban', 'kelas' => $kelas, 'lab' => $game])) ?>"<?= $tab !== '' ? ' aria-current="page"' : '' ?>>Jawaban dan penilaian</a></nav>
<?php if ($kabar !== '') echo '<div class="kabar" role="status">' . e($kabar) . '</div>';
if ($tab === 'jawaban'): require __DIR__ . '/jawaban.php';
elseif ($satu && ($m = q('SELECT * FROM mahasiswa WHERE id = ?', [$satu])->fetch())): ?>
<p><a href="dosen.php">← Semua mahasiswa</a></p><h1><?= e($m['nama']) ?></h1>
<p>NPM <?= e($m['npm']) ?><?= $m['kelas'] !== '' ? ', kelas ' . e(kelas($m['kelas'])) : '' ?>. <?= $m['pin'] === null ? 'Belum pernah masuk dari permainan.' : 'Mendaftar ' . e(tgl($m['dibuat'])) . '.' ?></p>
<?php if ($m['web_umkm'] . $m['web_pribadi'] !== ''): ?><p>Website UMKM: <?= $link($m['web_umkm']) ?: 'belum ada' ?>. Website pribadi: <?= $link($m['web_pribadi']) ?: 'belum ada' ?></p><?php endif ?>
<h2>Permainan</h2><div class="gulir"><table><thead><tr><th>Permainan</th><th>Terakhir</th><th>Skor terbaik</th><th>Nilai dosen</th><th>Selesai pertama kali</th><th>Terakhir main</th></tr></thead><tbody>
<?php foreach ($prog[$satu] ?? [] as $l => $r) echo '<tr><td class="n">' . e(namaLab($l)) . ($l === KANTOR ? '' : '<br><a href="' . e($url(['tab' => 'jawaban', 'lab' => $l, 'id' => $satu])) . '">Lihat jawaban</a>') . '</td><td class="g">' . e($r['ringkas']) . '</td><td>' . e($r['terbaik_skor'] ?? '') . '</td><td>' . e($pn[$satu][$l]['rata'] ?? '') . '</td><td>' . e(tgl($r['tuntas'])) . '</td><td>' . e(tgl($r['diperbarui'])) . '</td></tr>';
if (empty($prog[$satu])) echo '<tr><td colspan="6">Belum ada permainan yang tercatat.</td></tr>'; ?></tbody></table></div>
<?php if ($h = $hr[$satu] ?? null) { echo '<h2>Sehari Jadi Sekretaris</h2><p class="mut">Nilai terbaik tiap tugas, dan alasan yang terakhir ditulis. Kelengkapan alasan ' . $h['n'] . ' dari 15. Pemeriksaannya hanya melihat kelengkapan, jadi isinya perlu dibaca.</p><div class="tulisan">';
foreach (SEHARI_TUGAS as $k => $nm) echo '<div><b>' . e($nm) . '</b> <span class="mut">' . (isset($h['nilai'][$k]) ? 'nilai ' . $h['nilai'][$k] : 'belum dikerjakan') . (isset($h['alasan'][$k]) ? ', alasan ' . $h['alasan'][$k]['n'] . ' dari 3' : '') . '</span><p>' . (isset($h['alasan'][$k]) ? e($h['alasan'][$k]['teks']) : '<span class="mut">Belum menulis alasan.</span>') . '</p></div>'; echo '</div>'; } ?>
<?php $isi = array_filter($lcn[$satu] ?? [], fn($m) => array_filter($m['labs'], fn($x) => $x['main'])); if ($isi) { $g = gelarKantor($lcn[$satu]); echo '<h2>Lencana</h2><p>' . ($g[2] !== '' ? '<span class="ok">' . e($g[2]) . '</span>: semua permainan di kantor selesai.' : "$g[0] dari $g[1] permainan di kantor selesai.") . '</p><div class="gulir"><table><thead><tr><th>Mata kuliah</th><th>Lencana</th><th>Nilai per jalur</th><th>Per lab</th></tr></thead><tbody>';
foreach ($isi as $mk => $x1) { arsort($x1['jalur']); echo '<tr><td class="n">' . e($mk) . '</td><td>' . ($x1['t'] > 1 ? '<span class="ok">' . e($gelar($x1)) . '</span><br>rata-rata ' . $x1['nilai'] : "$x1[beres] dari $x1[total] lab bernilai selesai") . '</td><td class="g">' . implode('<br>', array_map(fn($k, $v) => e($k) . ' ' . $v, array_keys($x1['jalur']), $x1['jalur'])) . '</td><td>' . implode('<br>', array_map(fn($x) => e($x['nm']) . ': ' . ($x['t'] ? KATA_TINGKAT[$x['t']] : 'belum selesai') . ($x['nilai'] === null ? '' : ' ' . $x['nilai']) . ($x['judul'] !== '' ? ', ' . e($x['judul']) : ''), array_filter($x1['labs'], fn($x) => $x['main']))) . '</td></tr>'; }
echo '</tbody></table></div>'; } ?>
<?php if (isset($teka[$satu])) { $t = $teka[$satu]; echo '<h2>Teka-teki kantor</h2><p>' . ($t['lengkap'] ? '<span class="ok">Semua teka-teki selesai' . ($t['hari'] ? ' ' . e($t['hari']) : '') . '.</span> ' : '') . "$t[n] dari " . TEKA_TOTAL . " orang ditemukan, $t[emas] cap emas.</p>"; } ?>
<h2>Riwayat</h2><p class="mut">100 perubahan terakhir.</p><div class="gulir"><table><thead><tr><th>Waktu</th><th>Permainan</th><th>Progres</th></tr></thead><tbody>
<?php foreach (q('SELECT * FROM riwayat WHERE mahasiswa_id = ? ORDER BY id DESC LIMIT 100', [$satu]) as $r) echo '<tr><td>' . e(tgl($r['waktu'])) . '</td><td>' . e(namaLab($r['lab'])) . '</td><td>' . e($r['ringkas']) . '</td></tr>'; ?></tbody></table></div>
<h2>Kelola</h2><form class="bar" method="post" action="dosen.php?id=<?= $satu ?>"><?php wp_nonce_field('progres-lab') ?><input type="hidden" name="aksi" value="kelas"><input type="hidden" name="id" value="<?= $satu ?>"><label>Kelas<input name="kelas" maxlength="30" value="<?= e(kelas($m['kelas'])) ?>" list="dk" autocomplete="off"></label><datalist id="dk"><?php foreach ($semuaKelas as $k) echo '<option value="' . e($k) . '">'; ?></datalist><button class="k">Simpan kelas</button></form><div class="dua"><?= $tombol('pin', $satu, 'Hapus PIN (mahasiswa lupa)', 'Hapus PIN ' . $m['nama'] . '? Progresnya tetap ada.') . $tombol('hapus', $satu, 'Hapus mahasiswa ini', 'Hapus ' . $m['nama'] . ' dan seluruh progresnya? Ini tidak bisa dibatalkan.') ?></div>
<?php else: ?>
<h1>Progres mahasiswa</h1><p class="mut"><?= count($orang) ?> mahasiswa. Skor dihitung di perangkat mahasiswa, jadi pakai untuk melihat partisipasi dan latihan.</p>
<form class="bar" method="get"><label>Kelas<select name="kelas"><option value="">Semua</option><?php foreach ($semuaKelas as $k) echo '<option' . ($k === $kelas ? ' selected' : '') . '>' . e($k) . '</option>'; ?></select></label>
<label>Permainan<select name="lab"><option value="">Semua permainan</option><?= $pilihGame($game) ?></select></label>
<label>Keadaan<select name="ada"><option value="">Semua</option><?php foreach (KATA_ADA as $k => $v2) echo '<option value="' . $k . '"' . ($k === $saring ? ' selected' : '') . '>' . e($v2) . '</option>'; ?></select></label>
<label>Nama atau NPM<input name="cari" value="<?= e($cari) ?>"></label><button>Tampilkan</button><a class="btn l" href="<?= e($url(['kelas' => $kelas, 'cari' => $cari, 'lab' => $game, 'ada' => $saring, 'excel' => 1])) ?>">Unduh Excel</a></form>
<?php if ($semuaOrang): $hit = array_count_values($ada) + ['belum' => 0, 'macet' => 0, 'jalan' => 0, 'tuntas' => 0]; ?>
<div class="kartu"><?php foreach (['belum' => 'belum mulai', 'macet' => 'macet, tidak ada kemajuan ' . MACET_HARI . ' hari', 'jalan' => 'sedang jalan', 'tuntas' => 'selesai semua yang dibuka'] as $k => $kata) echo '<a class="' . $k . ($k === $saring ? ' pilih' : '') . '" href="' . e($url(['kelas' => $kelas, 'cari' => $cari, 'lab' => $game, 'ada' => $k === $saring ? '' : $k])) . '"><b>' . $hit[$k] . '</b> ' . e($kata) . '</a>'; ?></div>
<?php endif ?>
<?php if ($game !== ''): $sudah = array_values(array_filter($orang, fn($m) => isset($prog[$m['id']][$game]))); $belum = array_values(array_filter($orang, fn($m) => !isset($prog[$m['id']][$game]))); $sk = $game === SEHARI;
usort($sudah, fn($a, $b) => strcmp((string) $prog[$b['id']][$game]['diperbarui'], (string) $prog[$a['id']][$game]['diperbarui'])); ?>
<h2 id="permainan"><?= e($semuaLab[$game]) ?></h2><p><b><?= count($sudah) ?> dari <?= count($orang) ?></b> mahasiswa sudah main, <b><?= count(array_filter($sudah, fn($m) => $prog[$m['id']][$game]['tuntas'])) ?></b> sudah selesai.<?= $sk ? ' Tekan nama untuk membaca alasan yang ditulis.' : '' ?></p>
<div class="gulir"><table><thead><tr><th>Nama</th><th>Kelas</th><th>Keadaan</th><th>Progres</th><th>Skor terbaik</th><?php if ($sk) { foreach (SEHARI_TUGAS as $nm) echo '<th>' . e($nm) . '</th>'; echo '<th>Alasan</th>'; } ?><th>Terakhir main</th></tr></thead><tbody>
<?php foreach ($sudah as $m) { $r = $prog[$m['id']][$game]; echo '<tr><td class="n"><a href="dosen.php?id=' . $m['id'] . '">' . e($m['nama']) . '</a></td><td>' . e($m['kelas']) . '</td><td style="white-space:nowrap">' . ($r['tuntas'] ? '<span class="ok">Selesai</span>' : 'Sedang jalan') . '</td><td class="g">' . e($sk ? "$r[terbaik_selesai] dari $r[total] tugas" : $r['ringkas']) . ($r['total'] ? '<span class="gar"><i style="width:' . min(100, (int) round(100 * $r['terbaik_selesai'] / $r['total'])) . '%"></i></span>' : '') . '</td><td>' . e($r['terbaik_skor'] ?? '') . '</td>';
  if ($sk) { foreach (SEHARI_TUGAS as $k => $_) echo '<td>' . ($hr[$m['id']]['nilai'][$k] ?? '') . '</td>'; echo '<td>' . ($hr[$m['id']]['n'] ?? 0) . ' dari 15</td>'; } echo '<td>' . e($lama($hariLalu($r['diperbarui']))) . '<br><span class="mut">' . e(tgl($r['diperbarui'])) . '</span></td></tr>'; }
if (!$sudah) echo '<tr><td colspan="' . ($sk ? 12 : 6) . '">Belum ada mahasiswa yang memainkan permainan ini.</td></tr>'; ?></tbody></table></div>
<?php if ($belum): ?><h2>Belum main</h2><p><?= implode(', ', array_map(fn($m) => '<a href="dosen.php?id=' . $m['id'] . '">' . e($m['nama']) . '</a>' . ($m['kelas'] !== '' ? ' (' . e($m['kelas']) . ')' : ''), $belum)) ?></p><?php endif ?>
<p><a href="<?= e($url(['tab' => 'jawaban', 'kelas' => $kelas, 'lab' => $game])) ?>">Baca jawaban dan beri nilai</a></p>
<p><a href="<?= e($url(['kelas' => $kelas, 'cari' => $cari, 'ada' => $saring])) ?>">Lihat semua permainan</a></p>
<?php else: ?>
<h2>Per mahasiswa</h2><div class="gulir"><table><thead><tr><th>Nama</th><th>Keadaan</th><th>NPM</th><th>Kelas</th><?php foreach ($lab as $l) echo '<th>' . e($l['nama']) . '</th>'; ?><th>Website UMKM</th><th>Website pribadi</th></tr></thead><tbody>
<?php foreach ($orang as $m) { echo '<tr><td class="n"><a href="dosen.php?id=' . $m['id'] . '">' . e($m['nama']) . '</a>' . ($m['berpin'] ? '' : '<br><span class="mut">belum masuk</span>') . '</td><td class="' . $ada[$m['id']] . '"><b>' . e(KATA_ADA[$ada[$m['id']]]) . '</b>' . ($terakhir[$m['id']] === null ? '' : '<br><span class="mut">' . e($lama($terakhir[$m['id']])) . '</span>') . '</td><td>' . e($m['npm']) . '</td><td>' . e($m['kelas']) . '</td>';
  foreach ($lab as $l => $_) { $r = $prog[$m['id']][$l] ?? null; echo '<td class="g">' . ($r ? ($r['tuntas'] ? '<span class="ok">Selesai</span><br>' : '') . e($r['ringkas']) . ($r['total'] ? '<span class="gar"><i style="width:' . min(100, (int) round(100 * $r['selesai'] / $r['total'])) . '%"></i></span>' : '') : '') . '</td>'; } echo '<td>' . $link($m['web_umkm']) . '</td><td>' . $link($m['web_pribadi']) . '</td></tr>'; }
if (!$orang) echo '<tr><td colspan="6">' . ($semuaOrang ? 'Tidak ada mahasiswa dengan pilihan ini.' : 'Belum ada mahasiswa. Mereka muncul di sini setelah masuk di Kantor Lab Bisnis atau di salah satu permainan.') . '</td></tr>'; ?></tbody></table></div>
<?php if ($semuaOrang): ?>
<h2>Per kelas</h2><div class="gulir"><table><thead><tr><th>Kelas</th><th>Mahasiswa</th><th>Belum mulai</th><th>Macet</th><th>Main minggu ini</th><th>Rata-rata permainan dibuka</th><th>Rata-rata selesai</th></tr></thead><tbody>
<?php $kel = []; foreach ($semuaOrang as $m) { $k = $m['kelas'] ?: 'Tanpa kelas'; $p = array_diff_key($prog[$m['id']] ?? [], [KANTOR => 1]); $kel[$k] ??= [0, 0, 0, 0, 0, 0]; $kel[$k][0]++; $kel[$k][1] += $ada[$m['id']] === 'belum' ? 1 : 0; $kel[$k][2] += $ada[$m['id']] === 'macet' ? 1 : 0;
  $kel[$k][3] += $terakhir[$m['id']] !== null && $terakhir[$m['id']] < 7 ? 1 : 0; $kel[$k][4] += count($p); $kel[$k][5] += count(array_filter($p, fn($r) => $r['tuntas'])); }
foreach ($kel as $k => $c) echo '<tr><td class="n"><a href="' . e($url(['kelas' => $k === 'Tanpa kelas' ? '' : $k])) . '">' . e($k) . "</a></td><td>$c[0]</td><td>$c[1]</td><td>$c[2]</td><td>$c[3]</td><td>" . str_replace('.', ',', (string) round($c[4] / $c[0], 1)) . '</td><td>' . str_replace('.', ',', (string) round($c[5] / $c[0], 1)) . '</td></tr>'; ?></tbody></table></div><?php endif ?>
<?php if ($lab): ?><h2>Per permainan</h2><div class="gulir"><table><thead><tr><th>Permainan</th><th>Sudah main</th><th>Sudah selesai</th><th>Rata-rata kemajuan</th></tr></thead><tbody><?php $semua = $lab; foreach ($semuaLab as $k => $nm) $semua[$k] ??= ['main' => 0, 'tuntas' => 0, 'nama' => $nm]; uasort($semua, fn($a, $b) => strnatcasecmp($a['nama'], $b['nama'])); foreach ($semua as $kode => $l) { if ($kode === KANTOR) continue; $rata = []; foreach ($orang as $m) if (isset($prog[$m['id']][$kode]) && $prog[$m['id']][$kode]['total']) $rata[] = 100 * $prog[$m['id']][$kode]['terbaik_selesai'] / $prog[$m['id']][$kode]['total'];
  echo '<tr><td class="n"><a href="' . e($url(['kelas' => $kelas, 'lab' => $kode])) . '">' . e($l['nama']) . "</a></td><td>{$l['main']}</td><td>{$l['tuntas']}</td><td>" . ($rata ? round(array_sum($rata) / count($rata)) . '%' : '') . '</td></tr>'; } ?></tbody></table></div><?php endif ?>
<?php $main = array_values(array_filter($orang, fn($m) => isset($lcn[$m['id']]))); $jmlMk = fn($m) => count(array_filter($lcn[$m['id']], fn($x) => $x['t'] === 3)); usort($main, fn($a, $b) => [-gelarKantor($lcn[$a['id']])[0], -$jmlMk($a), -$masterLab($lcn[$a['id']]), $a['nama']] <=> [-gelarKantor($lcn[$b['id']])[0], -$jmlMk($b), -$masterLab($lcn[$b['id']]), $b['nama']]); ?>
<h2 id="lencana">Lencana</h2><p class="mut">Master butuh rata-rata <?= $aturan['master'] ?> di semua lab bernilai, Mahir <?= $aturan['mahir'] ?>. Gelarnya mengikuti keahlian yang paling kuat. Mahasiswa yang menyelesaikan semua permainan di kantor menjadi Direktur.<?= $main ? '' : ' Belum ada mahasiswa yang tercatat. Lencana masuk saat mahasiswa membuka permainan lagi.' ?></p>
<?php if ($main): ?><div class="gulir"><table><thead><tr><th>Mata kuliah</th><th>Master</th><th>Mahir</th><th>Jalur terkuat mahasiswa</th></tr></thead><tbody><?php foreach ($aturan['mk'] as $mk => $M) { $b = array_map(fn($m) => $lcn[$m['id']][$mk], $main); $k = array_count_values(array_filter(array_column($b, 'kuat'))); arsort($k);
  echo '<tr><td class="n">' . e($mk) . '</td><td>' . count(array_filter($b, fn($x) => $x['t'] === 3)) . '</td><td>' . count(array_filter($b, fn($x) => $x['t'] === 2)) . '</td><td>' . e(implode(', ', array_map(fn($n, $j) => "$n ($j)", array_keys($k), $k))) . '</td></tr>'; } ?></tbody></table></div>
<div class="gulir" style="margin-top:12px"><table><thead><tr><th>Nama</th><th>Kelas</th><th>Semua permainan</th><th>Master lab</th><?php foreach ($aturan['mk'] as $mk => $_) echo '<th>' . e($mk) . '</th>'; ?></tr></thead><tbody>
<?php foreach ($main as $m) { echo '<tr><td class="n"><a href="dosen.php?id=' . $m['id'] . '">' . e($m['nama']) . '</a></td><td>' . e($m['kelas']) . '</td><td class="g">' . (($g = gelarKantor($lcn[$m['id']]))[2] !== '' ? '<span class="ok">' . e($g[2]) . '</span>' : "$g[0] dari $g[1]<span class=\"gar\"><i style=\"width:" . intdiv(100 * $g[0], $g[1]) . '%"></i></span>') . '</td><td>' . $masterLab($lcn[$m['id']]) . '</td>'; foreach ($lcn[$m['id']] as $x) echo '<td class="g">' . ($x['kuat'] === '' ? '' : ($x['t'] > 1 ? '<span class="ok">' . ($x['utama'] ? 'Master Utama' : KATA_TINGKAT[$x['t']]) . '</span><br>' : "$x[beres] dari $x[total] lab<br>") . '<span' . ($x['t'] > 1 ? '' : ' class="mut"') . '>' . e($x['kuat']) . '</span>') . '</td>'; echo '</tr>'; } ?></tbody></table></div><?php endif ?>
<?php $main = array_values(array_filter($orang, fn($m) => isset($teka[$m['id']]))); if ($main):
  // Those who found everybody first, the earliest on top; then by how many.
  usort($main, fn($a, $b) => [!$teka[$a['id']]['lengkap'], $teka[$a['id']]['lengkap'] ? ($teka[$a['id']]['urut'] ?: '9') : '', -$teka[$a['id']]['n'], -$teka[$a['id']]['emas'], $a['nama']] <=> [!$teka[$b['id']]['lengkap'], $teka[$b['id']]['lengkap'] ? ($teka[$b['id']]['urut'] ?: '9') : '', -$teka[$b['id']]['n'], -$teka[$b['id']]['emas'], $b['nama']]);
  $tuntasTeka = count(array_filter($main, fn($m) => $teka[$m['id']]['lengkap'])); ?>
<h2 id="teka-teki">Teka-teki kantor</h2><p class="mut"><b><?= $tuntasTeka ?></b> mahasiswa sudah menyelesaikan semua <?= TEKA_TOTAL ?> teka-teki. <?= count($main) - $tuntasTeka ?> lagi sedang mencari.</p>
<div class="gulir"><table><thead><tr><th>Nama</th><th>Kelas</th><th>Ditemukan</th><th>Cap emas</th><th>Selesai semua</th></tr></thead><tbody>
<?php foreach ($main as $m) { $t = $teka[$m['id']]; echo '<tr><td class="n"><a href="dosen.php?id=' . $m['id'] . '">' . e($m['nama']) . '</a></td><td>' . e($m['kelas']) . "</td><td class=\"g\">$t[n] dari " . TEKA_TOTAL . '<span class="gar"><i style="width:' . (int) round(100 * $t['n'] / TEKA_TOTAL) . "%\"></i></span></td><td>$t[emas]</td><td>" . ($t['lengkap'] ? '<span class="ok">Selesai</span>' . ($t['hari'] ? '<br><span class="mut">' . e($t['hari']) . '</span>' : '') : '') . '</td></tr>'; } ?></tbody></table></div><?php else: ?><h2 id="teka-teki">Teka-teki kantor</h2><p class="mut">Belum ada mahasiswa yang menemukan jawaban teka-teki di Kantor Lab Bisnis.</p><?php endif ?>
<?php endif ?>
<details><summary>Rapikan kelas</summary><p style="margin-top:8px">Kelas ditulis sendiri oleh mahasiswa. Penulisan seperti "5 nb" dan "Kelas 5-NB" otomatis menjadi 5NB. Kalau ada yang salah ketik, ganti di sini. Menulis nama kelas yang sudah ada akan menggabungkan keduanya.</p>
<form class="bar" method="post" action="dosen.php"><?php wp_nonce_field('progres-lab') ?><input type="hidden" name="aksi" value="gantikelas"><label>Kelas sekarang<select name="dari"><?php foreach ($semuaKelas as $k) echo '<option>' . e($k) . '</option>'; ?></select></label><label>Diganti menjadi<input name="jadi" maxlength="30" autocomplete="off" required></label><button>Ganti</button></form></details>
<details><summary>Impor jawaban Google Form</summary><p style="margin-top:8px">Di Google Form buka <b>Responses</b>, lalu <b>Download responses (.csv)</b>. File .zip dibuka dulu. Data yang sudah ada tidak dihapus.</p>
<form method="post" enctype="multipart/form-data" action="dosen.php"><?php wp_nonce_field('progres-lab') ?><input type="hidden" name="aksi" value="impor"><p><input type="file" name="csv" accept=".csv,text/csv" aria-label="File CSV"></p><p class="mut">Atau tempel dari Google Sheet, termasuk baris judul:</p><textarea name="teks" aria-label="Isi tabel"></textarea><p><button>Impor</button></p></form></details>
<?php endif ?></main><script>document.querySelectorAll("[data-tanya]").forEach(function(f){f.onsubmit=function(){return confirm(f.dataset.tanya)}})</script></body></html>
