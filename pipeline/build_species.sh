#!/bin/bash
# Build one CRISPRCut species from a genome FASTA and a RefSeq GTF.
#
#   build_species.sh <workdir> <outdir> [scan threads] [primer workers]
#
# The scan shares one copy of the genome between its threads, but each primer
# worker holds its own, so a 3 Gb genome needs the primer workers kept to one
# even where the scan happily uses two.
#
# <workdir> must already hold genome.fa, annotation.gtf and species.json.
# Every step writes its own log there and is skipped if its output exists, so
# the script can be re-run after an interruption without starting over.
set -u
W="$1"; OUT="$2"; TH="${3:-2}"; PTH="${4:-$TH}"
S=/home/claude/scripts
cd "$W" || exit 1

say() { echo "[$(date +%H:%M:%S)] $*"; }
die() { echo "FAILED: $*" >&2; exit 1; }

# The genome is needed by nearly every step. The annotation is needed only to
# produce genes.jsonl and the name table, so a resumed run that already has
# those does not need the GTF on disk at all.
[ -s genome.fa ] || die "no genome.fa in $W"
[ -s species.json ] || die "no species.json in $W"
if [ ! -s genes.jsonl ] || [ ! -s annotation_clean.csv ]; then
  [ -s annotation.gtf ] || die "no annotation.gtf in $W (needed to build genes.jsonl)"
fi

# The genome size quoted on the Methods page should be measured, not typed.
python3 -I - <<'PY'
import json, re
n = 0
with open("genome.fa") as fh:
    for line in fh:
        if line[0] != ">":
            n += len(line) - 1
mb = n / 1e6
d = json.load(open("species.json"))
d["genome_mb"] = int(round(mb))
d["ot_search"] = ("complete to 4 mismatches, NGG and NAG PAMs, both strands, "
                  "whole assembly (%.1f Mb)" % mb)
json.dump(d, open("species.json", "w"), indent=2)
print("    genome %.1f Mb" % mb)
PY

say "1/8 parsing the annotation"
[ -s genes.jsonl ] || python3 -I $S/parse_gtf_v2.py annotation.gtf genes.jsonl \
  > parse.log 2>&1 || die "parse_gtf"
[ -s annotation_clean.csv ] || python3 -I $S/make_ann_csv.py annotation.gtf \
  annotation_clean.csv >> parse.log 2>&1 || die "make_ann_csv"
say "    $(wc -l < genes.jsonl) coding genes"

say "2/8 enumerating candidate guides"
[ -s guides_scan.tsv ] || python3 -I $S/enumerate_guides.py genome.fa genes.jsonl \
  guides_all.tsv guides_scan.tsv 40 > enum.log 2>&1 || die "enumerate_guides"
say "    $(($(wc -l < guides_scan.tsv) - 1)) guides to scan"

say "3/8 off-target scan of the whole genome"
if [ ! -s ot_hits.bin ]; then
  grep "^>" genome.fa | awk '{print NR-1"\t"substr($1,2)}' > chrom_idx.tsv
  awk -F'\t' 'NR==FNR{idx[$2]=$1;next} FNR==1{next} \
    {print $4"\t"idx[$2]"\t"$7"\t"($3=="+"?0:1)}' chrom_idx.tsv guides_scan.tsv \
    > queries.txt
  [ "$(awk -F'\t' '$2==""' queries.txt | wc -l)" = "0" ] \
    || die "a guide names a sequence that is not in the FASTA"
  $S/otscan5 genome.fa queries.txt ot_counts.bin ot_hits.bin 4 "$TH" \
    > ot.log 2>&1 || die "otscan"
fi
say "    $(wc -l < chrom_idx.tsv) sequences scanned"

say "4/8 ranking guides"
[ -s guides_ranked.tsv ] || python3 -I $S/integrate.py guides_scan.tsv \
  ot_counts.bin ot_hits.bin chrom_idx.tsv genes.jsonl guides_ranked.tsv \
  > rank.log 2>&1 || die "integrate"

say "5/8 designing amplicon primers"
[ -s primers.tsv ] || python3 -I $S/design_primers.py genome.fa \
  guides_ranked.tsv primers.tsv 10 "$PTH" > primers.log 2>&1 || die "design_primers"
say "    $(tail -1 primers.log)"

say "6/8 checking primer ends against the genome"
if [ ! -s primer_spec18.tsv ]; then
  awk -F'\t' 'NR>1{print substr($2, length($2)-17); print substr($3, length($3)-17)}' \
    primers.tsv | sort -u > primer_kmers18.txt
  $S/kmercount genome.fa primer_kmers18.txt primer_spec18.tsv 18 \
    > kmer.log 2>&1 || die "kmercount"
fi

say "7/8 building the site"
rm -rf "$OUT/data"
mkdir -p "$OUT"
# The shell is copied from a small template rather than from another species,
# so a built site can be packed away without breaking later builds.
T=/home/claude/template
cp -r $T/assets $T/index.html $T/start.bat $T/start.sh $T/.nojekyll \
      $T/README.md $T/DEPLOY.md $T/pipeline "$OUT/" 2>/dev/null
cp species.json "$OUT/pipeline/"
python3 -I $S/build_site.py "$W" "$OUT" 10 20 species.json > build.log 2>&1 \
  || die "build_site (see $W/build.log)"
tail -3 build.log | sed 's/^/    /'

# The README ships with every species, so the paragraph naming the species
# has to be rewritten for this one before anything is checked or packed.
python3 -I $S/readme_species.py "$OUT" || die "readme_species"

say "8/8 checking the result"
node "$OUT/pipeline/test_assets.js" "$OUT" | tail -1 | sed 's/^/    /'
node "$OUT/pipeline/test_ui.js" "$OUT" | tail -1 | sed 's/^/    /'
# What matters is that nothing it tried was missed, not how many it sampled.
node "$OUT/pipeline/test_seqsearch.js" "$OUT" \
  | grep -E "found|missed" | sed 's/^/    seqsearch: /'
node "$OUT/pipeline/test_switcher.js" "$OUT" | tail -1 | sed 's/^/    /'
python3 -I $S/verify_zf.py "$OUT" "$W" | sed 's/^/    /' \
  || die "verify_build on $OUT"
# Only now is the site finished. Anything that packs sites away waits for
# this marker, so a folder is never pruned while it is still being checked.
touch "$OUT/.build-complete"
say "done: $OUT ($(du -sh "$OUT" | cut -f1))"
