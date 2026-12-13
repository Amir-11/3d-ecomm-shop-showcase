import { useState } from "react";
import { Check, Copy, Lock, Palette, Shirt } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SWATCHES, colorName } from "@/lib/sneaker-config";
import { formatPrice } from "@/lib/aero-language";
import { TSHIRT_BASE_PRICE, TSHIRT_SIZES, type TShirtBuild } from "@/lib/tshirt-config";
import { cn } from "@/lib/utils";
import { useLanguage } from "./LanguageProvider";

export function TShirtControls({ build, onChange }: { build: TShirtBuild; onChange: (build: TShirtBuild) => void }) {
  const { t, language } = useLanguage();
  const [locked, setLocked] = useState(false);
  const price = formatPrice(TSHIRT_BASE_PRICE, language);
  const name = `AERO T-shirt · ${t(colorName(build.color))}`;
  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(`${name}\n${t("Size")}: ${build.size}\n${t("Fabric")}: ${t("Cotton jersey")}\n${t("Price")}: ${price}`);
      toast.success(t("Build summary copied"));
    } catch { toast.error(t("Couldn't access the clipboard")); }
  };
  return <>
    <section aria-label={t("T-shirt configurator")} className="absolute inset-x-2 bottom-2 z-20 flex max-h-[44dvh] flex-col overflow-hidden rounded-3xl hud-panel lg:inset-x-auto lg:top-20 lg:right-6 lg:bottom-6 lg:max-h-none lg:w-[23.5rem]">
      <div className="flex items-center gap-2 border-b border-border p-4 text-xs font-semibold"><Shirt className="size-4 text-volt" />{t("Your T-shirt")}</div>
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <div>
          <div className="mb-2 flex justify-between font-mono text-[10px] text-muted-foreground"><span>{t("TINT")}</span><span>{t(colorName(build.color))}</span></div>
          <div className="grid grid-cols-5 gap-2">
            {SWATCHES.map((swatch) => <Button key={swatch.hex} variant="outline" aria-label={t(swatch.name)} title={t(swatch.name)} onClick={() => onChange({ ...build, color: swatch.hex })} className={cn("h-auto aspect-square rounded-xl p-0", build.color === swatch.hex && "ring-2 ring-volt ring-offset-2 ring-offset-background")} style={{ backgroundColor: swatch.hex }}>
              {build.color === swatch.hex && <Check className="size-4 text-foreground" />}
            </Button>)}
          </div>
        </div>
        <div>
          <div className="mb-2 font-mono text-[10px] text-muted-foreground">{t("Size")}</div>
          <div className="grid grid-cols-5 gap-2">{TSHIRT_SIZES.map((size) => <Button key={size} variant={build.size === size ? "default" : "outline"} aria-pressed={build.size === size} onClick={() => onChange({ ...build, size })}>{size}</Button>)}</div>
        </div>
        <div className="border-t border-border pt-4">
          <div className="flex items-center gap-2 text-xs font-semibold"><Palette className="size-4 text-volt" />{t("Cotton jersey")}</div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t("Soft, breathable fabric with a relaxed crew-neck fit for everyday wear.")}</p>
          <dl className="mt-4 divide-y divide-border text-xs">
            {[["Fit", "Regular fit"], ["Neckline", "Crew neck"], ["Sleeves", "Short sleeves"]].map(([label, value]) => <div key={label} className="flex justify-between gap-4 py-2"><dt className="text-muted-foreground">{t(label ?? "")}</dt><dd>{t(value ?? "")}</dd></div>)}
          </dl>
        </div>
      </div>
      <div className="flex items-center gap-3 border-t border-border p-3">
        <div className="min-w-0 flex-1"><div className="truncate text-xs text-muted-foreground" data-testid="tshirt-colorway">{t(colorName(build.color))} · {build.size}</div><div className="whitespace-nowrap font-display text-2xl font-black sm:text-3xl" data-testid="price">{price}</div></div>
        <Button onClick={() => setLocked(true)} className="h-auto rounded-2xl bg-gradient-volt px-3 py-3 text-xs text-accent-foreground sm:text-sm"><Lock className="size-4" />{t("Lock Configuration")}</Button>
      </div>
      <div className="border-t border-border px-3 py-1.5 text-center font-mono text-[9px] text-muted-foreground">{t("3D model")} · Mint · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noreferrer" className="underline">CC0</a></div>
    </section>
    <Dialog open={locked} onOpenChange={setLocked}><DialogContent className="border-border bg-card sm:max-w-md"><DialogHeader><DialogTitle className="font-display text-3xl font-black">{t("Build locked.")}</DialogTitle><DialogDescription>{name}</DialogDescription></DialogHeader>
      <dl className="divide-y divide-border text-sm">{[["Size", build.size], ["Fabric", t("Cotton jersey")], ["Price", price]].map(([label, value]) => <div key={label} className="flex justify-between gap-4 py-3"><dt className="text-muted-foreground">{t(label ?? "")}</dt><dd>{value}</dd></div>)}</dl>
      <Button variant="outline" onClick={copySummary}><Copy className="size-4" />{t("Copy summary")}</Button>
    </DialogContent></Dialog>
  </>;
}