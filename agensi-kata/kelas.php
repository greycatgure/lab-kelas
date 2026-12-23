<?php
/* Agensi Kata: the class server's rules. A translation of server.js, which
   stays the reference: tes-php.js plays whole classes on both and compares
   every answer. $db has get(tab) and put(tab, rows), for one class. */
declare(strict_types=1);
require_once __DIR__ . '/mesin.php';

final class Tolak extends RuntimeException { public string $jenis; function __construct(string $m, string $jenis = '') { parent::__construct($m); $this->jenis = $jenis; } }

final class Kelas {
    const TAB = ['Kelas', 'Siswa', 'Agensi', 'Tawaran', 'Pitch', 'Tulisan', 'Nilai', 'Hasil'];
    const TAHAP = [1 => ['bid', 'pj', 'shop', 'write', 'review', 'report'], 2 => ['bid', 'pj', 'shop', 'write', 'review', 'report'], 3 => ['email', 'shop', 'write', 'review', 'report']];
    const MENIT = ['bid' => 5, 'pj' => 3, 'shop' => 5, 'write' => 25, 'review' => 8, 'report' => 4, 'email' => 2];
    const MENIT3 = ['shop' => 3, 'write' => 15];
    const TULIS = ['join', 'bid', 'vote', 'buy', 'save', 'rate', 'createClass', 'next', 'extend', 'setLead', 'deleteClass', 'closeClass'];
    const SISWA = ['join', 'state', 'bid', 'vote', 'buy', 'save', 'rate', 'classInfo'];
    const DOSEN = ['createClass', 'next', 'extend', 'setLead', 'dash', 'deleteClass', 'closeClass', 'export'];
    const KOSONG = ['kw' => '', 'title' => '', 'meta' => '', 'body' => '', 'faqQ' => '', 'faqA' => '', 'cta' => ''];

    static function data(): array { static $d = null; return $d ??= json_decode((string) file_get_contents(__DIR__ . '/data.json'), true); }
    static function brief($id): ?array { foreach (self::data()['briefs'] as $b) if ($b['id'] === $id) return $b; return null; }
    static function tolak(string $m, string $jenis = ''): never { throw new Tolak($m, $jenis); }
    static function txt($v): string { return is_scalar($v) ? Mesin::trim((string) $v) : ''; }
    static function sama($a, $b): bool { return Mesin::low(self::txt($a)) === Mesin::low(self::txt($b)); }
    static function num($v) { return is_int($v) || is_float($v) ? $v : (is_string($v) && is_numeric(trim($v)) ? trim($v) + 0 : 0); }
    static function hash($s): int { $h = 2166136261; foreach (unpack('n*', mb_convert_encoding((string) $s, 'UTF-16BE', 'UTF-8')) ?: [] as $c) $h = (($h ^ $c) * 16777619) & 0xFFFFFFFF; return $h; }
    static function kode($seed, $s): string { $h = self::hash($seed . '|' . $s); $a = 'ABCDEFGHJKLMNPRSTUVWXYZ'; return $a[$h % strlen($a)] . '-' . (10 + ($h >> 8) % 90); }
    static function rata(array $a) { return $a ? array_sum($a) / count($a) : 0; }
    static function tengah(array $a) { sort($a); $n = count($a); return $n % 2 ? $a[($n - 1) / 2] : ($a[$n / 2 - 1] + $a[$n / 2]) / 2; }
    static function tambah(string $iso, int $m): string { return self::iso((new DateTimeImmutable($iso))->modify("+$m minutes")); }
    static function iso(DateTimeImmutable $t): string { return $t->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d\TH:i:s.v\Z'); }
    static function saring(array $a, callable $f): array { return array_values(array_filter($a, $f)); }
    static function satu(array $a, callable $f): ?array { foreach ($a as $x) if ($f($x)) return $x; return null; }
    static function obj(array $a): object { return (object) $a; }
    static function pos($p): array { return array_map('strval', array_intersect_key(($p ?: []) + self::KOSONG, self::KOSONG)) + self::KOSONG; }

    static function ambil($db, $kode): array { $k = self::satu($db->get('Kelas'), fn($r) => self::sama($r['kode'], $kode)); if (!$k) self::tolak('Kode kelas tidak ditemukan. Periksa lagi kodenya.', 'kelas'); return $k; }
    static function simpanKelas($db, array $k): void { $db->put('Kelas', array_map(fn($r) => self::sama($r['kode'], $k['kode']) ? $k : $r, $db->get('Kelas'))); }
    static function simpanAgensi($db, array $a): void {
        $a['kas'] = (float) Mesin::tetap($a['kas'], 1); $a['rep'] = Mesin::bulat($a['rep']); $ada = false;
        $r = array_map(function ($x) use ($a, &$ada) { if (self::sama($x['agensi'], $a['agensi'])) { $ada = true; return $a; } return $x; }, $db->get('Agensi'));
        if (!$ada) $r[] = $a; $db->put('Agensi', $r);
    }
    static function anggota($db, $agensi = null): array { $r = self::saring($db->get('Siswa'), fn($s) => $agensi === null || self::sama($s['agensi'], $agensi)); usort($r, fn($a, $b) => $a['urut'] <=> $b['urut']); return $r; }
    static function siswa($db, $token): array { $t = self::txt($token); $s = $t === '' ? null : self::satu($db->get('Siswa'), fn($r) => hash_equals((string) $r['token'], $t)); if (!$s) self::tolak('Sesi tidak dikenali. Masuk lagi dengan kode kelas, nama, dan agensimu.', 'sesi'); return $s; }
    static function lead($db, $agensi, int $ronde): string {
        // Rotates by itself; a lead the lecturer chose for the round goes first (setLead).
        $m = self::anggota($db, $agensi); $pick = self::satu($db->get('Agensi'), fn($a) => self::sama($a['agensi'], $agensi))['ketua'][$ronde] ?? null;
        if ($pick !== null && ($s = self::satu($m, fn($x) => self::sama($x['nama'], $pick)))) return $s['nama'];
        return $m ? $m[($ronde - 1) % count($m)]['nama'] : '';
    }
    static function pemimpin($db, array $k, array $s): bool { return self::sama(self::lead($db, $s['agensi'], max(1, $k['ronde'])), $s['nama']); }
    static function harus(array $k, string $t): void { if ($k['tahap'] !== $t) self::tolak('Tahap ini sudah ditutup atau belum dibuka oleh dosen.', 'tahap'); }
    static function buka(array $k): void { if ($k['tutup']) self::tolak('Kelas ini sudah ditutup oleh dosen.', 'tutup'); }
    static function riset(array $a, int $ronde): array { $r = []; foreach ([1, 2, 3] as $x) if ($x === $ronde || ($ronde === 3 && $x === 2)) foreach ($a['riset'][$x] ?? [] as $k => $_) $r[$k] = true; return $r; }
    static function baris($db, string $tab, ?int $ronde = null): array { return self::saring($db->get($tab), fn($r) => $ronde === null || (int) $r['ronde'] === $ronde); }

    /* ---- lecturer ---- */
    static function createClass($db, array $p, array $env): array {
        $names = self::saring(array_map([self::class, 'txt'], is_array($p['agensi'] ?? null) ? $p['agensi'] : []), fn($n) => $n !== '');
        if (count($names) < 2) self::tolak('Isi minimal dua nama agensi.');
        if (count(array_unique(array_map([Mesin::class, 'low'], $names))) < count($names)) self::tolak('Ada nama agensi yang sama.');
        $kode = $env['kodeBaru']; if ($db->get('Kelas')) self::tolak("Kode kelas $kode sudah dipakai.");
        $seed = self::hash($kode . $env['now']) % 1000000; $order = array_column(self::data()['briefs'], 'id');
        usort($order, fn($a, $b) => self::hash($seed . $a) <=> self::hash($seed . $b));
        $db->put('Kelas', [['kode' => $kode, 'agensi' => $names, 'ronde' => 0, 'tahap' => 'join', 'sampai' => '', 'klien' => [1 => array_slice($order, 0, 2), 2 => array_slice($order, 2, 2)], 'seed' => $seed, 'dibuat' => $env['now'], 'tutup' => '']]);
        foreach ($names as $n) self::simpanAgensi($db, ['agensi' => $n, 'kas' => 20, 'rep' => 50, 'riset' => [], 'alokasi' => [], 'hasil' => [], 'email' => null]);
        return ['kode' => $kode];
    }
    static function next($db, array $p, array $env): array {
        $k = self::ambil($db, $p['kode']); self::buka($k);
        if ($k['tahap'] === 'final') self::tolak('Permainan sudah selesai.');
        // A second press, or a press on an old screen, must not skip a phase.
        if (isset($p['dari']) && $p['dari'] !== $k['ronde'] . '|' . $k['tahap']) self::tolak('Tahap ini sudah ditutup. Halaman diperbarui.', 'basi');
        $list = self::TAHAP[max(1, $k['ronde'])]; $i = array_search($k['tahap'], $list, true); $from = $k['tahap']; $ronde = $k['ronde'];
        if ($from === 'join') { $ronde = 1; $to = 'bid'; } elseif ($i < count($list) - 1) $to = $list[$i + 1]; elseif ($ronde < 3) { $ronde++; $to = self::TAHAP[$ronde][0]; } else $to = 'final';
        if ($from === 'pj') self::alokasi($db, $k);
        if ($to === 'review') self::bagiJuri($db, $k);
        if ($from === 'review') self::hitung($db, $k);
        if ($to === 'email') self::siapkan3($db);
        $m = $ronde === 3 && isset(self::MENIT3[$to]) ? self::MENIT3[$to] : (self::MENIT[$to] ?? 0);
        $k['ronde'] = $ronde; $k['tahap'] = $to; $k['sampai'] = $m ? self::tambah($env['now'], $m) : ''; self::simpanKelas($db, $k);
        return ['ronde' => $ronde, 'tahap' => $to, 'sampai' => $k['sampai']];
    }
    static function alokasi($db, array $k): void {
        $R = $k['ronde']; $clients = $k['klien'][$R]; $bids = self::baris($db, 'Tawaran', $R); $votes = self::baris($db, 'Pitch', $R); $slots = array_fill_keys($clients, 0); $list = [];
        foreach ($db->get('Agensi') as $a) {
            $b = self::satu($bids, fn($x) => self::sama($x['agensi'], $a['agensi']));
            if (!$b) { $list[] = (object) ['a' => $a, 'client' => null, 'fee' => 0, 'score' => -1, 'none' => true, 'lost' => false]; continue; }
            $br = self::brief($b['klien']); $rub = Mesin::rubrik($b['pitch'], $br);
            $vs = array_map(fn($v) => count(array_filter(['masalah', 'rencana', 'pilih'], fn($q) => ($v['jawab'][$q] ?? '') === 'Ya')) / 3, self::saring($votes, fn($v) => self::sama($v['agensi'], $a['agensi'])));
            $peer = $vs ? Mesin::bulat(self::rata($vs) * 100) : $rub; $pitch = Mesin::bulat(0.5 * $rub + 0.5 * $peer); $fee = min($br['fee'][1], max($br['fee'][0], self::num($b['fee'])));
            $list[] = (object) ['a' => $a, 'client' => $b['klien'], 'fee' => $fee, 'score' => 0.5 * $pitch + 0.3 * 100 * ($br['fee'][1] - $fee) / ($br['fee'][1] - $br['fee'][0]) + 0.2 * $a['rep'], 'pitch' => $pitch, 'rubric' => $rub, 'peer' => $peer, 'oleh' => $b['oleh'], 'none' => false, 'lost' => false];
        }
        usort($list, fn($x, $y) => $y->score <=> $x->score);
        foreach ($list as $x) if ($x->client !== null && isset($slots[$x->client]) && $slots[$x->client] < 3) $slots[$x->client]++; else $x->lost = true;
        foreach ($list as $x) if ($x->lost) { $c = $clients; usort($c, fn($p, $q) => $slots[$p] <=> $slots[$q]); $c = $c[0]; $x->wanted = $x->client; $x->client = $c; $x->fee = self::brief($c)['fee'][0]; $slots[$c]++; $x->a['rep'] = max(20, $x->a['rep'] - 5); $x->a['kas'] -= 1; }
        foreach ($list as $x) { $x->a['alokasi'][$R] = ['client' => $x->client, 'fee' => $x->fee, 'lost' => $x->lost, 'none' => $x->none, 'wanted' => $x->wanted ?? null, 'pitch' => $x->pitch ?? 0, 'rubric' => $x->rubric ?? 0, 'peer' => $x->peer ?? 0, 'lead' => ($x->oleh ?? '') ?: self::lead($db, $x->a['agensi'], $R)]; self::simpanAgensi($db, $x->a); }
    }
    static function bagiJuri($db, array $k): void {
        $R = $k['ronde']; $posts = self::baris($db, 'Tulisan', $R); $seed = $k['seed'];
        $db->put('Tulisan', array_map(fn($r) => (int) $r['ronde'] === $R ? ['kirim' => true] + $r : $r, $db->get('Tulisan')));
        $judges = self::anggota($db); $load = $seen = [];
        foreach ($judges as $j) $load[$j['nama']] = 0;
        foreach ($db->get('Nilai') as $n) $seen[$n['juri'] . '>' . $n['penulis']] = 1;
        $out = self::saring($db->get('Nilai'), fn($n) => (int) $n['ronde'] !== $R);
        $posts = self::saring($posts, fn($p) => self::txt($p['post']['body']) !== '' || self::txt($p['post']['title']) !== '');
        usort($posts, fn($a, $b) => self::hash($seed . $a['nama']) <=> self::hash($seed . $b['nama']));
        foreach ($posts as $p) {
            $c = self::saring($judges, fn($j) => !self::sama($j['agensi'], $p['agensi']));
            usort($c, fn($a, $b) => ($load[$a['nama']] <=> $load[$b['nama']]) ?: (($seen[$a['nama'] . '>' . $p['nama']] ?? 0) <=> ($seen[$b['nama'] . '>' . $p['nama']] ?? 0)) ?: (self::hash(($seed + $R) . $a['nama'] . $p['nama']) <=> self::hash(($seed + $R) . $b['nama'] . $p['nama'])));
            foreach (array_slice($c, 0, 3) as $j) { $load[$j['nama']]++; $out[] = ['ronde' => $R, 'juri' => $j['nama'], 'penulis' => $p['nama'], 'nilai' => null]; }
        }
        $db->put('Nilai', $out);
    }
    static function siapkan3($db): void {
        foreach ($db->get('Agensi') as $a) if ($h = $a['hasil'][2] ?? null) { $a['email'] = Mesin::email($h['team'], $h['teamCrit'], self::brief($a['alokasi'][2]['client'])); self::simpanAgensi($db, $a); }
        $t = $db->get('Tulisan'); $add = [];
        foreach ($t as $r) if ((int) $r['ronde'] === 2) $add[] = ['ronde' => 3, 'nama' => $r['nama'], 'agensi' => $r['agensi'], 'klien' => $r['klien'], 'post' => $r['post'], 'sebelum' => $r['post'], 'ai' => '', 'kirim' => false, 'waktu' => ''];
        $db->put('Tulisan', array_merge(self::saring($t, fn($r) => (int) $r['ronde'] !== 3), $add));
    }
    static function penilaian($db, int $R): array {
        $N = self::saring(self::baris($db, 'Nilai', $R), fn($n) => (bool) $n['nilai']); $crit = $R === 3 ? ['clarity', 'persuasion', 'fit', 'request'] : ['clarity', 'persuasion', 'fit'];
        $mean = fn($v) => self::rata(array_map(fn($c) => self::num($v[$c] ?? 0), $crit)); $global = self::rata(array_map(fn($n) => $mean($n['nilai']), $N)) ?: 3; $bias = $by = $Q = $dev = [];
        foreach ($N as $n) { $bias[$n['juri']][] = $mean($n['nilai']); $by[$n['penulis']][] = $n; }
        foreach ($bias as $j => $b) $bias[$j] = self::rata($b) - $global;
        foreach ($by as $w => $list) {
            $c = [];
            foreach ($crit as $cr) { $vals = array_map(fn($n) => Mesin::clamp(self::num($n['nilai'][$cr] ?? 0) - (count($list) > 1 ? $bias[$n['juri']] : 0), 1, 5), $list); $c[$cr] = count($vals) >= 3 ? self::tengah($vals) : self::rata($vals); }
            $con = self::rata(array_values($c)); $Q[$w] = ['crit' => $c, 'Q' => Mesin::bulat(Mesin::clamp($con * 20, 20, 100)), 'n' => count($list)];
            foreach ($list as $n) $dev[$n['juri']][] = abs($mean($n['nilai']) - $con);
        }
        return [$Q, $dev];
    }
    static function hitung($db, array $k): void {
        $R = $k['ronde']; $A = $db->get('Agensi'); [$Q, $dev] = self::penilaian($db, $R); $rng = Mesin::rng($k['seed'] + $R * 7919); $res = $by = [];
        foreach (self::baris($db, 'Tulisan', $R) as $row) {
            $a = self::satu($A, fn($x) => self::sama($x['agensi'], $row['agensi'])); $c = $a ? ($a['alokasi'][$R >= 3 ? 2 : $R]['client'] ?? null) : null; if (!$c) continue;
            $b = self::brief($c); $post = $row['post']; $ri = self::riset($a, $R); $seo = Mesin::seo($post, $b, $ri); $q = $Q[$row['nama']] ?? null;
            if (!$q) $q = Mesin::juri($post, $b, $seo, $ri, $rng, $R === 3 && $a['email'] ? Mesin::menjawab($a['email'], self::pos($row['sebelum']), $post) : null) + ['n' => 0];
            $page = (object) ['nama' => $row['nama'], 'agensi' => $a['agensi'], 'strength' => Mesin::kuat($seo['score'], $q['Q'], Mesin::nilaiRiset($ri), $a['rep'], ($rng() - 0.5) * 6), 'snippet' => Mesin::cuplikan($post, $q['crit']['persuasion']), 'fit' => $q['crit']['fit'], 'hasCTA' => Mesin::punyaCTA($post)];
            $res[] = ['row' => $row, 'seo' => $seo, 'q' => $q, 'page' => $page, 'ag' => $a['agensi'], 'res' => $ri]; $by[$c][] = $page;
        }
        foreach ($by as $c => $pages) Mesin::serp(self::brief($c), $pages, self::brief($c)['kw']['vol']);
        $hasil = self::saring($db->get('Hasil'), fn($h) => (int) $h['ronde'] !== $R); $pk = fn($p) => ['pos' => $p->pos, 'impr' => $p->impr, 'clicks' => $p->clicks, 'ctr' => $p->ctr, 'conv' => $p->conv];
        foreach ($A as $a) {
            $al = $a['alokasi'][$R >= 3 ? 2 : $R] ?? null; if (!$al) continue;
            $mine = self::saring($res, fn($r) => $r['ag'] === $a['agensi']); usort($mine, fn($x, $y) => $y['page']->strength <=> $x['page']->strength);
            $b = self::brief($al['client']); $best = $mine[0] ?? null; $em = $R === 3 ? $a['email'] : null;
            if (!$best) { $kpi = $em ? $em['kpi'] : $b['kpi']; $target = 1; $val = 0; $att = 0; }
            elseif ($em) { $kpi = $em['kpi']; $target = $em['target']; $val = Mesin::nilaiEmail($em, $best['page'], $best['q']['crit'], $best['row']['post'], $b); $att = Mesin::capai($em, $val); }
            else { $kpi = $b['kpi']; $target = Mesin::target($b, $kpi); $val = Mesin::nilaiKpi($kpi, $best['page'], $best['q']['crit'], $best['seo']); $att = Mesin::clamp($val / $target, 0, 1.3); }
            $pay = $R === 3 ? $al['fee'] * 0.5 : $al['fee']; $earned = (float) Mesin::tetap($pay * min($att, 1.2), 1); $sat = Mesin::bulat(Mesin::clamp($att * 100, 0, 120));
            $a['kas'] = (float) Mesin::tetap($a['kas'] + $earned, 1); $a['rep'] = Mesin::bulat(Mesin::clamp(50 + ($sat - 70) / 2 + ($a['rep'] - 50) * 0.5, 20, 90));
            $a['hasil'][$R] = ['client' => $al['client'], 'kpi' => $kpi, 'target' => $target, 'val' => $val, 'att' => $att, 'earned' => $earned, 'spend' => $a['riset'][$R]['_spend'] ?? 0, 'sat' => $sat, 'potential' => (float) Mesin::tetap($pay * 1.2, 1),
                'team' => $best ? $pk($best['page']) : ['pos' => 99, 'impr' => 0, 'clicks' => 0, 'ctr' => 0, 'conv' => 0], 'teamCrit' => $best ? $best['q']['crit'] : ['clarity' => 3, 'persuasion' => 3, 'fit' => 3], 'bestWriter' => $best ? $best['row']['nama'] : ''];
            self::simpanAgensi($db, $a); $serp = array_map(fn($p) => ['nama' => $p->nama, 'agensi' => $p->agensi, 'pos' => $p->pos], $by[$al['client']] ?? []);
            foreach ($mine as $r) {
                $own = null; if ($em) { $v = Mesin::nilaiEmail($em, $r['page'], $r['q']['crit'], $r['row']['post'], $b); $own = ['val' => $v, 'att' => Mesin::capai($em, $v)]; }
                $hasil[] = ['ronde' => $R, 'nama' => $r['row']['nama'], 'data' => ['client' => $al['client'], 'S' => $r['seo']['score'], 'checks' => $r['seo']['checks'], 'words' => $r['seo']['words'], 'match' => $r['seo']['match'], 'Q' => $r['q']['Q'], 'crit' => $r['q']['crit'], 'judged' => $r['q']['n'], 'R' => Mesin::nilaiRiset($r['res']), 'page' => $pk($r['page']), 'own' => $own, 'serp' => $serp, 'dev' => $dev[$r['row']['nama']] ?? []]];
            }
        }
        $db->put('Hasil', $hasil);
    }
    static function nilai($db): array {
        $A = $db->get('Agensi'); $team = [];
        foreach ($A as $a) {
            $H = array_values(array_filter([$a['hasil'][1] ?? null, $a['hasil'][2] ?? null, $a['hasil'][3] ?? null])); $pot = 0; $net = 0; foreach ($H as $h) { $pot += $h['potential']; $net += $h['earned'] - $h['spend']; }
            $profit = $pot ? Mesin::clamp($net / $pot * 100, 0, 100) : 0; $sat = Mesin::clamp(self::rata(array_column($H, 'sat')), 0, 100); $rank = count(array_filter($A, fn($x) => $x['kas'] > $a['kas'])) + 1;
            $team[$a['agensi']] = ['profit' => $profit, 'sat' => $sat, 'rank' => $rank, 'rankS' => 100 - ($rank - 1) * 10, 'score' => 0.4 * $profit + 0.4 * $sat + 0.2 * (100 - ($rank - 1) * 10), 'kas' => $a['kas']];
        }
        $H = $db->get('Hasil');
        return array_map(function ($s) use ($A, $H, $team) {
            $mine = self::saring($H, fn($h) => self::sama($h['nama'], $s['nama'])); $aS = self::rata(array_map(fn($h) => $h['data']['S'], $mine)); $aQ = self::rata(array_map(fn($h) => $h['data']['Q'], $mine)); $L = [];
            $a = self::satu($A, fn($x) => self::sama($x['agensi'], $s['agensi'])); foreach ([1, 2] as $r) if (($x = $a['alokasi'][$r] ?? null) && self::sama($x['lead'], $s['nama']) && !$x['none']) $L[] = $x['pitch'];
            $r3 = self::satu($mine, fn($h) => (int) $h['ronde'] === 3); $impr = $r3 && $r3['data']['own'] ? Mesin::clamp($r3['data']['own']['att'] * 100, 0, 100) : 0;
            $dev = array_merge([], ...array_map(fn($h) => $h['data']['dev'] ?? [], $mine)); $cred = $dev ? Mesin::clamp(100 - self::rata($dev) * 25, 0, 100) : 0; $pitch = $L ? self::rata($L) : null;
            $ind = $pitch === null ? 0.4 * $aS + 0.4 * $aQ + 0.1 * $impr + 0.1 * $cred : 0.4 * $aS + 0.35 * $aQ + 0.05 * $pitch + 0.1 * $impr + 0.1 * $cred; $t = $team[$s['agensi']] ?? ['score' => 0]; $b = [Mesin::class, 'bulat'];
            return ['nama' => $s['nama'], 'agensi' => $s['agensi'], 'seo' => $b($aS), 'copy' => $b($aQ), 'pitch' => $pitch === null ? null : $b($pitch), 'perbaikan' => $b($impr), 'kredibilitas' => $b($cred), 'individu' => $b($ind), 'tim' => $b($t['score']), 'akhir' => $b(0.6 * $ind + 0.4 * $t['score']), 'timDetail' => $t];
        }, self::anggota($db));
    }
    static function dash($db, array $p, array $env): array {
        $k = self::ambil($db, $p['kode']); $R = max(1, $k['ronde']); $S = self::anggota($db); $T = self::baris($db, 'Tulisan', $R); $N = self::baris($db, 'Nilai', $R); $bids = self::baris($db, 'Tawaran', $R); $V = self::baris($db, 'Pitch', $R);
        return ['now' => $env['now'], 'kelas' => ['kode' => $k['kode'], 'ronde' => $k['ronde'], 'tahap' => $k['tahap'], 'sampai' => $k['sampai'], 'klien' => self::obj($k['klien']), 'tutup' => $k['tutup']],
            'agensi' => array_map(fn($a) => ['agensi' => $a['agensi'], 'kas' => $a['kas'], 'rep' => $a['rep'], 'alokasi' => self::obj($a['alokasi']), 'hasil' => self::obj($a['hasil']), 'email' => $a['email'], 'tawaran' => (bool) self::satu($bids, fn($b) => self::sama($b['agensi'], $a['agensi'])), 'lead' => self::lead($db, $a['agensi'], $R),
                'leads' => array_combine([1, 2, 3], array_map(fn($r) => self::lead($db, $a['agensi'], $r), [1, 2, 3])), 'dipilih' => array_combine([1, 2, 3], array_map(fn($r) => isset($a['ketua'][$r]), [1, 2, 3])),
                'anggota' => array_map(function ($s) use ($T, $N, $V) {
                    $t = self::satu($T, fn($x) => self::sama($x['nama'], $s['nama'])); $mine = self::saring($N, fn($n) => self::sama($n['juri'], $s['nama']));
                    return ['nama' => $s['nama'], 'kata' => $t ? count(Mesin::kata(Mesin::tubuh($t['post']['body'])['text'] . "\n" . $t['post']['faqA'])) : 0, 'kirim' => (bool) ($t['kirim'] ?? false), 'juri' => count($mine), 'dinilai' => count(array_filter($mine, fn($n) => (bool) $n['nilai'])), 'pitchVote' => count(self::saring($V, fn($v) => self::sama($v['juri'], $s['nama']))), 'ai' => $t['ai'] ?? ''];
                }, self::saring($S, fn($s) => self::sama($s['agensi'], $a['agensi'])))], $db->get('Agensi')),
            'nilai' => $k['tahap'] === 'final' ? self::nilai($db) : null];
    }
    static function export($db, array $p, array $env): array {
        self::ambil($db, $p['kode']);
        return ['nilai' => self::nilai($db), 'tulisan' => array_map(fn($r) => ['ronde' => (int) $r['ronde'], 'nama' => $r['nama'], 'agensi' => $r['agensi'], 'klien' => self::brief($r['klien'])['brand'] ?? $r['klien'], 'ai' => $r['ai'], 'post' => $r['post']], $db->get('Tulisan')),
            'hasil' => array_map(fn($h) => ['ronde' => (int) $h['ronde'], 'nama' => $h['nama'], 'seo' => $h['data']['S'], 'copy' => $h['data']['Q'], 'posisi' => $h['data']['page']['pos']], $db->get('Hasil'))];
    }
    static function extend($db, array $p, array $env): array { $k = self::ambil($db, $p['kode']); self::buka($k); $m = (int) max(1, min(30, Mesin::bulat(self::num($p['menit'] ?? 0)) ?: 2)); $k['sampai'] = self::tambah($k['sampai'] && $k['sampai'] > $env['now'] ? $k['sampai'] : $env['now'], $m); self::simpanKelas($db, $k); return ['sampai' => $k['sampai']]; }
    static function setLead($db, array $p, array $env): array {
        $k = self::ambil($db, $p['kode']); self::buka($k); if ($k['tahap'] === 'final') self::tolak('Permainan sudah selesai.');
        $a = self::satu($db->get('Agensi'), fn($x) => self::sama($x['agensi'], $p['agensi'] ?? '')); if (!$a) self::tolak('Agensi tidak ditemukan.');
        $r = (int) Mesin::bulat(self::num($p['ronde'] ?? 0)); if ($r < 1 || $r > 3) self::tolak('Pilih ronde 1, 2, atau 3.'); if ($r < $k['ronde']) self::tolak('Ronde itu sudah lewat.');
        $a['ketua'] = $a['ketua'] ?? [];
        if (self::txt($p['nama'] ?? '') === '') unset($a['ketua'][$r]);
        else { $s = self::satu(self::anggota($db, $a['agensi']), fn($x) => self::sama($x['nama'], $p['nama'])); if (!$s) self::tolak('Mahasiswa itu tidak ada di agensi ini.'); $a['ketua'][$r] = $s['nama']; }
        self::simpanAgensi($db, $a);
        return ['agensi' => $a['agensi'], 'ronde' => $r, 'lead' => self::lead($db, $a['agensi'], $r)];
    }
    static function closeClass($db, array $p, array $env): array { $k = self::ambil($db, $p['kode']); $k['tutup'] = ($p['tutup'] ?? null) === false ? '' : ($k['tutup'] ?: $env['now']); self::simpanKelas($db, $k); return ['kode' => $k['kode'], 'tutup' => $k['tutup']]; }
    static function deleteClass($db, array $p, array $env): array { self::ambil($db, $p['kode']); foreach (self::TAB as $t) $db->put($t, []); return ['ok' => true]; }

    /* ---- students ---- */
    static function classInfo($db, array $p, array $env): array { $k = self::ambil($db, $p['kode']); return ['kode' => $k['kode'], 'agensi' => $k['agensi'], 'tahap' => $k['tahap']]; }
    static function join($db, array $p, array $env): array {
        $k = self::ambil($db, $p['kode']); $nama = (string) preg_replace('/[' . Mesin::S . ']+/u', ' ', self::txt($p['nama'] ?? '')); $n = Mesin::panjang($nama);
        if ($n < 2 || $n > 40) self::tolak('Tulis nama lengkapmu (2–40 huruf).');
        $S = $db->get('Siswa');
        // The same name comes back to the same seat, whatever agency was picked this time.
        if ($me = self::satu($S, fn($r) => self::sama($r['nama'], $nama))) return ['token' => $me['token'], 'nama' => $me['nama'], 'agensi' => $me['agensi'], 'kembali' => true];
        $ag = null; foreach ($k['agensi'] as $a) if (self::sama($a, $p['agensi'] ?? '')) $ag = $a;
        if ($ag === null) self::tolak('Pilih agensimu dari daftar.', 'agensi');
        if ($k['tahap'] === 'final') self::tolak('Permainan kelas ini sudah selesai.');
        $token = $env['token'] ?? bin2hex(random_bytes(12));
        $S[] = ['nama' => $nama, 'agensi' => $ag, 'token' => $token, 'urut' => count($S) + 1, 'waktu' => $env['now']]; $db->put('Siswa', $S);
        return ['token' => $token, 'nama' => $nama, 'agensi' => $ag];
    }
    static function state($db, array $p, array $env): array {
        $k = self::ambil($db, $p['kode']); $s = self::siswa($db, $p['token'] ?? ''); $R = max(1, $k['ronde']); $A = $db->get('Agensi'); $t = $k['tahap']; $seed = $k['seed']; $ag = $s['agensi']; $r2 = $R >= 3 ? 2 : $R;
        $a = self::satu($A, fn($x) => self::sama($x['agensi'], $ag));
        $o = ['kelas' => $k['kode'], 'ronde' => $k['ronde'], 'tahap' => $t, 'sampai' => $k['sampai'], 'now' => $env['now'], 'nama' => $s['nama'], 'agensi' => $ag, 'lead' => self::lead($db, $ag, $R), 'isLead' => self::pemimpin($db, $k, $s), 'tim' => array_column(self::anggota($db, $ag), 'nama'),
              'kas' => $a['kas'], 'rep' => $a['rep'], 'klien' => $k['klien'][$R] ?? null, 'papan' => array_map(fn($x) => ['agensi' => $x['agensi'], 'kas' => $x['kas']], $A)];
        $bid = null;
        if ($t === 'bid' || $t === 'pj') { $bids = self::baris($db, 'Tawaran', $R); $bid = self::satu($bids, fn($b) => self::sama($b['agensi'], $ag)); }
        if ($t === 'bid') $o['tawaran'] = $bid ? ['klien' => $bid['klien'], 'fee' => $bid['fee'], 'pitch' => $bid['pitch']] : null;
        if ($t === 'pj') {
            $lain = self::saring($bids, fn($b) => !self::sama($b['agensi'], $ag)); $pool = self::saring($lain, fn($b) => $b['klien'] !== ($bid['klien'] ?? null)) ?: $lain; $V = self::saring(self::baris($db, 'Pitch', $R), fn($v) => self::sama($v['juri'], $s['nama']));
            $o['pitches'] = array_map(fn($b) => ['kode' => self::kode($seed . 'p' . $R, $b['agensi']), 'klien' => $b['klien'], 'pitch' => $b['pitch'], 'jawab' => self::obj(self::satu($V, fn($x) => self::sama($x['agensi'], $b['agensi']))['jawab'] ?? [])], $pool);
        }
        $al = $a['alokasi'][$r2] ?? null;
        if ($al && in_array($t, ['shop', 'write', 'review', 'report', 'email'], true)) {
            $o['alokasi'] = $al; $o['riset'] = self::obj(self::riset($a, $R)); $o['belanja'] = $a['riset'][$R]['_spend'] ?? 0;
            $o['saingan'] = array_column(self::saring($A, fn($x) => $x['agensi'] !== $a['agensi'] && ($x['alokasi'][$r2]['client'] ?? null) === $al['client']), 'agensi');
        }
        if ($R === 3 && $a['email']) $o['email'] = $a['email'];
        $T = in_array($t, ['write', 'review', 'report'], true) ? self::baris($db, 'Tulisan', $R) : [];
        if (in_array($t, ['write', 'review', 'report'], true)) { $w = self::satu($T, fn($r) => self::sama($r['nama'], $s['nama'])); $o['post'] = $w ? $w['post'] : self::KOSONG; $o['ai'] = $w['ai'] ?? ''; $o['kirim'] = (bool) ($w['kirim'] ?? false); if ($R === 3 && $w) $o['sebelum'] = $w['sebelum'] ?: null; }
        if ($t === 'review') {
            $o['tugas'] = [];
            foreach (self::baris($db, 'Nilai', $R) as $n) if (self::sama($n['juri'], $s['nama']) && ($w = self::satu($T, fn($x) => self::sama($x['nama'], $n['penulis'])))) {
                $e = $R === 3 ? (self::satu($A, fn($x) => self::sama($x['agensi'], $w['agensi']))['email'] ?? null) : null;
                $o['tugas'][] = ['kode' => self::kode($seed . 'w' . $R, $n['penulis']), 'klien' => $w['klien'], 'email' => $e ? ['subj' => $e['subj'], 'body' => $e['body']] : null, 'post' => $w['post'], 'nilai' => self::obj($n['nilai'] ?: [])];
            }
        }
        if (in_array($t, ['report', 'email', 'final'], true) || ($t === 'bid' && $k['ronde'] > 1)) {
            $sr = $t === 'report' ? $R : ($t === 'final' ? 3 : $R - 1); $h = self::satu(self::baris($db, 'Hasil', $sr), fn($x) => self::sama($x['nama'], $s['nama']))['data'] ?? null;
            if ($h) $h['serp'] = array_map(fn($x) => ['pos' => $x['pos'], 'me' => self::sama($x['nama'], $s['nama']), 'tim' => self::sama($x['agensi'], $ag), 'agensi' => $x['agensi']], $h['serp']);
            $o['hasil'] = $h; $o['hasilTim'] = $a['hasil'][$sr] ?? null; $o['hasilRonde'] = $sr;
        }
        if ($t === 'final') $o['nilai'] = self::satu(self::nilai($db), fn($g) => self::sama($g['nama'], $s['nama']));
        return $o;
    }
    static function bid($db, array $p, array $env): array {
        $k = self::ambil($db, $p['kode']); $s = self::siswa($db, $p['token'] ?? ''); self::harus($k, 'bid'); $R = $k['ronde'];
        if (!self::pemimpin($db, $k, $s)) self::tolak('Hanya account lead ronde ini yang mengirim penawaran.');
        $c = self::txt($p['klien'] ?? ''); if (!in_array($c, $k['klien'][$R] ?? [], true)) self::tolak('Pilih salah satu klien ronde ini.');
        $b = self::brief($c); $fee = min($b['fee'][1], max($b['fee'][0], Mesin::bulat(self::num($p['fee'] ?? 0)))); $pitch = self::txt($p['pitch'] ?? '');
        if (count(Mesin::pisah($pitch)) < 6) self::tolak('Tulis pitch minimal satu kalimat (6 kata).');
        if (Mesin::panjang($pitch) > 400) self::tolak('Pitch terlalu panjang.');
        $T = self::saring($db->get('Tawaran'), fn($r) => !((int) $r['ronde'] === $R && self::sama($r['agensi'], $s['agensi']))); $T[] = ['ronde' => $R, 'agensi' => $s['agensi'], 'klien' => $c, 'fee' => $fee, 'pitch' => $pitch, 'oleh' => $s['nama'], 'waktu' => $env['now']]; $db->put('Tawaran', $T);
        return ['ok' => true];
    }
    static function vote($db, array $p, array $env): array {
        $k = self::ambil($db, $p['kode']); $s = self::siswa($db, $p['token'] ?? ''); self::harus($k, 'pj'); $R = $k['ronde']; $x = self::satu(self::baris($db, 'Tawaran', $R), fn($b) => self::kode($k['seed'] . 'p' . $R, $b['agensi']) === self::txt($p['pitch'] ?? ''));
        if (!$x) self::tolak('Pitch tidak ditemukan.'); if (self::sama($x['agensi'], $s['agensi'])) self::tolak('Kamu tidak boleh menilai pitch agensimu sendiri.');
        $c = []; foreach (['masalah', 'rencana', 'pilih'] as $q) if (in_array($p['jawab'][$q] ?? null, ['Ya', 'Tidak'], true)) $c[$q] = $p['jawab'][$q];
        $V = self::saring($db->get('Pitch'), fn($v) => !((int) $v['ronde'] === $R && self::sama($v['juri'], $s['nama']) && self::sama($v['agensi'], $x['agensi']))); $V[] = ['ronde' => $R, 'juri' => $s['nama'], 'agensi' => $x['agensi'], 'jawab' => $c]; $db->put('Pitch', $V);
        return ['ok' => true];
    }
    static function buy($db, array $p, array $env): array {
        $k = self::ambil($db, $p['kode']); $s = self::siswa($db, $p['token'] ?? ''); self::harus($k, 'shop'); $R = $k['ronde'];
        if (!self::pemimpin($db, $k, $s)) self::tolak('Hanya account lead ronde ini yang membeli riset.');
        $it = self::satu(self::data()['shop'], fn($x) => $x['id'] === ($p['item'] ?? null)); if (!$it) self::tolak('Barang riset tidak dikenal.');
        $a = self::satu($db->get('Agensi'), fn($x) => self::sama($x['agensi'], $s['agensi'])); if (isset(self::riset($a, $R)[$it['id']])) return ['ok' => true, 'kas' => $a['kas']];
        $h = $it['price'] * ($R === 3 ? 2 : 1); if ($a['kas'] < $h) self::tolak('Kas agensi tidak cukup.');
        $a['riset'][$R][$it['id']] = true; $a['riset'][$R]['_spend'] = ($a['riset'][$R]['_spend'] ?? 0) + $h; $a['kas'] -= $h; self::simpanAgensi($db, $a);
        return ['ok' => true, 'kas' => $a['kas']];
    }
    static function save($db, array $p, array $env): array {
        $k = self::ambil($db, $p['kode']); $s = self::siswa($db, $p['token'] ?? ''); self::harus($k, 'write'); $R = $k['ronde'];
        $c = self::satu($db->get('Agensi'), fn($x) => self::sama($x['agensi'], $s['agensi']))['alokasi'][$R >= 3 ? 2 : $R]['client'] ?? null; $post = [];
        foreach (self::KOSONG as $f => $_) { $v = $p['post'][$f] ?? ''; $post[$f] = mb_substr(is_scalar($v) ? (string) $v : '', 0, $f === 'body' ? 20000 : 600); }
        $ai = mb_substr(self::txt($p['ai'] ?? ''), 0, 300); $kirim = !empty($p['kirim']); $ada = false;
        $T = array_map(function ($r) use ($s, $R, $post, $ai, $kirim, $env, $c, &$ada) { if ((int) $r['ronde'] !== $R || !self::sama($r['nama'], $s['nama'])) return $r; $ada = true; return ['post' => $post, 'ai' => $ai, 'kirim' => $kirim || $r['kirim'], 'waktu' => $env['now'], 'klien' => $c] + $r; }, $db->get('Tulisan'));
        if (!$ada) $T[] = ['ronde' => $R, 'nama' => $s['nama'], 'agensi' => $s['agensi'], 'klien' => $c, 'post' => $post, 'sebelum' => null, 'ai' => $ai, 'kirim' => $kirim, 'waktu' => $env['now']];
        $db->put('Tulisan', $T); return ['ok' => true, 'waktu' => $env['now']];
    }
    static function rate($db, array $p, array $env): array {
        $k = self::ambil($db, $p['kode']); $s = self::siswa($db, $p['token'] ?? ''); self::harus($k, 'review'); $R = $k['ronde']; $v = []; $ada = false;
        foreach ($R === 3 ? ['clarity', 'persuasion', 'fit', 'request'] : ['clarity', 'persuasion', 'fit'] as $c) { $n = Mesin::bulat(self::num($p['nilai'][$c] ?? 0)); if ($n >= 1 && $n <= 5) $v[$c] = $n; }
        $N = array_map(function ($n) use ($s, $R, $k, $p, $v, &$ada) { if ((int) $n['ronde'] !== $R || !self::sama($n['juri'], $s['nama']) || self::kode($k['seed'] . 'w' . $R, $n['penulis']) !== self::txt($p['tulisan'] ?? '')) return $n; $ada = true; $n['nilai'] = $v + ($n['nilai'] ?: []); return $n; }, $db->get('Nilai'));
        if (!$ada) self::tolak('Tulisan ini bukan tugas menilaimu.'); $db->put('Nilai', $N); return ['ok' => true];
    }
    static function jalan($db, string $aksi, array $p, array $env): array {
        if (!in_array($aksi, self::SISWA, true) && !in_array($aksi, self::DOSEN, true)) self::tolak('Permintaan tidak dikenal.');
        $p['kode'] = self::txt($p['kode'] ?? ''); if (in_array($aksi, self::SISWA, true)) self::buka(self::ambil($db, $p['kode']));
        return self::$aksi($db, $p, $env);
    }
}
