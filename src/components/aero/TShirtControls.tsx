import { useState } from "react";
import { Check, Copy, Lock, Palette, Shirt } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SWATCHES, colorName } from "@/lib/sneaker-config";
import { formatPrice } from "@/lib/aero-language";
import { TSHIRT_SIZES, type TShirtSize } from "@/lib/tshirt-config";
import { cn } from "@/lib/utils";
import { useLanguage } from "./LanguageProvider";

function Gauge({ label, value, help }: { label: string; value: number; help: string }) {
  return <div>
    <div className="flex justify-between font-mono text-[10px] text-muted-foreground"><span>{label}</span><span>{value}/10</span></div>
    <div className="mt-1 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-gradient-volt" style={{ width: `${value * 10}%` }} /></div>
    <p className="mt-1 text-[11px] text-muted-foreground">{help}</p>
  </div>;
}

export interface GarmentBuild<F extends string> { color: string; size: TShirtSize; fabric: F }
export interface GarmentDef<F extends string> {
  name: string; title: string; ariaLabel: string;
  fabrics: Record<F, { label: string; plain: string; surcharge: number }>;
  price: (build: GarmentBuild<F>) => number;
  weight: (build: GarmentBuild<F>) => number;
  specs: (build: GarmentBuild<F>) => { label: string; value: string; plain: string }[];
  gauges: (build: GarmentBuild<F>) => { label: string; value: number; help: string }[];
}

export function TShirtControls<F extends string>({ garment, build, onChange }: { garment: GarmentDef<F>; build: GarmentBuild<F>; onChange: (build: GarmentBuild<F>) => void }) {
  const { t, language } = useLanguage();
  const [locked, setLocked] = useState(false);
  const [tab, setTab] = useState<"design" | "specs">("design");
  const fabric = garment.fabrics[build.fabric];
  const price = formatPrice(garment.price(build), language);
  const weight = garment.weight(build);
  const name = `${garment.name} · ${t(colorName(build.color))}`;
  const specs = garment.specs(build);
  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText([name, `${t("Size")}: ${build.size}`, ...specs.map((s) => `${t(s.label)}: ${t(s.value)}`), `${t("Estimated weight")}: ${weight} g`, `${t("Price")}: ${price}`].join("\n"));
      toast.success(t("Build summary copied"));
    } catch { toast.error(t("Couldn't access the clipboard")); }
  };
  return <>
    <section aria-label={t(garment.ariaLabel)} className="absolute inset-x-2 bottom-2 z-20 flex max-h-[44dvh] flex-col overflow-hidden rounded-3xl hud-panel lg:inset-x-auto lg:top-20 lg:right-6 lg:bottom-6 lg:max-h-none lg:w-[23.5rem]">
      <div className="flex items-center gap-2 border-b border-border p-3 text-xs font-semibold">
        <Shirt className="size-4 shrink-0 text-volt" /><span className="flex-1">{t(garment.title)}</span>
        <div role="tablist" className="flex gap-1 rounded-full bg-muted p-0.5">
          {(["design", "specs"] as const).map((id) => <Button key={id} role="tab" aria-selected={tab === id} size="sm" variant={tab === id ? "secondary" : "ghost"} className="h-7 rounded-full px-3 text-xs" onClick={() => setTab(id)}>{t(id === "design" ? "Design" : "Tech Specs")}</Button>)}
        </div>
      </div>
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {tab === "design" ? <>
          <div>
            <div className="mb-2 flex justify-between font-mono text-[10px] text-muted-foreground"><span>{t("TINT")}</span><span>{t(colorName(build.color))}</span></div>
            <div className="grid grid-cols-5 gap-2">
              {SWATCHES.map((swatch) => <Button key={swatch.hex} variant="outline" aria-label={t(swatch.name)} title={t(swatch.name)} onClick={() => onChange({ ...build, color: swatch.hex })} className={cn("h-auto aspect-square rounded-xl p-0", build.color === swatch.hex && "ring-2 ring-volt ring-offset-2 ring-offset-background")} style={{ backgroundColor: swatch.hex }}>
                {build.color === swatch.hex && <Check className="size-4 text-foreground" />}
              </Button>)}
            </div>
          </div>
          <div>
            <div className="mb-2 font-mono text-[10px] text-muted-foreground">{t("FABRIC")}</div>
            <div className="space-y-2">
              {(Object.keys(garment.fabrics) as F[]).map((id) => { const f = garment.fabrics[id]; return <button key={id} type="button" aria-pressed={build.fabric === id} onClick={() => onChange({ ...build, fabric: id })} className={cn("w-full rounded-2xl border border-border p-3 text-left transition-colors hover:bg-muted", build.fabric === id && "border-volt bg-muted")}>
                <div className="flex justify-between gap-2 text-sm font-semibold"><span>{t(f.label)}</span><span className="font-mono text-xs text-muted-foreground">{f.surcharge ? `+${formatPrice(f.surcharge, language)}` : t("Included")}</span></div>
                <p className="mt-1 text-xs text-muted-foreground">{t(f.plain)}</p>
              </button>; })}
            </div>
          </div>
          <div>
            <div className="mb-2 font-mono text-[10px] text-muted-foreground">{t("Size")}</div>
            <div className="grid grid-cols-5 gap-2">{TSHIRT_SIZES.map((size) => <Button key={size} variant={build.size === size ? "default" : "outline"} aria-pressed={build.size === size} onClick={() => onChange({ ...build, size })}>{size}</Button>)}</div>
          </div>
          <div className="space-y-3 border-t border-border pt-4">
            {garment.gauges(build).map((g) => <Gauge key={g.label} label={t(g.label)} value={g.value} help={t(g.help)} />)}
          </div>
        </> : <>
          <div className="rounded-2xl bg-muted p-3">
            <div className="flex items-center gap-2 text-xs font-semibold"><Palette className="size-4 text-volt" />{t("In plain words")}</div>
            <p className="mt-1 text-xs text-muted-foreground">{t(fabric.plain)} {t("Estimated weight")}: {weight} g.</p>
          </div>
          <dl className="divide-y divide-border text-xs">
            {specs.map((s) => <div key={s.label} className="py-2.5"><div className="flex justify-between gap-4"><dt className="text-muted-foreground">{t(s.label)}</dt><dd className="text-right font-medium">{t(s.value)}</dd></div><p className="mt-1 text-[11px] text-muted-foreground">{t(s.plain)}</p></div>)}
          </dl>
        </>}
      </div>
      <div className="flex items-center gap-3 border-t border-border p-3">
        <div className="min-w-0 flex-1"><div className="truncate text-xs text-muted-foreground" data-testid="tshirt-colorway">{t(colorName(build.color))} · {t(fabric.label)} · {build.size}</div><div className="whitespace-nowrap font-display text-2xl font-black sm:text-3xl" data-testid="price">{price}</div></div>
        <Button onClick={() => setLocked(true)} className="h-auto rounded-2xl bg-gradient-volt px-3 py-3 text-xs text-accent-foreground sm:text-sm"><Lock className="size-4" />{t("Lock Configuration")}</Button>
      </div>
      <div className="border-t border-border px-3 py-1.5 text-center font-mono text-[9px] text-muted-foreground">{t("3D model")} · Mint · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noreferrer" className="underline">CC0</a></div>
    </section>
    <Dialog open={locked} onOpenChange={setLocked}><DialogContent className="border-border bg-card sm:max-w-md"><DialogHeader><DialogTitle className="font-display text-3xl font-black">{t("Build locked.")}</DialogTitle><DialogDescription>{name}</DialogDescription></DialogHeader>
      <dl className="divide-y divide-border text-sm">{[["Size", build.size], ["Fabric", t(fabric.label)], ["Estimated weight", `${weight} g`], ["Price", price]].map(([label, value]) => <div key={label} className="flex justify-between gap-4 py-3"><dt className="text-muted-foreground">{t(label ?? "")}</dt><dd>{value}</dd></div>)}</dl>
      <Button variant="outline" onClick={copySummary}><Copy className="size-4" />{t("Copy summary")}</Button>
    </DialogContent></Dialog>
  </>;
}
