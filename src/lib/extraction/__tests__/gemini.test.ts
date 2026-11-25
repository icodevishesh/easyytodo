import { beforeEach, describe, expect, it, vi } from "vitest";

const { generateContentMock } = vi.hoisted(() => ({ generateContentMock: vi.fn() }));
vi.mock("@google/genai", () => ({
  GoogleGenAI: vi.fn().mockImplementation(() => ({
    models: { generateContent: generateContentMock },
  })),
}));
// gemini.ts logs failed attempts; logger.ts otherwise pulls in mongodb.ts, which needs MONGODB_URI.
vi.mock("@/lib/logger", () => ({ logEvent: vi.fn() }));

const { extractWithLLM } = await import("../gemini");

function validPayload(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    company: "Acme",
    role: "Engineer",
    location: null,
    work_mode: "remote",
    employment_type: "full-time",
    salary_text: null,
    apply_deadline: null,
    requirements: [],
    summary: "A role.",
    confidence: { company: 0.9, role: 0.9 },
    ...overrides,
  };
}

beforeEach(() => {
  generateContentMock.mockReset();
  process.env.API_KEY = "test-key";
});

describe("extractWithLLM", () => {
  it("returns null without calling the API when API_KEY is unset", async () => {
    delete process.env.API_KEY;
    const result = await extractWithLLM("some page text");
    expect(result).toBeNull();
    expect(generateContentMock).not.toHaveBeenCalled();
  });

  it("parses a valid JSON response", async () => {
    generateContentMock.mockResolvedValue({ text: JSON.stringify(validPayload()) });
    const result = await extractWithLLM("page text");
    expect(result).toMatchObject({ company: "Acme", role: "Engineer" });
    expect(generateContentMock).toHaveBeenCalledTimes(1);
  });

  it("strips a markdown code fence around the JSON", async () => {
    generateContentMock.mockResolvedValue({ text: "```json\n" + JSON.stringify(validPayload()) + "\n```" });
    const result = await extractWithLLM("page text");
    expect(result?.company).toBe("Acme");
  });

  it("retries once on invalid JSON, then succeeds", async () => {
    generateContentMock
      .mockResolvedValueOnce({ text: "not json" })
      .mockResolvedValueOnce({ text: JSON.stringify(validPayload({ company: "Second Try" })) });
    const result = await extractWithLLM("page text");
    expect(result?.company).toBe("Second Try");
    expect(generateContentMock).toHaveBeenCalledTimes(2);
  });

  it("returns null after two failed attempts", async () => {
    generateContentMock.mockResolvedValue({ text: "not json" });
    const result = await extractWithLLM("page text");
    expect(result).toBeNull();
    expect(generateContentMock).toHaveBeenCalledTimes(2);
  });

  it("rejects a response that fails schema validation (e.g. confidence out of range)", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify(validPayload({ confidence: { company: 5, role: 0.5 } })),
    });
    const result = await extractWithLLM("page text");
    expect(result).toBeNull();
  });
});
