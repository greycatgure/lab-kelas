<?php
/* Agensi Kata: the class server on the hosting's database (it replaced the
   Google Sheet on 23 Dec 2026). Every student, article and mark is a row of its
   own, and changes to one class happen one after another, so two phones saving
   together can never erase each other. The rules are in kelas.php. */
declare(strict_types=1);
require __DIR__ . '/../progres/lib.php';
require __DIR__ . '/kelas.php';
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

/* One class's rows. put() works out what changed and writes only that. */
final class Simpanan {
    private array $isi = [], $asal = []; private string $kelas;
    function __construct(string $kode) { $this->kelas = substr(sha1(Mesin::low($kode)), 0, 40); }
    private static function kunci(string $t, array $r): string {
        $l = [Mesin::class, 'low'];
        return sha1(match ($t) { 'Kelas' => '', 'Siswa' => $l($r['nama']), 'Agensi' => $l($r['agensi']), 'Tawaran' => $r['ronde'] . '|' . $l($r['agensi']), 'Pitch' => $r['ronde'] . '|' . $l($r['juri']) . '|' . $l($r['agensi']),
            'Nilai' => $r['ronde'] . '|' . $l($r['juri']) . '|' . $l($r['penulis']), default => $r['ronde'] . '|' . $l($r['nama']) });
    }
    function get(string $t): array {
        if (!isset($this->isi[$t])) {
            $this->isi[$t] = $this->asal[$t] = [];
            foreach (q('SELECT kunci, isi FROM ak_baris WHERE kelas = ? AND tab = ? ORDER BY id', [$this->kelas, $t]) as $r) { $this->asal[$t][$r['kunci']] = $r['isi']; $this->isi[$t][] = json_decode($r['isi'], true); }
        }
        return $this->isi[$t];
    }
    function put(string $t, array $rows): void {
        $this->get($t); $kini = [];
        foreach ($rows as $r) $kini[self::kunci($t, $r)] = json_encode($r, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR | JSON_PRESERVE_ZERO_FRACTION);
        foreach ($kini as $k => $j) if (($this->asal[$t][$k] ?? null) !== $j) q('INSERT INTO ak_baris (kelas, tab, kunci, isi) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE isi = VALUES(isi)', [$this->kelas, $t, $k, $j]);
        foreach (array_diff_key($this->asal[$t], $kini) as $k => $_) q('DELETE FROM ak_baris WHERE kelas = ? AND tab = ? AND kunci = ?', [$this->kelas, $t, $k]);
        $this->isi[$t] = array_values($rows); $this->asal[$t] = $kini;
    }
}
const KODE_JSON = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE;
function balas(array $d): never { echo json_encode($d, KODE_JSON); exit; }

/* The hosting answers only about three program requests a second for one internet
   address, and a class on one Wi-Fi is one address. Plain files have no such
   limit. So after every change the server writes what each student should see to
   a file, langsung/<hash of the student's key>.json, and the phones read that. */
const LANGSUNG = __DIR__ . '/langsung';
function berkas(string $token): string { return LANGSUNG . '/' . hash('sha256', $token) . '.json'; }
function siarkan(Simpanan $db, array $siswa, string $kode, array $env): void {
    try {
        if (!is_dir(LANGSUNG)) { mkdir(LANGSUNG, 0755, true); file_put_contents(LANGSUNG . '/index.html', ''); }
        foreach ($siswa as $s) {
            try { $d = Kelas::jalan($db, 'state', ['kode' => $kode, 'token' => $s['token']], $env); unset($d['now']); $d = ['ok' => true, 'data' => $d]; }
            catch (Tolak $e) { $d = ['ok' => false, 'refused' => true, 'jenis' => $e->jenis, 'error' => $e->getMessage()]; }
            $f = berkas((string) $s['token']); $j = json_encode($d, KODE_JSON); if (is_file($f) && file_get_contents($f) === $j) continue;
            $b = $f . '.' . bin2hex(random_bytes(4)); if (file_put_contents($b, $j) === false || !chmod($b, 0644) || !rename($b, $f)) throw new RuntimeException('langsung');
        }
    } catch (Throwable $e) { error_log('Agensi Kata, berkas: ' . $e->getMessage()); }   // the phones also ask this page itself once a minute
}
function jalankan(string $aksi, array $p): array {
    $now = Kelas::iso(new DateTimeImmutable()); $env = ['now' => $now];
    if ($aksi === 'classes' || in_array($aksi, Kelas::DOSEN, true)) if (!dosenSah($p['kodeDosen'] ?? null)) Kelas::tolak('Masuk dulu sebagai dosen.', 'dosen');
    if ($aksi === 'classes') {
        $n = q("SELECT kelas, COUNT(*) FROM ak_baris WHERE tab = 'Siswa' GROUP BY kelas")->fetchAll(PDO::FETCH_KEY_PAIR); $o = [];
        foreach (q("SELECT kelas, isi FROM ak_baris WHERE tab = 'Kelas' ORDER BY id") as $r) { $k = json_decode($r['isi'], true); $o[] = ['kode' => $k['kode'], 'ronde' => $k['ronde'], 'tahap' => $k['tahap'], 'dibuat' => $k['dibuat'], 'tutup' => $k['tutup'], 'siswa' => (int) ($n[$r['kelas']] ?? 0)]; }
        return $o;
    }
    $kode = mb_strtoupper(Kelas::txt($p['kode'] ?? ''), 'UTF-8');
    if ($aksi === 'createClass') { if ($kode === '') $kode = 'AK' . random_int(1000, 9999); if (mb_strlen($kode) > 30) Kelas::tolak('Kode kelas paling panjang 30 huruf.'); $env['kodeBaru'] = $kode; }
    $token = is_string($p['token'] ?? null) ? $p['token'] : '';
    if ($aksi === 'createClass') foreach (glob(LANGSUNG . '/*.json') ?: [] as $f) if (filemtime($f) < time() - 200 * 86400) @unlink($f);
    $p['kode'] = $kode; $db = new Simpanan($kode); $baru = $aksi === 'state' && $token !== '' && !is_file(berkas($token)); $tulis = $baru || in_array($aksi, Kelas::TULIS, true); $kunci = 'ak_' . substr(sha1($kode), 0, 40);
    if ($tulis && (int) q('SELECT GET_LOCK(?, 15)', [$kunci])->fetchColumn() !== 1) throw new RuntimeException('lock');
    try {
        db()->exec('START TRANSACTION WITH CONSISTENT SNAPSHOT');
        $dulu = $aksi === 'deleteClass' ? $db->get('Siswa') : [];
        $o = Kelas::jalan($db, $aksi, $p, $env); db()->exec('COMMIT');
        if ($tulis && $aksi !== 'createClass') {   // still inside the class's lock, so files never go back in time
            $S = $dulu ?: $db->get('Siswa'); $milik = in_array($aksi, ['save', 'rate', 'vote', 'state'], true);   // these change only the student's own screen
            siarkan($db, $milik ? array_filter($S, fn($s) => $s['token'] === $token) : $S, $kode, $env);
        }
        return $o;
    } catch (Throwable $e) { if (db()->inTransaction()) db()->exec('ROLLBACK'); throw $e; } finally { if ($tulis) q('SELECT RELEASE_LOCK(?)', [$kunci])->fetchColumn(); }
}
try {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { http_response_code(405); balas(['ok' => false, 'error' => 'Halaman ini hanya untuk permainan.']); }
    $mentah = (string) file_get_contents('php://input', false, null, 0, 400000);
    // Half an emoji (text cut in the middle) is legal in JavaScript but not here.
    $mentah = (string) preg_replace('/(?<!\\\\)((?:\\\\\\\\)*)(?:\\\\u[dD][89abAB][0-9a-fA-F]{2}(?!\\\\u[dD][c-fC-F])|(?<!\\\\u[dD][89abAB][0-9a-fA-F]{2})\\\\u[dD][c-fC-F][0-9a-fA-F]{2})/', '$1\\ufffd', $mentah);
    $in = json_decode($mentah, true); if (!is_array($in) || !is_string($in['action'] ?? null)) balas(['ok' => false, 'refused' => true, 'error' => 'Permintaan tidak bisa dibaca.']);
    $p = is_array($in['params'] ?? null) ? $in['params'] : [];
    try { $o = jalankan($in['action'], $p); }
    catch (PDOException $e) { if ($e->getCode() !== '42S02') throw $e; pasangTabel(); $o = jalankan($in['action'], $p); }   // first use: make the tables
    balas(['ok' => true, 'data' => $o]);
} catch (Tolak $e) { balas(['ok' => false, 'refused' => true, 'jenis' => $e->jenis, 'error' => $e->getMessage()]);
} catch (Throwable $e) {
    error_log('Agensi Kata: ' . get_class($e) . ' ' . $e->getMessage() . ' @' . basename($e->getFile()) . ':' . $e->getLine()); http_response_code(500);
    balas(['ok' => false, 'refused' => false, 'error' => 'Server sedang sibuk. Coba lagi sebentar lagi.']);
}
