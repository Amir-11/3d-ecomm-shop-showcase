import { describe, expect, it } from "vitest";
import { decodeHoodie, DEFAULT_HOODIE, encodeHoodie, hoodiePrice } from "@/lib/hoodie-config";

describe("hoodie config", () => {
  it("starts at 149 TND and adds fabric surcharges", () => {
    expect(hoodiePrice(DEFAULT_HOODIE)).toBe(149);
    expect(hoodiePrice({ ...DEFAULT_HOODIE, fabric: "heavy" })).toBe(179);
  });
  it("round-trips codes and rejects unknown fabrics", () => {
    const b = { color: "#8B5CF6", size: "L" as const, fabric: "tech" as const };
    expect(decodeHoodie(encodeHoodie(b))).toEqual(b);
    expect(decodeHoodie("FFFFFF.M.silk")).toBeNull();
  });
});
