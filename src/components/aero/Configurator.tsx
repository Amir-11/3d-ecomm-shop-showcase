import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Boxes, Check, Copy, Lock, Share2, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import {
  BASE_PRICE,
  FINISHES,
  PARTS,
  PRESETS,
  SWATCHES,
  buildSummary,
  colorName,
  colorwayName,
  cushionOf,
  decodeBuild,
  encodeBuild,
  priceOf,
  sameBuild,
  weightOf,
  type Build,
  type PartId,
} from "@/lib/sneaker-config";
import type { CameraView } from "./SneakerScene";

const SneakerScene = lazy(() => import("./SneakerScene"));

const VIEW_LABELS: { id: CameraView; label: string }[] = [
  { id: "hero", label: "Hero 3/4" },
  { id: "side", label: "Side Profile" },
  { id: "sole", label: "Sole & Cushion" },
  { id: "top", label: "Top / Tongue" },
];

function initialBuild(): Build {
  const fromHash = decodeBuild(window.location.hash.replace(/^#b=/, ""));
  return fromHash ?? structuredClone(PRESETS[0]!.build);
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function Configurator() {
  const [build, setBuild] = useState<Build>(initialBuild);
  const [part, setPart] = useState<PartId>("upper");
  const [explode, setExplode] = useState(0);
  const [view, setView] = useState<CameraView>("hero");
  const [viewNonce, setViewNonce] = useState(0);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    window.history.replaceState(null, "", `#b=${encodeBuild(build)}`);
  }, [build]);

  const price = priceOf(build);
  const weight = weightOf(build);
  const cushion = cushionOf(build);
  const name = colorwayName(build);
  const partDef = PARTS.find((p) => p.id === part) ?? PARTS[0]!;
  const cfg = build[part];
  const activePreset = useMemo(() => PRESETS.find((p) => sameBuild(p.build, build))?.id, [build]);

  const update = (patch: Partial<Build[PartId]>) => setBuild((b) => ({ ...b, [part]: { ...b[part], ...patch } }));

  const applyPreset = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    setBuild(structuredClone(p.build));
    toast.success(`Preset loaded — ${p.name}`);
  };

  const share = async () => {
    const ok = await copyText(window.location.href);
    if (ok) toast.success("Build link copied", { description: "Anyone with the link sees this exact colorway." });
    else toast.error("Couldn't access the clipboard", { description: window.location.href });
  };

  const copySummary = async () => {
    const ok = await copyText(buildSummary(build));
    if (ok) toast.success("Build summary copied");
    else toast.error("Couldn't access the clipboard");
  };

  const setCam = (v: CameraView) => {
    setView(v);
    setViewNonce((n) => n + 1);
  };

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-background text-foreground">
      {/* 3D viewport */}
      <div className="absolute inset-x-0 top-0 bottom-[40dvh] lg:right-[24rem] lg:bottom-0" data-testid="viewport">
        <Suspense fallback={<div className="grid h-full place-items-center font-mono text-xs text-muted-foreground">BOOTING SYS.3D…</div>}>
          <SneakerScene build={build} explode={explode} view={view} viewNonce={viewNonce} />
        </Suspense>
      </div>

      {/* giant backdrop wordmark */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[14%] select-none text-center font-display text-[22vw] leading-none font-black tracking-tighter text-foreground/[0.035] lg:top-[10%]">
        AERO01
      </div>

      {/* header */}
      <header className="absolute inset-x-0 top-0 z-20 flex items-center gap-3 px-4 py-3 lg:px-6">
        <div className="flex min-w-0 items-baseline gap-3">
          <h1 className="font-display text-2xl font-black tracking-tight lg:text-3xl">
            AERO <span className="text-volt">//</span> 01
          </h1>
          <a
            href="https://upgradrrr.com"
            target="_blank"
            rel="noreferrer"
            className="hidden rounded-full border border-border px-2.5 py-1 font-mono text-[10px] tracking-widest text-muted-foreground transition-colors hover:border-violet hover:text-foreground sm:inline-block"
          >
            BUILT BY UPGRADRRR
          </a>
        </div>
        <nav className="ml-auto hidden items-center gap-1 rounded-full hud-panel p-1 md:flex" aria-label="Presets">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => applyPreset(p.id)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                activePreset === p.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {p.name}
            </button>
          ))}
        </nav>
        <button
          onClick={share}
          className="ml-auto inline-flex shrink-0 items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground transition-transform hover:scale-[1.03] md:ml-0"
        >
          <Share2 className="size-3.5" /> Save Build / Share
        </button>
      </header>

      {/* left HUD */}
      <aside className="pointer-events-none absolute top-20 left-4 z-10 hidden font-mono text-[10px] leading-5 tracking-widest text-muted-foreground lg:left-6 lg:block">
        <div className="text-volt">● SYS.3D // AERO-01</div>
        <div>LVL 02 // WEBSITES</div>
        <div>WOW FACTOR 98/100</div>
        <div>
          FPS <span id="aero-fps" className="text-foreground">--</span>
        </div>
        <div className="mt-6 max-w-[16rem] font-display text-6xl leading-[0.85] font-black tracking-tight text-foreground normal-case">
          ENGINEERED
          <br />
          <span className="bg-gradient-volt bg-clip-text text-transparent">TO FLOAT.</span>
        </div>
        <p className="mt-3 max-w-[15rem] font-sans text-xs leading-relaxed tracking-normal normal-case">Drag to orbit, scroll to zoom. Every surface is yours.</p>
      </aside>

      {/* camera + explode controls */}
      <div className="absolute inset-x-0 top-16 z-10 flex justify-center px-4 lg:top-auto lg:right-[25rem] lg:bottom-6 lg:left-6 lg:justify-start">
        <div className="flex flex-wrap items-center gap-2 rounded-2xl hud-panel p-1.5">
          {VIEW_LABELS.map((v) => (
            <button
              key={v.id}
              onClick={() => setCam(v.id)}
              className={cn(
                "rounded-xl px-3 py-1.5 font-mono text-[10px] tracking-wider uppercase transition-colors",
                view === v.id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {v.label}
            </button>
          ))}
          <div className="flex items-center gap-2 border-l border-border pl-3 pr-2">
            <button
              onClick={() => setExplode((e) => (e > 0.5 ? 0 : 1))}
              className={cn("inline-flex items-center gap-1.5 font-mono text-[10px] tracking-wider uppercase", explode > 0.5 ? "text-volt" : "text-muted-foreground hover:text-foreground")}
            >
              <Boxes className="size-3.5" /> Exploded
            </button>
            <Slider aria-label="Exploded view" className="w-24" min={0} max={1} step={0.01} value={[explode]} onValueChange={(v) => setExplode(v[0] ?? 0)} />
          </div>
        </div>
      </div>

      {/* configurator dock */}
      <section
        aria-label="Configurator"
        className="absolute inset-x-2 bottom-2 z-20 flex max-h-[46dvh] flex-col overflow-hidden rounded-3xl hud-panel lg:inset-x-auto lg:top-20 lg:right-6 lg:bottom-6 lg:max-h-none lg:w-[23rem]"
      >
        <div className="flex gap-1 overflow-x-auto border-b border-border p-2">
          {PARTS.map((p) => (
            <button
              key={p.id}
              onClick={() => setPart(p.id)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                part === p.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          <div>
            <div className="mb-2 flex items-center justify-between font-mono text-[10px] tracking-widest text-muted-foreground">
              <span>COLOR</span>
              <span className="text-foreground">{colorName(cfg.color)}</span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {SWATCHES.map((s) => (
                <button
                  key={s.hex}
                  aria-label={s.name}
                  title={s.name}
                  onClick={() => update({ color: s.hex })}
                  className={cn(
                    "relative aspect-square rounded-xl border border-border transition-transform hover:scale-105",
                    cfg.color === s.hex && "ring-2 ring-volt ring-offset-2 ring-offset-background",
                  )}
                  style={{ backgroundColor: s.hex }}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 font-mono text-[10px] tracking-widest text-muted-foreground">MATERIAL & FINISH</div>
            <div className="grid grid-cols-2 gap-2">
              {partDef.finishes.map((fid) => {
                const f = FINISHES[fid];
                const active = cfg.finish === fid;
                return (
                  <button
                    key={fid}
                    onClick={() => update({ finish: fid })}
                    className={cn(
                      "rounded-xl border p-2.5 text-left transition-colors",
                      active ? "border-violet bg-primary/15" : "border-border hover:border-muted-foreground",
                    )}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      {f.label}
                      {active && <Check className="size-3.5 text-volt" />}
                    </div>
                    <div className="mt-1 font-mono text-[9px] text-muted-foreground">
                      R {f.roughness.toFixed(2)} · M {f.metalness.toFixed(2)}
                    </div>
                    <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-secondary">
                      <div className="h-full bg-gradient-volt" style={{ width: `${(1 - f.roughness) * 100}%` }} />
                    </div>
                    <div className="mt-1 font-mono text-[9px] text-muted-foreground">{f.surcharge ? `+$${f.surcharge}` : "Included"}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 font-mono">
            <Stat label="WEIGHT" value={`${weight}g`} />
            <Stat label="CUSHION" value={`${cushion}/10`} />
            <Stat label="BASE" value={`$${BASE_PRICE}`} />
          </div>
        </div>

        <div className="flex items-center gap-3 border-t border-border p-3">
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs text-muted-foreground" data-testid="colorway">{name}</div>
            <div className="font-display text-3xl font-black tracking-tight" data-testid="price">${price}</div>
          </div>
          <button
            onClick={() => setLocked(true)}
            className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-gradient-volt px-4 py-3 text-sm font-semibold text-accent-foreground transition-transform hover:scale-[1.03]"
          >
            <Lock className="size-4" /> Lock Configuration
          </button>
        </div>
      </section>

      <Dialog open={locked} onOpenChange={setLocked}>
        <DialogContent className="border-border bg-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-3xl font-black tracking-tight">Build locked.</DialogTitle>
            <DialogDescription>{name} — ready for a custom drop.</DialogDescription>
          </DialogHeader>
          <ul className="divide-y divide-border rounded-xl border border-border text-sm">
            {PARTS.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-3 py-2">
                <span className="size-4 shrink-0 rounded-full border border-border" style={{ backgroundColor: build[p.id].color }} />
                <span className="flex-1">{p.label}</span>
                <span className="text-muted-foreground">
                  {colorName(build[p.id].color)} · {FINISHES[build[p.id].finish].label}
                </span>
              </li>
            ))}
          </ul>
          <div className="grid grid-cols-3 gap-2 font-mono">
            <Stat label="WEIGHT" value={`${weight}g`} />
            <Stat label="CUSHION" value={`${cushion}/10`} />
            <Stat label="PRICE" value={`$${price}`} />
          </div>
          <div className="flex gap-2">
            <button onClick={copySummary} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-border px-3 py-2.5 text-sm hover:bg-secondary">
              <Copy className="size-4" /> Copy summary
            </button>
            <button
              onClick={() => {
                setLocked(false);
                toast.success("Custom drop requested", { description: "UPGRADRRR will be in touch about your AERO // 01." });
              }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-3 py-2.5 text-sm font-semibold text-accent-foreground"
            >
              <Sparkles className="size-4" /> Request Custom Drop
            </button>
          </div>
          <p className="text-center font-mono text-[10px] tracking-widest text-muted-foreground">CRAFTED BY UPGRADRRR · MOD-02 // WEBSITES</p>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-secondary/60 px-2.5 py-2">
      <div className="text-[9px] tracking-widest text-muted-foreground">{label}</div>
      <div className="text-sm font-semibold text-foreground">{value}</div>
    </div>
  );
}
