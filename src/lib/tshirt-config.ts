export type TShirtSize = "S" | "M" | "L" | "XL" | "XXL";
export interface TShirtBuild { color: string; size: TShirtSize }
export const TSHIRT_SIZES: TShirtSize[] = ["S", "M", "L", "XL", "XXL"];
export const TSHIRT_BASE_PRICE = 79;
export const DEFAULT_TSHIRT: TShirtBuild = { color: "#FFFFFF", size: "M" };

export function encodeTShirt(build: TShirtBuild): string {
  return `${build.color.replace("#", "")}.${build.size}`;
}

export function decodeTShirt(code: string): TShirtBuild | null {
  const [color, size] = code.split(".");
  if (!color || !/^[0-9a-fA-F]{6}$/.test(color) || !TSHIRT_SIZES.some((s) => s === size)) return null;
  return { color: `#${color.toUpperCase()}`, size: size as TShirtSize };
}