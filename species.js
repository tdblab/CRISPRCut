/* The one list of CrispCut species.

   This file is the registry. The hub reads it, and every species site reads it
   too, so adding a species means editing this file only, in this repository.

   url   must end in a slash and point at that species' published site.
   data  optional, also ending in a slash: where to load that species' gene
         list from, if it is not served from the site itself. Defaults to url.
   The counts are only for the cards on the front page; the hub reads the real
   numbers from each site when it loads one. */
__cc("species", [
  {
    "id": "bicyclus",
    "species": "Bicyclus anynana",
    "common": "squinting bush brown",
    "url": "https://tirthadasbanerjee.com/crispcut-bicyclus/",
    "repo": "tdblab/crispcut-bicyclus",
    "assembly": "ilBicAnyn1.1",
    "genome_mb": 457,
    "genes": 13577,
    "guides": 135723,
    "clean_pct": 93.7
  },
  {
    "id": "zebrafish",
    "species": "Danio rerio",
    "common": "zebrafish",
    "url": "https://tirthadasbanerjee.com/crispcut-zebrafish/",
    "repo": "tdblab/crispcut-zebrafish",
    "assembly": "GRCz13ab",
    "genome_mb": 1455,
    "genes": 28554,
    "guides": 285397,
    "clean_pct": 88.4
  },
  {
    "id": "killifish",
    "species": "Nothobranchius furzeri",
    "common": "turquoise killifish",
    "url": "https://tirthadasbanerjee.com/crispcut-killifish/",
    "repo": "tdblab/crispcut-killifish",
    "assembly": "NfurGRZ-RIMD1",
    "genome_mb": 1479,
    "genes": 24472,
    "guides": 244674,
    "clean_pct": 87.8
  },
  {
    "id": "seabass",
    "species": "Lates calcarifer",
    "common": "Asian sea bass",
    "url": "https://tirthadasbanerjee.com/crispcut-seabass/",
    "repo": "tdblab/crispcut-seabass",
    "assembly": "TLL_Latcal_v3",
    "genome_mb": 676,
    "genes": 25237,
    "guides": 252329,
    "clean_pct": 87.2
  }
]);
