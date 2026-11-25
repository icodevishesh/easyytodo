import { describe, expect, it } from "vitest";
import { assertHostIsPublic, isDisallowedIp } from "../ssrf";

describe("isDisallowedIp", () => {
  it("blocks IPv4 loopback, private, and link-local ranges", () => {
    expect(isDisallowedIp("127.0.0.1")).toBe(true);
    expect(isDisallowedIp("10.0.0.5")).toBe(true);
    expect(isDisallowedIp("172.16.0.1")).toBe(true);
    expect(isDisallowedIp("172.31.255.255")).toBe(true);
    expect(isDisallowedIp("192.168.1.1")).toBe(true);
    expect(isDisallowedIp("169.254.1.1")).toBe(true);
    expect(isDisallowedIp("0.0.0.1")).toBe(true);
  });

  it("does not block a public IPv4 address, and does not false-positive on adjacent ranges", () => {
    expect(isDisallowedIp("8.8.8.8")).toBe(false);
    expect(isDisallowedIp("172.32.0.1")).toBe(false); // just outside 172.16-31
    expect(isDisallowedIp("172.15.255.255")).toBe(false); // just outside 172.16-31
  });

  it("blocks IPv6 loopback, link-local, and unique-local ranges", () => {
    expect(isDisallowedIp("::1")).toBe(true);
    expect(isDisallowedIp("fe80::1")).toBe(true);
    expect(isDisallowedIp("fc00::1")).toBe(true);
    expect(isDisallowedIp("fd12:3456::1")).toBe(true);
  });

  it("does not block a public IPv6 address", () => {
    expect(isDisallowedIp("2001:4860:4860::8888")).toBe(false);
  });

  it("blocks unparseable input", () => {
    expect(isDisallowedIp("not-an-ip")).toBe(true);
  });
});

describe("assertHostIsPublic", () => {
  it("rejects localhost", async () => {
    await expect(assertHostIsPublic("localhost")).rejects.toThrow();
  });

  it("rejects a literal loopback IP", async () => {
    await expect(assertHostIsPublic("127.0.0.1")).rejects.toThrow();
  });
});
