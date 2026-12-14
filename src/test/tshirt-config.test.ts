import { describe, expect, it } from "vitest";
import { decodeTShirt, DEFAULT_TSHIRT, encodeTShirt, tshirtPrice } from "@/lib/tshirt-config";

describe("t-shirt config", () => {
  it("starts at 79 TND and adds fabric surcharges", () => {
    expect(tshirtPrice(DEFAULT_TSHIRT)).toBe(79);
    expect(tshirtPrice({ ...DEFAULT_TSHIRT, fabric: "merino" })).toBe(104);
  });
  it("round-trips codes and accepts old codes without fabric", () => {
    const b = { color: "#8B5CF6", size: "L" as const, fabric: "mesh" as const };
    expect(decodeTShirt(encodeTShirt(b))).toEqual(b);
    expect(decodeTShirt("FFFFFF.M")).toEqual(DEFAULT_TSHIRT);
    expect(decodeTShirt("FFFFFF.M.silk")).toBeNull();
  });
});
