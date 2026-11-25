import { describe, expect, it } from "vitest";
import { detectJobSite, normalizeUrl } from "../normalize-url";

describe("normalizeUrl", () => {
  it("lowercases the host and strips the www prefix", () => {
    expect(normalizeUrl("https://WWW.Company.com/careers/123")).toBe("company.com/careers/123");
  });

  it("strips a trailing slash", () => {
    expect(normalizeUrl("https://company.com/careers/123/")).toBe("company.com/careers/123");
  });

  it("drops tracking params but keeps meaningful ones", () => {
    const a = normalizeUrl("https://company.com/careers/123?utm_source=li&gclid=abc&ref=home&id=42");
    expect(a).toBe("company.com/careers/123?id=42");
  });

  it("produces the same key regardless of query param order", () => {
    const a = normalizeUrl("https://company.com/j?b=2&a=1");
    const b = normalizeUrl("https://company.com/j?a=1&b=2");
    expect(a).toBe(b);
  });

  it("ignores the fragment", () => {
    expect(normalizeUrl("https://company.com/careers/123#apply")).toBe("company.com/careers/123");
  });

  it("rejects non-http(s) schemes", () => {
    expect(normalizeUrl("ftp://company.com/file")).toBeNull();
  });

  it("rejects unparseable input", () => {
    expect(normalizeUrl("not a url")).toBeNull();
  });
});

describe("detectJobSite", () => {
  it("recognizes known job boards", () => {
    expect(detectJobSite("https://www.linkedin.com/jobs/view/1")).toBe("LinkedIn");
    expect(detectJobSite("https://naukri.com/job/1")).toBe("Naukri");
  });

  it("falls back to 'Company site' for unknown hosts", () => {
    expect(detectJobSite("https://careers.acme.com/role/1")).toBe("Company site");
  });

  it("returns null for an invalid URL", () => {
    expect(detectJobSite("not a url")).toBeNull();
  });
});
