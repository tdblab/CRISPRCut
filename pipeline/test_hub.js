/* Checks the hub against the real species sites on disk, by pointing its
   registry at them and serving their data files the way a browser would. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const HUB = process.argv[2] || "/home/claude/hub";
const SITES = {
  "sp://bicyclus/": process.argv[3] || "/home/claude/site",
  "sp://zebrafish/": process.argv[4] || "/home/claude/site-zf",
  "sp://killifish/": process.argv[5] || "/home/claude/site-kf",
  "sp://seabass/": process.argv[6] || "/home/claude/site-sb",
};

let pass = 0, fail = 0;
const t = (name, ok, extra) => {
  (ok ? pass++ : fail++);
  console.log(`${ok ? "  ok" : "FAIL"}  ${name}${extra ? "   [" + extra + "]" : ""}`);
};

const SPECIES = [
  { id: "bicyclus", species: "Bicyclus anynana", common: "squinting bush brown",
    url: "sp://bicyclus/", assembly: "ilBicAnyn1.1", genome_mb: 457,
    genes: 13577, guides: 135723, top_pct: 93.7 },
  { id: "zebrafish", species: "Danio rerio", common: "zebrafish",
    url: "sp://zebrafish/", assembly: "GRCz13ab", genome_mb: 1455,
    genes: 28554, guides: 285397, top_pct: 88.4 },
  { id: "killifish", species: "Nothobranchius furzeri", common: "turquoise killifish",
    url: "sp://killifish/", assembly: "NfurGRZ-RIMD1", genome_mb: 1479,
    genes: 24472, guides: 244674, top_pct: 87.8 },
  { id: "seabass", species: "Lates calcarifer", common: "Asian sea bass",
    url: "sp://seabass/", assembly: "TLL_Latcal_v3", genome_mb: 676,
    genes: 25237, guides: 252329, top_pct: 87.2 },
  { id: "ghost", species: "Nothing here", common: "unreachable",
    url: "sp://missing/", assembly: "x", genome_mb: 1, genes: 1, guides: 1 },
];

const errors = [];
const fetched = [];
const vc = new VirtualConsole();
vc.on("jsdomError", (e) => errors.push("jsdomError: " + e.message));
vc.on("error", (...a) => errors.push("console.error: " + a.join(" ")));

let html = fs.readFileSync(path.join(HUB, "index.html"), "utf8");
html = html.replace(/<script src="species.js[^"]*"><\/script>/, "");
const hubjs = fs.readFileSync(path.join(HUB, "assets/hub.js"), "utf8");

const dom = new JSDOM(html, {
  url: "https://example.org/", runScripts: "outside-only",
  virtualConsole: vc, pretendToBeVisual: true,
});
const { window } = dom;

// Serve <script src> from disk, as a browser would. Anything under a species
// url that is not on disk fails, which is how the offline case is exercised.
const origCreate = window.document.createElement.bind(window.document);
window.document.createElement = (tag) => {
  const el = origCreate(tag);
  if (String(tag).toLowerCase() !== "script") return el;
  let src = "";
  Object.defineProperty(el, "src", {
    configurable: true,
    get: () => src,
    set: (v) => {
      src = String(v);
      setTimeout(() => {
        fetched.push(src);
        let p = null;
        for (const [prefix, dir] of Object.entries(SITES)) {
          if (src.startsWith(prefix)) p = path.join(dir, src.slice(prefix.length));
        }
        if (p) p = p.split("?")[0];
        if (!p || !fs.existsSync(p)) { if (el.onerror) el.onerror(); return; }
        try { window.eval(fs.readFileSync(p, "utf8")); }
        catch (e) { errors.push("data script threw: " + e.message); }
        if (el.onload) el.onload();
      }, 0);
    },
  });
  return el;
};
window.matchMedia = window.matchMedia
  || (() => ({ matches: false, addListener() {}, removeListener() {} }));
window.scrollTo = () => {};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const $ = (s) => window.document.querySelector(s);

(async () => {
  window.eval(hubjs);
  window.eval(`__cc("species", ${JSON.stringify(SPECIES)})`);
  await sleep(200);

  const cards = window.document.querySelectorAll(".card");
  t("species cards render", cards.length === 5, `${cards.length} cards`);
  t("card names the species", /Bicyclus anynana/.test(window.document.body.textContent));
  t("card shows gene counts", /13,577/.test(window.document.body.textContent));
  t("card links to its species site",
    cards.length > 0 && cards[0].getAttribute("href") === "sp://bicyclus/");
  // the number on the cards and the sentence explaining it must agree: the
  // top band counts sequence quality too, not off-targets alone
  const note = $("#note").textContent.replace(/\s+/g, " ");
  t("the top band is explained, including the sequence score",
    /Top band/.test(note) && /no off-target site/.test(note)
    && /sequence quality/.test(note), note.slice(0, 90));
  t("the cards label that number the same way",
    /Top band/.test(window.document.querySelector(".card").textContent));

  const type = async (q, ms) => {
    const box = $("#q");
    box.value = q;
    box.dispatchEvent(new window.Event("input", { bubbles: true }));
    await sleep(ms || 2500);
  };

  await type("Dll", 6000);
  const o = () => $("#out").textContent.replace(/\s+/g, " ");
  t("butterfly gene found", /Bicyclus anynana/.test(o()) && /Dll/.test(o()),
    o().slice(0, 64));

  await type("shha");
  t("zebrafish gene found", /Danio rerio/.test(o()) && /shha/.test(o()),
    o().slice(0, 64));

  await type("pax6");
  const hits = $("#out").querySelectorAll(".hit");
  t("hits link into the species site", hits.length > 0
    && /^sp:\/\/\w+\/#\/gene\//.test(hits[0].getAttribute("href")),
    hits.length ? hits[0].getAttribute("href") : "none");
  t("hits carry a quality ring", hits.length > 0
    && hits[0].querySelector(".ring") != null);

  await type("sox2", 9000);
  const groups = $("#out").querySelectorAll(".sp-head").length;
  t("results grouped by species, several at once", groups >= 3, `${groups} groups`);
  t("killifish reached", /Nothobranchius/.test(o()));
  t("sea bass reached", /Lates calcarifer/.test(o()));

  t("a species that cannot be reached is reported", /No answer yet from/.test(o()),
    o().slice(-80));
  t("the reason given is a pending build, not a local folder",
    /build is still running|not responding/.test(o())
    && !/folder on your machine/.test(o()),
    o().slice(-120));

  await type("zzzzqqqnotagene");
  t("no match handled", /Nothing matched/.test(o()));

  // A site published moments ago must fill in by itself, with no reload.
  // First prove the page has really given up on it, then make it reachable.
  await type("Dll", 2500);
  const stillMissing = /No answer yet from[^<]*Nothing here/.test(
    $("#out").innerHTML.replace(/\s+/g, " "))
    || /Nothing here/.test(o().match(/No answer yet from[^.]*/)?.[0] || "");
  t("the page reports the unreachable species before it comes up", stillMissing,
    (o().match(/No answer yet from[^.]*/) || [""])[0].slice(0, 70));
  // the missing species must still offer a way through to its own site
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const links = [...$("#out").querySelectorAll("a.hit")].map(
    (a) => a.getAttribute("href"));
  t("an absent species still offers its own site, carrying the query",
    links.some((h) => /^sp:\/\/missing\/#\/search\/Dll$/.test(h)),
    links.filter((h) => h.includes("search")).join(" ") || "none");
  t("that offer names the species", /Nothing here/.test(o()));

  SITES["sp://missing/"] = process.argv[3] || "/home/claude/site";
  let healed = false;
  for (let i = 0; i < 25; i++) {
    await sleep(2000);
    const ghostHit = [...$("#out").querySelectorAll("a.hit")].some(
      (a) => /^sp:\/\/missing\/#\/gene\//.test(a.getAttribute("href")));
    if (ghostHit && !/No answer yet from/.test(o())) { healed = true; break; }
  }
  t("a species that comes up late is picked up with no reload", healed,
    `${$("#out").querySelectorAll(".sp-head").length} groups after retry`);
  t("and it is no longer listed as unreachable", !/No answer yet from/.test(o()));
  t("a retry fetches afresh rather than reusing a cached failure",
    fetched.some((u) => /\?r=\d+\./.test(u)),
    fetched.filter((u) => u.includes("?r=")).slice(0, 1).join("") || "no retry yet");
  delete SITES["sp://missing/"];

  await type("");
  t("clearing the box brings the cards back",
    window.document.querySelectorAll(".card").length === 5);

  $("#theme").dispatchEvent(new window.Event("click", { bubbles: true }));
  t("theme switch works", window.document.documentElement.dataset.theme === "dark");

  t("no runtime errors", errors.length === 0, errors.slice(0, 2).join(" | "));

  console.log(`\n${pass}/${pass + fail} checks passed`);
  process.exit(fail ? 1 : 0);
})();
