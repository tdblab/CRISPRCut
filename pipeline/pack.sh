#!/bin/bash
# Zip a finished species site, then free the unpacked copy, keeping only the
# two small files the hub registry reads. The zip is the deliverable.
#
# The folder is pruned only after the archive is proved complete: it must hold
# at least as many files as the folder does. An earlier version pruned while a
# second packer was still writing, and left a truncated archive behind.
set -u
for pair in "$@"; do
  d="${pair%%:*}"; repo="${pair##*:}"
  D="/home/claude/$d"; Z="/home/claude/$repo.zip"
  [ -f "$D/.build-complete" ] || { echo "$d: not finished building, skipping"; continue; }

  want=$(find "$D" -type f ! -path "*/__pycache__/*" | wc -l)
  rm -f "$Z"
  (cd /home/claude && zip -qr "$Z" "$d" -x "$d/pipeline/__pycache__/*")
  got=$(unzip -l "$Z" 2>/dev/null | tail -1 | awk '{print $2}')
  if [ "${got:-0}" -lt "$want" ]; then
    echo "$repo.zip holds $got of $want files, NOT pruning $d"
    continue
  fi
  mkdir -p "/home/claude/stub-$d/data"
  cp "$D/data/meta.json" "$D/data/search.js" "/home/claude/stub-$d/data/"
  rm -rf "$D"
  mv "/home/claude/stub-$d" "$D"
  echo "$repo.zip ($(du -h "$Z" | cut -f1), $got files) verified, folder pruned"
done
df -h /home/claude | awk 'NR==2{print "free: "$4}'
