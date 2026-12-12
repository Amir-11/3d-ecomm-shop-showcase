import { describe, expect, it } from "vitest";
import { formatPrice } from "@/lib/aero-language";
import { buildSummary, PRESETS, priceOf } from "@/lib/sneaker-config";

describe("Tunisian dinar prices", () => {
  it("keeps the existing 209 amount in English and French", () => {
    const preset = PRESETS[0];
    if (!preset) throw new Error("Missing preset");
    expect(priceOf(preset.build)).toBe(209);
    expect(formatPrice(priceOf(preset.build), "en")).toBe("209 TND");
    expect(formatPrice(priceOf(preset.build), "fr")).toBe("209 TND");
  });
  it("uses TND in the copied summary", () => {
    const preset = PRESETS[0];
    if (!preset) throw new Error("Missing preset");
    expect(buildSummary(preset.build)).toContain("Price: 209 TND");
    expect(buildSummary(preset.build)).not.toContain("$");
  });
});