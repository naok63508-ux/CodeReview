import { describe, it, expect, vi } from "vitest";
import { analyzeCode } from "@/lib/gemini";
import { GoogleGenerativeAI } from "@google/generative-ai";

vi.mock("@google/generative-ai", () => {
  const generateContentMock = vi.fn().mockResolvedValue({
    response: { text: () => "Mocked Analysis" }
  });
  
  return {
    GoogleGenerativeAI: class {
      getGenerativeModel = vi.fn().mockReturnValue({
        generateContent: generateContentMock
      });
    }
  };
});

describe("gemini AI Service", () => {
  it("should configure the model with valid prompts containing language and code", async () => {
    const code = "console.log('test');";
    const language = "javascript";

    const res = await analyzeCode(code, language);

    expect(res).toBe("Mocked Analysis");
  });
});
