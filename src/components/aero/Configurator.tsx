import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Boxes, Check, Copy, Cpu, Crosshair, HelpCircle, Moon, Sun, Info, Keyboard, Lock, Palette, Share2, Sparkles, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import {
  BASES,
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
  techSpecs,
  weightOf,
  type BaseId,
  type Build,
  type PartId,
} from "@/lib/sneaker-config";
import { HOTSPOTS, type CameraView } from "./SneakerScene";
import { Guide } from "./Guide";

const SneakerScene = lazy(() => import("./SneakerScene"));

const VIEW_LABELS: { id: CameraView; label: string; key: string }[] = [
  { id: "hero", label: "Hero 3/4", key: "1" },
  { id: "side", label: "Side Profile", key: "2" },
  { id: "sole", label: "Sole & Cushion", key: "3" },
  { id: "top", label: "Top / Tongue", key: "4" },
];

const BASE_SWATCH: Record<BaseId, string> = { midnight: "#1E293B", beach: "#E7D8B9", street: "#B91C1C" };

function initialBuild(): Build {
  return decodeBuild(window.location.hash.replace(/^#b=/, "")) ?? structuredClone(PRESETS[0]!.build);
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
  const [tab, setTab] = useState<"design" | "tech">("design");
  const [part, setPart] = useState<PartId>("upper");
  const [explode, setExplode] = useState(0);
  const [view, setView] = useState<CameraView>("hero");
  const [viewNonce, setViewNonce] = useState(0);
  const [callouts, setCallouts] = useState(true);
  const [hotspot, setHotspot] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [guideStep, setGuideStep] = useState<number | null>(null);
  const [light, setLight] = useState(false);

  useEffect(() => {
    setLight(window.localStorage.getItem("aero-theme") === "light");
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("light", light);
  }, [light]);
  const toggleTheme = () =>
    setLight((l) => {
      window.localStorage.setItem("aero-theme", l ? "dark" : "light");
      return !l;
    });

  useEffect(() => {
    if (!window.localStorage.getItem("aero-guide-seen")) setGuideStep(0);
  }, []);
  const closeGuide = () => {
    setGuideStep(null);
    window.localStorage.setItem("aero-guide-seen", "1");
  };

  useEffect(() => {
    window.history.replaceState(null, "", `#b=${encodeBuild(build)}`);
  }, [build]);

  useEffect(() => {
    const onHash = () => {
      const b = decodeBuild(window.location.hash.replace(/^#b=/, ""));
      if (b) setBuild(b);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const setCam = (v: CameraView) => {
    setView(v);
    setViewNonce((n) => n + 1);
  };

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.target instanceof HTMLElement && ["INPUT", "TEXTAREA"].includes(ev.target.tagName)) return;
      const v = VIEW_LABELS.find((x) => x.key === ev.key);
      if (v) setCam(v.id);
      if (ev.key === "e" || ev.key === "E") setExplode((x) => (x > 0.5 ? 0 : 1));
      if (ev.key === "t" || ev.key === "T") setCallouts((c) => !c);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const price = priceOf(build);
  const weight = weightOf(build);
  const cushion = cushionOf(build);
  const name = colorwayName(build);
  const specs = techSpecs(build);
  const partDef = PARTS.find((p) => p.id === part) ?? PARTS[0]!;
  const cfg = build[part];
  const activePreset = useMemo(() => PRESETS.find((p) => sameBuild(p.build, build))?.id, [build]);
  const activeHotspot = HOTSPOTS.find((h) => h.id === hotspot);

  const update = (patch: Partial<Build[PartId]>) => setBuild((b) => ({ ...b, [part]: { ...b[part], ...patch } }));

  const applyPreset = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    setBuild(structuredClone(p.build));
    toast.success(`Preset loaded — ${p.name}`);
  };

  const share = async () => {
    const link = `${window.location.origin}${window.location.pathname}#b=${encodeBuild(build)}`;
    const ok = await copyText(link);
    if (ok) toast.success("Build link copied", { description: "Anyone with the link sees this exact colorway." });
    else toast.error("Couldn't access the clipboard", { description: link });
  };

  const copySummary = async () => {
    const ok = await copyText(buildSummary(build));
    if (ok) toast.success("Build summary copied");
    else toast.error("Couldn't access the clipboard");
  };

  return (
    <section id="configure" className="relative h-dvh min-h-[640px] w-full overflow-hidden bg-background text-foreground">
      <div className="absolute inset-x-0 top-0 bottom-[44dvh] lg:right-[25rem] lg:bottom-0" data-testid="viewport">
        <Suspense fallback={<div className="grid h-full place-items-center font-mono text-xs text-muted-foreground">BOOTING SYS.3D…</div>}>
          <SneakerScene
            build={build}
            explode={explode}
            view={view}
            viewNonce={viewNonce}
            callouts={callouts}
            activeHotspot={hotspot}
            onHotspot={(id) => setHotspot((h) => (h === id ? null : id))}
          />
        </Suspense>
      </div>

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
        <nav className="ml-auto hidden items-center gap-6 text-xs font-medium text-muted-foreground md:flex" aria-label="Site">
          {[
            ["Technology", "#technology"],
            ["How it works", "#how"],
            ["Colorways", "#colorways"],
            ["FAQ", "#faq"],
          ].map(([label, href]) => (
            <a key={href} href={href} className="transition-colors hover:text-foreground">
              {label}
            </a>
          ))}
        </nav>
        <button
          onClick={toggleTheme}
          aria-label={light ? "Switch to dark mode" : "Switch to light mode"}
          title={light ? "Dark mode" : "Light mode"}
          className="ml-auto inline-grid size-9 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:text-foreground md:ml-0"
        >
          {light ? <Moon className="size-4" /> : <Sun className="size-4" />}
        </button>
        <button
          onClick={() => setGuideStep(0)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-2 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <HelpCircle className="size-3.5" /> Guide
        </button>
        <button
          onClick={share}
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground transition-transform hover:scale-[1.03]"
        >
          <Share2 className="size-3.5" /> Save Build / Share
        </button>
      </header>

      {/* left HUD */}
      <aside className="pointer-events-none absolute top-20 left-4 z-10 hidden font-mono text-[10px] leading-5 tracking-widest text-muted-foreground lg:left-6 lg:block">
        <div className="text-volt">● SYS.3D // AERO-01</div>
        <div>LVL 02 // WEBSITES</div>
        <div>
          FPS <span id="aero-fps" className="text-foreground">--</span> · PBR · GLTF 2.0
        </div>
        <div className="mt-6 max-w-[16rem] font-display text-6xl leading-[0.85] font-black tracking-tight text-foreground">
          ENGINEERED
          <br />
          <span className="bg-gradient-volt bg-clip-text text-transparent">TO FLOAT.</span>
        </div>
        <div className="mt-5 grid w-56 grid-cols-2 gap-x-4 gap-y-1 tracking-wider">
          <span>STACK</span>
          <span className="text-foreground">{specs[0]?.value}</span>
          <span>DROP</span>
          <span className="text-foreground">{specs[2]?.value}</span>
          <span>RETURN</span>
          <span className="text-foreground">{specs[3]?.value}</span>
          <span>WEIGHT</span>
          <span className="text-foreground">{weight} g</span>
        </div>
      </aside>

      <a href="#technology" className="absolute bottom-24 left-1/2 z-10 hidden -translate-x-1/2 animate-bounce font-mono text-[10px] tracking-widest text-muted-foreground hover:text-foreground lg:left-[calc((100%-25rem)/2)] lg:bottom-20">
        SCROLL ↓
      </a>

      {/* hotspot detail */}
      {activeHotspot && (
        <div className="absolute bottom-24 left-4 z-20 w-72 rounded-2xl hud-panel p-4 lg:left-6 max-lg:hidden">
          <div className="flex items-start justify-between gap-2">
            <div className="font-mono text-[10px] tracking-widest text-volt">TECH // {activeHotspot.id.toUpperCase()}</div>
            <button aria-label="Close detail" onClick={() => setHotspot(null)} className="text-muted-foreground hover:text-foreground">
              <X className="size-4" />
            </button>
          </div>
          <div className="mt-1 font-display text-2xl font-black">{activeHotspot.label}</div>
          <p className="mt-1 text-sm leading-relaxed text-foreground">{activeHotspot.plain}</p>
          <p className="mt-2 border-t border-border pt-2 font-mono text-[10px] leading-relaxed text-muted-foreground">TECH: {activeHotspot.detail}</p>
        </div>
      )}

      {/* camera + explode controls */}
      <div className="absolute inset-x-0 top-16 z-10 flex justify-center px-4 lg:top-auto lg:right-[25rem] lg:bottom-6 lg:left-6 lg:justify-start">
        <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl hud-panel p-1.5">
          {VIEW_LABELS.map((v) => (
            <button
              key={v.id}
              onClick={() => setCam(v.id)}
              title={`Shortcut: ${v.key}`}
              className={cn(
                "rounded-xl px-3 py-1.5 font-mono text-[10px] tracking-wider uppercase transition-colors",
                view === v.id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {v.label}
            </button>
          ))}
          <div className="flex items-center gap-2 border-l border-border pl-3">
            <button
              onClick={() => setExplode((e) => (e > 0.5 ? 0 : 1))}
              title="Shortcut: E"
              className={cn("inline-flex items-center gap-1.5 font-mono text-[10px] tracking-wider uppercase", explode > 0.5 ? "text-volt" : "text-muted-foreground hover:text-foreground")}
            >
              <Boxes className="size-3.5" /> Exploded
            </button>
            <Slider aria-label="Exploded view" className="w-20" min={0} max={1} step={0.01} value={[explode]} onValueChange={(v) => setExplode(v[0] ?? 0)} />
          </div>
          <button
            onClick={() => setCallouts((c) => !c)}
            title="Shortcut: T"
            className={cn("inline-flex items-center gap-1.5 border-l border-border pr-2 pl-3 font-mono text-[10px] tracking-wider uppercase", callouts ? "text-volt" : "text-muted-foreground hover:text-foreground")}
          >
            <Crosshair className="size-3.5" /> Tech callouts
          </button>
        </div>
      </div>

      {/* configurator dock */}
      <section
        aria-label="Configurator"
        className="absolute inset-x-2 bottom-2 z-20 flex max-h-[44dvh] flex-col overflow-hidden rounded-3xl hud-panel lg:inset-x-auto lg:top-20 lg:right-6 lg:bottom-6 lg:max-h-none lg:w-[23.5rem]"
      >
        <div className="grid grid-cols-2 gap-1 border-b border-border p-2">
          {(
            [
              { id: "design", label: "Design", icon: Palette },
              { id: "tech", label: "Tech Specs", icon: Cpu },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "inline-flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold transition-colors",
                tab === t.id ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <t.icon className="size-3.5" /> {t.label}
            </button>
          ))}
        </div>

        {tab === "design" ? (
          <div className="flex-1 space-y-5 overflow-y-auto p-4">
            <div>
              <Label left="QUICK PRESETS" right={activePreset ? "Active" : "Custom"} />
              <div className="grid grid-cols-3 gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => applyPreset(p.id)}
                    className={cn(
                      "rounded-xl border px-2 py-2 text-[11px] font-medium transition-colors",
                      activePreset === p.id ? "border-volt text-volt" : "border-border text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label left="BASE COLORWAY" right={BASES[build.base].label} />
              <div className="grid grid-cols-3 gap-2">
                {Object.values(BASES).map((b) => (
                  <button
                    key={b.id}
                    onClick={() => setBuild((x) => ({ ...x, base: b.id }))}
                    className={cn(
                      "flex items-center gap-2 rounded-xl border p-2 text-xs font-medium transition-colors",
                      build.base === b.id ? "border-violet bg-primary/15" : "border-border hover:border-muted-foreground",
                    )}
                  >
                    <span className="size-4 shrink-0 rounded-full border border-border" style={{ backgroundColor: BASE_SWATCH[b.id] }} />
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-1 rounded-full bg-secondary/60 p-1">
              {PARTS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPart(p.id)}
                  className={cn(
                    "flex-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                    part === p.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div>
              <Label left="TINT" right={colorName(cfg.color)} />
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
                      s.name === "Original" && "bg-linear-to-br from-secondary to-muted-foreground",
                    )}
                    style={s.name === "Original" ? undefined : { backgroundColor: s.hex }}
                  >
                    {s.name === "Original" && <span className="font-mono text-[8px] text-foreground">ORIG</span>}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label left="MATERIAL & FINISH" right={FINISHES[cfg.finish].label} />
              <div className="grid grid-cols-2 gap-2">
                {partDef.finishes.map((fid) => {
                  const f = FINISHES[fid];
                  const active = cfg.finish === fid;
                  return (
                    <button
                      key={fid}
                      onClick={() => update({ finish: fid })}
                      className={cn("rounded-xl border p-2.5 text-left transition-colors", active ? "border-violet bg-primary/15" : "border-border hover:border-muted-foreground")}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        {f.label}
                        {active && <Check className="size-3.5 text-volt" />}
                      </div>
                      <div className="mt-1 font-mono text-[9px] text-muted-foreground">
                        R {f.roughness.toFixed(2)} · M {f.metalness.toFixed(2)}
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{f.plain}</p>
                      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-secondary">
                        <div className="h-full bg-gradient-volt" style={{ width: `${(1 - f.roughness) * 100}%` }} />
                      </div>
                      <div className="mt-1 font-mono text-[9px] text-muted-foreground">{f.surcharge ? `+$${f.surcharge}` : "Included"}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            <div className="grid grid-cols-3 gap-2 font-mono">
              <Stat label="WEIGHT" value={`${weight}g`} />
              <Stat label="CUSHION" value={`${cushion}/10`} />
              <Stat label="BASE" value={`$${BASE_PRICE}`} />
            </div>
            <div className="flex gap-2 rounded-xl border border-violet/40 bg-primary/10 p-3 text-xs leading-relaxed">
              <Info className="mt-0.5 size-4 shrink-0 text-volt" />
              <span>
                <strong>In plain words:</strong> this shoe is {cushion >= 8 ? "very soft and bouncy" : cushion >= 6 ? "comfortably cushioned" : "firm and fast"},{" "}
                {weight < 260 ? "light on your feet" : "solid and sturdy"} — great for {cushion >= 8 ? "long walks and easy runs" : cushion >= 6 ? "everyday wear" : "quick, short sessions and style"}.
              </span>
            </div>
            <Meter label="Cushioning" hint="How soft each step feels" value={cushion / 10} />
            <Meter label="Responsiveness" hint="How much bounce you get back" value={Math.min(1, (cushion + 1) / 11)} />
            <Meter label="Lightness" hint="Higher = less weight on your feet" value={Math.max(0, Math.min(1, (340 - weight) / 120))} />
            <dl className="divide-y divide-border rounded-2xl border border-border text-xs">
              {specs.map((s) => (
                <div key={s.label} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-2 px-3 py-2">
                  <dt className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">{s.label}</dt>
                  <dd className="text-foreground">
                    {s.value}
                    <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{s.plain}</p>
                  </dd>
                </div>
              ))}
            </dl>
            <div>
              <Label left="TECH CALLOUTS" right="Tap to inspect" />
              <div className="grid grid-cols-2 gap-2">
                {HOTSPOTS.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => {
                      setCallouts(true);
                      setHotspot(h.id);
                    }}
                    className={cn("rounded-xl border p-2 text-left text-xs", hotspot === h.id ? "border-volt text-volt" : "border-border hover:border-muted-foreground")}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
              {activeHotspot && <p className="mt-2 text-xs leading-relaxed text-muted-foreground lg:hidden">{activeHotspot.plain}</p>}
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-secondary/60 p-3 font-mono text-[10px] text-muted-foreground max-lg:hidden">
              <Keyboard className="size-3.5 shrink-0" /> 1–4 camera · E explode · T callouts · drag to spin
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 border-t border-border p-3">
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs text-muted-foreground" data-testid="colorway">{name}</div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-3xl font-black tracking-tight" data-testid="price">${price}</span>
              <span className="font-mono text-[10px] text-muted-foreground">{weight}g</span>
            </div>
          </div>
          <button
            onClick={() => setLocked(true)}
            className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-gradient-volt px-4 py-3 text-sm font-semibold text-accent-foreground transition-transform hover:scale-[1.03]"
          >
            <Lock className="size-4" /> Lock Configuration
          </button>
        </div>
        <div className="border-t border-border px-3 py-1.5 text-center font-mono text-[9px] text-muted-foreground">
          3D model “Materials Variants Shoe” © Shopify ·{" "}
          <a className="underline hover:text-foreground" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
            CC BY 4.0
          </a>
        </div>
      </section>

      {guideStep !== null && <Guide step={guideStep} onStep={setGuideStep} onClose={closeGuide} />}

      <Dialog open={locked} onOpenChange={setLocked}>
        <DialogContent className="border-border bg-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-3xl font-black tracking-tight">Build locked.</DialogTitle>
            <DialogDescription>{name} — ready for a custom drop.</DialogDescription>
          </DialogHeader>
          <ul className="divide-y divide-border rounded-xl border border-border text-sm">
            <li className="flex items-center gap-3 px-3 py-2">
              <span className="size-4 shrink-0 rounded-full border border-border" style={{ backgroundColor: BASE_SWATCH[build.base] }} />
              <span className="flex-1">Base colorway</span>
              <span className="text-muted-foreground">{BASES[build.base].label}</span>
            </li>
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
            <Stat label="STACK" value={specs[0]?.value ?? ""} />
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
    </section>
  );
}

function Label({ left, right }: { left: string; right: string }) {
  return (
    <div className="mb-2 flex items-center justify-between font-mono text-[10px] tracking-widest text-muted-foreground">
      <span>{left}</span>
      <span className="text-foreground">{right}</span>
    </div>
  );
}

function Meter({ label, hint, value }: { label: string; hint: string; value: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
        <span>{label}</span>
        <span className="text-foreground">{Math.round(value * 100)}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
        <div className="h-full rounded-full bg-gradient-volt transition-[width] duration-500" style={{ width: `${value * 100}%` }} />
      </div>
      <div className="mt-1 text-[11px] text-muted-foreground">{hint}</div>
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
