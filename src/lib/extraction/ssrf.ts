import dns from "node:dns/promises";
import net from "node:net";

/** True if an IPv4/IPv6 address is loopback, private, link-local, or otherwise non-public. */
export function isDisallowedIp(ip: string): boolean {
  const type = net.isIP(ip);

  if (type === 4) {
    const [a, b] = ip.split(".").map(Number);
    if (a === 127) return true; // loopback
    if (a === 10) return true; // private
    if (a === 172 && b >= 16 && b <= 31) return true; // private
    if (a === 192 && b === 168) return true; // private
    if (a === 169 && b === 254) return true; // link-local
    if (a === 0) return true; // "this network"
    return false;
  }

  if (type === 6) {
    const lower = ip.toLowerCase();
    if (lower === "::1") return true; // loopback
    if (lower.startsWith("fe80:") || lower.startsWith("::ffff:fe80:")) return true; // link-local
    if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // unique local fc00::/7
    if (lower.startsWith("::ffff:127.")) return true; // IPv4-mapped loopback
    return false;
  }

  // Not a parseable IP — treat as disallowed rather than risk a surprise.
  return true;
}

/**
 * Resolves `hostname` and throws if any resolved address is private/loopback/link-local.
 * Must be re-checked on every redirect hop, since a public hostname can redirect to an
 * internal one (classic SSRF-via-redirect).
 */
export async function assertHostIsPublic(hostname: string): Promise<void> {
  const addresses = await dns.lookup(hostname, { all: true });
  if (addresses.length === 0) {
    throw new Error(`DNS resolution returned no addresses for ${hostname}`);
  }
  for (const { address } of addresses) {
    if (isDisallowedIp(address)) {
      throw new Error(`${hostname} resolves to a non-public address (${address})`);
    }
  }
}
