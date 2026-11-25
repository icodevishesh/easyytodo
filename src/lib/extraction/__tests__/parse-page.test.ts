import { describe, expect, it } from "vitest";
import {
  extractEmbeddedState,
  extractJsonLd,
  extractOpenGraphTitle,
  extractReadableText,
  looksLikeLoginWall,
  mapSchemaEmploymentType,
} from "../parse-page";

const JOB_POSTING_HTML = `
<html>
  <head>
    <script type="application/ld+json">
      {
        "@context": "https://schema.org/",
        "@type": "JobPosting",
        "title": "Senior Backend Engineer",
        "hiringOrganization": { "@type": "Organization", "name": "Acme Corp" },
        "jobLocation": { "@type": "Place", "address": { "addressLocality": "Remote", "addressCountry": "US" } },
        "employmentType": "FULL_TIME",
        "baseSalary": { "currency": "USD", "value": { "minValue": 120000, "maxValue": 160000, "unitText": "YEAR" } },
        "validThrough": "2026-12-31T00:00:00Z"
      }
    </script>
  </head>
  <body><p>Join our team.</p></body>
</html>
`;

describe("extractJsonLd", () => {
  it("extracts a JobPosting block", () => {
    const result = extractJsonLd(JOB_POSTING_HTML);
    expect(result).toMatchObject({
      company: "Acme Corp",
      role: "Senior Backend Engineer",
      location: "Remote, US",
      employmentType: "FULL_TIME",
      applyDeadline: "2026-12-31",
    });
    expect(result?.salaryText).toContain("120000-160000");
  });

  it("returns null when there is no JobPosting JSON-LD", () => {
    expect(extractJsonLd("<html><body>No structured data here.</body></html>")).toBeNull();
  });

  it("looks inside an @graph wrapper", () => {
    const html = `<script type="application/ld+json">
      { "@graph": [ { "@type": "WebSite", "name": "x" }, { "@type": "JobPosting", "title": "Designer", "hiringOrganization": { "name": "Globex" } } ] }
    </script>`;
    const result = extractJsonLd(html);
    expect(result).toMatchObject({ company: "Globex", role: "Designer" });
  });

  it("ignores malformed JSON-LD without throwing", () => {
    const html = `<script type="application/ld+json">{ not valid json </script>`;
    expect(extractJsonLd(html)).toBeNull();
  });
});

describe("mapSchemaEmploymentType", () => {
  it("maps known schema.org values", () => {
    expect(mapSchemaEmploymentType("FULL_TIME")).toBe("full-time");
    expect(mapSchemaEmploymentType("PART_TIME")).toBe("part-time");
    expect(mapSchemaEmploymentType("CONTRACTOR")).toBe("contract");
    expect(mapSchemaEmploymentType("INTERN")).toBe("internship");
  });

  it("returns null for unknown or missing values", () => {
    expect(mapSchemaEmploymentType("VOLUNTEER")).toBeNull();
    expect(mapSchemaEmploymentType(null)).toBeNull();
  });
});

describe("extractOpenGraphTitle", () => {
  it("prefers og:title and og:site_name over <title>", () => {
    const html = `<head><meta property="og:title" content="Backend Engineer at Acme"/><meta property="og:site_name" content="LinkedIn"/><title>Fallback</title></head>`;
    expect(extractOpenGraphTitle(html)).toEqual({ title: "Backend Engineer at Acme", siteName: "LinkedIn" });
  });

  it("falls back to <title> when og:title is missing", () => {
    const html = `<head><title>Plain Title</title></head>`;
    expect(extractOpenGraphTitle(html).title).toBe("Plain Title");
  });
});

describe("extractReadableText", () => {
  it("strips scripts/styles and collapses whitespace", () => {
    const html = `<body><script>evil()</script><style>.a{}</style>  Hello   world  </body>`;
    expect(extractReadableText(html)).toBe("Hello world");
  });

  it("truncates very long text", () => {
    const html = `<body>${"a".repeat(30000)}</body>`;
    expect(extractReadableText(html).length).toBeLessThanOrEqual(24000);
  });
});

describe("looksLikeLoginWall", () => {
  it("flags very short text", () => {
    expect(looksLikeLoginWall("hi")).toBe(true);
  });

  it("flags known blocking phrases", () => {
    expect(looksLikeLoginWall("Please sign in to continue viewing this page. ".repeat(10))).toBe(true);
  });

  it("does not flag substantial normal content", () => {
    expect(looksLikeLoginWall("We are looking for a senior engineer. ".repeat(20))).toBe(false);
  });
});

describe("extractEmbeddedState", () => {
  it("extracts Next.js Pages Router's __NEXT_DATA__ script", () => {
    const html = `<html><body><script id="__NEXT_DATA__" type="application/json">{"props":{"pageProps":{"role":"Engineer"}}}</script></body></html>`;
    const result = extractEmbeddedState(html);
    expect(result).not.toBeNull();
    expect(JSON.parse(result!)).toMatchObject({ props: { pageProps: { role: "Engineer" } } });
  });

  it("extracts a generic window.__DUNDER_NAME__ assignment, handling nested braces", () => {
    const html = `<script>window.__INITIAL_STATE__ = {"job":{"title":"Designer","meta":{"nested":{"a":1}}}};</script>`;
    const result = extractEmbeddedState(html);
    expect(result).not.toBeNull();
    expect(JSON.parse(result!)).toMatchObject({ job: { title: "Designer" } });
  });

  it("does not get confused by braces inside string literals", () => {
    const html = `<script>window.__APOLLO_STATE__ = {"note":"use {curly} braces carefully","ok":true};</script>`;
    const result = extractEmbeddedState(html);
    expect(result).not.toBeNull();
    expect(JSON.parse(result!)).toEqual({ note: "use {curly} braces carefully", ok: true });
  });

  it("returns null when no embedded state pattern is present", () => {
    expect(extractEmbeddedState("<html><body>Nothing here.</body></html>")).toBeNull();
  });

  it("skips a malformed __NEXT_DATA__ block and falls back to the generic scan", () => {
    const html = `
      <script id="__NEXT_DATA__" type="application/json">{ not valid json</script>
      <script>window.__FALLBACK_STATE__ = {"company":"Acme"};</script>
    `;
    const result = extractEmbeddedState(html);
    expect(result).not.toBeNull();
    expect(JSON.parse(result!)).toEqual({ company: "Acme" });
  });
});
