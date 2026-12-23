#!/bin/bash
# Repairs ~/public_html/lab: fetches only files that differ from GitHub, checks
# each one's SHA-256 before it goes live, keeps the old copy, rebuilds the record.
set -u
L="$HOME/public_html/lab"; B="$HOME/lab-lama-$(date +%Y%m%d-%H%M%S)"; T=$(mktemp -d)
R=https://raw.githubusercontent.com/greycatgure/lab-kelas
M=6c7980e559f27b7e1ea05185dc8bc7d940331b4a; D=89cd2423cd8e0ed876c88b64e6d289be6e5be882
cd "$L" || { echo "GAGAL: folder lab tidak ada"; exit 1; }
curl -fsSL "$R/$D/.github/sums.txt" -o "$T/sums" && curl -fsSL "$R/$D/.github/state.json" -o "$T/state" || { echo "GAGAL: unduhan"; exit 1; }
echo "0c94ac28601b9d79bfd347556a3eb2e76906211ebdf5f3de82229ac6271663a2  $T/sums" | sha256sum -c --quiet && echo "931ade77c35f41226e537f3d8f2221e99848096004df0815674739354ecce88c  $T/state" | sha256sum -c --quiet || { echo "GAGAL: data tidak cocok"; exit 1; }
n=0
while read -r h f; do
  [ -f "$f" ] && [ "$(sha256sum < "$f" | cut -d' ' -f1)" = "$h" ] && continue
  curl -fsSL "$R/$M/$f" -o "$T/f" </dev/null && [ "$(sha256sum < "$T/f" | cut -d' ' -f1)" = "$h" ] || { echo "GAGAL: $f"; exit 1; }
  [ -f "$f" ] && mkdir -p "$B/$(dirname "$f")" && cp -p "$f" "$B/$f"
  mkdir -p "$(dirname "$f")" && cp "$T/f" "$f.baru" && chmod 644 "$f.baru" && mv -f "$f.baru" "$f" || { echo "GAGAL: $f"; exit 1; }
  echo "diperbaiki: $f"; n=$((n+1))
done < "$T/sums"
sha256sum -c --quiet "$T/sums" || { echo "GAGAL: pemeriksaan akhir"; exit 1; }
cp "$T/state" .ftp-deploy-sync-state.json.baru && chmod 644 .ftp-deploy-sync-state.json.baru && mv -f .ftp-deploy-sync-state.json.baru .ftp-deploy-sync-state.json
rm -rf "$T"; echo "SELESAI: $n file diperbaiki, 207 file cocok dengan GitHub"
