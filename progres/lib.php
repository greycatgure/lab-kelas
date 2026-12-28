<?php
/* Progres Lab: shared server code. Not a page: opened directly it does nothing.
   The database login is in lab-data/config.php, outside the public folder. */
declare(strict_types=1);

const SESI_HARI = 200;            // a device stays signed in this long after its last visit
const DATA_MAKS = 700000;         // largest game save kept, in bytes
const GAGAL_MAKS = 8;             // wrong PINs in a row before a pause
const JEDA_MENIT = 10;

function konfigurasi(): array {
    $f = getenv('LAB_CONFIG') ?: dirname(__DIR__, 3) . '/lab-data/config.php';
    if (!is_file($f)) throw new RuntimeException('config');
    return require $f;
}
function db(): PDO {
    static $p = null;
    if ($p === null) {
        $c = konfigurasi();
        $p = new PDO($c['dsn'], $c['user'], $c['pass'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
        $p->exec("SET time_zone = '+07:00', NAMES utf8mb4");
    }
    return $p;
}
function q(string $sql, array $v = []): PDOStatement { $s = db()->prepare($sql); $s->execute($v); return $s; }

function pasangTabel(): void {
    $e = ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    db()->exec("CREATE TABLE IF NOT EXISTS mahasiswa (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        npm VARCHAR(30) NOT NULL UNIQUE,
        nama VARCHAR(120) NOT NULL,
        kelas VARCHAR(30) NOT NULL DEFAULT '',
        web_umkm VARCHAR(300) NOT NULL DEFAULT '',
        web_pribadi VARCHAR(300) NOT NULL DEFAULT '',
        pin VARCHAR(255) NULL,
        gagal TINYINT UNSIGNED NOT NULL DEFAULT 0,
        jeda_sampai DATETIME NULL,
        dibuat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)$e");
    db()->exec("CREATE TABLE IF NOT EXISTS sesi (
        token CHAR(64) PRIMARY KEY,
        mahasiswa_id INT UNSIGNED NOT NULL,
        dipakai DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY (mahasiswa_id),
        FOREIGN KEY (mahasiswa_id) REFERENCES mahasiswa(id) ON DELETE CASCADE)$e");
    /* One row per student and game: how far now, the best so far, and the save itself. */
    db()->exec("CREATE TABLE IF NOT EXISTS progres (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        mahasiswa_id INT UNSIGNED NOT NULL,
        lab VARCHAR(60) NOT NULL,
        status VARCHAR(10) NOT NULL,
        selesai SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        total SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        skor INT NULL,
        ringkas VARCHAR(200) NOT NULL DEFAULT '',
        terbaik_selesai SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        terbaik_skor INT NULL,
        data MEDIUMTEXT NULL,
        versi INT UNSIGNED NOT NULL DEFAULT 1,
        alat VARCHAR(16) NOT NULL DEFAULT '',
        mulai DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        diperbarui DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        tuntas DATETIME NULL,
        UNIQUE KEY satu (mahasiswa_id, lab),
        KEY (lab),
        FOREIGN KEY (mahasiswa_id) REFERENCES mahasiswa(id) ON DELETE CASCADE)$e");
    /* Every step forward or change, so progress can be followed over time. */
    db()->exec("CREATE TABLE IF NOT EXISTS riwayat (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        mahasiswa_id INT UNSIGNED NOT NULL,
        lab VARCHAR(60) NOT NULL,
        status VARCHAR(10) NOT NULL,
        selesai SMALLINT UNSIGNED NOT NULL,
        total SMALLINT UNSIGNED NOT NULL,
        skor INT NULL,
        ringkas VARCHAR(200) NOT NULL,
        waktu DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY (mahasiswa_id, lab),
        FOREIGN KEY (mahasiswa_id) REFERENCES mahasiswa(id) ON DELETE CASCADE)$e");
    pasangMutu();
    pasangNilai();
    db()->exec("CREATE TABLE IF NOT EXISTS batas (
        kunci CHAR(64) NOT NULL, jam INT UNSIGNED NOT NULL, n INT UNSIGNED NOT NULL DEFAULT 1,
        PRIMARY KEY (kunci, jam))$e");
    /* Agensi Kata, class play: every student, article, mark and so on is one row (agensi-kata/api.php). */
    db()->exec("CREATE TABLE IF NOT EXISTS ak_baris (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        kelas CHAR(40) CHARACTER SET ascii COLLATE ascii_bin NOT NULL, tab VARCHAR(10) CHARACTER SET ascii COLLATE ascii_bin NOT NULL, kunci CHAR(40) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
        isi MEDIUMTEXT NOT NULL, waktu TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY satu (kelas, tab, kunci))$e");
    db()->exec("CREATE TABLE IF NOT EXISTS sesi_dosen (token CHAR(64) PRIMARY KEY, sampai DATETIME NOT NULL)$e");
}
/* What a game is worth for the badges (lencana.js): the best mark, the best of each skill (JSON), the average number of tries, finished or not. */
function pasangMutu(): void {
    db()->exec('CREATE TABLE IF NOT EXISTS mutu (
        mahasiswa_id INT UNSIGNED NOT NULL, lab VARCHAR(60) NOT NULL,
        nilai TINYINT UNSIGNED NOT NULL DEFAULT 0, ahli VARCHAR(500) NOT NULL DEFAULT \'{}\', coba DECIMAL(4,1) NOT NULL DEFAULT 0, tuntas TINYINT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (mahasiswa_id, lab),
        FOREIGN KEY (mahasiswa_id) REFERENCES mahasiswa(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci');
}
/* The lecturer's own marks and notes, one row per student, game and part. Students never get to see them. */
function pasangNilai(): void {
    db()->exec('CREATE TABLE IF NOT EXISTS penilaian (
        mahasiswa_id INT UNSIGNED NOT NULL, lab VARCHAR(60) NOT NULL, bagian VARCHAR(20) NOT NULL DEFAULT \'\',
        nilai TINYINT UNSIGNED NULL, catatan TEXT NOT NULL, diperbarui DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (mahasiswa_id, lab, bagian),
        FOREIGN KEY (mahasiswa_id) REFERENCES mahasiswa(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci');
}
/* The parts of a game that get a mark each. Any other game gets one mark. */
function bagianNilai(string $lab): array { return $lab === SEHARI ? SEHARI_TUGAS : ['' => 'Nilai']; }
/* All marks: [student][game] => ['b' => [part => ['nilai', 'catatan']], 'rata' => average or null, 'n' => parts marked]. */
function penilaian(): array {
    $o = [];
    foreach (q('SELECT mahasiswa_id, lab, bagian, nilai, catatan FROM penilaian') as $r) $o[$r['mahasiswa_id']][$r['lab']]['b'][$r['bagian']] = ['nilai' => $r['nilai'] === null ? null : (int) $r['nilai'], 'catatan' => $r['catatan']];
    foreach ($o as $id => $L) foreach ($L as $l => $x) { $n = array_filter(array_column($x['b'], 'nilai'), fn($v) => $v !== null); $o[$id][$l]['n'] = count($n); $o[$id][$l]['rata'] = $n ? (int) round(array_sum($n) / count($n)) : null; }
    return $o;
}
/* The rules of the badges, from the one place they are written: the JSON at the top of lencana.js. */
function aturanLencana(): array {
    static $a = null;
    if ($a === null) { preg_match('~/\*ATURAN\*/(.*?)/\*AKHIR\*/~s', (string) file_get_contents(__DIR__ . '/lencana.js'), $m); $a = json_decode($m[1] ?? '', true) ?: ['mk' => [], 'lab' => [], 'mahir' => 70, 'master' => 85]; }
    return $a;
}
/* [student][game] => {n, j, c, t}. A missing table means nobody has a badge yet. */
function mutuSemua(string $di = '', array $v = []): array {
    $o = [];
    try {
        foreach (q("SELECT * FROM mutu $di", $v) as $r) $o[(int) $r['mahasiswa_id']][$r['lab']] = ['n' => (int) $r['nilai'], 'j' => (object) (json_decode($r['ahli'], true) ?: []), 'c' => (float) $r['coba'], 't' => (int) $r['tuntas']];
    } catch (PDOException $e) { if ($e->getCode() !== '42S02') throw $e; }
    return $o;
}
/* Keeps the best of what is known and what comes in. The game's own progress is already safe; a badge never stands in its way. */
function simpanMutu(int $id, string $lab, array $m): void {
    $L = aturanLencana()['lab'][$lab] ?? null;
    if (!$L) return;
    try {
        try { $d = mutuSemua('WHERE mahasiswa_id = ? AND lab = ?', [$id, $lab])[$id][$lab] ?? null; if (!$d) q('SELECT 1 FROM mutu LIMIT 0'); }
        catch (PDOException $e) { if ($e->getCode() !== '42S02') throw $e; pasangMutu(); $d = null; }
        $j = []; $lama = (array) ($d['j'] ?? []); $baru = is_array($m['j'] ?? null) ? $m['j'] : [];
        foreach (array_keys($L['j'] ?? []) as $k) $j[$k] = max((int) ($lama[$k] ?? 0), bulat($baru[$k] ?? null, 0, 100) ?? 0);
        $c = is_int($m['c'] ?? null) || is_float($m['c'] ?? null) ? max(0, min(99, (float) $m['c'])) : 0;
        q('REPLACE INTO mutu (mahasiswa_id, lab, nilai, ahli, coba, tuntas) VALUES (?, ?, ?, ?, ?, ?)',
          [$id, $lab, isset($L['j']) ? max($d['n'] ?? 0, bulat($m['n'] ?? null, 0, 100) ?? 0) : 0, json_encode((object) $j), $c ?: ($d['c'] ?? 0), empty($m['t']) && empty($d['t']) ? 0 : 1]);
    } catch (Throwable $e) { error_log('Lencana: ' . get_class($e) . ' ' . $e->getMessage()); }
}
/* One student's badges, the same sums as lencanaMk() in lencana.js: [mk => {t, nilai, beres, total, kuat, jalur, utama, labs}]. */
function lencana(array $semua): array {
    $A = aturanLencana(); $o = [];
    $tingkat = fn(bool $s, $v): int => !$s ? 0 : ($v >= $A['master'] ? 3 : ($v >= $A['mahir'] ? 2 : 1));
    $puncak = function (array $x): ?string { $a = null; foreach ($x as $k => $v) if ($a === null || $v > $x[$a]) $a = $k; return $a; };
    foreach ($A['mk'] as $mk => $M) {
        $labs = []; $nilai = []; $beres = 0; $isi = array_fill_keys(array_keys($M['jalur']), []);
        foreach ($A['lab'] as $l => $L) {
            if ($L['mk'] !== $mk) continue;
            $m = $semua[$l] ?? null; $n = $m['n'] ?? 0; $t = !empty($m['t']); $ahli = (array) ($m['j'] ?? []);
            if (!isset($L['j'])) { $labs[$l] = ['nm' => $L['nm'], 't' => $t ? 1 : 0, 'nilai' => null, 'judul' => '', 'main' => $t]; continue; }
            $j = []; foreach ($L['j'] as $k => $_) $j[$k] = (int) ($ahli[$k] ?? 0);
            $k = $puncak($j); $ada = $j[$k] > 0; $main = $t || $n > 0 || $ada;
            if ($main) foreach ($j as $x => $v) $isi[$L['j'][$x][1]][] = $v;
            $nilai[] = $n; $beres += $t ? 1 : 0; $labs[$l] = ['nm' => $L['nm'], 't' => $tingkat($t, $n), 'nilai' => $n, 'judul' => $ada ? $L['j'][$k][0] : '', 'main' => $main];
        }
        $jalur = array_map(fn($x) => $x ? intdiv(array_sum($x), count($x)) : 0, $isi); $k = $puncak($jalur); $r = $nilai ? intdiv(array_sum($nilai), count($nilai)) : 0;
        $t = $tingkat($beres === count($nilai), $r); $utama = $t === 3 && min($jalur) >= $A['master'];
        $o[$mk] = ['t' => $t, 'nilai' => $r, 'beres' => $beres, 'total' => count($nilai), 'kuat' => $jalur[$k] > 0 ? $M['jalur'][$k][0] : '', 'jalur' => array_combine(array_map(fn($x) => $x[0], $M['jalur']), $jalur), 'utama' => $utama, 'labs' => $labs];
    }
    return $o;
}
/* The title for finishing every game of the office, as kantor() in lencana.js: [n, dari, gelar]. $l: what lencana() gave. */
function gelarKantor(array $l): array {
    $A = aturanLencana(); $n = 0; $dari = 0; $k = null; $semua = true;
    foreach ($l as $mk => $m) { $dari += count($m['labs']); $n += count(array_filter($m['labs'], fn($x) => $x['t'] > 0)); $semua = $semua && $m['t'] === 3; if ($k === null || $m['nilai'] > $l[$k]['nilai']) $k = $mk; }
    return [$n, $dari, $n < $dari || $k === null ? '' : ($semua ? $A['utama'] : $A['mk'][$k]['direktur'])];
}
/* A key that masuk-dosen.php gave out. */
function dosenSah($t): bool { return is_string($t) && preg_match('/^[0-9a-f]{64}$/', $t) && (bool) q('SELECT 1 FROM sesi_dosen WHERE token = ? AND sampai > NOW()', [hash('sha256', $t)])->fetchColumn(); }

/* ---- Cleaning what comes in ---- */
function teks($v, int $maks): string {
    if (!is_string($v) && !is_int($v)) return '';
    $v = (string) $v;
    if (!mb_check_encoding($v, 'UTF-8')) return '';
    $v = trim((string) preg_replace('/[\x00-\x1F\x7F\s]+/u', ' ', $v));
    return mb_substr($v, 0, $maks);
}
function npm($v): string { $v = strtoupper((string) preg_replace('/[\s.\-]+/', '', teks($v, 60))); return preg_match('/^[0-9A-Z]{4,30}$/', $v) ? $v : ''; }
/* One way of writing a class: "5 nb", "5-NB" and "5NB" are the same class. A name in words keeps its spaces. */
function kelas($v): string { $v = (string) preg_replace('/^(KELAS|KLS)[\s.:\-]*(?=\d)/u', '', mb_strtoupper(teks($v, 30))); return preg_match('/^(\d{1,2})[\s.\-]*([A-Z][A-Z\s.\-]{0,5})$/', $v, $m) ? $m[1] . preg_replace('/[\s.\-]+/', '', $m[2]) : $v; }
function tautan($v): string {
    $v = teks($v, 300);
    if ($v !== '' && !preg_match('~^[a-z][a-z0-9+.\-]*:~i', $v)) $v = 'https://' . $v;
    return preg_match('~^https?://[^\s"<>]+\.[^\s"<>]+$~i', $v) ? $v : '';
}
function bulat($v, int $min, int $maks): ?int { return is_int($v) || is_float($v) ? max($min, min($maks, (int) round($v))) : null; }
/* A game is any folder next to this one that holds an index.html. A new game needs no change here. */
const KANTOR = 'kantor';           // the 3D office on the menu page: not a game, but its visits, tasks and story are kept too
function labAda(string $lab): bool {
    if ($lab === KANTOR) return true;
    return (bool) preg_match('/^[a-z0-9][a-z0-9-]{1,58}$/', $lab) && !in_array($lab, ['progres', 'lab-kit', 'papan-skor'], true)
        && is_file(dirname(__DIR__) . "/$lab/index.html");
}
/* Every game that saves progress, played or not, by name: [folder => name]. A page that only holds reading, or the badges, is not one. */
function semuaGame(): array {
    $o = [];
    foreach (glob(dirname(__DIR__) . '/*/index.html') ?: [] as $f) { $l = basename(dirname($f)); if ($l !== 'lencana' && $l !== KANTOR && labAda($l) && str_contains((string) file_get_contents($f), 'progres/progres.js')) $o[$l] = namaLab($l); }
    natcasesort($o); return $o;
}
/* The game's name, from its own page title: "Studio Lintas: ..." gives "Studio Lintas". */
function namaLab(string $lab): string {
    static $m = [];
    if (isset($m[$lab])) return $m[$lab];
    $nama = $lab === KANTOR ? 'Kantor Lab Bisnis' : (string) (aturanLencana()['lab'][$lab]['nm'] ?? '');   // the name on the menu; a game without a badge is named by its own title
    if ($nama === '' && labAda($lab)) {
        $h = (string) file_get_contents(dirname(__DIR__) . "/$lab/index.html", false, null, 0, 6000);
        if (preg_match('~<title>(.*?)</title>~is', $h, $t)) $nama = trim((string) preg_split('/\s*(:|\||\x{2014}|\x{2013}|\x{00B7}| - )\s*/u', html_entity_decode($t[1], ENT_QUOTES, 'UTF-8'))[0]);
    }
    return $m[$lab] = $nama !== '' ? $nama : ucwords(str_replace('-', ' ', $lab));
}
/* At most $maks calls of one kind an hour from one address. The address is kept only as a hash. */
function batasi(string $jenis, int $maks): bool {
    $jam = intdiv(time(), 3600);
    $k = hash('sha256', $jenis . '|' . ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . konfigurasi()['garam']);
    q('INSERT INTO batas (kunci, jam) VALUES (?, ?) ON DUPLICATE KEY UPDATE n = n + 1', [$k, $jam]);
    if (random_int(1, 50) === 1) q('DELETE FROM batas WHERE jam < ?', [$jam - 2]);
    return (int) q('SELECT n FROM batas WHERE kunci = ? AND jam = ?', [$k, $jam])->fetchColumn() <= $maks;
}

/* Sehari Jadi Sekretaris: the best mark of each task and the reasons written last, from the student's own save. */
const SEHARI = 'sehari-sekretaris', SEHARI_TUGAS = ['dokumen' => 'Dokumen bisnis', 'bank' => 'Perbankan', 'mesin' => 'Mesin kantor', 'ruang' => 'Tata ruang', 'gambar' => 'Menilai rancangan'];
function sehari(?string $data): array {
    $k = json_decode((string) $data, true)['k'][SEHARI . '-v1'] ?? null; $s = is_string($k) ? json_decode($k, true) : null; $o = ['nilai' => [], 'alasan' => [], 'n' => 0];
    foreach (SEHARI_TUGAS as $id => $_) {
        $v = $s['best'][$id] ?? null; if (is_int($v) || is_float($v)) $o['nilai'][$id] = max(0, min(100, (int) round($v)));
        $a = $s['tulisan'][$id] ?? $s['alasan'][$id] ?? null; $t = is_array($a) ? teks($a['teks'] ?? '', 700) : '';
        if ($t !== '') { $o['alasan'][$id] = ['teks' => $t, 'n' => max(0, min(3, (int) ($a['n'] ?? 0)))]; $o['n'] += $o['alasan'][$id]['n']; }
    }
    return $o;
}
