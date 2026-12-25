<?php
/* Progres Lab: what the games talk to. One POST with JSON in, JSON out.
   hidup, masuk (sign in or register), keluar, lihat, simpan, ambil. */
declare(strict_types=1);
require __DIR__ . '/lib.php';
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function jawab(array $d, int $kode = 200): void { http_response_code($kode); echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function tolak(string $pesan, int $kode = 400, string $jenis = ''): void { jawab(['ok' => false, 'pesan' => $pesan, 'jenis' => $jenis], $kode); }

function masuk(array $in): void {
    $npm = npm($in['npm'] ?? ''); $pin = is_string($in['pin'] ?? null) ? $in['pin'] : '';
    if ($npm === '') tolak('NPM belum benar. Tulis angka dan huruf saja.');
    if (!preg_match('/^[0-9]{6}$/', $pin)) tolak('PIN harus 6 angka.');
    if (!batasi('masuk', 400)) tolak('Terlalu banyak percobaan dari jaringan ini. Coba lagi sejam lagi.', 429);
    $m = q('SELECT *, jeda_sampai > NOW() AS dijeda FROM mahasiswa WHERE npm = ?', [$npm])->fetch();
    if ($m && $m['pin'] !== null) {
        if ($m['dijeda']) tolak('PIN salah beberapa kali. Tunggu ' . JEDA_MENIT . ' menit, atau minta dosen menghapus PIN lama.', 429);
        if (!password_verify($pin, $m['pin'])) {
            q('UPDATE mahasiswa SET jeda_sampai = IF(gagal + 1 >= ?, NOW() + INTERVAL ' . JEDA_MENIT . ' MINUTE, NULL), gagal = IF(gagal + 1 >= ?, 0, gagal + 1) WHERE id = ?', [GAGAL_MAKS, GAGAL_MAKS, $m['id']]);
            tolak('PIN salah untuk NPM ini. Lupa PIN? Minta dosen menghapusnya.', 403);
        }
        q('UPDATE mahasiswa SET gagal = 0, jeda_sampai = NULL WHERE id = ?', [$m['id']]);
        $id = (int) $m['id']; $nama = $m['nama']; $kelas = $m['kelas']; $baru = false;
    } else {
        $nama = teks($in['nama'] ?? '', 120); $kelas = strtoupper(teks($in['kelas'] ?? '', 30));
        if (mb_strlen($nama) < 3 || $kelas === '') {
            if (empty($in['daftar'])) tolak('NPM ini belum terdaftar. Isi nama dan kelas untuk mendaftar.', 404, 'daftar');
            tolak('Isi nama lengkap dan kelas.');
        }
        $h = password_hash($pin, PASSWORD_DEFAULT);
        if ($m) q("UPDATE mahasiswa SET nama = ?, kelas = ?, pin = ?, gagal = 0, jeda_sampai = NULL WHERE id = ? AND pin IS NULL", [$nama, $kelas, $h, $m['id']]);
        else {
            try { q('INSERT INTO mahasiswa (npm, nama, kelas, pin) VALUES (?, ?, ?, ?)', [$npm, $nama, $kelas, $h]); }
            catch (PDOException $e) { if ($e->getCode() === '23000') tolak('NPM ini baru saja didaftarkan. Coba masuk lagi.'); throw $e; }
        }
        $id = (int) q('SELECT id FROM mahasiswa WHERE npm = ?', [$npm])->fetchColumn(); $baru = true;
    }
    $token = bin2hex(random_bytes(32));
    q('INSERT INTO sesi (token, mahasiswa_id) VALUES (?, ?)', [hash('sha256', $token), $id]);
    q('DELETE FROM sesi WHERE dipakai < NOW() - INTERVAL ' . SESI_HARI . ' DAY');
    jawab(['ok' => true, 'token' => $token, 'npm' => $npm, 'nama' => $nama, 'kelas' => $kelas, 'baru' => $baru]);
}
function siapa(array $in): int {
    $t = is_string($in['token'] ?? null) ? $in['token'] : '';
    if (!preg_match('/^[0-9a-f]{64}$/', $t)) tolak('Masuk dulu.', 401, 'masuk');
    $h = hash('sha256', $t);
    $id = q('SELECT mahasiswa_id FROM sesi WHERE token = ? AND dipakai > NOW() - INTERVAL ' . SESI_HARI . ' DAY', [$h])->fetchColumn();
    if ($id === false) tolak('Masuk lagi untuk menyimpan progres.', 401, 'masuk');
    q('UPDATE sesi SET dipakai = NOW() WHERE token = ? AND dipakai < NOW() - INTERVAL 1 HOUR', [$h]);
    return (int) $id;
}
function alat(array $in): string { return is_string($in['alat'] ?? null) && preg_match('/^[0-9a-f]{16}$/', $in['alat']) ? $in['alat'] : ''; }
function daftarVersi(int $id, string $alat): array {
    $o = [];
    foreach (q('SELECT lab, versi, alat, ringkas, status, selesai, total, skor, data IS NOT NULL AS ada FROM progres WHERE mahasiswa_id = ?', [$id]) as $r)
        $o[$r['lab']] = ['versi' => (int) $r['versi'], 'ringkas' => $r['ringkas'], 'status' => $r['status'], 'selesai' => (int) $r['selesai'], 'total' => (int) $r['total'], 'skor' => $r['skor'] === null ? null : (int) $r['skor'], 'ada' => (bool) $r['ada'], 'lain' => $r['alat'] !== $alat];
    foreach (mutuSemua('WHERE mahasiswa_id = ?', [$id])[$id] ?? [] as $l => $m) if (isset($o[$l])) $o[$l]['mutu'] = $m;
    return $o;
}
function simpan(int $id, array $in): void {
    $lab = is_string($in['lab'] ?? null) ? $in['lab'] : '';
    if (!labAda($lab)) tolak('Permainan ini tidak dikenal.');
    $status = $in['status'] ?? '';
    if (!in_array($status, ['jalan', 'selesai'], true)) tolak('Status tidak dikenal.');
    $total = bulat($in['total'] ?? 0, 0, 1000) ?? 0; $selesai = min(bulat($in['selesai'] ?? 0, 0, 1000) ?? 0, $total);
    $skor = bulat($in['skor'] ?? null, -1000000, 1000000); $ringkas = teks($in['ringkas'] ?? '', 200);
    $data = is_string($in['data'] ?? null) && strlen($in['data']) <= DATA_MAKS && json_decode($in['data']) !== null ? $in['data'] : null;
    $p = db(); $p->beginTransaction();
    $l = q('SELECT status, selesai, total, skor, ringkas, versi, alat, data IS NOT NULL AS ada FROM progres WHERE mahasiswa_id = ? AND lab = ? FOR UPDATE', [$id, $lab])->fetch();
    // Newer progress from another device is never overwritten unseen; the page asks the student which one to keep.
    if ($l && $l['ada'] && $l['alat'] !== alat($in) && (bulat($in['dasar'] ?? 0, 0, PHP_INT_MAX) ?? 0) < (int) $l['versi']) { $p->rollBack(); tolak('Ada progres yang lebih baru dari perangkat lain.', 409, 'bentrok'); }
    q("INSERT INTO progres (mahasiswa_id, lab, status, selesai, total, skor, ringkas, terbaik_selesai, terbaik_skor, data, alat, tuntas)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, IF(? = 'selesai', NOW(), NULL))
       ON DUPLICATE KEY UPDATE status = VALUES(status), selesai = VALUES(selesai), total = VALUES(total), skor = VALUES(skor), ringkas = VALUES(ringkas),
         terbaik_selesai = GREATEST(terbaik_selesai, VALUES(selesai)),
         terbaik_skor = CASE WHEN VALUES(skor) IS NULL THEN terbaik_skor WHEN terbaik_skor IS NULL THEN VALUES(skor) ELSE GREATEST(terbaik_skor, VALUES(skor)) END,
         data = VALUES(data), alat = VALUES(alat), versi = versi + 1, diperbarui = NOW(), tuntas = COALESCE(tuntas, VALUES(tuntas))",
      [$id, $lab, $status, $selesai, $total, $skor, $ringkas, $selesai, $skor, $data, alat($in), $status]);
    if (!$l || $l['status'] !== $status || (int) $l['selesai'] !== $selesai || $l['ringkas'] !== $ringkas || ($l['skor'] === null ? null : (int) $l['skor']) !== $skor)
        q('INSERT INTO riwayat (mahasiswa_id, lab, status, selesai, total, skor, ringkas) VALUES (?, ?, ?, ?, ?, ?, ?)', [$id, $lab, $status, $selesai, $total, $skor, $ringkas]);
    $v = (int) q('SELECT versi FROM progres WHERE mahasiswa_id = ? AND lab = ?', [$id, $lab])->fetchColumn();
    $p->commit();
    if (is_array($in['mutu'] ?? null)) simpanMutu($id, $lab, $in['mutu']);
    jawab(['ok' => true, 'versi' => $v, 'data' => $data !== null]);
}

try {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') tolak('Halaman ini hanya untuk permainan.', 405);
    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 2 * DATA_MAKS) tolak('Terlalu besar.', 413);
    $in = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($in)) tolak('Permintaan tidak terbaca.');
    switch ($in['aksi'] ?? '') {
        case 'hidup': db(); jawab(['ok' => true]);
        case 'masuk': masuk($in);
        case 'keluar': siapa($in); q('DELETE FROM sesi WHERE token = ?', [hash('sha256', $in['token'])]); jawab(['ok' => true]);
        case 'lihat': jawab(['ok' => true, 'lab' => (object) daftarVersi(siapa($in), alat($in))]);
        case 'simpan': simpan(siapa($in), $in);
        case 'ambil':
            $r = q('SELECT data, versi FROM progres WHERE mahasiswa_id = ? AND lab = ?', [siapa($in), is_string($in['lab'] ?? null) ? $in['lab'] : ''])->fetch();
            if (!$r || $r['data'] === null) tolak('Belum ada simpanan.', 404);
            jawab(['ok' => true, 'data' => $r['data'], 'versi' => (int) $r['versi']]);
        default: tolak('Permintaan tidak dikenal.');
    }
} catch (Throwable $e) {
    error_log('Progres Lab: ' . get_class($e) . ' ' . $e->getMessage() . ' @' . $e->getLine());
    tolak('Server sedang bermasalah. Progresmu tetap aman di perangkat ini.', 500);
}
