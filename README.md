<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
    <img src="assets/logo.svg" alt="CRISPRCut" width="360">
  </picture>
</p>

# CRISPRCut




https://github.com/user-attachments/assets/cc284efa-c3e7-4aa1-a2f6-40675d543a26



Precomputed, off-target-verified SpCas9 guides for every protein-coding gene of
a genome, each one paired with primers for amplicon sequencing. Built for
non-model organisms, where no such resource exists.

This repository is the front door. It holds no gene data. Each species lives in
its own repository, because one genome runs to hundreds of megabytes and they
would not sit together comfortably. This page loads the gene list of every
species and searches all of them at once, then sends you to the species site
that has the guides.

Live at **https://tirthadasbanerjee.com/CRISPRCut/**

## The species

16 species, 287,002 coding genes, 2,866,099 published guides, every one scanned against its whole genome.

| Species | Common name | Assembly | Genome | Genes | Guides | Repository |
| --- | --- | --- | --- | --- | --- | --- |
| *Bicyclus anynana* | squinting bush brown | ilBicAnyn1.1 | 457 Mb | 13,577 | 135,723 | [`tdblab/crisprcut-bicyclus`](https://tirthadasbanerjee.com/crisprcut-bicyclus/) |
| *Danio rerio* | zebrafish | GRCz13ab | 1,455 Mb | 28,554 | 285,397 | [`tdblab/crisprcut-zebrafish`](https://tirthadasbanerjee.com/crisprcut-zebrafish/) |
| *Nothobranchius furzeri* | turquoise killifish | NfurGRZ-RIMD1 | 1,479 Mb | 24,472 | 244,674 | [`tdblab/crisprcut-killifish`](https://tirthadasbanerjee.com/crisprcut-killifish/) |
| *Lates calcarifer* | Asian sea bass | TLL_Latcal_v3 | 676 Mb | 25,237 | 252,329 | [`tdblab/crisprcut-seabass`](https://tirthadasbanerjee.com/crisprcut-seabass/) |
| *Drosophila melanogaster* | fruit fly | Release 6 plus ISO1 MT | 144 Mb | 13,985 | 139,508 | [`tdblab/crisprcut-drosophila`](https://tirthadasbanerjee.com/crisprcut-drosophila/) |
| *Aedes aegypti* | yellow fever mosquito | AaegL5.0 | 1,279 Mb | 14,623 | 146,204 | [`tdblab/crisprcut-aedes`](https://tirthadasbanerjee.com/crisprcut-aedes/) |
| *Anopheles gambiae* | African malaria mosquito | idAnoGambNW_F1_1 | 264 Mb | 12,517 | 125,147 | [`tdblab/crisprcut-anopheles`](https://tirthadasbanerjee.com/crisprcut-anopheles/) |
| *Arabidopsis thaliana* | thale cress | TAIR10.1 | 120 Mb | 27,549 | 274,165 | [`tdblab/crisprcut-arabidopsis`](https://tirthadasbanerjee.com/crisprcut-arabidopsis/) |
| *Bombyx mori* | domestic silkmoth | ASM3026992v2 | 462 Mb | 13,458 | 134,509 | [`tdblab/crisprcut-silkmoth`](https://tirthadasbanerjee.com/crisprcut-silkmoth/) |
| *Danaus plexippus* | monarch butterfly | MEX_DaPlex | 245 Mb | 12,804 | 127,986 | [`tdblab/crisprcut-monarch`](https://tirthadasbanerjee.com/crisprcut-monarch/) |
| *Heliconius melpomene* | postman butterfly | ASM5695672v1 | 298 Mb | 13,646 | 136,369 | [`tdblab/crisprcut-heliconius`](https://tirthadasbanerjee.com/crisprcut-heliconius/) |
| *Homo sapiens* | human | GRCh38.p14 | 3,298 Mb | 24,098 | 240,074 | [`tdblab/crisprcut-human`](https://tirthadasbanerjee.com/crisprcut-human/) |
| *Mus musculus* | house mouse | GRCm39 | 2,728 Mb | 22,835 | 227,744 | [`tdblab/crisprcut-mouse`](https://tirthadasbanerjee.com/crisprcut-mouse/) |
| *Papilio machaon* | common yellow swallowtail | ilPapMach1.1 | 252 Mb | 13,379 | 133,715 | [`tdblab/crisprcut-papilio-machaon`](https://tirthadasbanerjee.com/crisprcut-papilio-machaon/) |
| *Papilio xuthus* | Asian swallowtail butterfly | Pxut_1.1 | 224 Mb | 12,564 | 125,575 | [`tdblab/crisprcut-papilio-xuthus`](https://tirthadasbanerjee.com/crisprcut-papilio-xuthus/) |
| *Wolffia australiana* | watermeal | ASM2967742v1 | 359 Mb | 13,704 | 136,980 | [`tdblab/crisprcut-wolffia`](https://tirthadasbanerjee.com/crisprcut-wolffia/) |

## Deploying

[DEPLOY.md](DEPLOY.md) has the full steps: creating a species repository,
pushing it, turning on Pages, and updating this hub so every site picks the
new species up.

## Adding a species

`species.js` in this repository is the only list. Add an entry to it and both
things below start working, with no change to any other repository:

* the new species appears on this page and in its search
* every species site shows it in the switcher in its header, because each site
  reads this same file

```js
{
  "id": "mouse",
  "species": "Mus musculus",
  "common": "house mouse",
  "url": "https://tirthadasbanerjee.com/crisprcut-mouse/",
  "repo": "tdblab/crisprcut-mouse",
  "assembly": "GRCm39",
  "genome_mb": 2723,
  "genes": 21000,
  "guides": 210000,
  "clean_pct": 90.0
}
```

`url` must end in a slash. The counts are only for the card on the front page.

This repository is `tdblab/CRISPRCut`, and each species site asks it for the
list at the `HUB` address near the top of that site's `assets/app.js`. If you
move or rename the hub, change that one line in all 16 species sites.

## How the search works

The species sites publish their gene index as `data/search.js`, a plain script
that hands its contents to the page. This page loads each of those over the
network and searches them together. That needs the published sites, so the
all-species search works on the web and not from a folder on your own machine.
Opening a species always works, either way.

## What is in here

```
index.html       the page
species.js       the list of species, the only file you edit
assets/hub.css   styles
assets/hub.js    search across species
assets/mark.svg  logo mark, also the tab icon
pipeline/        the tests for this page
```

## Checking it

```bash
node pipeline/test_assets.js .
node pipeline/test_hub.js . ../crisprcut-bicyclus ../crisprcut-zebrafish \
     ../crisprcut-killifish ../crisprcut-seabass
```

The first checks that every file this page asks for is actually present, which
is what goes wrong if the folder is split up. The second renders this page
against the real species sites on disk and checks the cards, the cross-species
search, the links out, and what happens when a species cannot be reached.

## Hosting on GitHub Pages

1. Create a repository named `crisprcut` and push this folder at its root.
2. Open **Settings → Pages**, set **Source** to *Deploy from a branch*, branch
   `main`, folder `/ (root)`, and save.
3. The page appears at `https://tdblab.github.io/crisprcut/` within a minute.
