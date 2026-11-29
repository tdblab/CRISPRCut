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

## Deploying

[DEPLOY.md](DEPLOY.md) has the full steps: creating the five repositories,
pushing each one, turning on Pages, and replacing an earlier single-species
site without breaking links people already have.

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
  "url": "https://tirthadasbanerjee.com/crispcut-mouse/",
  "repo": "tdblab/crispcut-mouse",
  "assembly": "GRCm39",
  "genome_mb": 2723,
  "genes": 21000,
  "guides": 210000,
  "clean_pct": 90.0
}
```

`url` must end in a slash. The counts are only for the card on the front page.

This repository is `tdblab/CrispCut`, and each species site asks it for the
list at the `HUB` address near the top of that site's `assets/app.js`. If you
move or rename the hub, change that one line in all four species sites.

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
node pipeline/test_hub.js . ../crispcut-bicyclus ../crispcut-zebrafish \
     ../crispcut-killifish ../crispcut-seabass
```

The first checks that every file this page asks for is actually present, which
is what goes wrong if the folder is split up. The second renders this page
against the real species sites on disk and checks the cards, the cross-species
search, the links out, and what happens when a species cannot be reached.

<<<<<<< HEAD
## Hosting on GitHub Pages

1. Create a repository named `crispcut` and push this folder at its root.
2. Open **Settings → Pages**, set **Source** to *Deploy from a branch*, branch
   `main`, folder `/ (root)`, and save.
3. The page appears at `https://tdblab.github.io/crispcut/` within a minute.
=======
>>>>>>> d1303dc8c57b76da182622aa8cddee9c000c8fc1
