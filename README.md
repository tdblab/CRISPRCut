<p align="center"><img src="assets/logo.svg" alt="CrispCut" width="360"></p>

# CrispCut

Precomputed, off-target-verified SpCas9 guides for every protein-coding gene of
a genome, each one paired with primers for amplicon sequencing. Built for
non-model organisms, where no such resource exists.

This repository is the front door. It holds no gene data. Each species lives in
its own repository, because one genome runs to hundreds of megabytes and they
would not sit together comfortably. This page loads the gene list of every
species and searches all of them at once, then sends you to the species site
that has the guides.

Live at **https://tirthadasbanerjee.com/CrispCut/**

## The species

| Species | Common name | Genes | Repository | Site |
| --- | --- | --- | --- | --- |
| *Bicyclus anynana* | squinting bush brown | 13,577 | `tdblab/crispcut-bicyclus` | https://tirthadasbanerjee.com/crispcut-bicyclus/ |
| *Danio rerio* | zebrafish | 28,554 | `tdblab/crispcut-zebrafish` | https://tirthadasbanerjee.com/crispcut-zebrafish/ |
| *Nothobranchius furzeri* | turquoise killifish | 24,472 | `tdblab/crispcut-killifish` | https://tirthadasbanerjee.com/crispcut-killifish/ |
| *Lates calcarifer* | Asian sea bass | 25,237 | `tdblab/crispcut-seabass` | https://tirthadasbanerjee.com/crispcut-seabass/ |


## How the search works

The species sites publish their gene index as `data/search.js`, a plain script
that hands its contents to the page. This page loads each of those over the
network and searches them together. That needs the published sites, so the
all-species search works on the web and not from a folder on your own machine.
Opening a species always works, either way.

