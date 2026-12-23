<?php
/* Used by tes-php.js: replays recorded requests on kelas.php. Command line only. */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__ . '/kelas.php';
$DB = []; $o = [];
foreach (json_decode(file_get_contents($argv[1]), true) as $l) {
    $db = $DB[$l['k']] ??= new class { public array $t = []; function get($k) { return $this->t[$k] ?? []; } function put($k, $r) { $this->t[$k] = $r; } };
    try { $o[] = ['tolak' => null, 'out' => Kelas::jalan($db, $l['a'], $l['p'], ['now' => $l['now'], 'token' => $l['token'], 'kodeBaru' => $l['k']])]; } catch (Tolak $e) { $o[] = ['tolak' => $e->getMessage(), 'out' => null]; }
}
echo json_encode($o, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
