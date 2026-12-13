import { describe, expect, it } from "vitest";

import { LIST_NAME_MAX, cleanText } from "@/lib/text";

describe("cleanText", () => {
  it("trims and collapses whitespace", () => {
    expect(cleanText("  Buy   milk \n", 300)).toBe("Buy milk");
  });

  it("rejects empty and whitespace-only values", () => {
    expect(cleanText("", 300)).toBeNull();
    expect(cleanText("   ", 300)).toBeNull();
  });

  it("rejects values longer than the limit", () => {
    expect(cleanText("a".repeat(LIST_NAME_MAX), LIST_NAME_MAX)).not.toBeNull();
    expect(cleanText("a".repeat(LIST_NAME_MAX + 1), LIST_NAME_MAX)).toBeNull();
  });
});
