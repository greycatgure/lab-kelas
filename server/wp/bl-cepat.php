<?php
/* Plugin Name: Bertliussaza Cepat
   Description: Foto WebP, font dari situs sendiri, feed yang tidak perlu dimatikan, dan tanda "sponsored" untuk tautan afiliasi. Dipasang oleh server/pasang-cepat.sh; hapus file ini untuk mematikan semuanya. */
if (!defined('ABSPATH')) exit;

/* 1. Photos. Beside photo.jpg the hosting keeps photo.jpg.webp; uploads/.htaccess
   sends that one to browsers that can read it. The original is never touched. */
function bl_webp($f) {
    if (!preg_match('/\.(jpe?g|png)$/i', $f) || !is_file($f) || !function_exists('imagewebp')) return false;
    $w = $f . '.webp'; if (is_file($w) && filemtime($w) >= filemtime($f)) return true;
    $u = @getimagesize($f); if (!$u || $u[0] * $u[1] > 25000000) return false;
    $g = $u[2] === IMAGETYPE_JPEG ? @imagecreatefromjpeg($f) : ($u[2] === IMAGETYPE_PNG ? @imagecreatefrompng($f) : false);
    if (!$g) return false;
    if (!imageistruecolor($g)) imagepalettetotruecolor($g);
    imagealphablending($g, false); imagesavealpha($g, true);
    $ok = @imagewebp($g, $w . '.baru', 80); unset($g);
    if (!$ok || !filesize($w . '.baru') || filesize($w . '.baru') > filesize($f) * 0.95) { @unlink($w . '.baru'); return false; }
    return rename($w . '.baru', $w);
}
add_filter('wp_generate_attachment_metadata', function ($m, $id) {
    try {
        $f = get_attached_file($id); if (!$f) return $m;
        bl_webp($f); foreach ((array) ($m['sizes'] ?? []) as $s) if (!empty($s['file'])) bl_webp(dirname($f) . '/' . $s['file']);
    } catch (Throwable $e) { error_log('bl-cepat: ' . $e->getMessage()); }
    return $m;
}, 20, 2);
add_filter('wp_delete_file', function ($f) { if (is_string($f) && preg_match('/\.(jpe?g|png)$/i', $f) && is_file($f . '.webp')) @unlink($f . '.webp'); return $f; });

/* 2. Fonts from this site, and small style files inside the page: nothing to wait for before the text shows. */
add_filter('style_loader_tag', function ($tag, $handle, $href) {
    if (is_admin()) return $tag;
    if (strpos($href, 'fonts.googleapis.com/css') !== false) {
        $c = WP_CONTENT_DIR . '/bl-fonts/font.css';
        return is_file($c) ? '<style id="bl-font">' . file_get_contents($c) . "</style>\n" : $tag;
    }
    $a = content_url('/themes/'); if (strpos($href, $a) !== 0) return $tag;
    $f = WP_CONTENT_DIR . '/themes/' . strtok(substr($href, strlen($a)), '?');
    if (strpos($f, '..') !== false || !is_file($f) || filesize($f) > 40000) return $tag;
    $c = file_get_contents($f); return preg_match('/url\(|@import|<\//i', $c) ? $tag : '<style id="' . esc_attr($handle) . '-css">' . $c . "</style>\n";
}, 20, 3);
add_filter('styles_inline_size_limit', function () { return 60000; });
add_filter('wp_resource_hints', function ($u) {
    if (!is_file(WP_CONTENT_DIR . '/bl-fonts/font.css')) return $u;
    return array_filter($u, function ($x) { return !preg_match('/fonts\.(googleapis|gstatic)\.com/', is_array($x) ? ($x['href'] ?? '') : $x); });
}, 99);

/* 3. Feeds nobody reads cost Google visits that the articles need. The main feed stays. */
foreach (['post_comments', 'category', 'tag', 'tax', 'author', 'search', 'post_type_archive'] as $x) add_filter('feed_links_extra_show_' . $x . '_feed', '__return_false');
add_filter('feed_links_show_comments_feed', '__return_false');
add_action('template_redirect', function () {
    if (!is_feed()) return;
    if (is_singular()) $ke = get_permalink(get_queried_object_id());
    elseif (is_author()) $ke = get_author_posts_url(get_queried_object_id());
    elseif (is_category() || is_tag()) $ke = get_term_link(get_queried_object());
    elseif (is_comment_feed() || is_search()) $ke = home_url('/');
    else { header('X-Robots-Tag: noindex, follow'); return; }
    if (is_string($ke) && $ke) { wp_safe_redirect($ke, 301); exit; }
}, 1);

/* 4. Google asks for rel="sponsored" on affiliate links. */
add_filter('the_content', function ($h) {
    return preg_replace_callback('/<a\s[^>]*href=(["\'])https?:\/\/(?:[a-z0-9.-]+\.)?(?:s\.shopee\.co\.id|shp\.ee|shope\.ee|vt\.tokopedia\.com|tokopedia\.link|s\.lazada\.co\.id|atid\.me)\/[^>]*>/i', function ($m) {
        $t = $m[0];
        if (!preg_match('/\srel=(["\'])(.*?)\1/i', $t, $r)) return substr($t, 0, -1) . ' rel="sponsored nofollow">';
        $k = array_unique(array_merge(preg_split('/\s+/', trim($r[2]), -1, PREG_SPLIT_NO_EMPTY), ['sponsored', 'nofollow']));
        return str_replace($r[0], ' rel="' . esc_attr(implode(' ', $k)) . '"', $t);
    }, $h) ?? $h;
}, 99);
