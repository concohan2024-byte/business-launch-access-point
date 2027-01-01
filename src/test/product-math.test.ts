import { describe, expect, it } from "vitest";

import { cleanSearchTerm, dollarsToCents, marginPercent, profitCents } from "@/lib/product-math";

describe("product numbers", () => {
  it("profit is the selling price minus the cost", () => {
    expect(profitCents(320, 1499)).toBe(1179);
  });

  it("margin is profit as a share of the selling price", () => {
    expect(marginPercent(500, 2000)).toBe(75);
    expect(marginPercent(500, 0)).toBe(0);
  });

  it("turns typed dollar amounts into cents and rejects bad input", () => {
    expect(dollarsToCents("12.5")).toBe(1250);
    expect(dollarsToCents("")).toBeNull();
    expect(dollarsToCents("-3")).toBeNull();
    expect(dollarsToCents("abc")).toBeNull();
  });

  it("removes filter syntax from search text", () => {
    expect(cleanSearchTerm("  lamp%,(x) ")).toBe("lamp x");
  });
});
