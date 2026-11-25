import { assertHostIsPublic } from "./ssrf";

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB
const TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 3;
const USER_AGENT = "Mozilla/5.0 (compatible; easyytodoBot/1.0; job application tracker)";

export type FetchPageErrorCode =
  | "invalid_protocol"
  | "blocked_host"
  | "fetch_failed"
  | "timeout"
  | "bad_status"
  | "bad_redirect"
  | "too_many_redirects"
  | "too_large"
  | "no_body";

export class FetchPageError extends Error {
  code: FetchPageErrorCode;
  constructor(message: string, code: FetchPageErrorCode) {
    super(message);
    this.code = code;
  }
}

/**
 * Fetches a page's HTML with SSRF protection (DNS-checked on every redirect hop),
 * an 8s timeout, a 2MB cap, and at most 3 redirects. http/https only.
 */
export async function fetchPageHtml(startUrl: string): Promise<{ html: string; finalUrl: string }> {
  let currentUrl = startUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const parsed = new URL(currentUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new FetchPageError(`Unsupported protocol: ${parsed.protocol}`, "invalid_protocol");
    }

    try {
      await assertHostIsPublic(parsed.hostname);
    } catch (err) {
      throw new FetchPageError(err instanceof Error ? err.message : "Host check failed", "blocked_host");
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch(currentUrl, {
        redirect: "manual",
        signal: controller.signal,
        headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml" },
      });
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      throw new FetchPageError(
        isAbort ? "Request timed out" : `Fetch failed: ${err instanceof Error ? err.message : String(err)}`,
        isAbort ? "timeout" : "fetch_failed"
      );
    } finally {
      clearTimeout(timeout);
    }

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) throw new FetchPageError("Redirect response had no Location header", "bad_redirect");
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }

    if (!res.ok) {
      throw new FetchPageError(`Page responded with status ${res.status}`, "bad_status");
    }

    const contentLength = res.headers.get("content-length");
    if (contentLength && Number(contentLength) > MAX_BYTES) {
      throw new FetchPageError("Page exceeds the 2MB size limit", "too_large");
    }

    const reader = res.body?.getReader();
    if (!reader) throw new FetchPageError("Response had no body", "no_body");

    const chunks: Uint8Array[] = [];
    let received = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > MAX_BYTES) {
        await reader.cancel();
        throw new FetchPageError("Page exceeds the 2MB size limit", "too_large");
      }
      chunks.push(value);
    }

    return { html: Buffer.concat(chunks).toString("utf8"), finalUrl: currentUrl };
  }

  throw new FetchPageError("Exceeded the maximum number of redirects", "too_many_redirects");
}
