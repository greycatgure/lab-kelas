<?php
/* Plugin Name: Bertliussaza Aman
   Description: Membatasi tebakan kata sandi, menutup daftar nama akun, menambah header keamanan, mencatat login, menyiapkan cache halaman utama, dan mempercepat munculnya teks. Lihat Peralatan > Keamanan Situs. Nonaktifkan plugin ini untuk mematikan semuanya.
   Version: 1.2.1
   Requires PHP: 8.0 */
if (!defined('ABSPATH')) exit;

/* 1. Guessing passwords. One account from one address: BLA_AKUN wrong tries, then a
   pause. One address for all accounts: much higher, a class shares one Wi-Fi. The
   account itself is never closed, so nobody can lock Bert out from elsewhere. */
const BLA_AKUN = 8, BLA_ALAMAT = 80, BLA_JEDA = 900;
function bla_ip(): string { return (string) ($_SERVER['REMOTE_ADDR'] ?? ''); }
function bla_kunci(string $nama): array {
    return ['bla_' . md5('a|' . bla_ip() . '|' . strtolower(trim($nama))) => BLA_AKUN, 'bla_' . md5('i|' . bla_ip()) => BLA_ALAMAT];
}
/* Counted in windows of BLA_JEDA seconds from the first wrong try, so the pause always ends. */
function bla_hitung(string $k): array { $v = get_transient($k); return is_array($v) && $v[1] > time() ? $v : [0, time() + BLA_JEDA]; }
add_filter('authenticate', function ($user, $nama) {
    if (!is_string($nama) || $nama === '') return $user;
    foreach (bla_kunci($nama) as $k => $maks) if (bla_hitung($k)[0] >= $maks)
        return new WP_Error('bla_jeda', 'Terlalu banyak percobaan login. Tunggu ' . (int) ceil(BLA_JEDA / 60) . ' menit, lalu coba lagi.');
    // The same words whether the name or the password is wrong.
    if (is_wp_error($user) && array_intersect($user->get_error_codes(), ['invalid_username', 'invalid_email', 'incorrect_password']))
        return new WP_Error('incorrect_password', 'Nama pengguna atau kata sandi salah.');
    return $user;
}, 99, 2);
add_action('wp_login_failed', function ($nama, $e = null) {
    if ($e instanceof WP_Error && in_array('bla_jeda', $e->get_error_codes(), true)) return;
    foreach (bla_kunci((string) $nama) as $k => $maks) {
        [$n, $sampai] = bla_hitung($k); $n++; set_transient($k, [$n, $sampai], max(1, $sampai - time()));
        if ($n === $maks) bla_catat('jeda', (string) $nama);
    }
}, 10, 2);
add_action('wp_login', function ($nama, $u) {
    delete_transient(array_key_first(bla_kunci((string) $nama)));
    if ($u instanceof WP_User && $u->user_email) delete_transient(array_key_first(bla_kunci($u->user_email)));
    if ($u instanceof WP_User && $u->has_cap('manage_options')) bla_catat('admin', (string) $nama);
}, 10, 2);
function bla_catat(string $jenis, string $nama): void {
    $l = get_option('bla_catatan', []); if (!is_array($l)) $l = [];
    array_unshift($l, [time(), $jenis, mb_substr(sanitize_text_field($nama), 0, 60), bla_ip()]);
    update_option('bla_catatan', array_slice($l, 0, 60), false);
}

/* 2. The list of account names, closed to visitors. Pages by an author stay open. */
add_filter('rest_pre_dispatch', function ($r, $s, $q) {
    return !is_user_logged_in() && preg_match('~^/wp/v2/users(/|$)~i', $q->get_route())
        ? new WP_Error('rest_forbidden', 'Hanya untuk pengguna yang sudah login.', ['status' => 401]) : $r;
}, 10, 3);
remove_action('wp_head', 'wp_generator');
add_filter('the_generator', '__return_empty_string');

/* 3. Headers for every page, the games and cached pages too: through .htaccess. */
function bla_header(): array {
    return ['Strict-Transport-Security' => 'max-age=31536000', 'X-Content-Type-Options' => 'nosniff', 'X-Frame-Options' => 'SAMEORIGIN',
        'Referrer-Policy' => 'strict-origin-when-cross-origin', 'Permissions-Policy' => 'camera=(), microphone=(), geolocation=(), payment=()',
        'Content-Security-Policy' => "frame-ancestors 'self'; object-src 'none'; base-uri 'self'"];
}
function bla_situs(): ?array {
    $r = wp_remote_get(home_url('/?cek=' . wp_generate_password(8, false)), ['timeout' => 25, 'sslverify' => false]);
    return is_wp_error($r) ? null : ['kode' => (int) wp_remote_retrieve_response_code($r), 'header' => wp_remote_retrieve_headers($r)];
}
/* Writes the rules, looks at the site, and puts the old file back when it no longer answers. */
function bla_tulis(bool $pasang): string {
    require_once ABSPATH . 'wp-admin/includes/misc.php'; require_once ABSPATH . 'wp-admin/includes/file.php';
    $f = get_home_path() . '.htaccess'; if (!is_file($f) || !is_writable($f)) return 'File .htaccess tidak bisa ditulis.';
    $lama = (string) file_get_contents($f); $dulu = bla_situs(); $b = [];
    if ($pasang) { $b[] = '<IfModule mod_headers.c>'; foreach (bla_header() as $k => $v) $b[] = "Header always set $k \"$v\""; $b[] = 'Header unset X-Powered-By'; $b[] = 'Header always unset X-Powered-By'; $b[] = '</IfModule>'; }
    if (!insert_with_markers($f, 'Bertliussaza Aman', $b)) { file_put_contents($f, $lama, LOCK_EX); return 'File .htaccess gagal ditulis.'; }
    $kini = bla_situs();
    if ($dulu && $dulu['kode'] < 400 && (!$kini || $kini['kode'] >= 400)) { file_put_contents($f, $lama, LOCK_EX); return 'Situs tidak menjawab dengan aturan baru, jadi aturan lama dikembalikan.'; }
    do_action('litespeed_purge_all'); return '';
}
register_activation_hook(__FILE__, function () { update_option('bla_pesan', bla_tulis(true), false); });
register_deactivation_hook(__FILE__, function () { wp_clear_scheduled_hook('bla_hangat'); wp_clear_scheduled_hook('bla_hangat_segera'); bla_tulis(false); });

/* 4. The page: what is on, and who signed in. */
add_action('admin_menu', function () { add_management_page('Keamanan Situs', 'Keamanan Situs', 'manage_options', 'keamanan-situs', 'bla_halaman'); });
add_filter('plugin_action_links_' . plugin_basename(__FILE__), function ($l) { array_unshift($l, '<a href="' . esc_url(admin_url('tools.php?page=keamanan-situs')) . '">Lihat</a>'); return $l; });
function bla_halaman(): void {
    if (!current_user_can('manage_options')) return;
    $s = bla_situs(); $kurang = [];
    foreach (bla_header() as $k => $_) if (!$s || !isset($s['header'][strtolower($k)])) $kurang[] = $k;
    $admin = get_users(['role' => 'administrator', 'fields' => ['user_login']]); $peran = count_users()['avail_roles'];
    $u = get_site_transient('update_plugins'); $lama = is_object($u) ? count((array) ($u->response ?? [])) : 0;
    $cek = [
        ['Alamat memakai HTTPS', str_starts_with(home_url(), 'https://'), ''],
        ['Header keamanan terpasang', !$kurang, $s ? ($kurang ? 'Belum ada: ' . implode(', ', $kurang) : '') : 'Situs tidak bisa memeriksa dirinya sendiri dari server ini.'],
        ['Tebakan kata sandi dibatasi', true, BLA_AKUN . ' kali salah, lalu jeda ' . (int) (BLA_JEDA / 60) . ' menit.'],
        ['Orang lain tidak bisa mendaftar akun', !get_option('users_can_register'), ''],
        ['Hanya satu administrator', count($admin) === 1, implode(', ', array_map(fn($a) => $a->user_login, $admin))],
        ['Tidak ada akun Editor', empty($peran['editor']), 'Editor bisa memasang skrip di halaman.'],
        ['Editor kode di dasbor dimatikan', defined('DISALLOW_FILE_EDIT') && DISALLOW_FILE_EDIT, ''],
        ['Semua plugin terbaru', !$lama, $lama ? "$lama plugin perlu diperbarui." : ''],
    ];
    echo '<div class="wrap"><h1>Keamanan Situs</h1>'; if ($p = get_option('bla_pesan')) echo '<div class="notice notice-error"><p>' . esc_html($p) . '</p></div>';
    echo '<table class="widefat striped" style="max-width:820px"><tbody>';
    foreach ($cek as [$n, $ok, $ket]) echo '<tr><td style="width:110px"><b style="color:' . ($ok ? '#00713a' : '#b32d2e') . '">' . ($ok ? 'Aman' : 'Periksa') . '</b></td><td>' . esc_html($n) . ($ket !== '' ? '<br><span class="description">' . esc_html($ket) . '</span>' : '') . '</td></tr>';
    echo '</tbody></table><h2>Catatan login</h2><p>Setiap login administrator, dan setiap kali tebakan kata sandi dihentikan. Paling banyak 60 catatan. Kalau ada login yang bukan kamu, segera ganti kata sandi.</p>';
    if ($h = get_option('bla_hangat_akhir')) echo '<p class="description">Cache halaman utama terakhir disiapkan ' . esc_html(wp_date('d/m/Y H:i', $h[0])) . ': ' . (int) $h[1] . ' halaman dibuat baru, ' . (int) $h[2] . ' sudah siap.</p>';
    $l = get_option('bla_catatan', []);
    if (!$l) { echo '<p>Belum ada catatan.</p></div>'; return; }
    echo '<table class="widefat striped" style="max-width:820px"><thead><tr><th>Waktu</th><th>Kejadian</th><th>Akun</th><th>Alamat internet</th></tr></thead><tbody>';
    foreach ($l as [$t, $j, $n, $ip]) echo '<tr><td>' . esc_html(wp_date('d/m/Y H:i', $t)) . '</td><td>' . ($j === 'admin' ? 'Administrator login' : 'Percobaan dihentikan') . '</td><td>' . esc_html($n) . '</td><td>' . esc_html($ip) . '</td></tr>';
    echo '</tbody></table></div>';
}

/* 5. The first visitor after a change waits over a second for a page to be made; the
   next ones get it from the cache. So this opens the main pages itself: once an hour,
   and soon after a post goes live. One at a time and a few only: the server is shared. */
add_action('init', function () { if (!wp_next_scheduled('bla_hangat')) wp_schedule_event(time() + 60, 'hourly', 'bla_hangat'); });
add_action('transition_post_status', function ($baru, $lama, $p) {
    if (($baru === 'publish' || $lama === 'publish') && in_array($p->post_type, ['post', 'page'], true) && !wp_next_scheduled('bla_hangat_segera')) wp_schedule_single_event(time() + 15, 'bla_hangat_segera');
}, 10, 3);
function bla_hangat(): void {
    $a = [home_url('/')]; $mulai = microtime(true); $n = [0, 0];
    foreach (get_pages(['sort_column' => 'menu_order', 'number' => 6]) ?: [] as $h) $a[] = get_permalink($h);
    foreach (get_posts(['numberposts' => 10, 'post_status' => 'publish']) as $h) $a[] = get_permalink($h);
    foreach (array_unique($a) as $u) {
        if (microtime(true) - $mulai > 18) break;
        $r = wp_remote_get($u, ['timeout' => 8, 'sslverify' => false, 'user-agent' => 'BertliussazaCache/1.2', 'headers' => ['Accept-Encoding' => 'gzip, br']]);
        if (is_wp_error($r)) break;
        $n[str_contains((string) wp_remote_retrieve_header($r, 'x-litespeed-cache'), 'hit') ? 1 : 0]++;
    }
    update_option('bla_hangat_akhir', [time(), $n[0], $n[1]], false);
}
add_action('bla_hangat', 'bla_hangat'); add_action('bla_hangat_segera', 'bla_hangat');

/* 6. The first text, as early as possible. The two fonts of the page are asked for at once
   instead of after the styles; the hero moves in but is never invisible; and Google
   Analytics is fetched when the page is ready, not while the text is waiting. */
add_action('wp_head', function () {
    $f = WP_CONTENT_DIR . '/bl-fonts/font.css'; if (!is_file($f)) return;
    preg_match_all('~url\((/[^)\s]+\.woff2)\)[^}]*unicode-range:\s*U\+0000-00FF~', (string) file_get_contents($f), $m);
    foreach (array_slice(array_unique($m[1]), 0, 2) as $u) echo '<link rel="preload" as="font" type="font/woff2" crossorigin href="' . esc_url($u) . "\">\n";
}, 1);
add_action('wp_head', function () { echo "<style id=\"bla-hero\">@keyframes bl-pop{from{transform:translateY(14px) scale(.97)}to{transform:none}}</style>\n"; }, 200);
function bla_analytics(string $h): string {
    return preg_replace_callback('~<script[^>]*\ssrc=(["\'])(https://www\.googletagmanager\.com/gtag/js\?[^"\']+)\1[^>]*></script>~i', function ($m) {
        $u = wp_json_encode(html_entity_decode($m[2]), JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES);
        // On the first touch or scroll, or 2,5 seconds after the page has loaded. Until then gtag() only queues.
        return '<script id="bla-analytics">(function(){var d=0,e=["pointerdown","keydown","scroll","touchstart"];function m(){if(d)return;d=1;e.forEach(function(x){removeEventListener(x,m)});var s=document.createElement("script");s.async=true;s.src=' . $u . ';document.head.appendChild(s)}e.forEach(function(x){addEventListener(x,m,{passive:true})});addEventListener("load",function(){setTimeout(m,2500)})})()</script>';
    }, $h) ?? $h;
}
/* The demo card on the home page: its script (aula.js) fills in four rows. The same rows are
   sent with the page, so the card has its full height at once and nothing below it moves. */
function bla_aula(string $h): string {
    $kosong = '<div class="bl-aula__rows"></div>'; if (!str_contains($h, $kosong)) return $h;
    $b = ''; $no = 0;
    foreach ([['Tim Kopi Kilat', 48.2, 'repeating-linear-gradient(-45deg,#b9f45c 0 12px,#a6e443 12px 24px)'], ['Tim Senja Media', 41.7, '#ff86c8'], ['Tim Ampera Digital', 33.0, '#ffd23f'], ['Tim Pempek Viral', 12.4, '#7aa2ff']] as [$n, $v, $w])
        $b .= '<div class="bl-aula__row"><div class="bl-aula__lbl"><span>' . ++$no . ". $n</span><span>Rp" . number_format($v, 1, ',', '') . ' jt</span></div><div class="bl-aula__track"><div class="bl-aula__fill" style="width:' . round($v / 48.2 * 100) . "%;background:$w\"></div></div></div>";
    return str_replace($kosong, '<div class="bl-aula__rows">' . $b . '</div>', $h);
}
add_action('template_redirect', function () { if (!is_feed() && !is_admin()) ob_start(fn($h) => bla_aula(bla_analytics($h))); }, 0);
