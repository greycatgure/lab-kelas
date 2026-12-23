#!/bin/bash
# Run once in the cPanel Terminal. Makes the Progres Lab database, publishes the
# site from GitHub, and checks for a new version every five minutes. Safe to run
# again. The database password is made here, on the hosting, and shown to nobody.
set -u
gagal() { echo "GAGAL: $*"; exit 1; }
D="$HOME/lab-data"; U=$(id -un); DB="${U}_lab"; SUMBER="${1:?commit}"
umask 077; mkdir -p "$D" && chmod 700 "$D"
php -r 'exit(PHP_VERSION_ID >= 80000 && extension_loaded("pdo_mysql") && extension_loaded("zip") && extension_loaded("mbstring") ? 0 : 1);' || gagal "PHP $(php -r 'echo PHP_VERSION;') belum cocok (perlu 8.0 dengan pdo_mysql, zip, mbstring)"
api() { uapi --output=json "$@" | php -r '$j = json_decode(stream_get_contents(STDIN), true); $r = $j["result"] ?? $j; if (($r["status"] ?? 0) == 1) exit(0); fwrite(STDERR, implode(" ", $r["errors"] ?? ["?"]) . "\n"); exit(1);'; }
if [ ! -f "$D/config.php" ]; then
  P=$(php -r 'echo bin2hex(random_bytes(14)), "aA9!";'); G=$(php -r 'echo bin2hex(random_bytes(16));')
  uapi --output=json Mysql list_databases | grep -q "\"$DB\"" || api Mysql create_database name="$DB" || gagal "membuat database"
  api Mysql create_user name="$DB" password="$P" || gagal "membuat pengguna database"
  api Mysql set_privileges_on_database user="$DB" database="$DB" privileges='ALL PRIVILEGES' || gagal "memberi izin database"
  printf "<?php\nreturn ['dsn' => 'mysql:host=localhost;dbname=%s;charset=utf8mb4', 'user' => '%s', 'pass' => '%s', 'garam' => '%s'];\n" "$DB" "$DB" "$P" "$G" > "$D/config.php"; chmod 600 "$D/config.php"
  echo "Database $DB dibuat."
else echo "Database sudah ada, dipakai lagi."; fi
curl -fsSL "https://raw.githubusercontent.com/greycatgure/lab-kelas/$SUMBER/server/tarik.sh" -o "$D/tarik.sh.baru" && bash -n "$D/tarik.sh.baru" && mv -f "$D/tarik.sh.baru" "$D/tarik.sh" || gagal "mengunduh tarik.sh"
umask 022; bash "$D/tarik.sh" || gagal "menerbitkan situs, lihat ~/lab-data/tarik.log"
php "$HOME/public_html/lab/progres/tabel.php" || gagal "membuat tabel"
rm -f "$HOME/public_html/lab/.ftp-deploy-sync-state.json"
(crontab -l 2>/dev/null | grep -v 'lab-data/tarik.sh'; echo "*/5 * * * * /bin/bash $D/tarik.sh >/dev/null 2>&1") | crontab - || gagal "memasang jadwal"
echo "SELESAI: database siap, situs terbit, jadwal 5 menit aktif"
