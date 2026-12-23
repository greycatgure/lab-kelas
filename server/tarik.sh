#!/bin/bash
# Runs on the hosting, every five minutes (cron). Publishes the "live" branch of
# the repo to public_html/lab. GitHub moves "live" only when every test passes.
# Downloads the whole version first, then changes only files that differ, each
# in one step, so that a broken connection can never leave half a page online.
set -u; umask 022; export LC_ALL=C
REPO=greycatgure/lab-kelas
D="$HOME/lab-data"; L="$HOME/public_html/lab"
touch "$D/tarik.log"; exec 9>"$D/kunci"; flock -n 9 || exit 0
catat() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*" >> "$D/tarik.log"; [ -t 1 ] && echo "$*"; return 0; }
[ "$(wc -c < "$D/tarik.log" 2>/dev/null || echo 0)" -gt 200000 ] && tail -n 300 "$D/tarik.log" > "$D/tarik.log.1" && mv -f "$D/tarik.log.1" "$D/tarik.log"
sha=$(curl -fsS -m 30 "https://github.com/$REPO.git/info/refs?service=git-upload-pack" 2>/dev/null | tr -d '\0' | grep -aoE '[0-9a-f]{40} refs/heads/live$' | cut -c1-40)
[[ "$sha" =~ ^[0-9a-f]{40}$ ]] || { catat "GAGAL: GitHub tidak terbaca"; exit 1; }
[ "$sha" = "$(cat "$D/terbit" 2>/dev/null)" ] && { [ -t 1 ] && echo "Sudah versi terbaru: ${sha:0:10}"; exit 0; }
T=$(mktemp -d "$D/tmp.XXXXXX"); trap 'rm -rf "$T"' EXIT
curl -fsSL -m 240 "https://codeload.github.com/$REPO/tar.gz/$sha" -o "$T/a.tgz" && mkdir "$T/lab" && tar xzf "$T/a.tgz" -C "$T/lab" --strip-components=1 \
  --exclude='.git*' --exclude='.claude' --exclude='*.md' --exclude='tests.js' --exclude='tests.html' --exclude='balance.*' --exclude='dev-server.js' --exclude='apps-script' \
  --exclude='*/server' --exclude='*/agensi-pemasaran/models' --exclude='*/agensi-pemasaran/fixtures.js' --exclude='*/kantor/labs.sha256' --exclude='*/kantor/tools' \
  || { catat "GAGAL: unduhan ${sha:0:10}"; exit 1; }
[ -s "$T/lab/index.html" ] && [ -s "$T/lab/progres/api.php" ] || { catat "GAGAL: isi ${sha:0:10} tidak lengkap"; exit 1; }
(cd "$T/lab" && find . -type f | sort) > "$T/daftar"
ubah=0; hapus=0; mkdir -p "$L"
while IFS= read -r f; do
  cmp -s "$T/lab/$f" "$L/$f" && continue
  mkdir -p "$(dirname "$L/$f")" && cp "$T/lab/$f" "$L/$f.baru~" && chmod 644 "$L/$f.baru~" && mv -f "$L/$f.baru~" "$L/$f" || { catat "GAGAL: menulis $f"; exit 1; }
  ubah=$((ubah+1))
done < "$T/daftar"
# Files that were published by this script before and have left the repo.
if [ -f "$D/daftar" ]; then while IFS= read -r f; do [ -f "$L/$f" ] && rm -f "$L/$f" && hapus=$((hapus+1)); done < <(comm -23 "$D/daftar" "$T/daftar"); fi
cp "$T/daftar" "$D/daftar"; echo "$sha" > "$D/terbit"; catat "TERBIT ${sha:0:10}: $ubah file diperbarui, $hapus dihapus"
