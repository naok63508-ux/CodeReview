import { describe, it, expect } from "vitest";
import { getBadge } from "@/lib/reputation";

describe("getBadge", () => {
  it("returns Novato for scores below 50", () => {
    expect(getBadge(0)).toBe("Novato");
    expect(getBadge(49)).toBe("Novato");
  });

  it("returns Revisor for scores between 50 and 199", () => {
    expect(getBadge(50)).toBe("Revisor");
    expect(getBadge(199)).toBe("Revisor");
  });

  it("returns Especialista for scores between 200 and 499", () => {
    expect(getBadge(200)).toBe("Especialista");
    expect(getBadge(499)).toBe("Especialista");
  });

  it("returns Mentor for scores 500 and above", () => {
    expect(getBadge(500)).toBe("Mentor");
    expect(getBadge(999)).toBe("Mentor");
    expect(getBadge(1000)).toBe("Mentor");
    expect(getBadge(9999)).toBe("Mentor");
  });
});
