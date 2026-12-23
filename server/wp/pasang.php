<?php
/* Run by server/pasang-cepat.sh on the hosting: the fonts, and a WebP copy of every photo so far. */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
ini_set('memory_limit', '512M'); set_time_limit(0);
require $argv[1] . '/wp-load.php';
if (!function_exists('bl_webp')) { fwrite(STDERR, "bl-cepat.php belum terbaca\n"); exit(1); }
$ambil = function ($u) { $r = wp_remote_get($u, ['timeout' => 25, 'user-agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36']); return is_wp_error($r) || wp_remote_retrieve_response_code($r) !== 200 ? '' : wp_remote_retrieve_body($r); };
$d = WP_CONTENT_DIR . '/bl-fonts';
if (!is_file("$d/font.css")) {
    $h = $ambil(home_url('/?asli=' . time()));
    if (preg_match('~https://fonts\.googleapis\.com/css2[^"\'\s>]+~', $h, $m) && ($c = $ambil(html_entity_decode($m[0]))) && strpos($c, 'woff2')) {
        wp_mkdir_p($d); $utuh = true;
        // Indonesian needs the latin sets only. Addresses go in without a host: from the command line it would say http.
        preg_match_all('~/\*\s*([a-z-]+)\s*\*/\s*(@font-face\s*\{.*?\})~s', $c, $b, PREG_SET_ORDER); $css = '';
        foreach ($b as $x) if (in_array($x[1], ['latin', 'latin-ext'], true)) {
            $css .= preg_replace_callback('~https://fonts\.gstatic\.com/[^)\s]+\.woff2~', function ($u) use ($ambil, $d, &$utuh) {
                $n = substr(sha1($u[0]), 0, 16) . '.woff2'; if (!is_file("$d/$n")) { $w = $ambil($u[0]); if (substr($w, 0, 4) !== 'wOF2') { $utuh = false; return $u[0]; } file_put_contents("$d/$n", $w); }
                return wp_make_link_relative(content_url("/bl-fonts/$n")); }, $x[2]);
        }
        if ($utuh && $css) file_put_contents("$d/font.css", preg_replace('/\s+/', ' ', $css));
    }
}
echo 'Font: ' . (is_file("$d/font.css") ? count(glob("$d/*.woff2")) . ' file di situs sendiri' : 'tetap dari Google') . "\n";
$n = $lama = $baru = 0;
foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator(wp_get_upload_dir()['basedir'], FilesystemIterator::SKIP_DOTS)) as $f) {
    $p = $f->getPathname(); if (!preg_match('/\.(jpe?g|png)$/i', $p) || !bl_webp($p)) continue;
    clearstatcache(); $n++; $lama += filesize($p); $baru += filesize("$p.webp");
}
printf("Foto: %d salinan WebP, %.1f MB menjadi %.1f MB\n", $n, $lama / 1048576, $baru / 1048576);
do_action('litespeed_purge_all');
