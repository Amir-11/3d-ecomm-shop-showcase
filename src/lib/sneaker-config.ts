// Pure configurator rules: parts, finishes, presets, pricing and specs. No React, no three.js.

export type PartId = "upper" | "midsole" | "outsole" | "laces";
export type FinishId = "knit" | "carbon" | "tpu" | "suede" | "metallic";

export interface Finish {
  id: FinishId;
  label: string;
  roughness: number;
  metalness: number;
  clearcoat: number;
  sheen: number;
  surcharge: number; // USD
  gramsFactor: number; // multiplies the part's base weight
  cushion: number; // midsole cushion contribution, 0-10
}

export const FINISHES: Record<FinishId, Finish> = {
  knit: { id: "knit", label: "Knit Mesh", roughness: 0.92, metalness: 0, clearcoat: 0, sheen: 1, surcharge: 0, gramsFactor: 0.85, cushion: 7 },
  carbon: { id: "carbon", label: "Matte Carbon", roughness: 0.55, metalness: 0.35, clearcoat: 0.3, sheen: 0, surcharge: 45, gramsFactor: 0.7, cushion: 5 },
  tpu: { id: "tpu", label: "Glossy TPU", roughness: 0.12, metalness: 0, clearcoat: 1, sheen: 0, surcharge: 20, gramsFactor: 1.05, cushion: 9 },
  suede: { id: "suede", label: "Suede", roughness: 1, metalness: 0, clearcoat: 0, sheen: 0.6, surcharge: 30, gramsFactor: 1.2, cushion: 6 },
  metallic: { id: "metallic", label: "Metallic", roughness: 0.22, metalness: 1, clearcoat: 0.6, sheen: 0, surcharge: 60, gramsFactor: 1.15, cushion: 4 },
};

export const PARTS: { id: PartId; label: string; baseGrams: number; finishes: FinishId[] }[] = [
  { id: "upper", label: "Upper", baseGrams: 110, finishes: ["knit", "suede", "carbon", "metallic"] },
  { id: "midsole", label: "Midsole", baseGrams: 95, finishes: ["tpu", "knit", "carbon", "metallic"] },
  { id: "outsole", label: "Outsole", baseGrams: 70, finishes: ["tpu", "carbon", "suede"] },
  { id: "laces", label: "Laces & Accents", baseGrams: 15, finishes: ["knit", "tpu", "metallic"] },
];

export const SWATCHES = [
  { name: "Obsidian", hex: "#141418" },
  { name: "Bone", hex: "#F4F4F5" },
  { name: "Violet", hex: "#7C3AED" },
  { name: "Lavender", hex: "#A78BFA" },
  { name: "Volt", hex: "#A3E635" },
  { name: "Lime Mist", hex: "#D9F99D" },
  { name: "Solar", hex: "#F59E0B" },
  { name: "Infrared", hex: "#EF4444" },
  { name: "Glacier", hex: "#38BDF8" },
  { name: "Graphite", hex: "#52525B" },
] as const;

export interface PartConfig {
  color: string;
  finish: FinishId;
}
export type Build = Record<PartId, PartConfig>;

export interface Preset {
  id: string;
  name: string;
  build: Build;
}

export const PRESETS: Preset[] = [
  {
    id: "cyber-violet",
    name: "Cyber Violet",
    build: {
      upper: { color: "#7C3AED", finish: "knit" },
      midsole: { color: "#F4F4F5", finish: "tpu" },
      outsole: { color: "#141418", finish: "carbon" },
      laces: { color: "#A3E635", finish: "tpu" },
    },
  },
  {
    id: "volt-stealth",
    name: "Volt Stealth",
    build: {
      upper: { color: "#141418", finish: "carbon" },
      midsole: { color: "#A3E635", finish: "tpu" },
      outsole: { color: "#141418", finish: "tpu" },
      laces: { color: "#A3E635", finish: "metallic" },
    },
  },
  {
    id: "solaris-white",
    name: "Solaris White",
    build: {
      upper: { color: "#F4F4F5", finish: "suede" },
      midsole: { color: "#F4F4F5", finish: "knit" },
      outsole: { color: "#F59E0B", finish: "tpu" },
      laces: { color: "#F59E0B", finish: "metallic" },
    },
  },
];

export const BASE_PRICE = 189;

export function priceOf(build: Build): number {
  return PARTS.reduce((sum, p) => sum + FINISHES[build[p.id].finish].surcharge, BASE_PRICE);
}

export function weightOf(build: Build): number {
  return Math.round(PARTS.reduce((sum, p) => sum + p.baseGrams * FINISHES[build[p.id].finish].gramsFactor, 0));
}

/** Cushion rating out of 10, driven by the midsole finish and lightened by the outsole. */
export function cushionOf(build: Build): number {
  const mid = FINISHES[build.midsole.finish].cushion;
  const out = FINISHES[build.outsole.finish].cushion;
  return Math.round((mid * 0.8 + out * 0.2) * 10) / 10;
}

export function colorName(hex: string): string {
  return SWATCHES.find((s) => s.hex.toLowerCase() === hex.toLowerCase())?.name ?? hex;
}

export function colorwayName(build: Build): string {
  const preset = PRESETS.find((p) => sameBuild(p.build, build));
  if (preset) return preset.name;
  return `${colorName(build.upper.color)} / ${colorName(build.midsole.color)} / ${colorName(build.laces.color)}`;
}

export function sameBuild(a: Build, b: Build): boolean {
  return PARTS.every((p) => a[p.id].color.toLowerCase() === b[p.id].color.toLowerCase() && a[p.id].finish === b[p.id].finish);
}

export function encodeBuild(build: Build): string {
  return PARTS.map((p) => `${build[p.id].color.replace("#", "")}.${build[p.id].finish}`).join("-");
}

export function decodeBuild(code: string): Build | null {
  const chunks = code.split("-");
  if (chunks.length !== PARTS.length) return null;
  const out: Partial<Build> = {};
  for (let i = 0; i < PARTS.length; i++) {
    const part = PARTS[i];
    const chunk = chunks[i];
    if (!part || !chunk) return null;
    const [hex, finish] = chunk.split(".");
    if (!hex || !/^[0-9a-fA-F]{6}$/.test(hex) || !finish || !(finish in FINISHES)) return null;
    out[part.id] = { color: `#${hex.toUpperCase()}`, finish: finish as FinishId };
  }
  return out as Build;
}

export function buildSummary(build: Build): string {
  const lines = PARTS.map((p) => `  ${p.label}: ${colorName(build[p.id].color)} · ${FINISHES[build[p.id].finish].label}`);
  return [
    `AERO // 01 — ${colorwayName(build)}`,
    ...lines,
    `  Weight: ${weightOf(build)} g · Cushion: ${cushionOf(build)}/10`,
    `  Price: $${priceOf(build)}`,
    `Built by UPGRADRRR`,
  ].join("\n");
}
