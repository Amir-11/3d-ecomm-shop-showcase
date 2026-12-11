// Boundaries measured on the centered, 1.5× Shopify shoe. Classify whole
// connected surface pieces, never slice triangles across the curved seam.
const SOLE_TOP = -0.3;
const SOLE_MIN_DEPTH = 0.15;

export function splitSneakerIndices(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): { upper: number[]; sole: number[] } {
  const count = positions.length / 3;
  const parents = Array.from({ length: count }, (_, i) => i);
  const root = (vertex: number): number => {
    let current = vertex;
    while (parents[current] !== current) {
      const next = parents[current];
      if (next === undefined) throw new Error("Invalid sneaker vertex index");
      current = next;
    }
    while (vertex !== current) {
      const next = parents[vertex];
      if (next === undefined) throw new Error("Invalid sneaker vertex index");
      parents[vertex] = current;
      vertex = next;
    }
    return current;
  };
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i];
    const b = indices[i + 1];
    const c = indices[i + 2];
    if (a === undefined || b === undefined || c === undefined) {
      throw new Error("Incomplete sneaker triangle");
    }
    parents[root(b)] = root(a);
    parents[root(c)] = root(a);
  }
  const bounds = new Map<number, { top: number; minZ: number; maxZ: number }>();
  for (let i = 0; i < count; i++) {
    const y = positions[i * 3 + 1];
    const z = positions[i * 3 + 2];
    if (y === undefined || z === undefined) throw new Error("Invalid sneaker position");
    const component = root(i);
    const box = bounds.get(component) ?? { top: -Infinity, minZ: Infinity, maxZ: -Infinity };
    box.top = Math.max(box.top, y);
    box.minZ = Math.min(box.minZ, z);
    box.maxZ = Math.max(box.maxZ, z);
    bounds.set(component, box);
  }
  const upper: number[] = [];
  const sole: number[] = [];
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i];
    const b = indices[i + 1];
    const c = indices[i + 2];
    if (a === undefined || b === undefined || c === undefined) continue;
    const box = bounds.get(root(a));
    const isSole = box && box.top < SOLE_TOP && box.maxZ - box.minZ > SOLE_MIN_DEPTH;
    (isSole ? sole : upper).push(a, b, c);
  }
  return { upper, sole };
}