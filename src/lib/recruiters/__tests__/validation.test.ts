import { describe, expect, it } from "vitest";
import {
  createRecruiterSchema,
  patchRecruiterSchema,
  listRecruitersQuerySchema,
} from "../types";

describe("createRecruiterSchema", () => {
  it("accepts valid recruiter details with single email and phone", () => {
    const input = {
      name: "Alice Johnson",
      company: "Google",
      email: ["alice@google.com"],
      phone: [14155552671],
    };
    const parsed = createRecruiterSchema.parse(input);
    expect(parsed.name).toBe("Alice Johnson");
    expect(parsed.company).toBe("Google");
    expect(parsed.email).toEqual(["alice@google.com"]);
    expect(parsed.phone).toEqual([14155552671]);
  });

  it("accepts multiple emails and string phones normalized to numbers", () => {
    const input = {
      name: "Bob Smith",
      company: "Netflix",
      email: ["bob.work@netflix.com", "bob@gmail.com"],
      phone: ["+1 (555) 234-5678", "9876543210"],
    };
    const parsed = createRecruiterSchema.parse(input);
    expect(parsed.email).toHaveLength(2);
    expect(parsed.phone).toEqual([15552345678, 9876543210]);
  });

  it("defaults empty email and phone arrays if not provided", () => {
    const input = {
      name: "Carol White",
      company: "Stripe",
    };
    const parsed = createRecruiterSchema.parse(input);
    expect(parsed.email).toEqual([]);
    expect(parsed.phone).toEqual([]);
  });

  it("rejects an empty name or company", () => {
    expect(() => createRecruiterSchema.parse({ name: "", company: "Meta" })).toThrow();
    expect(() => createRecruiterSchema.parse({ name: "Dan", company: "   " })).toThrow();
  });

  it("rejects an invalid email format", () => {
    expect(() =>
      createRecruiterSchema.parse({
        name: "Dan",
        company: "Meta",
        email: ["not-an-email"],
      })
    ).toThrow();
  });
});

describe("patchRecruiterSchema", () => {
  it("allows partial updates", () => {
    const parsed = patchRecruiterSchema.parse({ company: "OpenAI" });
    expect(parsed.company).toBe("OpenAI");
  });

  it("allows updating phone and emails", () => {
    const parsed = patchRecruiterSchema.parse({
      email: ["updated@test.com"],
      phone: [1234567890],
    });
    expect(parsed.email).toEqual(["updated@test.com"]);
    expect(parsed.phone).toEqual([1234567890]);
  });
});

describe("listRecruitersQuerySchema", () => {
  it("parses valid search query and default limit", () => {
    const parsed = listRecruitersQuerySchema.parse({ q: "Google" });
    expect(parsed.q).toBe("Google");
    expect(parsed.limit).toBe(100);
  });
});
