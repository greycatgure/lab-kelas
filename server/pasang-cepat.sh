#!/bin/bash
# Run in the cPanel Terminal: curl -fsSL <raw>/server/pasang-cepat.sh | bash -s <commit>
# Puts server/wp/bl-cepat.php in mu-plugins and makes WebP copies of the photos.
# Checks the site after each step and takes the step back if a page fails.
set -u; umask 022
S="https://raw.githubusercontent.com/greycatgure/lab-kelas/${1:?commit}/server/wp"; W="$HOME/public_html"; M="$W/wp-content/mu-plugins"; U="$W/wp-content/uploads"; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
hidup() { for a in / /karya-mahasiswa/ /jenis-sepatu-wanita/; do [ "$(curl -s -o "$T/h" -m 40 -w '%{http_code}' "https://bertliussaza.me$a?cek=$RANDOM$RANDOM")" = 200 ] && grep -q '</html>' "$T/h" || return 1; done; }
curl -fsSL "$S/bl-cepat.php" -o "$T/a.php" && curl -fsSL "$S/pasang.php" -o "$T/b.php" && php -l "$T/a.php" >/dev/null && php -l "$T/b.php" >/dev/null || { echo "GAGAL: unduhan"; exit 1; }
hidup || { echo "GAGAL: situs sudah bermasalah sebelum dipasang"; exit 1; }
mkdir -p "$M"; [ -f "$M/bl-cepat.php" ] && cp "$M/bl-cepat.php" "$T/lama.php"
batal() { if [ -f "$T/lama.php" ]; then cp "$T/lama.php" "$M/bl-cepat.php"; else rm -f "$M/bl-cepat.php"; fi; echo "GAGAL: $*, dikembalikan"; exit 1; }
cp "$T/a.php" "$M/bl-cepat.php"; hidup || batal "situs tidak menjawab"
php "$T/b.php" "$W" || batal "pasang.php"
hidup || batal "situs tidak menjawab setelah font"
if ! grep -qs 'BL-WEBP' "$U/.htaccess"; then
  [ -f "$U/.htaccess" ] && cp "$U/.htaccess" "$T/ht"
  cat >> "$U/.htaccess" <<'H'
# BL-WEBP
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteCond %{HTTP_ACCEPT} image/webp
RewriteCond %{REQUEST_FILENAME} \.(jpe?g|png)$ [NC]
RewriteCond %{REQUEST_FILENAME}.webp -f
RewriteRule . %{REQUEST_URI}.webp [T=image/webp,L]
</IfModule>
<IfModule mod_headers.c>
<FilesMatch "\.(jpe?g|png)(\.webp)?$">
Header append Vary Accept
</FilesMatch>
</IfModule>
# /BL-WEBP
H
fi
F=$(find "$U" -name '*.jpg.webp' | head -1); F=${F%.webp}; A="https://bertliussaza.me/wp-content/uploads${F#$U}"
a=$(curl -s -o /dev/null -m 30 -H 'Accept: image/webp' -w '%{http_code} %{content_type}' "$A"); b=$(curl -s -o /dev/null -m 30 -H 'Accept: image/jpeg' -w '%{http_code} %{content_type}' "$A")
echo "Uji foto: $a | $b"
case "$a|$b" in "200 image/webp|200 image/jpeg") ;; *) if [ -f "$T/ht" ]; then cp "$T/ht" "$U/.htaccess"; else rm -f "$U/.htaccess"; fi; echo "Aturan foto dicabut lagi";; esac
hidup && echo "SELESAI: situs normal"
