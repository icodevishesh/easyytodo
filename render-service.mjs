// render-service.mjs - tiny Playwright "return rendered HTML" API.
// Deploy on a small always-on host (Render, Railway, Fly.io, a VPS), NOT inside Netlify Functions.
// Setup: npm i express playwright && npx playwright install --with-deps chromium
// Env: RENDER_TOKEN (required, long random string), PORT (optional)
import express from "express";
import { chromium } from "playwright";
import dns from "node:dns/promises";
import net from "node:net";

const TOKEN = process.env.RENDER_TOKEN;
if (!TOKEN) throw new Error("Set RENDER_TOKEN");
const MAX_CONCURRENT = 2;
const UA = "Mozilla/5.0 (compatible; easyytodo/1.0)";
let active = 0;
let browser;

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

async function assertSafe(href) {
  const u = new URL(href);
  if (!["http:", "https:"].includes(u.protocol)) throw new Error("bad_protocol");
  const addrs = await dns.lookup(u.hostname, { all: true });
  if (addrs.some((a) => isPrivateIp(a.address))) throw new Error("blocked_address");
}

async function getBrowser() {
  if (!browser?.isConnected()) browser = await chromium.launch();
  return browser;
}

const app = express();
app.use(express.json({ limit: "10kb" }));

app.post("/render", async (req, res) => {
  if (req.get("authorization") !== `Bearer ${TOKEN}`) return res.sendStatus(401);
  if (active >= MAX_CONCURRENT) return res.sendStatus(429);

  let href;
  try {
    href = new URL(req.body?.url).href;
    await assertSafe(href);
  } catch {
    return res.sendStatus(400);
  }

  active++;
  let ctx;
  try {
    ctx = await (await getBrowser()).newContext({ userAgent: UA });
    const page = await ctx.newPage();
    // The browser follows redirects and loads sub-requests, so check every request, not just the first.
    await page.route("**/*", async (route) => {
      const r = route.request();
      if (["image", "media", "font"].includes(r.resourceType())) return route.abort(); // faster, lighter
      if (!/^https?:/.test(r.url())) return route.continue();
      try { await assertSafe(r.url()); } catch { return route.abort(); }
      return route.continue();
    });
    await page.goto(href, { waitUntil: "domcontentloaded", timeout: 20000 });
    await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {}); // best effort
    res.type("text/html").send(await page.content());
  } catch {
    res.sendStatus(502);
  } finally {
    await ctx?.close().catch(() => {});
    active--;
  }
});

app.listen(process.env.PORT || 3000);
