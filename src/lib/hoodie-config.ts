// Pure hoodie rules: fabrics, pricing, specs and share codes. No React, no three.js.
import { TSHIRT_SIZES, type TShirtSize } from "./tshirt-config";

export type HoodieFabricId = "fleece" | "heavy" | "tech";
export interface HoodieBuild { color: string; size: TShirtSize; fabric: HoodieFabricId }
export const HOODIE_BASE_PRICE = 149;

export interface HoodieFabric {
  id: HoodieFabricId; label: string; tech: string; plain: string;
  surcharge: number; // TND
  gsm: number; warmth: number; breathability: number; roughness: number;
}
export const HOODIE_FABRICS: Record<HoodieFabricId, HoodieFabric> = {
  fleece: { id: "fleece", label: "Brushed fleece", tech: "80% organic cotton / 20% recycled polyester, 320 GSM brushed-back fleece", plain: "Soft and fuzzy inside — the cosy everyday hoodie.", surcharge: 0, gsm: 320, warmth: 7, breathability: 5, roughness: 0.95 },
  heavy: { id: "heavy", label: "Heavyweight loopback", tech: "100% cotton French terry, 450 GSM", plain: "Thick, structured cotton — holds its shape and feels premium.", surcharge: 30, gsm: 450, warmth: 9, breathability: 4, roughness: 1 },
  tech: { id: "tech", label: "Tech fleece", tech: "Double-knit polyester / elastane, 260 GSM, water-repellent finish", plain: "Smooth, light and stretchy — warm without the bulk, and shrugs off light rain.", surcharge: 45, gsm: 260, warmth: 6, breathability: 8, roughness: 0.6 },
};
export const DEFAULT_HOODIE: HoodieBuild = { color: "#FFFFFF", size: "M", fabric: "fleece" };

export function hoodiePrice(build: HoodieBuild): number {
  return HOODIE_BASE_PRICE + HOODIE_FABRICS[build.fabric].surcharge;
}
/** Estimated garment weight; size M is the reference. */
export function hoodieWeight(build: HoodieBuild): number {
  const factor = { S: 0.9, M: 1, L: 1.1, XL: 1.2, XXL: 1.3 }[build.size];
  return Math.round(HOODIE_FABRICS[build.fabric].gsm * 1.9 * factor);
}
export function hoodieSpecs(build: HoodieBuild) {
  const f = HOODIE_FABRICS[build.fabric];
  return [
    { label: "Fabric", value: f.tech, plain: f.plain },
    { label: "Fabric weight", value: `${f.gsm} GSM`, plain: "How thick the fabric is. Lower = lighter and thinner, higher = sturdier." },
    { label: "Hood", value: "Double-layer hood, flat drawcords", plain: "Two layers of fabric so the hood keeps its shape and keeps you warm." },
    { label: "Pocket", value: "Kangaroo pocket", plain: "One big front pocket to warm both hands." },
    { label: "Cuffs & hem", value: "2×2 rib knit", plain: "Stretchy bands at the wrists and waist that keep cold air out." },
    { label: "Cut", value: "Relaxed fit, dropped shoulders", plain: "Roomy and easy to layer — order your usual size." },
    { label: "Care", value: "Machine wash 30°C, no tumble dry", plain: "Wash cool and hang it to dry so it keeps its shape." },
  ];
}

export function encodeHoodie(build: HoodieBuild): string {
  return `${build.color.replace("#", "")}.${build.size}.${build.fabric}`;
}
export function decodeHoodie(code: string): HoodieBuild | null {
  const [color, size, fabric] = code.split(".");
  if (!color || !/^[0-9a-fA-F]{6}$/.test(color) || !TSHIRT_SIZES.some((s) => s === size) || !fabric || !(fabric in HOODIE_FABRICS)) return null;
  return { color: `#${color.toUpperCase()}`, size: size as TShirtSize, fabric: fabric as HoodieFabricId };
}
