// extractor.mjs - job link extraction cascade for easyytodo (Node 18+, npm i cheerio)
import * as cheerio from "cheerio";
import dns from "node:dns/promises";
import net from "node:net";

const MAX_BYTES = 2_000_000, TIMEOUT_MS = 8000, MAX_REDIRECTS = 3;
const UA = "Mozilla/5.0 (compatible; easyytodo/1.0)";

// ---------- Step 1: URL normalization (also used for duplicate detection) ----------
const SITE_RULES = {
  "career.infosys.com": { company: "Infosys", keepParams: ["jobReferenceCode"] },
  // add the career sites you use: { company, keepParams }
};

export function normalizeUrl(raw) {
  const u = new URL(raw);
  u.hash = "";
  const keep = SITE_RULES[u.hostname]?.keepParams;
  for (const k of [...u.searchParams.keys()]) {
    const tracking = /^(utm_|fbclid|gclid|trackingid|refid)/i.test(k);
    if (keep ? !keep.includes(k) : tracking) u.searchParams.delete(k);
  }
  u.searchParams.sort();
  return u.toString();
}

// ---------- Step 2: safe fetching (SSRF protection, timeout, size limit) ----------
function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  const x = ip.toLowerCase();
  if (x.startsWith("::ffff:")) return isPrivateIp(x.slice(7));
  return x === "::1" || x === "::" || /^(fc|fd|fe[89ab])/.test(x);
}

async function assertSafe(url) {
  const u = new URL(url);
  if (!["http:", "https:"].includes(u.protocol)) throw new Error("bad_protocol");
  const addrs = await dns.lookup(u.hostname, { all: true });
  if (addrs.some((a) => isPrivateIp(a.address))) throw new Error("blocked_address");
}

async function readLimited(res) {
  const reader = res.body.getReader();
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BYTES) { await reader.cancel(); break; }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function fetchHtml(url) {
  let current = url;
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    await assertSafe(current); // re-check on every redirect hop
    const res = await fetch(current, {
      redirect: "manual",
      headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const loc = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && loc) {
      current = new URL(loc, current).toString();
      continue;
    }
    if (!res.ok) throw new Error("http_" + res.status);
    return await readLimited(res);
  }
  throw new Error("too_many_redirects");
}

async function getJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error("http_" + res.status);
  return res.json();
}

// ---------- Step 3: reading the HTML ----------
const strip = (s) => (s ? cheerio.load(s).text().replace(/\s+/g, " ").trim().slice(0, 20000) : null);

function fromJsonLd($) {
  for (const el of $('script[type="application/ld+json"]').toArray()) {
    try {
      const data = JSON.parse($(el).contents().text());
      const list = [].concat(data, data?.["@graph"] ?? []);
      const j = list.find((d) => d?.["@type"]?.includes?.("JobPosting"));
      if (!j) continue;
      const addr = [].concat(j.jobLocation ?? [])[0]?.address;
      return {
        role: j.title || null,
        company: j.hiringOrganization?.name || null,
        location: [addr?.addressLocality, addr?.addressRegion].filter(Boolean).join(", ") || null,
        description: strip(j.description),
      };
    } catch { /* ignore bad JSON-LD blocks */ }
  }
  return null;
}

function fromMeta($) {
  const title = ($('meta[property="og:title"]').attr("content") || $("title").text() || "").trim();
  const parts = title.split(/\s+[|\-\u2013\u2014]\s+|\s+at\s+/i).map((s) => s.trim()).filter(Boolean);
  return { role: parts[0] || null, company: parts[1] || null };
}

// Parse once, in the right order (script tags are removed before text is read).
function analyze(html) {
  const $ = cheerio.load(html);
  const jsonld = fromJsonLd($);
  const meta = fromMeta($);
  const embedded = $("script#__NEXT_DATA__").contents().text().slice(0, 20000) || null;
  const hasRoot = $("#root,#app,#__next,#__nuxt,app-root").length > 0;
  const needsJs = /javascript/i.test($("noscript").text());
  $("script,style,noscript,svg,iframe").remove();
  const text = $("body").text().replace(/\s+/g, " ").trim();
  // Shell = almost no visible text, usually with an app root and a "enable JavaScript" notice
  const isShell = text.length < 400 || ((hasRoot || needsJs) && text.length < 1200);
  return { jsonld, meta, embedded, text: text.slice(0, 20000), isShell };
}

// ---------- Step 4: site adapters (public JSON APIs of common job platforms) ----------
// Verify these endpoints against each platform's current docs before relying on them.
const ADAPTERS = [
  {
    match: (u) => /(^|\.)greenhouse\.io$/.test(u.hostname),
    async run(u) {
      const m = u.pathname.match(/^\/([^/]+)\/jobs\/(\d+)/);
      if (!m) return null;
      const j = await getJson(`https://boards-api.greenhouse.io/v1/boards/${m[1]}/jobs/${m[2]}`);
      return { role: j.title, company: m[1], location: j.location?.name, description: strip(j.content) };
    },
  },
  {
    match: (u) => u.hostname === "jobs.lever.co",
    async run(u) {
      const m = u.pathname.match(/^\/([^/]+)\/([0-9a-f-]{36})/);
      if (!m) return null;
      const j = await getJson(`https://api.lever.co/v0/postings/${m[1]}/${m[2]}`);
      return { role: j.text, company: m[1], location: j.categories?.location, description: j.descriptionPlain };
    },
  },
  // Add one for career.infosys.com after you find its JSON request in DevTools > Network.
];

// ---------- Step 5: rendering service for JavaScript-only pages ----------
// RENDER_ENDPOINT is the full URL of your provider's "return rendered HTML" API (token included).
// Adapt the request body to the provider you choose.
export async function renderWithService(url) {
  await assertSafe(url);
  const res = await fetch(process.env.RENDER_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.RENDER_TOKEN}`, // must match the render service's RENDER_TOKEN
    },
    body: JSON.stringify({ url }),
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error("render_http_" + res.status);
  return res.text();
}

// ---------- The cascade ----------
function fill(out, patch, by) {
  if (!patch) return;
  for (const k of ["company", "role", "location", "description"]) {
    if (!out[k] && patch[k]) { out[k] = patch[k]; out.sources[k] = by; } // never overwrite a better source
  }
}

/**
 * extractJob(url, { render, llm })
 *  render: async (url) => html        (optional, e.g. renderWithService)
 *  llm:    async (text) => {company, role, location}   (optional, only called for missing fields)
 * Returns fields plus `sources` (which method filled each field) and `state`:
 *  done | partial | needs_user. `reason` explains failures (js_shell, http_403, ...).
 */
export async function extractJob(rawUrl, { render, llm } = {}) {
  const url = normalizeUrl(rawUrl);
  const u = new URL(url);
  const out = {
    url, company: SITE_RULES[u.hostname]?.company ?? null, role: null, location: null,
    description: null, sources: {}, state: "needs_user", reason: null,
  };
  if (out.company) out.sources.company = "domain";

  for (const a of ADAPTERS) {
    if (!a.match(u)) continue;
    try { const r = await a.run(u); if (r?.role) { fill(out, r, "ats"); break; } } catch { /* fall through */ }
  }

  if (!out.role) {
    let html;
    try { html = await fetchHtml(url); } catch (e) { out.reason = e.message; return out; }
    let a = analyze(html);

    if (a.isShell && render) {
      try { a = analyze(await render(url)); } catch { out.reason = "render_failed"; }
    }

    fill(out, a.jsonld, "jsonld");
    if (!a.isShell) fill(out, a.meta, "meta"); // page titles on shells are generic, so skip them

    const text = a.isShell ? a.embedded : a.text;
    if ((!out.role || !out.company) && text && llm) {
      try { fill(out, await llm(text), "llm"); } catch { /* keep what we have */ }
    }
    if (a.isShell && !out.role) out.reason ??= "js_shell";
  }

  out.state = out.role && out.company ? "done" : out.role || out.company || out.description ? "partial" : "needs_user";
  return out;
}
