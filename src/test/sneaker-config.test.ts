import { describe, expect, it } from "vitest";
import { PRESETS, priceOf, weightOf, decodeBuild, encodeBuild, colorwayName } from "@/lib/sneaker-config";

const cyber = PRESETS[0]!.build;

describe("sneaker config", () => {
  it("adds finish surcharges to the base price", () => {
    // base 189 + knit 0 + tpu 20 + carbon 45 + tpu 20
    expect(priceOf(cyber)).toBe(274);
  });
  it("estimates weight from part finishes", () => {
    expect(weightOf(cyber)).toBe(Math.round(110 * 0.85 + 95 * 1.05 + 70 * 0.7 + 15 * 1.05));
  });
  it("round-trips a shared build code", () => {
    expect(decodeBuild(encodeBuild(cyber))).toEqual(cyber);
    expect(decodeBuild("garbage")).toBeNull();
  });
  it("names a preset colorway", () => {
    expect(colorwayName(cyber)).toBe("Cyber Violet");
  });
});
