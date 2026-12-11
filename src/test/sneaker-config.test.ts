import { describe, expect, it } from "vitest";
import { PRESETS, priceOf, weightOf, decodeBuild, encodeBuild, colorwayName } from "@/lib/sneaker-config";

const cyber = PRESETS[0]!.build;

describe("sneaker config", () => {
  it("adds base and finish surcharges to the base price", () => {
    // 189 + midnight 0 + knit 0 + tpu 20
    expect(priceOf(cyber)).toBe(209);
  });
  it("estimates weight from part finishes", () => {
    expect(weightOf(cyber)).toBe(Math.round(140 * 0.85 + 150 * 1.05));
  });
  it("round-trips a shared build code", () => {
    expect(decodeBuild(encodeBuild(cyber))).toEqual(cyber);
    expect(decodeBuild("garbage")).toBeNull();
  });
  it("names a preset colorway", () => {
    expect(colorwayName(cyber)).toBe("Cyber Violet");
  });
});
