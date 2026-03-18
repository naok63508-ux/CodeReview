import { describe, it, expect } from "vitest";
import { LANGUAGES } from "@/lib/constants";

describe("LANGUAGES constant", () => {
  it("must contain exactly 12 items", () => {
    expect(LANGUAGES.length).toBe(12);
  });

  it("must not contain any duplicate languages", () => {
    const uniqueLanguages = new Set(LANGUAGES);
    expect(uniqueLanguages.size).toBe(LANGUAGES.length);
  });
});
