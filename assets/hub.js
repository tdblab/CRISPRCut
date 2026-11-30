/* CRISPRCut hub.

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

const state = {
  species: [], loaded: new Map(),
  // A species that does not answer is not written off: a site can be mid
  // build, or just slow. Each failure is remembered with its time so the page
  // can try again by itself, and heal without anyone reloading it.
  failedAt: new Map(), tries: new Map(), retryTimer: null,
};
const RETRY_AFTER = 12000;   // leave it this long before trying again
const MAX_TRIES = 10;        // then stop, so a missing site is not hammered
const isLocal = location.protocol === "file:";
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
    // A site that was still building when this page first asked may have left
    // a failure cached in the browser. Retries carry a throwaway parameter so
    // they fetch afresh; the first attempt stays plain and cacheable.
    const tries = state.tries.get(sp.id) || 0;
    const bust = tries ? `?r=${tries}.${Date.now()}` : "";
    return loadScript((sp.data || sp.url) + "data/search.js" + bust).then((got) => {
      const hit = got.find(([k]) => k === "search");
      const rows = (hit && hit[1] && hit[1].g) || [];
      state.loaded.set(sp.id, rows);
      return rows;
    }).catch((e) => {
      state.failedAt.set(sp.id, Date.now());
      state.tries.set(sp.id, (state.tries.get(sp.id) || 0) + 1);
      throw e;
    });
  }).catch(() => null);
  return chain;
}

/* Worth another go? Only after a pause, and not forever. */
function mayRetry(sp) {
  if (state.loaded.has(sp.id)) return false;
  if ((state.tries.get(sp.id) || 0) >= MAX_TRIES) return false;
  const last = state.failedAt.get(sp.id);
  return !last || Date.now() - last >= RETRY_AFTER;
}

function pendingNow() {
  return state.species.filter((sp) => !state.loaded.has(sp.id));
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
        ${sp.top_pct ? `<dt>Top band</dt><dd>${sp.top_pct}% of genes</dd>` : ""}
      </dl>
      <p class="go">Open ${esc(sp.common || sp.species)}</p>
    </a>`).join("")}</div>`;
  $("#note").innerHTML = `${state.species.length} species.
    <b>Top band</b> is the share of genes with at least one guide that has no
    off-target site anywhere in that genome within two mismatches and also
    scores well on sequence quality. Searching loads each species' gene list as
    it is needed.`;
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
  // Anyone searching for a fish gene must not conclude the fish is missing
  // because its index has not arrived. Each absent species gets its own block
  // with a link that runs the same search on that species' own site.
  for (const sp of pendingNow()) {
    const why = state.failedAt.has(sp.id) ? "not answering yet" : "still loading";
    blocks.push(`
      <div class="sp-head">
        <h2>${esc(sp.species)}</h2>
        <span>${why}</span>
      </div>
      <a class="hit" href="${esc(sp.url)}#/search/${encodeURIComponent(q)}">
        <span class="ring"></span>
        <span class="nm">Search <b>${esc(q)}</b> on the
          ${esc(sp.common || sp.species)} site</span>
      </a>`);
  }

  const waiting = pendingNow().filter((sp) => !state.failedAt.has(sp.id));
  const miss = pendingNow().filter((sp) => state.failedAt.has(sp.id));
  const givenUp = miss.filter((sp) => (state.tries.get(sp.id) || 0) >= MAX_TRIES);
  let foot = "";
  if (waiting.length) {
    foot += `<p class="msg">Still loading ${waiting.map(
      (s) => esc(s.species)).join(", ")}.</p>`;
  }
  if (miss.length) {
    const names = miss.map((s) => esc(s.species)).join(", ");
    foot += `<p class="msg">No answer yet from ${names}. ${
      isLocal
        ? `This page is open from a folder on your machine, and searching every
           species at once needs their published sites. Open a species directly
           instead.`
        : givenUp.length === miss.length
          ? `Those sites are not responding. If one was published in the last few
             minutes its build may still be running, so reload this page
             shortly.`
          : `Usually that means the site was published very recently and its
             build is still running. This page keeps trying, so the results fill
             in on their own.`}</p>`;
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

  const pull = () => {
    state.species.forEach((sp) => {
      if (!mayRetry(sp)) return;
      loadSpecies(sp).then(() => { if (last) renderResults(last); });
    });
    schedule();
  };

  /* While a species is still missing and worth retrying, keep a slow timer
     going. A site published a minute ago comes good without a reload. */
  const schedule = () => {
    if (state.retryTimer) return;
    const more = state.species.some(
      (sp) => !state.loaded.has(sp.id)
              && (state.tries.get(sp.id) || 0) < MAX_TRIES);
    if (!more || isLocal) return;
    state.retryTimer = setTimeout(() => {
      state.retryTimer = null;
      pull();
      if (last) renderResults(last);
    }, RETRY_AFTER);
  };

  const run = () => {
    const q = box.value.trim();
    last = q;
    if (!q) { cards(); return; }
    renderResults(q);
    pull();
  };
  box.addEventListener("input", run);
  // Gene lists are a megabyte or two each, so with a dozen species it would be
  // rude to fetch them all just because someone opened the page. Nothing is
  // fetched until the first search, and each species appears as it arrives.
  setTimeout(() => box.focus(), 30);
}

$("#theme").addEventListener("click", () => {
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});
