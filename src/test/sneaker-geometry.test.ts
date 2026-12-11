import { describe, expect, it } from "vitest";
import { splitSneakerIndices } from "@/lib/sneaker-geometry";

describe("sneaker surface separation", () => {
  it("keeps fabric below the old flat cut with the rest of the upper", () => {
    const positions = [0, 0.2, -0.2, 1, -0.57, 0.2, 2, -0.54, -0.2];
    const parts = splitSneakerIndices(positions, [0, 1, 2]);
    expect(parts.upper).toEqual([0, 1, 2]);
    expect(parts.sole).toEqual([]);
  });
  it("keeps the curved sole above the old cut in the sole unit", () => {
    const positions = [0, -0.33, -0.2, 1, -0.75, 0.2, 2, -0.45, -0.2];
    const parts = splitSneakerIndices(positions, [0, 1, 2]);
    expect(parts.sole).toEqual([0, 1, 2]);
    expect(parts.upper).toEqual([]);
  });
  it("does not recolor narrow fabric trim as sole and assigns every triangle once", () => {
    const positions = [
      0, -0.4, 0.4, 1, -0.45, 0.44, 2, -0.43, 0.42,
      0, -0.33, -0.2, 1, -0.75, 0.2, 2, -0.45, -0.2,
    ];
    const parts = splitSneakerIndices(positions, [0, 1, 2, 3, 4, 5]);
    expect(parts.upper).toEqual([0, 1, 2]);
    expect(parts.sole).toEqual([3, 4, 5]);
    expect([...parts.upper, ...parts.sole]).toEqual([0, 1, 2, 3, 4, 5]);
  });
});