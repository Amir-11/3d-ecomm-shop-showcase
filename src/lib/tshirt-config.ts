// Pure T-shirt rules: sizes, fabrics, pricing, specs and share codes. No React, no three.js.
export type TShirtSize = "S" | "M" | "L" | "XL" | "XXL";
export type FabricId = "jersey" | "mesh" | "merino";
export interface TShirtBuild { color: string; size: TShirtSize; fabric: FabricId }
export const TSHIRT_SIZES: TShirtSize[] = ["S", "M", "L", "XL", "XXL"];
export const TSHIRT_BASE_PRICE = 79;

export interface Fabric {
  id: FabricId; label: string; tech: string; plain: string;
  surcharge: number; // TND
  gsm: number; breathability: number; stretch: number; dryMinutes: number; roughness: number;
}
export const FABRICS: Record<FabricId, Fabric> = {
  jersey: { id: "jersey", label: "Cotton jersey", tech: "100% combed organic cotton, 180 GSM single jersey", plain: "Soft, classic cotton — comfy for everyday wear.", surcharge: 0, gsm: 180, breathability: 6, stretch: 4, dryMinutes: 90, roughness: 0.92 },
  mesh: { id: "mesh", label: "Performance mesh", tech: "Recycled polyester micro-mesh, moisture-wicking, UPF 30", plain: "Light sporty fabric with tiny holes — pulls sweat away and dries fast.", surcharge: 15, gsm: 130, breathability: 10, stretch: 7, dryMinutes: 25, roughness: 0.7 },
  merino: { id: "merino", label: "Merino blend", tech: "60% merino wool / 40% Tencel, 160 GSM", plain: "Fine soft wool — warm when it's cool, cool when it's warm, and doesn't smell.", surcharge: 25, gsm: 160, breathability: 8, stretch: 6, dryMinutes: 50, roughness: 0.98 },
};
export const DEFAULT_TSHIRT: TShirtBuild = { color: "#FFFFFF", size: "M", fabric: "jersey" };

export function tshirtPrice(build: TShirtBuild): number {
  return TSHIRT_BASE_PRICE + FABRICS[build.fabric].surcharge;
}
/** Estimated garment weight; size M is the reference. */
export function tshirtWeight(build: TShirtBuild): number {
  const factor = { S: 0.9, M: 1, L: 1.1, XL: 1.2, XXL: 1.3 }[build.size];
  return Math.round(FABRICS[build.fabric].gsm * 0.85 * factor);
}
export function tshirtSpecs(build: TShirtBuild) {
  const f = FABRICS[build.fabric];
  return [
    { label: "Fabric", value: f.tech, plain: f.plain },
    { label: "Fabric weight", value: `${f.gsm} GSM`, plain: "How thick the fabric is. Lower = lighter and thinner, higher = sturdier." },
    { label: "Dry time", value: `~${f.dryMinutes} min`, plain: "How long it takes to dry after sweat or washing." },
    { label: "Seams", value: "Flatlock, twin-needle hems", plain: "Flat stitching that doesn't rub your skin." },
    { label: "Cut", value: "Regular fit, crew neck", plain: "Not tight, not baggy — order your usual size." },
    { label: "Care", value: "Machine wash 30°C, no tumble dry", plain: "Wash cool and hang it to dry so it keeps its shape." },
  ];
}

export function encodeTShirt(build: TShirtBuild): string {
  return `${build.color.replace("#", "")}.${build.size}.${build.fabric}`;
}
export function decodeTShirt(code: string): TShirtBuild | null {
  const [color, size, fabric = "jersey"] = code.split(".");
  if (!color || !/^[0-9a-fA-F]{6}$/.test(color) || !TSHIRT_SIZES.some((s) => s === size) || !(fabric in FABRICS)) return null;
  return { color: `#${color.toUpperCase()}`, size: size as TShirtSize, fabric: fabric as FabricId };
}
