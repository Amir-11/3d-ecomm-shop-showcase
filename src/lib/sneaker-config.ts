// Pure configurator rules: base colorways, parts, finishes, presets, pricing and specs. No React, no three.js.

export type PartId = "upper" | "sole";
export type FinishId = "knit" | "carbon" | "tpu" | "suede" | "metallic";
export type BaseId = "midnight" | "beach" | "street";

export interface Finish {
  id: FinishId;
  label: string;
  tech: string;
  plain: string;
  roughness: number;
  metalness: number;
  clearcoat: number;
  sheen: number;
  surcharge: number; // TND; existing amounts are retained, not exchange-rate converted.
  gramsFactor: number;
  cushion: number; // 0-10
}

export const FINISHES: Record<FinishId, Finish> = {
  knit: { id: "knit", plain: "Soft, stretchy fabric like a sock — breathes well and feels light.", label: "Knit Mesh", tech: "Engineered 3D knit, 42% recycled PET", roughness: 0.9, metalness: 0, clearcoat: 0, sheen: 1, surcharge: 0, gramsFactor: 0.85, cushion: 7 },
  carbon: { id: "carbon", plain: "Thin, stiff layer that holds your foot steady without adding weight.", label: "Matte Carbon", tech: "Carbon-weave overlay, 0.4 mm laminate", roughness: 0.55, metalness: 0.3, clearcoat: 0.3, sheen: 0, surcharge: 45, gramsFactor: 0.7, cushion: 5 },
  tpu: { id: "tpu", plain: "Bouncy, glossy plastic — springs back each step so running feels easier.", label: "Glossy TPU", tech: "Thermoplastic polyurethane skin, high rebound", roughness: 0.15, metalness: 0, clearcoat: 1, sheen: 0, surcharge: 20, gramsFactor: 1.05, cushion: 9 },
  suede: { id: "suede", plain: "Soft brushed leather — classic look, a bit heavier, treated against rain.", label: "Suede", tech: "Split-grain suede, water-repellent treated", roughness: 1, metalness: 0, clearcoat: 0, sheen: 0.6, surcharge: 30, gramsFactor: 1.2, cushion: 6 },
  metallic: { id: "metallic", plain: "Shiny mirror coating — mainly for looks, adds a little weight.", label: "Metallic", tech: "PVD-coated chrome film", roughness: 0.25, metalness: 0.9, clearcoat: 0.6, sheen: 0, surcharge: 60, gramsFactor: 1.15, cushion: 4 },
};

/** Real photographed colorways baked into the sneaker model's textures. */
export const BASES: Record<BaseId, { id: BaseId; label: string; variant: number; surcharge: number }> = {
  midnight: { id: "midnight", label: "Midnight", variant: 0, surcharge: 0 },
  beach: { id: "beach", label: "Beach", variant: 1, surcharge: 10 },
  street: { id: "street", label: "Street", variant: 2, surcharge: 15 },
};

export const PARTS: { id: PartId; label: string; baseGrams: number; finishes: FinishId[] }[] = [
  { id: "upper", label: "Upper", baseGrams: 140, finishes: ["knit", "suede", "carbon", "metallic"] },
  { id: "sole", label: "Sole Unit", baseGrams: 150, finishes: ["tpu", "knit", "carbon", "metallic"] },
];

/** "Original" keeps the photographed texture colours; others tint them. */
export const SWATCHES = [
  { name: "Original", hex: "#FFFFFF" },
  { name: "Violet", hex: "#8B5CF6" },
  { name: "Lavender", hex: "#C4B5FD" },
  { name: "Volt", hex: "#BEF264" },
  { name: "Solar", hex: "#FBBF24" },
  { name: "Infrared", hex: "#F87171" },
  { name: "Glacier", hex: "#7DD3FC" },
  { name: "Graphite", hex: "#71717A" },
  { name: "Obsidian", hex: "#3F3F46" },
  { name: "Mint", hex: "#6EE7B7" },
] as const;

export interface PartConfig {
  color: string;
  finish: FinishId;
}
export interface Build {
  base: BaseId;
  upper: PartConfig;
  sole: PartConfig;
}

export interface Preset {
  id: string;
  name: string;
  build: Build;
}

export const PRESETS: Preset[] = [
  { id: "cyber-violet", name: "Cyber Violet", build: { base: "midnight", upper: { color: "#8B5CF6", finish: "knit" }, sole: { color: "#FFFFFF", finish: "tpu" } } },
  { id: "volt-stealth", name: "Volt Stealth", build: { base: "street", upper: { color: "#3F3F46", finish: "carbon" }, sole: { color: "#BEF264", finish: "tpu" } } },
  { id: "solaris-white", name: "Solaris White", build: { base: "beach", upper: { color: "#FFFFFF", finish: "suede" }, sole: { color: "#FBBF24", finish: "metallic" } } },
];

export const BASE_PRICE = 189;

export function priceOf(build: Build): number {
  return PARTS.reduce((sum, p) => sum + FINISHES[build[p.id].finish].surcharge, BASE_PRICE + BASES[build.base].surcharge);
}

export function weightOf(build: Build): number {
  return Math.round(PARTS.reduce((sum, p) => sum + p.baseGrams * FINISHES[build[p.id].finish].gramsFactor, 0));
}

export function cushionOf(build: Build): number {
  return FINISHES[build.sole.finish].cushion;
}

/** Technical spec sheet derived from the build. */
export function techSpecs(build: Build) {
  const sole = FINISHES[build.sole.finish];
  const upper = FINISHES[build.upper.finish];
  const stack = 30 + sole.cushion; // mm at heel
  return [
    { label: "Heel stack", value: `${stack} mm`, plain: "How thick the shoe is under your heel. More = softer landings." },
    { label: "Forefoot stack", value: `${stack - 8} mm`, plain: "How thick it is under the ball of your foot, where you push off." },
    { label: "Drop", value: "8 mm", plain: "Heel is a bit higher than the toes. 8 mm is a comfy middle ground for most people." },
    { label: "Energy return", value: `${Math.round(58 + sole.cushion * 3.2)}%`, plain: "How much of each step's push the foam gives back. Higher feels bouncier." },
    { label: "Upper", value: upper.tech, plain: upper.plain },
    { label: "Midsole", value: sole.tech, plain: sole.plain },
    { label: "Outsole", value: "Carbon rubber, 3.5 mm multi-directional lugs", plain: "Tough rubber with small grips pointing every way, so you don't slip." },
    { label: "Fit", value: "True to size, medium volume", plain: "Order your usual size — not narrow, not wide." },
  ];
}

export function colorName(hex: string): string {
  return SWATCHES.find((s) => s.hex.toLowerCase() === hex.toLowerCase())?.name ?? hex;
}

export function sameBuild(a: Build, b: Build): boolean {
  return a.base === b.base && PARTS.every((p) => a[p.id].color.toLowerCase() === b[p.id].color.toLowerCase() && a[p.id].finish === b[p.id].finish);
}

export function colorwayName(build: Build): string {
  const preset = PRESETS.find((p) => sameBuild(p.build, build));
  if (preset) return preset.name;
  return `${BASES[build.base].label} · ${colorName(build.upper.color)} / ${colorName(build.sole.color)}`;
}

export function encodeBuild(build: Build): string {
  return [build.base, ...PARTS.map((p) => `${build[p.id].color.replace("#", "")}.${build[p.id].finish}`)].join("-");
}

export function decodeBuild(code: string): Build | null {
  const [base, ...chunks] = code.split("-");
  if (!base || !(base in BASES) || chunks.length !== PARTS.length) return null;
  const parts: Partial<Record<PartId, PartConfig>> = {};
  for (let i = 0; i < PARTS.length; i++) {
    const part = PARTS[i];
    const chunk = chunks[i];
    if (!part || !chunk) return null;
    const [hex, finish] = chunk.split(".");
    if (!hex || !/^[0-9a-fA-F]{6}$/.test(hex) || !finish || !(finish in FINISHES)) return null;
    parts[part.id] = { color: `#${hex.toUpperCase()}`, finish: finish as FinishId };
  }
  if (!parts.upper || !parts.sole) return null;
  return { base: base as BaseId, upper: parts.upper, sole: parts.sole };
}

export function buildSummary(build: Build, t: (text: string) => string = (text) => text): string {
  const lines = PARTS.map((p) => `  ${t(p.label)}: ${t(colorName(build[p.id].color))} · ${t(FINISHES[build[p.id].finish].label)}`);
  return [
    `AERO // 01 — ${colorwayName(build)}`,
    `  ${t("Base colorway")}: ${t(BASES[build.base].label)}`,
    ...lines,
    ...techSpecs(build).map((s) => `  ${t(s.label)}: ${t(s.value)}`),
    `  ${t("Weight")}: ${weightOf(build)} g · ${t("Cushion")}: ${cushionOf(build)}/10`,
    `  ${t("Price")}: ${priceOf(build)} TND`,
    t("Built by UPGRADRRR"),
  ].join("\n");
}
