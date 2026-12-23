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
/* The game's name, from its own page title: "Studio Lintas: ..." gives "Studio Lintas". */
function namaLab(string $lab): string {
    static $m = [];
    if (isset($m[$lab])) return $m[$lab];
    $nama = $lab === KANTOR ? 'Kantor Lab Bisnis' : '';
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
