<?php
/* Creates the tables. Command line only: php progres/tabel.php. Safe to run again. */
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__ . '/lib.php';
pasangTabel();
echo "Tabel siap: ", implode(', ', db()->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN)), "\n";
