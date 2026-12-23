<?php
/* Agensi Kata: the scoring engine. A line-by-line translation of engine.js.
   Change both together; tes-php.js compares them on hundreds of requests. */
declare(strict_types=1);

final class Mesin {
    // White space as JavaScript's \s has it.
    const S = '\x09-\x0d\x20\xa0\x{1680}\x{2000}-\x{200a}\x{2028}\x{2029}\x{202f}\x{205f}\x{3000}\x{feff}';
    const KPI = ['impressions', 'conversions', 'engagement', 'trust'];
    const CTR = [0.28, 0.15, 0.11, 0.08, 0.06, 0.05, 0.04, 0.03, 0.025, 0.02];

    static function low($s): string { return mb_strtolower((string) $s, 'UTF-8'); }
    static function trim(string $s): string { return (string) preg_replace('/^[' . self::S . ']+|[' . self::S . ']+$/u', '', $s); }
    static function pisah(string $s): array { return preg_split('/[' . self::S . ']+/u', $s); }
    static function kata($s): array { preg_match_all('/[a-z0-9\x{e0}-\x{ff}]+/u', self::low($s), $m); return $m[0]; }
    static function kalimat($s): array { return array_values(array_filter(array_map([self::class, 'trim'], preg_split('/[.!?]+[' . self::S . ']|\n+/u', (string) $s)), fn($x) => count(self::pisah($x)) > 2)); }
    static function clamp($x, $a, $b) { return max($a, min($b, $x)); }
    static function bulat($x): int { return (int) floor($x + 0.5); }
    static function panjang($s): int { return intdiv(strlen(mb_convert_encoding((string) $s, 'UTF-16BE', 'UTF-8')), 2); }
    static function ada(string $h, string $n): bool { return $n === '' || str_contains($h, $n); }
    static function benar($v): bool { return !($v === null || $v === false || $v === '' || $v === 0 || $v === 0.0); }
    // Number.prototype.toFixed: correct on the exact value, halves away from zero.
    static function tetap($x, int $d): string {
        $s = sprintf('%.50F', abs($x)); [$i, $f] = explode('.', $s);
        $r = sprintf('%.' . $d . 'F', abs($x));
        if ($f[$d] === '5' && trim(substr($f, $d + 1), '0') === '') { $n = (string) ((int) ($i . substr($f, 0, $d)) + 1); $n = str_pad($n, $d + 1, '0', STR_PAD_LEFT); $r = $d ? substr($n, 0, -$d) . '.' . substr($n, -$d) : $n; }
        return ($x < 0 ? '-' : '') . $r;
    }
    static function rng(int $seed): Closure { $s = ($seed & 0xFFFFFFFF) ?: 1; return function () use (&$s) { $s = ($s * 1664525 + 1013904223) & 0xFFFFFFFF; return $s / 4294967296; }; }
    static function hitungFrasa($text, $ph): int { if (!self::benar($ph)) return 0; $t = ' ' . implode(' ', self::kata($text)) . ' '; $p = ' ' . implode(' ', self::kata($ph)) . ' '; $n = 0; $i = 0; while (($i = strpos($t, $p, $i)) !== false) { $n++; $i += strlen($p) - 1; if ($i >= strlen($t)) break; } return $n; }
    static function punyaFrasa($t, $p): bool { return self::hitungFrasa($t, $p) > 0; }
    static function tubuh($body): array {
        $S = self::S; $lines = explode("\n", (string) $body); $heads = $rest = [];
        foreach ($lines as $l) if (preg_match("/^#{2,3}[$S]+/u", $l)) $heads[] = (string) preg_replace("/^#+[$S]+/u", '', $l); else $rest[] = $l;
        $text = implode("\n", $rest);
        return ['heads' => $heads, 'text' => $text, 'paras' => array_values(array_filter(array_map([self::class, 'trim'], preg_split("/\n[$S]*\n/u", $text)), fn($p) => $p !== ''))];
    }
    static function cocok(array $b, $kw): array {
        $k = implode(' ', self::kata($kw));
        if ($k === '') return ['f' => 0, 'label' => 'Belum memilih kata kunci'];
        if ($k === implode(' ', self::kata($b['kw']['main']))) return ['f' => 1, 'label' => 'Kata kunci utama'];
        foreach ($b['kw']['variants'] as $v) if ($k === implode(' ', self::kata($v[0]))) return ['f' => self::clamp(0.55 + 0.35 * $v[1] / $b['kw']['vol'], 0.55, 0.85), 'label' => 'Varian kata kunci'];
        $main = self::kata($b['kw']['main']); $o = count(array_filter(self::kata($k), fn($w) => in_array($w, $main, true))) / count($main);
        return $o >= 0.5 ? ['f' => 0.45, 'label' => 'Mirip kata kunci utama'] : ['f' => 0.2, 'label' => 'Kata kunci jarang dicari'];
    }
    static function seo(array $post, array $b, array $riset): array {
        $kw = self::trim(self::low($post['kw'])); $P = self::tubuh($post['body']); $all = $P['text'] . "\n" . $post['faqA'];
        $W = count(self::kata($all)); $checks = []; $koma = fn($x) => str_replace('.', ',', self::tetap($x, 1));
        $add = function ($name, $pts, $max, $tip) use (&$checks) { $checks[] = ['name' => $name, 'pts' => $pts, 'max' => $max, 'ok' => $pts >= $max * 0.99, 'tip' => $tip]; };
        $lt = self::low($post['title']); $pos = $kw === '' ? 0 : strpos($lt, $kw); $ti = $pos === false ? -1 : self::panjang(substr($lt, 0, $pos));
        $tl = self::panjang($post['title']); $ml = self::panjang($post['meta']);
        $add('Kata kunci di awal judul', $kw !== '' && $ti >= 0 ? ($ti <= $tl * 0.5 ? 15 : 9) : 0, 15, 'Letakkan kata kunci di paruh pertama judul SEO.');
        $add('Panjang judul 30–60 karakter', $tl >= 30 && $tl <= 60 ? 7.5 : ($tl > 0 ? 3 : 0), 7.5, 'Judul terlalu ' . ($tl > 60 ? 'panjang: akan terpotong di Google.' : 'pendek.'));
        $add('Meta 120–155 karakter + kata kunci', ($ml >= 120 && $ml <= 160 ? 4 : ($ml > 0 ? 1.5 : 0)) + ($kw !== '' && self::punyaFrasa($post['meta'], $kw) ? 3.5 : 0), 7.5, 'Meta description: 120–155 karakter dan memuat kata kunci.');
        $add('Kata kunci di paragraf pertama', $kw !== '' && $P['paras'] && self::punyaFrasa($P['paras'][0], $kw) ? 10 : 0, 10, 'Sebutkan kata kunci di paragraf pembuka.');
        $kwW = self::kata($kw); $nh = count($P['heads']); $sub = false;
        foreach ($P['heads'] as $h) { $lh = self::low($h); if ($kwW && count(array_filter($kwW, fn($w) => str_contains($lh, $w))) >= ceil(count($kwW) / 2)) { $sub = true; break; } }
        $add('Subjudul (##) memakai kata kunci', ($nh >= 2 ? 5 : $nh * 2) + ($sub ? 5 : 0), 10, 'Buat minimal 2 subjudul dengan awalan ## dan pakai kata kunci di salah satunya.');
        $dens = $W && $kwW ? self::hitungFrasa($all, $kw) * count($kwW) / $W * 100 : 0;
        $add('Kepadatan kata kunci 0,5–2,5%', $dens > 3.5 ? -5 : ($dens >= 0.5 && $dens <= 2.5 ? 10 : ($dens > 0 ? 5 : 0)), 10, $dens > 3.5 ? 'Terlalu sering mengulang kata kunci (keyword stuffing): Google dan AI justru menurunkan halaman ini.' : 'Kepadatan ' . $koma($dens) . '%.');
        $fs = self::kalimat($post['faqA'])[0] ?? ''; $lfs = self::low($fs); $qW = array_filter(self::kata($post['faqQ']), fn($w) => mb_strlen($w) > 3); $kena = false;
        foreach ($qW as $w) if (str_contains($lfs, $w)) { $kena = true; break; }
        $add('FAQ: jawaban langsung di kalimat pertama', $post['faqA'] !== '' && count(self::pisah($fs)) <= 35 && $kena ? 15 : ($post['faqA'] !== '' ? 6 : 0), 15, 'Jawab pertanyaan FAQ langsung di kalimat pertama (maks. 35 kata).');
        $S = self::kalimat($P['text']); $avgS = $S ? array_sum(array_map(fn($s) => count(self::pisah($s)), $S)) / count($S) : 0; $avgP = $P['paras'] ? count($S) / count($P['paras']) : 0;
        $add('Mudah dibaca', ($avgS && $avgS <= 20 ? 8 : ($avgS <= 25 ? 4 : 0)) + ($avgP && $avgP <= 4 ? 7 : ($avgP <= 6 ? 3 : 0)), 15, 'Kalimat rata-rata ' . self::bulat($avgS) . ' kata, paragraf rata-rata ' . $koma($avgP) . ' kalimat.');
        $semua = $all . ' ' . implode(' ', $P['heads']); $cov = count(array_filter($b['subtopics'], fn($t) => self::punyaFrasa($semua, $t))); $ns = count($b['subtopics']);
        $add('Membahas subtopik yang dicari', self::bulat($cov / $ns * 10), 10, "$cov dari $ns subtopik dibahas" . (!empty($riset['serp']) ? '.' : '. Beli snapshot 10 besar untuk melihat daftarnya.'));
        $raw = 0; foreach ($checks as $c) $raw += $c['pts'];
        if (!empty($riset['paa'])) { $lq = self::low($post['faqQ']); foreach ($b['paa'] as $q) if (count(array_filter(self::kata($q), fn($w) => mb_strlen($w) > 3 && str_contains($lq, $w))) >= 3) { $raw += 5; $checks[] = ['name' => 'FAQ menjawab pertanyaan nyata pencari', 'pts' => 5, 'max' => 5, 'ok' => true, 'tip' => '']; break; } }
        $m = self::cocok($b, $post['kw']); $lenF = self::clamp($W / 300, 0.4, 1);
        return ['score' => self::clamp(self::bulat($raw * (0.55 + 0.45 * $m['f']) * $lenF), 0, 100), 'checks' => $checks, 'match' => $m, 'words' => $W, 'avgSent' => $avgS, 'coverage' => $cov, 'density' => $dens, 'lenF' => $lenF];
    }
    static function juri(array $post, array $b, array $seo, array $riset, Closure $rand, $request): array {
        $P = self::tubuh($post['body']); $all = self::low($P['text'] . ' ' . $post['faqA'] . ' ' . $post['cta']); $c = [self::class, 'clamp'];
        $clarity = $c(1.4 + ($seo['avgSent'] && $seo['avgSent'] <= 18 ? 1.6 : ($seo['avgSent'] <= 24 ? 0.9 : 0.2)) + (count($P['paras']) >= 3 ? 1 : 0.4) + (count($P['heads']) >= 2 ? 0.6 : 0) + ($seo['words'] >= 250 ? 0.4 : 0), 1, 5);
        $pers = 1.3;
        if (preg_match('/(?<![A-Za-z0-9_])(kamu|anda)(?![A-Za-z0-9_])/', $all)) $pers += 0.8;
        if (preg_match('/[0-9]/', $all)) $pers += 0.5;
        if (count(self::pisah(self::trim($post['cta']))) >= 3) $pers += 1;
        if (str_contains($P['paras'][0] ?? '', '?')) $pers += 0.4;
        if (preg_match('/(hemat|gratis|mudah|cepat|nyaman|aman|bukti|nyata|terbukti|spesial|hanya)/', $all)) $pers += 0.6;
        if (preg_match('/(nyata|cerita|pernah|bayangkan|contoh)/', $all)) $pers += 0.4;
        $pers = $c($pers, 1, 5); $cue = count(array_filter($b['cues'], fn($x) => str_contains($all, $x)));
        $fit = 1.3 + $c($cue / 3, 0, 1) * 2.2 + (self::punyaFrasa($all, self::low($b['brand'])) ? 0.6 : 0) + (!empty($riset['aud']) ? 0.4 : 0);
        foreach ($b['overclaim'] ?? [] as $o) if (str_contains($all, $o)) { $fit -= 1.2; break; }
        $fit = $c($fit, 1, 5); $n = fn() => ($rand() - 0.5) * 0.5;
        $crit = ['clarity' => $c($clarity + $n(), 1, 5), 'persuasion' => $c($pers + $n(), 1, 5), 'fit' => $c($fit + $n(), 1, 5)];
        if ($request !== null) $crit['request'] = $c($request + $n(), 1, 5);
        $avg = 0; foreach ($crit as $v) $avg += $v; $avg /= count($crit);
        return ['Q' => self::bulat($c($avg * 20, 20, 98)), 'crit' => $crit];
    }
    static function cuplikan(array $post, $pers) {
        $t = self::low($post['title']); $m = self::low($post['meta']);
        return self::clamp(0.8 + (preg_match('/[0-9]/', $t) ? 0.1 : 0) + (preg_match('/(kamu|anda|cara|kenapa|tips|panduan)/', $t) ? 0.1 : 0) + (self::panjang($post['meta']) >= 100 ? 0.1 : 0) + (preg_match('/(coba|pesan|lihat|cek|temukan|dapatkan|yuk)/', $m) ? 0.15 : 0) + ($pers - 3) * 0.08, 0.6, 1.4);
    }
    static function punyaCTA(array $post): bool { return count(array_filter(self::pisah(self::trim($post['cta'])), fn($x) => $x !== '')) >= 3; }
    static function nilaiRiset(array $r): int { return (!empty($r['kw']) ? 35 : 0) + (!empty($r['serp']) ? 25 : 0) + (!empty($r['paa']) ? 20 : 0) + (!empty($r['aud']) ? 20 : 0); }
    static function vis(int $p) { return $p <= 10 ? 1 - ($p - 1) * 0.045 : 0.06; }
    static function ctr(int $p) { return $p <= 10 ? self::CTR[$p - 1] : 0.005; }
    static function kuat($S, $Q, $R, $rep, $noise) { return 0.40 * $S + 0.35 * $Q + 0.10 * $R + 0.15 * $rep + $noise; }
    /* $pages: objects; their pos, impr, ctr, clicks and conv are filled in. */
    static function serp(array $b, array $pages, $vol): void {
        $list = array_map(fn($s) => (object) ['strength' => $s, 'npc' => true], $b['npc']);
        foreach ($pages as $p) $list[] = $p;
        usort($list, fn($x, $y) => $y->strength <=> $x->strength);
        foreach ($list as $i => $p) {
            $p->pos = $i + 1; if (!empty($p->npc)) continue;
            $p->impr = self::bulat($vol * self::vis($p->pos)); $p->ctr = self::ctr($p->pos) * ($p->snippet ?: 1); $p->clicks = self::bulat($p->impr * $p->ctr);
            $p->conv = self::bulat($p->clicks * $b['baseCR'] * (0.5 + ($p->fit ?: 3) / 5) * ($p->hasCTA ? 1 : 0.5) * 10) / 10;
        }
    }
    static function target(array $b, string $kpi) { $v = $b['kw']['vol']; return match ($kpi) { 'impressions' => self::bulat($v * 0.75), 'conversions' => max(1, self::bulat($v * 0.09 * $b['baseCR'] * 10) / 10), 'engagement' => self::bulat($v * 0.14), 'trust' => 72 }; }
    static function nilaiKpi(string $kpi, object $page, array $crit, array $seo) {
        return match ($kpi) { 'impressions' => $page->impr, 'conversions' => $page->conv,
            'engagement' => self::bulat($page->clicks * (0.4 + 0.6 * $crit['clarity'] / 5) * ($seo['avgSent'] <= 20 ? 1.1 : 0.9)),
            'trust' => self::bulat(self::clamp($crit['fit'] * 12 + $seo['coverage'] / 6 * 25 + ($page->pos <= 10 ? 15 : 0), 0, 100)) };
    }
    static function email(array $p, array $crit, array $b): array {
        $g = ['position' => $p['pos'] > 10 ? 1 : ($p['pos'] > 6 ? 0.4 : 0), 'ctr' => $p['pos'] <= 10 && $p['ctr'] < self::ctr($p['pos']) * 0.85 ? 1 - $p['ctr'] / self::ctr($p['pos']) : 0,
              'conversions' => $p['clicks'] > 0 && $p['conv'] / $p['clicks'] < $b['baseCR'] * 0.7 ? 0.8 : 0, 'fit' => $crit['fit'] < 3 ? (3 - $crit['fit']) / 2 + 0.3 : 0];
        $k = array_keys($g); usort($k, fn($x, $y) => $g[$y] <=> $g[$x]); $key = $k[0]; if ($g[$key] <= 0.05) $key = 'upsell';
        $v = $b['kw']['variants'][0][0]; $main = $b['kw']['main'];
        $mail = match ($key) {
            'position' => ['subj' => 'Kenapa kami belum ketemu di Google?', 'body' => "Kami sudah cari \"$main\" di Google dan halaman kita ada di posisi {$p['pos']}. Pelanggan tidak akan menggulir sejauh itu. Untuk minggu ini, tolong fokus agar kita masuk 5 besar.", 'kpi' => 'position', 'target' => 5, 'fix' => 'Kata kunci, judul SEO, subjudul, dan subtopik.'],
            'ctr' => ['subj' => 'Banyak yang lihat, sedikit yang klik', 'body' => "Laporan kalian bagus: kita muncul {$p['impr']} kali di Google. Tapi yang mengklik hanya {$p['clicks']} orang. Judul dan deskripsi kita kalah menarik dibanding hasil lain. Tolong naikkan CTR.", 'kpi' => 'ctr', 'target' => (float) self::tetap(self::ctr(min($p['pos'], 10)) * 1.2, 3), 'fix' => 'Judul SEO dan meta description: janji yang jelas dan alasan untuk mengklik.'],
            'conversions' => ['subj' => 'Pengunjung datang, tapi tidak ada yang pesan', 'body' => "Ada {$p['clicks']} orang yang membuka artikel kita, tapi hasilnya hanya {$p['conv']} pesanan. Pembaca belum yakin atau tidak tahu harus melakukan apa. Fokus ke konversi.", 'kpi' => 'conversions', 'target' => max((float) self::tetap($p['conv'] * 1.6, 1), 1), 'fix' => 'Ajakan bertindak, penawaran, bukti, dan alasan untuk percaya.'],
            'fit' => ['subj' => 'Ini bukan pesan yang kami mau', 'body' => "Terima kasih atas artikelnya, tapi nadanya belum sesuai dengan kami. Brief kami: \"{$b['goal']}\" dengan nada \"{$b['tone']}\". Tolong perbaiki sudut dan nadanya.", 'kpi' => 'fit', 'target' => 4, 'fix' => 'Sudut pandang, nada, dan pilihan kata sesuai brief.'],
            'upsell' => ['subj' => 'Hasilnya bagus! Kami mau lebih', 'body' => "Kerja bagus, kami puas. Sekarang kami ingin menjangkau orang yang mencari \"$v\". Tolong sesuaikan artikel yang sama agar juga menang untuk kata kunci itu tanpa kehilangan yang sekarang.", 'kpi' => 'upsell', 'target' => 70, 'kw2' => $v, 'fix' => 'Tambahkan bagian dan subjudul untuk kata kunci kedua.'] };
        $mail['key'] = $key; return $mail;
    }
    static function nilaiEmail(array $mail, object $page, array $crit, array $post, array $b) {
        return match ($mail['kpi']) { 'position' => $page->pos, 'ctr' => (float) self::tetap($page->ctr, 3), 'conversions' => $page->conv, 'fit' => (float) self::tetap($crit['fit'], 1), 'upsell' => self::seo(['kw' => $mail['kw2']] + $post, $b, [])['score'] };
    }
    static function capai(array $mail, $v) { return $mail['kpi'] === 'position' ? self::clamp((11 - $v) / (11 - $mail['target']), 0, 1.3) : self::clamp($v / $mail['target'], 0, 1.3); }
    static function menjawab(array $mail, array $dulu, array $kini) {
        $diff = function ($a, $b) { $A = array_flip(self::kata($a)); $B = self::kata($b); return $B ? count(array_filter($B, fn($w) => !isset($A[$w]))) / count($B) : 0; };
        $parts = ['position' => ['title', 'body', 'kw'], 'ctr' => ['title', 'meta'], 'conversions' => ['cta', 'body'], 'fit' => ['body', 'title'], 'upsell' => ['body']][$mail['key']];
        $ch = 0; foreach ($parts as $k) $ch += $diff($dulu[$k], $kini[$k]); return self::clamp(1.5 + $ch / count($parts) * 9, 1, 5);
    }
    static function rubrik($t, array $b): int {
        $w = self::low($t); $n = count(array_filter(self::pisah(self::trim((string) $t)), fn($x) => $x !== ''));
        $goal = array_filter(self::kata($b['goal'] . ' ' . $b['area']), fn($x) => mb_strlen($x) > 4); $cue = false; foreach ($b['cues'] as $c) if (str_contains($w, $c)) $cue = true;
        return 20 * ((int) str_contains($w, self::low($b['brand'])) + (int) ($cue || count(array_filter($goal, fn($x) => str_contains($w, $x))) >= 2)
            + (int) (preg_match('/[0-9]/', $w) || preg_match('/(artikel|google|kata kunci|minggu|bulan|konten|blog|halaman)/', $w))
            + (int) (preg_match('/(kami|tim)/', $w) && preg_match('/(karena|sudah|pernah|khusus|fokus|terbukti|berbeda|paham)/', $w)) + (int) ($n >= 12 && $n <= 40));
    }
}
