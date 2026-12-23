<?php
/* Gives the lecturer pages of the class games a key, valid for 14 hours, to
   whoever is signed in to WordPress as an administrator. */
declare(strict_types=1);
require __DIR__ . '/lib.php';
define('DONOTCACHEPAGE', true);
require konfigurasi()['wp'] ?? dirname(__DIR__, 2) . '/wp-load.php';
nocache_headers();
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
if (!is_user_logged_in() || !current_user_can('manage_options')) { echo json_encode(['ok' => false, 'masuk' => wp_login_url()]); exit; }
$kunci = bin2hex(random_bytes(32));
$simpan = function () use ($kunci) { q('INSERT INTO sesi_dosen (token, sampai) VALUES (?, NOW() + INTERVAL 14 HOUR)', [hash('sha256', $kunci)]); q('DELETE FROM sesi_dosen WHERE sampai < NOW()'); };
try { $simpan(); } catch (PDOException $e) { if ($e->getCode() !== '42S02') throw $e; pasangTabel(); $simpan(); }
echo json_encode(['ok' => true, 'kunci' => $kunci]);
