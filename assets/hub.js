/* CrispCut hub.

   The front door to the species sites. It holds no gene data of its own: it
   loads each species site's own search index over the network and searches
   all of them together, then links out to the site that has the guides.

   Data files on the species sites are classic scripts that hand their payload
   to a function called __ng, which is what lets those sites work from a plain
   folder with no web server. This page defines __ng too, collects whatever a
   script hands over, and attributes it to the species whose file it just
   asked for. Only one is ever in flight at a time, so there is no mixing up. */

const $ = (s, r) => (r || document).querySelector(s);
const num = (n) => (n == null ? "" : n.toLocaleString("en-US"));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const state = { species: [], loaded: new Map(), failed: new Set() };
let inbox = [];

/* Both the registry and the species data files call this. */
window.__cc = (key, payload) => { if (key === "species") startup(payload); };
window.__ng = (key, payload) => { inbox.push([key, payload]); };

/* ------------------------------------------------------------------ theme */
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem("cc-theme", t); } catch (e) { /* private mode */ }
}
try {
  const saved = localStorage.getItem("cc-theme");
  if (saved) document.documentElement.dataset.theme = saved;
  else if (window.matchMedia
    && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    document.documentElement.dataset.theme = "dark";
  }
} catch (e) { /* private mode */ }

/* ------------------------------------------------------------ script load */
function loadScript(url) {
  return new Promise((resolve, reject) => {
    inbox = [];
    const s = document.createElement("script");
    s.src = url;
    s.onload = () => { const got = inbox; inbox = []; resolve(got); };
    s.onerror = () => { inbox = []; reject(new Error("cannot reach " + url)); };
    document.head.appendChild(s);
  });
}

/* One species at a time, so each payload belongs to the file just requested. */
let chain = Promise.resolve();
function loadSpecies(sp) {
  if (state.loaded.has(sp.id)) return Promise.resolve(state.loaded.get(sp.id));
  chain = chain.then(() => {
    if (state.loaded.has(sp.id)) return state.loaded.get(sp.id);
    // data defaults to the site itself, and is separate so the gene list can
    // be served from somewhere other than the page it links to.
    return loadScript((sp.data || sp.url) + "data/search.js").then((got) => {
      const hit = got.find(([k]) => k === "search");
      const rows = (hit && hit[1] && hit[1].g) || [];
      state.loaded.set(sp.id, rows);
      return rows;
    }).catch((e) => { state.failed.add(sp.id); throw e; });
  }).catch(() => null);
  return chain;
}

/* --------------------------------------------------------------- matching */
/* Same idea as a species site's own search, kept to names only: the hub is
   for finding which species has your gene, not for reading guides. */
function rank(rows, q) {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  const out = [];
  for (const g of rows) {
    const sym = (g[1] || "").toLowerCase();
    const id = (g[0] || "").toLowerCase();
    const name = (g[2] || "").toLowerCase();
    const fly = (g[3] || "").toLowerCase();
    let sc = 0;
    if (sym === s || id === s) sc = 1;
    else if (fly && fly === s) sc = 2;
    else if (sym.startsWith(s)) sc = 10;
    else if (id.startsWith(s)) sc = 11;
    else if (fly && fly.startsWith(s)) sc = 12;
    else if (sym.includes(s)) sc = 30;
    else if (name.includes(s)) sc = 40;
    else continue;
    out.push([sc, g]);
  }
  out.sort((a, b) => a[0] - b[0] || String(a[1][1]).localeCompare(String(b[1][1])));
  return out.slice(0, 12).map((x) => x[1]);
}

/* ----------------------------------------------------------------- render */
function cards() {
  $("#out").innerHTML = `<div class="cards">${state.species.map((sp) => `
    <a class="card" href="${esc(sp.url)}">
      <h2>${esc(sp.species)}</h2>
      <p class="common">${esc(sp.common || "")}</p>
      <dl>
        <dt>Genes</dt><dd>${num(sp.genes)}</dd>
        <dt>Guides</dt><dd>${num(sp.guides)}</dd>
        <dt>Assembly</dt><dd>${esc(sp.assembly || "")}, ${num(sp.genome_mb)} Mb</dd>
        ${sp.clean_pct ? `<dt>Clean</dt><dd>${sp.clean_pct}% of genes</dd>` : ""}
      </dl>
      <p class="go">Open ${esc(sp.common || sp.species)}</p>
    </a>`).join("")}</div>`;
  $("#note").innerHTML = `${state.species.length} species.
    <b>Clean</b> means the share of genes with at least one guide that has no
    off-target site anywhere in that genome within two mismatches.`;
}

function tier(g) {
  const t = g[9];
  return t === 3 ? "t3" : t === 2 ? "t2" : t === 1 ? "t1" : "t0";
}

function renderResults(q) {
  const out = $("#out");
  const blocks = [];
  let total = 0;
  for (const sp of state.species) {
    const rows = state.loaded.get(sp.id);
    if (!rows) continue;
    const hits = rank(rows, q);
    if (!hits.length) continue;
    total += hits.length;
    blocks.push(`
      <div class="sp-head">
        <h2>${esc(sp.species)}</h2>
        <span>${hits.length} match${hits.length === 1 ? "" : "es"}</span>
      </div>
      ${hits.map((g) => `
        <a class="hit" href="${esc(sp.url)}#/gene/${encodeURIComponent(g[0])}">
          <span class="ring ${tier(g)}"></span>
          <span class="sym">${esc(g[1])}</span>
          <span class="nm">${esc(g[2] || "")}</span>
          <span class="mono" style="font-size:13px;color:var(--ink3)">${esc(g[0])}</span>
        </a>`).join("")}`);
  }
  const miss = state.species.filter((sp) => state.failed.has(sp.id));
  const pending = state.species.filter(
    (sp) => !state.loaded.has(sp.id) && !state.failed.has(sp.id));
  let foot = "";
  if (pending.length) {
    foot += `<p class="msg">Still loading ${pending.map(
      (s) => esc(s.species)).join(", ")}.</p>`;
  }
  if (miss.length) {
    foot += `<p class="msg">Could not reach ${miss.map(
      (s) => esc(s.species)).join(", ")}. Searching every species at once needs
      the published sites, so it does not work from a folder on your own
      machine. You can still open that species directly.</p>`;
  }
  out.innerHTML = `<div class="results">${
    total ? blocks.join("")
          : `<p class="msg">Nothing matched <b>${esc(q)}</b> yet.</p>`}${foot}</div>`;
}

/* ------------------------------------------------------------------ wiring */
function startup(list) {
  state.species = list || [];
  cards();
  const box = $("#q");
  let last = "";
  const run = () => {
    const q = box.value.trim();
    last = q;
    if (!q) { cards(); return; }
    renderResults(q);
    // Pull in whatever is not here yet, then redraw with the same query.
    state.species.forEach((sp) => {
      if (state.loaded.has(sp.id) || state.failed.has(sp.id)) return;
      loadSpecies(sp).then(() => { if (last === q) renderResults(q); });
    });
  };
  box.addEventListener("input", run);
  // Warm the indexes up so the first search is instant.
  state.species.forEach((sp) => loadSpecies(sp).then(() => {
    if (last) renderResults(last);
  }));
  setTimeout(() => box.focus(), 30);
}

$("#theme").addEventListener("click", () => {
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});
