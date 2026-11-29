#!/bin/bash
# Build a list of species one after another, cleaning up as it goes so the
# disk does not fill. Each species is independent: one failing does not stop
# the rest, and a species already built is skipped.
set -u
S=/home/claude/scripts
Q=/home/claude/queue.log

zipof() {
  case "$1" in
    dp) echo "Dannus_plexipus.zip GCF_018135715.1" ;;
    px) echo "Papilio_xuthus.zip GCF_000836235.2" ;;
    pm) echo "Papilio_machaon.zip GCF_912999745.1" ;;
    hm) echo "Heliconius_melepomene.zip GCF_056956725.1" ;;
    bm) echo "Bombyx_mori.zip GCF_030269925.1" ;;
    ag) echo "Anopheles_gambiae.zip GCF_943734735.2" ;;
    aa) echo "Aedes_aegypti.zip GCF_002204515.2" ;;
  esac
}

for k in "$@"; do
  W=/home/claude/data/$k
  OUT=/home/claude/site-$k
  read -r Z ACC <<< "$(zipof "$k")"
  echo "=========== $k  $(date +%H:%M:%S)  free $(df -h /home/claude | awk 'NR==2{print $4}')" >> $Q

  if [ -s "$OUT/data/meta.json" ]; then
    echo "  already built, skipping" >> $Q
    continue
  fi

  mkdir -p "$W"
  if [ ! -s "$W/genome.fa" ]; then
    echo "  extracting from $Z" >> $Q
    unzip -o -j "/mnt/user-data/uploads/$Z" \
      "ncbi_dataset/data/$ACC/*_genomic.fna" \
      "ncbi_dataset/data/$ACC/genomic.gtf" -d "$W" >> $Q 2>&1
    # the genomic FASTA is the one that is not CDS or RNA
    for f in "$W"/*_genomic.fna; do
      case "$f" in *cds_from*|*rna*) rm -f "$f" ;; *) mv -f "$f" "$W/genome.fa" ;; esac
    done
    mv -f "$W/genomic.gtf" "$W/annotation.gtf" 2>/dev/null
  fi
  if [ ! -s "$W/genome.fa" ] || [ ! -s "$W/annotation.gtf" ]; then
    echo "  MISSING genome.fa or annotation.gtf, skipping $k" >> $Q
    continue
  fi

  # The workers share one copy of the genome, so two are affordable for every
  # genome here. Only something far larger would need dropping to one.
  big=$(stat -c %s "$W/genome.fa")
  if [ "$big" -gt 4000000000 ]; then PW=1; else PW=2; fi
  bash $S/build_species.sh "$W" "$OUT" 2 "$PW" >> $Q 2>&1
  if [ -s "$OUT/data/meta.json" ]; then
    echo "  built ok, freeing working files" >> $Q
    rm -f "$W/genome.fa" "$W/annotation.gtf" "$W/guides_all.tsv" \
          "$W/ot_hits.bin" "$W/ot_counts.bin" "$W/queries.txt" \
          "$W/guides_scan.tsv" "$W/guides_ranked.tsv" "$W/primer_kmers18.txt"
  else
    echo "  BUILD FAILED for $k" >> $Q
  fi
done
echo "=========== queue finished $(date +%H:%M:%S)" >> $Q
