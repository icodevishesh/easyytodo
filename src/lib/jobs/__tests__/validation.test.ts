import { describe, expect, it } from "vitest";
import { createJobManualSchema, listJobsQuerySchema, patchJobSchema } from "../types";

describe("createJobManualSchema", () => {
  it("accepts a minimal valid payload", () => {
    const result = createJobManualSchema.parse({ company: "Acme", role: "Engineer" });
    expect(result).toMatchObject({ company: "Acme", role: "Engineer" });
  });

  it("rejects a missing company", () => {
    expect(() => createJobManualSchema.parse({ role: "Engineer" })).toThrow();
  });

  it("rejects a blank role", () => {
    expect(() => createJobManualSchema.parse({ company: "Acme", role: "   " })).toThrow();
  });

  it("rejects a malformed applied_at date", () => {
    expect(() =>
      createJobManualSchema.parse({ company: "Acme", role: "Engineer", applied_at: "11/14/2026" })
    ).toThrow();
  });

  it("rejects a non-URL url", () => {
    expect(() => createJobManualSchema.parse({ company: "Acme", role: "Engineer", url: "not a url" })).toThrow();
  });
});

describe("patchJobSchema", () => {
  it("accepts a single-field patch", () => {
    expect(patchJobSchema.parse({ status: "interview" })).toEqual({ status: "interview" });
  });

  it("rejects an empty patch", () => {
    expect(() => patchJobSchema.parse({})).toThrow();
  });

  it("rejects an invalid status", () => {
    expect(() => patchJobSchema.parse({ status: "ghosted" })).toThrow();
  });

  it("allows explicitly clearing a nullable field", () => {
    expect(patchJobSchema.parse({ next_step_text: null })).toEqual({ next_step_text: null });
  });
});

describe("listJobsQuerySchema", () => {
  it("defaults status, sort and limit when omitted", () => {
    const result = listJobsQuerySchema.parse({});
    expect(result).toMatchObject({ status: "all", sort: "applied_at_desc", limit: 50 });
  });

  it("coerces a numeric limit from a query string", () => {
    expect(listJobsQuerySchema.parse({ limit: "25" }).limit).toBe(25);
  });

  it("rejects a limit over the max of 100", () => {
    expect(() => listJobsQuerySchema.parse({ limit: "200" })).toThrow();
  });

  it("rejects an unknown status filter", () => {
    expect(() => listJobsQuerySchema.parse({ status: "ghosted" })).toThrow();
  });
});
