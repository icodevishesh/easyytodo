const TRACKING_PARAM_PREFIXES = ["utm_"];
const TRACKING_PARAMS = new Set([
  "gclid",
  "fbclid",
  "msclkid",
  "ref",
  "ref_src",
  "igshid",
  "mc_cid",
  "mc_eid",
]);

/**
 * Canonicalizes a job posting URL so the same posting (with different
 * tracking params, casing, or trailing slashes) maps to one dedup key.
 * Returns null if the input is not a valid http(s) URL.
 */
export function normalizeUrl(rawUrl: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^www\./, "");

  const params = new URLSearchParams(parsed.search);
  for (const key of Array.from(params.keys())) {
    const lowerKey = key.toLowerCase();
    if (TRACKING_PARAMS.has(lowerKey) || TRACKING_PARAM_PREFIXES.some((p) => lowerKey.startsWith(p))) {
      params.delete(key);
    }
  }
  const sortedEntries = Array.from(params.entries()).sort(([a], [b]) => a.localeCompare(b));
  const search = sortedEntries.length > 0 ? `?${new URLSearchParams(sortedEntries).toString()}` : "";

  let pathname = parsed.pathname.replace(/\/+$/, "");
  if (pathname === "") pathname = "/";

  return `${hostname}${pathname}${search}`;
}

/** Best-effort job site name from a URL's hostname, for display (e.g. "LinkedIn"). */
export function detectJobSite(rawUrl: string): string | null {
  let hostname: string;
  try {
    hostname = new URL(rawUrl.trim()).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }

  const KNOWN_SITES: Record<string, string> = {
    "linkedin.com": "LinkedIn",
    "indeed.com": "Indeed",
    "naukri.com": "Naukri",
    "glassdoor.com": "Glassdoor",
    "wellfound.com": "Wellfound",
    "angel.co": "Wellfound",
    "lever.co": "Lever",
    "greenhouse.io": "Greenhouse",
    "workday.com": "Workday",
  };

  for (const [domain, label] of Object.entries(KNOWN_SITES)) {
    if (hostname === domain || hostname.endsWith(`.${domain}`)) return label;
  }

  return "Company site";
}
