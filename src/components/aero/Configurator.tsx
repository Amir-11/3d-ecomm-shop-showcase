import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/aero-language";
import { useLanguage } from "./LanguageProvider";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Boxes, Check, Copy, Cpu, Crosshair, Footprints, HelpCircle, Moon, Sun, Info, Keyboard, Lock, Palette, Share2, Shirt, Sparkles, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { BASES, BASE_PRICE, FINISHES, PARTS, PRESETS, SWATCHES, buildSummary, colorName, cushionOf, decodeBuild, encodeBuild, priceOf, sameBuild, techSpecs, weightOf, type BaseId, type Build, type PartId, } from "@/lib/sneaker-config";
import { HOTSPOTS, type CameraView } from "./SneakerScene";
import { Guide } from "./Guide";
import { TShirtControls, type GarmentDef } from "./TShirtControls";
import { HoodieIcon } from "./HoodieIcon";
import tshirtModel from "@/assets/models/aero-tshirt.glb.asset.json";
import hoodieModel from "@/assets/models/aero-hoodie.glb.asset.json";
import { DEFAULT_HOODIE, HOODIE_FABRICS, decodeHoodie, encodeHoodie, hoodiePrice, hoodieSpecs, hoodieWeight, type HoodieBuild, type HoodieFabricId } from "@/lib/hoodie-config";
import { DEFAULT_TSHIRT, FABRICS, decodeTShirt, encodeTShirt, tshirtPrice, tshirtSpecs, tshirtWeight, type FabricId, type TShirtBuild } from "@/lib/tshirt-config";
import type { TShirtView } from "./TShirtScene";
const SneakerScene = lazy(() => import("./SneakerScene"));
const TShirtScene = lazy(() => import("./TShirtScene"));
type Product = "sneaker" | "tshirt" | "hoodie";
const hashParams = () => new URLSearchParams(window.location.hash.slice(1));
const TSHIRT_GARMENT: GarmentDef<FabricId> = {
    name: "AERO T-shirt", title: "Your T-shirt", ariaLabel: "T-shirt configurator", fabrics: FABRICS,
    price: tshirtPrice, weight: tshirtWeight, specs: tshirtSpecs,
    gauges: (b) => [
        { label: "Breathability", value: FABRICS[b.fabric].breathability, help: "How easily air passes through to keep you cool." },
        { label: "Stretch", value: FABRICS[b.fabric].stretch, help: "How much it gives when you move." },
    ],
};
const HOODIE_GARMENT: GarmentDef<HoodieFabricId> = {
    name: "AERO Hoodie", title: "Your hoodie", ariaLabel: "Hoodie configurator", fabrics: HOODIE_FABRICS,
    price: hoodiePrice, weight: hoodieWeight, specs: hoodieSpecs,
    gauges: (b) => [
        { label: "Warmth", value: HOODIE_FABRICS[b.fabric].warmth, help: "How well it keeps the cold out." },
        { label: "Breathability", value: HOODIE_FABRICS[b.fabric].breathability, help: "How easily air passes through to keep you cool." },
    ],
};
const VIEW_LABELS: {
    id: CameraView;
    label: string;
    key: string;
}[] = [
    { id: "hero", label: "Hero 3/4", key: "1" },
    { id: "side", label: "Side Profile", key: "2" },
    { id: "sole", label: "Sole & Cushion", key: "3" },
    { id: "top", label: "Top / Tongue", key: "4" },
];
const BASE_SWATCH: Record<BaseId, string> = { midnight: "#1E293B", beach: "#E7D8B9", street: "#B91C1C" };
function initialBuild(): Build {
    const preset = PRESETS[0];
    if (!preset) throw new Error("Missing initial sneaker preset");
    return decodeBuild(new URLSearchParams(window.location.hash.slice(1)).get("b") ?? "") ?? structuredClone(preset.build);
}
async function copyText(text: string) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    }
    catch {
        return false;
    }
}
export function Configurator() {
    const { language, toggleLanguage, t } = useLanguage();
    const [build, setBuild] = useState<Build>(initialBuild);
    const [product, setProduct] = useState<Product>(() => hashParams().has("h") ? "hoodie" : hashParams().has("t") ? "tshirt" : "sneaker");
    const [hoodie, setHoodie] = useState<HoodieBuild>(() => decodeHoodie(hashParams().get("h") ?? "") ?? { ...DEFAULT_HOODIE });
    const [tshirt, setTShirt] = useState<TShirtBuild>(() => decodeTShirt(new URLSearchParams(window.location.hash.slice(1)).get("t") ?? "") ?? { ...DEFAULT_TSHIRT });
    const [tshirtView, setTShirtView] = useState<TShirtView>("front");
    const [tab, setTab] = useState<"design" | "tech">("design");
    const [part, setPart] = useState<PartId>("upper");
    const [explode, setExplode] = useState(0);
    const [view, setView] = useState<CameraView>("hero");
    const [viewNonce, setViewNonce] = useState(0);
    const [callouts, setCallouts] = useState(true);
    const [hotspot, setHotspot] = useState<string | null>(null);
    const [locked, setLocked] = useState(false);
    const [guideStep, setGuideStep] = useState<number | null>(null);
    const [dark, setDark] = useState(false);
    useEffect(() => {
        setDark(window.localStorage.getItem("aero-theme") === "dark");
    }, []);
    useEffect(() => {
        document.documentElement.classList.toggle("dark", dark);
    }, [dark]);
    const toggleTheme = () => setDark((d) => {
        window.localStorage.setItem("aero-theme", d ? "light" : "dark");
        return !d;
    });
    useEffect(() => {
        if (!window.localStorage.getItem("aero-guide-seen"))
            setGuideStep(0);
    }, []);
    const closeGuide = () => {
        setGuideStep(null);
        window.localStorage.setItem("aero-guide-seen", "1");
    };
    useEffect(() => {
        const shirtCode = product === "tshirt" ? `&t=${encodeTShirt(tshirt)}` : product === "hoodie" ? `&h=${encodeHoodie(hoodie)}` : "";
        window.history.replaceState(null, "", `#b=${encodeBuild(build)}${shirtCode}`);
    }, [build, product, tshirt, hoodie]);
    useEffect(() => {
        const onHash = () => {
            const params = new URLSearchParams(window.location.hash.slice(1));
            const b = decodeBuild(params.get("b") ?? "");
            const shirt = decodeTShirt(params.get("t") ?? "");
            const hood = decodeHoodie(params.get("h") ?? "");
            if (b) {
                setBuild(b);
                setProduct(hood ? "hoodie" : shirt ? "tshirt" : "sneaker");
            }
            if (hood) {
                setHoodie(hood);
                setProduct("hoodie");
            }
            if (shirt) {
                setTShirt(shirt);
                if (!hood) setProduct("tshirt");
            }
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
            if (ev.target instanceof HTMLElement && ["INPUT", "TEXTAREA"].includes(ev.target.tagName))
                return;
            if (product !== "sneaker") {
                if (ev.key === "1") setTShirtView("front");
                if (ev.key === "2") setTShirtView("back");
                if (ev.key === "3") setTShirtView("side");
                return;
            }
            const v = VIEW_LABELS.find((x) => x.key === ev.key);
            if (v)
                setCam(v.id);
            if (ev.key === "e" || ev.key === "E")
                setExplode((x) => (x > 0.5 ? 0 : 1));
            if (ev.key === "t" || ev.key === "T")
                setCallouts((c) => !c);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [product]);
    const price = priceOf(build);
    const weight = weightOf(build);
    const cushion = cushionOf(build);
    const name = activeColorwayName(build, t);
    const specs = techSpecs(build);
    const partDef = PARTS.find((p) => p.id === part);
    const cfg = build[part];
    const activePreset = useMemo(() => PRESETS.find((p) => sameBuild(p.build, build))?.id, [build]);
    const activeHotspot = HOTSPOTS.find((h) => h.id === hotspot);
    const update = (patch: Partial<Build[PartId]>) => setBuild((b) => ({ ...b, [part]: { ...b[part], ...patch } }));
    const applyPreset = (id: string) => {
        const p = PRESETS.find((x) => x.id === id);
        if (!p)
            return;
        setBuild(structuredClone(p.build));
        toast.success(`${language === "fr" ? "Modèle chargé" : "Preset loaded"} — ${p.name}`);
    };
    const share = async () => {
        const shirtCode = product === "tshirt" ? `&t=${encodeTShirt(tshirt)}` : product === "hoodie" ? `&h=${encodeHoodie(hoodie)}` : "";
        const link = `${window.location.origin}${window.location.pathname}#b=${encodeBuild(build)}${shirtCode}`;
        const ok = await copyText(link);
        if (ok)
            toast.success(t("Build link copied"), { description: t("Anyone with the link sees this exact colorway.") });
        else
            toast.error(t("Couldn't access the clipboard"), { description: link });
    };
    const copySummary = async () => {
        const ok = await copyText(buildSummary(build, t));
        if (ok)
            toast.success(t("Build summary copied"));
        else
            toast.error(t("Couldn't access the clipboard"));
    };
    return (<section id="configure" className="relative h-dvh min-h-[640px] w-full overflow-hidden bg-background text-foreground">
      <div key={product} className="absolute inset-x-0 top-0 bottom-[44dvh] lg:right-[25rem] lg:bottom-0" data-testid="viewport">
        <Suspense fallback={<div className="grid h-full place-items-center font-mono text-xs text-muted-foreground">{t("BOOTING SYS.3D\u2026")}</div>}>
          {product === "sneaker" ? <SneakerScene build={build} explode={explode} view={view} viewNonce={viewNonce} callouts={callouts} activeHotspot={hotspot} onHotspot={(id) => setHotspot((h) => (h === id ? null : id))}/> : product === "tshirt" ? <TShirtScene modelUrl={tshirtModel.url} color={tshirt.color} roughness={FABRICS[tshirt.fabric].roughness} view={tshirtView} /> : <TShirtScene modelUrl={hoodieModel.url} color={hoodie.color} roughness={HOODIE_FABRICS[hoodie.fabric].roughness} view={tshirtView} />}
        </Suspense>
      </div>

      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[14%] select-none text-center font-display text-[22vw] leading-none font-black tracking-tighter text-foreground/[0.035] lg:top-[10%]">{t("AERO01")}</div>

      {/* header */}
      <header className="absolute inset-x-0 top-0 z-20 flex items-center gap-2 px-3 py-3 sm:gap-3 sm:px-4 lg:px-6">
        <div className="flex min-w-0 items-baseline gap-3">
          <h1 className="whitespace-nowrap font-display text-2xl font-black tracking-tight lg:text-3xl">AERO <span className="text-volt">{"//"}</span> 01</h1>
          <a href="https://upgradrrr.com" target="_blank" rel="noreferrer" className="hidden rounded-full border border-border px-2.5 py-1 font-mono text-[10px] tracking-widest text-muted-foreground transition-colors hover:border-violet hover:text-foreground sm:inline-block">{t("BUILT BY UPGRADRRR")}</a>
        </div>
        <nav className="ml-auto hidden items-center gap-4 text-xs font-medium text-muted-foreground xl:flex" aria-label={t("Site")}>
          {[
            ["Technology", "#technology"],
            ["How it works", "#how"],
            ["Colorways", "#colorways"],
            ["FAQ", "#faq"],
        ].map(([label, href]) => (<a key={href} href={href} className="transition-colors hover:text-foreground">
              {t(label ?? "")}
            </a>))}
        </nav>
        <Button variant="outline" size="sm" onClick={toggleLanguage} aria-label={language === "en" ? "Passer en français" : "Switch to English"} title={language === "en" ? "Français" : "English"} className="ml-auto h-9 shrink-0 gap-1.5 rounded-full px-2.5 xl:ml-0">
          <span aria-hidden="true" className="text-base leading-none">{language === "en" ? "🇫🇷" : "🇬🇧"}</span>
          <span className="font-mono text-[10px]">{language === "en" ? "FR" : "EN"}</span>
        </Button>
        <button onClick={toggleTheme} aria-label={dark ? t("Switch to light mode") : t("Switch to dark mode")} title={dark ? t("Light mode") : t("Dark mode")} className="inline-grid size-9 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:text-foreground">
          {dark ? <Sun className="size-4"/> : <Moon className="size-4"/>}
        </button>
        <button onClick={() => setGuideStep(0)} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-2 text-xs text-muted-foreground transition-colors hover:text-foreground">
          <HelpCircle className="size-3.5"/>{t("Guide")}</button>
        <button onClick={share} aria-label={t("Save Build / Share")} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground transition-transform hover:scale-[1.03]">
          <Share2 className="size-3.5"/><span className="hidden sm:inline">{t("Save Build / Share")}</span>
        </button>
      </header>

      <div role="tablist" aria-label={t("Product")} className="absolute top-16 left-4 z-20 flex gap-1 rounded-full hud-panel p-1 lg:top-20 lg:left-6">
        <Button role="tab" aria-selected={product === "sneaker"} variant={product === "sneaker" ? "secondary" : "ghost"} size="sm" onClick={() => setProduct("sneaker")} className="rounded-full"><Footprints className="size-4" />{t("Sneakers")}</Button>
        <Button role="tab" aria-selected={product === "tshirt"} variant={product === "tshirt" ? "secondary" : "ghost"} size="sm" onClick={() => setProduct("tshirt")} className="rounded-full"><Shirt className="size-4" />T-shirt</Button>
        <Button role="tab" aria-selected={product === "hoodie"} variant={product === "hoodie" ? "secondary" : "ghost"} size="sm" onClick={() => setProduct("hoodie")} className="rounded-full"><HoodieIcon className="size-4" />{t("Hoodie")}</Button>
      </div>

      {/* left HUD */}
      {product === "sneaker" && <aside className="pointer-events-none absolute top-36 left-4 z-10 hidden font-mono text-[10px] leading-5 tracking-widest text-muted-foreground lg:left-6 lg:block">
        <div className="text-volt">{t("\u25CF SYS.3D // AERO-01")}</div>
        <div>{t("LVL 02 // WEBSITES")}</div>
        <div>{t("FPS")}<span id="aero-fps" className="text-foreground">--</span>{t("\u00B7 PBR \u00B7 GLTF 2.0")}</div>
        <div className="mt-6 max-w-[16rem] font-display text-6xl leading-[0.85] font-black tracking-tight text-foreground">{t("ENGINEERED")}<br />
          <span className="bg-gradient-volt bg-clip-text text-transparent">{t("TO FLOAT.")}</span>
        </div>
        <div className="mt-5 grid w-56 grid-cols-2 gap-x-4 gap-y-1 tracking-wider">
          <span>{t("STACK")}</span>
          <span className="text-foreground">{specs[0]?.value}</span>
          <span>{t("DROP")}</span>
          <span className="text-foreground">{specs[2]?.value}</span>
          <span>{t("RETURN")}</span>
          <span className="text-foreground">{specs[3]?.value}</span>
          <span>{t("WEIGHT")}</span>
          <span className="text-foreground">{weight}{t("g")}</span>
        </div>
      </aside>}

      <a href="#technology" className="absolute bottom-24 left-1/2 z-10 hidden -translate-x-1/2 animate-bounce font-mono text-[10px] tracking-widest text-muted-foreground hover:text-foreground lg:left-[calc((100%-25rem)/2)] lg:bottom-20">{t("SCROLL \u2193")}</a>

      {/* hotspot detail */}
      {product === "sneaker" && activeHotspot && (<div className="absolute bottom-24 left-4 z-20 w-72 rounded-2xl hud-panel p-4 lg:left-6 max-lg:hidden">
          <div className="flex items-start justify-between gap-2">
            <div className="font-mono text-[10px] tracking-widest text-volt">{t("TECH //")}{activeHotspot.id.toUpperCase()}</div>
            <button aria-label={t("Close detail")} onClick={() => setHotspot(null)} className="text-muted-foreground hover:text-foreground">
              <X className="size-4"/>
            </button>
          </div>
          <div className="mt-1 font-display text-2xl font-black">{t(activeHotspot.label)}</div>
          <p className="mt-1 text-sm leading-relaxed text-foreground">{t(activeHotspot.plain)}</p>
          <p className="mt-2 border-t border-border pt-2 font-mono text-[10px] leading-relaxed text-muted-foreground">{t("TECH:")}{t(activeHotspot.detail)}</p>
        </div>)}

      {/* camera + explode controls */}
      {product === "sneaker" ? <div className="absolute inset-x-0 top-28 z-10 flex justify-center px-4 lg:top-auto lg:right-[25rem] lg:bottom-6 lg:left-6 lg:justify-start">
        <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl hud-panel p-1.5">
          {VIEW_LABELS.map((v) => (<button key={v.id} onClick={() => setCam(v.id)} title={`${language === "fr" ? "Raccourci" : "Shortcut"}: ${v.key}`} className={cn("rounded-xl px-3 py-1.5 font-mono text-[10px] tracking-wider uppercase transition-colors", view === v.id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}>
              {t(v.label)}
            </button>))}
          <div className="flex items-center gap-2 border-l border-border pl-3">
            <button onClick={() => setExplode((e) => (e > 0.5 ? 0 : 1))} title={language === "fr" ? "Raccourci : E" : "Shortcut: E"} className={cn("inline-flex items-center gap-1.5 font-mono text-[10px] tracking-wider uppercase", explode > 0.5 ? "text-volt" : "text-muted-foreground hover:text-foreground")}>
              <Boxes className="size-3.5"/>{t("Exploded")}</button>
            <Slider aria-label={t("Exploded view")} className="w-20" min={0} max={1} step={0.01} value={[explode]} onValueChange={(v) => setExplode(v[0] ?? 0)}/>
          </div>
          <button onClick={() => setCallouts((c) => !c)} title={language === "fr" ? "Raccourci : T" : "Shortcut: T"} className={cn("inline-flex items-center gap-1.5 border-l border-border pr-2 pl-3 font-mono text-[10px] tracking-wider uppercase", callouts ? "text-volt" : "text-muted-foreground hover:text-foreground")}>
            <Crosshair className="size-3.5"/>{t("Tech callouts")}</button>
        </div>
      </div> : <div className="absolute inset-x-0 top-28 z-10 flex justify-center px-4 lg:top-auto lg:right-[25rem] lg:bottom-6 lg:left-6 lg:justify-center"><div className="flex gap-1 rounded-2xl hud-panel p-1.5">{(["front", "back", "side"] as const).map((cameraView) => <Button key={cameraView} variant={tshirtView === cameraView ? "secondary" : "ghost"} size="sm" onClick={() => setTShirtView(cameraView)}>{t(cameraView === "front" ? "Front" : cameraView === "back" ? "Back view" : "Side")}</Button>)}</div></div>}

      {/* configurator dock */}
      {product === "sneaker" ? <section aria-label={t("Configurator")} className="absolute inset-x-2 bottom-2 z-20 flex max-h-[44dvh] flex-col overflow-hidden rounded-3xl hud-panel lg:inset-x-auto lg:top-20 lg:right-6 lg:bottom-6 lg:max-h-none lg:w-[23.5rem]">
        <div className="grid grid-cols-2 gap-1 border-b border-border p-2">
          {([
            { id: "design", label: "Design", icon: Palette },
            { id: "tech", label: "Tech Specs", icon: Cpu },
        ] as const).map((item) => (<button key={item.id} onClick={() => setTab(item.id)} className={cn("inline-flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold transition-colors", tab === item.id ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground")}>
              <item.icon className="size-3.5"/> {t(item.label)}
            </button>))}
        </div>

        {tab === "design" ? (<div className="flex-1 space-y-5 overflow-y-auto p-4">
            <div>
              <Label left={t("QUICK PRESETS")} right={activePreset ? t("Active") : t("Custom")}/>
              <div className="grid grid-cols-3 gap-2">
                {PRESETS.map((p) => (<button key={p.id} onClick={() => applyPreset(p.id)} className={cn("rounded-xl border px-2 py-2 text-[11px] font-medium transition-colors", activePreset === p.id ? "border-volt text-volt" : "border-border text-muted-foreground hover:text-foreground")}>
                    {p.name}
                  </button>))}
              </div>
            </div>
            <div>
              <Label left={t("BASE COLORWAY")} right={t(BASES[build.base].label)}/>
              <div className="grid grid-cols-3 gap-2">
                {Object.values(BASES).map((b) => (<button key={b.id} onClick={() => setBuild((x) => ({ ...x, base: b.id }))} className={cn("flex items-center gap-2 rounded-xl border p-2 text-xs font-medium transition-colors", build.base === b.id ? "border-violet bg-primary/15" : "border-border hover:border-muted-foreground")}>
                    <span className="size-4 shrink-0 rounded-full border border-border" style={{ backgroundColor: BASE_SWATCH[b.id] }}/>
                    {t(b.label)}
                  </button>))}
              </div>
            </div>

            <div className="flex gap-1 rounded-full bg-secondary/60 p-1">
              {PARTS.map((p) => (<button key={p.id} onClick={() => setPart(p.id)} className={cn("flex-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors", part === p.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                  {t(p.label)}
                </button>))}
            </div>

            <div>
              <Label left={t("TINT")} right={t(colorName(cfg.color))}/>
              <div className="grid grid-cols-5 gap-2">
                {SWATCHES.map((s) => (<button key={s.hex} aria-label={t(s.name)} title={t(s.name)} onClick={() => update({ color: s.hex })} className={cn("relative aspect-square rounded-xl border border-border transition-transform hover:scale-105", cfg.color === s.hex && "ring-2 ring-volt ring-offset-2 ring-offset-background", s.name === "Original" && "bg-linear-to-br from-secondary to-muted-foreground")} style={s.name === "Original" ? undefined : { backgroundColor: s.hex }}>
                    {s.name === "Original" && <span className="font-mono text-[8px] text-foreground">{t("ORIG")}</span>}
                  </button>))}
              </div>
            </div>

            <div>
              <Label left={t("MATERIAL & FINISH")} right={t(FINISHES[cfg.finish].label)}/>
              <div className="grid grid-cols-2 gap-2">
                {partDef?.finishes.map((fid) => {
                const f = FINISHES[fid];
                const active = cfg.finish === fid;
                return (<button key={fid} onClick={() => update({ finish: fid })} className={cn("rounded-xl border p-2.5 text-left transition-colors", active ? "border-violet bg-primary/15" : "border-border hover:border-muted-foreground")}>
                      <div className="flex items-center justify-between text-xs font-semibold">
                        {t(f.label)}
                        {active && <Check className="size-3.5 text-volt"/>}
                      </div>
                      <div className="mt-1 font-mono text-[9px] text-muted-foreground">{t("R")}{f.roughness.toFixed(2)}{t("\u00B7 M")}{f.metalness.toFixed(2)}
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{t(f.plain)}</p>
                      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-secondary">
                        <div className="h-full bg-gradient-volt" style={{ width: `${(1 - f.roughness) * 100}%` }}/>
                      </div>
                      <div className="mt-1 font-mono text-[9px] text-muted-foreground">{f.surcharge ? `+${formatPrice(f.surcharge, language)}` : t("Included")}</div>
                    </button>);
            })}
              </div>
            </div>
          </div>) : (<div className="flex-1 space-y-4 overflow-y-auto p-4">
            <div className="grid grid-cols-3 gap-2 font-mono">
              <Stat label={t("WEIGHT")} value={`${weight}g`}/>
              <Stat label={t("CUSHION")} value={`${cushion}/10`}/>
              <Stat label={t("BASE")} value={formatPrice(BASE_PRICE, language)}/>
            </div>
            <div className="flex gap-2 rounded-xl border border-violet/40 bg-primary/10 p-3 text-xs leading-relaxed">
              <Info className="mt-0.5 size-4 shrink-0 text-volt"/>
              <span>
                <strong>{t("In plain words:")}</strong> {language === "fr" ? "cette chaussure est " : "this shoe is "} {cushion >= 8 ? t("very soft and bouncy") : cushion >= 6 ? t("comfortably cushioned") : t("firm and fast")},{" "}
                {weight < 260 ? t("light on your feet") : t("solid and sturdy")} {language === "fr" ? "— idéale pour " : "— great for "}{cushion >= 8 ? t("long walks and easy runs") : cushion >= 6 ? t("everyday wear") : t("quick, short sessions and style")}.
              </span>
            </div>
            <Meter label={t("Cushioning")} hint={t("How soft each step feels")} value={cushion / 10}/>
            <Meter label={t("Responsiveness")} hint={t("How much bounce you get back")} value={Math.min(1, (cushion + 1) / 11)}/>
            <Meter label={t("Lightness")} hint={t("Higher = less weight on your feet")} value={Math.max(0, Math.min(1, (340 - weight) / 120))}/>
            <dl className="divide-y divide-border rounded-2xl border border-border text-xs">
              {specs.map((s) => (<div key={t(s.label)} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-2 px-3 py-2">
                  <dt className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">{t(s.label)}</dt>
                  <dd className="text-foreground">
                    {t(s.value)}
                    <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{t(s.plain)}</p>
                  </dd>
                </div>))}
            </dl>
            <div>
              <Label left={t("TECH CALLOUTS")} right={t("Tap to inspect")}/>
              <div className="grid grid-cols-2 gap-2">
                {HOTSPOTS.map((h) => (<button key={h.id} onClick={() => {
                    setCallouts(true);
                    setHotspot(h.id);
                }} className={cn("rounded-xl border p-2 text-left text-xs", hotspot === h.id ? "border-volt text-volt" : "border-border hover:border-muted-foreground")}>
                    {t(h.label)}
                  </button>))}
              </div>
              {activeHotspot && <p className="mt-2 text-xs leading-relaxed text-muted-foreground lg:hidden">{t(activeHotspot.plain)}</p>}
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-secondary/60 p-3 font-mono text-[10px] text-muted-foreground max-lg:hidden">
              <Keyboard className="size-3.5 shrink-0"/> {language === "fr" ? "1–4 vues · E éclater · T détails · glisser pour tourner" : "1–4 camera · E explode · T callouts · drag to spin"}
            </div>
          </div>)}

        <div className="flex items-center gap-3 border-t border-border p-3">
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs text-muted-foreground" data-testid="colorway">{name}</div>
            <div className="flex items-baseline gap-2">
              <span className="whitespace-nowrap font-display text-2xl font-black sm:text-3xl" data-testid="price">{formatPrice(price, language)}</span>
              <span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">{weight} g</span>
            </div>
          </div>
          <button onClick={() => setLocked(true)} className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-gradient-volt px-3 py-3 text-xs font-semibold text-accent-foreground transition-transform hover:scale-[1.03] sm:text-sm">
            <Lock className="size-4"/>{t("Lock Configuration")}</button>
        </div>
        <div className="border-t border-border px-3 py-1.5 text-center font-mono text-[9px] text-muted-foreground">{t("3D model \u201CMaterials Variants Shoe\u201D \u00A9 Shopify \u00B7")}{" "}
          <a className="underline hover:text-foreground" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">{t("CC BY 4.0")}</a>
        </div>
      </section> : product === "tshirt" ? <TShirtControls garment={TSHIRT_GARMENT} build={tshirt} onChange={setTShirt} /> : <TShirtControls garment={HOODIE_GARMENT} build={hoodie} onChange={setHoodie} />}

      {guideStep !== null && <Guide step={guideStep} onStep={setGuideStep} onClose={closeGuide}/>}

      <Dialog open={locked} onOpenChange={setLocked}>
        <DialogContent className="border-border bg-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-3xl font-black tracking-tight">{t("Build locked.")}</DialogTitle>
            <DialogDescription>{name} — {t("ready for a custom drop.")}</DialogDescription>
          </DialogHeader>
          <ul className="divide-y divide-border rounded-xl border border-border text-sm">
            <li className="flex items-center gap-3 px-3 py-2">
              <span className="size-4 shrink-0 rounded-full border border-border" style={{ backgroundColor: BASE_SWATCH[build.base] }}/>
              <span className="flex-1">{t("Base colorway")}</span>
              <span className="text-muted-foreground">{t(BASES[build.base].label)}</span>
            </li>
            {PARTS.map((p) => (<li key={p.id} className="flex items-center gap-3 px-3 py-2">
                <span className="size-4 shrink-0 rounded-full border border-border" style={{ backgroundColor: build[p.id].color }}/>
                <span className="flex-1">{t(p.label)}</span>
                <span className="text-muted-foreground">
                  {t(colorName(build[p.id].color))} · {t(FINISHES[build[p.id].finish].label)}
                </span>
              </li>))}
          </ul>
          <div className="grid grid-cols-3 gap-2 font-mono">
            <Stat label={t("WEIGHT")} value={`${weight}g`}/>
            <Stat label={t("STACK")} value={specs[0]?.value ?? ""}/>
            <Stat label={t("PRICE")} value={formatPrice(price, language)}/>
          </div>
          <div className="flex gap-2">
            <button onClick={copySummary} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-border px-3 py-2.5 text-sm hover:bg-secondary">
              <Copy className="size-4"/>{t("Copy summary")}</button>
            <button onClick={() => {
            setLocked(false);
            toast.success(t("Custom drop requested"), { description: t("UPGRADRRR will be in touch about your AERO // 01.") });
        }} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-3 py-2.5 text-sm font-semibold text-accent-foreground">
              <Sparkles className="size-4"/>{t("Request Custom Drop")}</button>
          </div>
          <p className="text-center font-mono text-[10px] tracking-widest text-muted-foreground">{t("CRAFTED BY UPGRADRRR \u00B7 MOD-02 // WEBSITES")}</p>
        </DialogContent>
      </Dialog>
    </section>);
}
function Label({ left, right }: {
    left: string;
    right: string;
}) {
    const { t } = useLanguage();
    return (<div className="mb-2 flex items-center justify-between font-mono text-[10px] tracking-widest text-muted-foreground">
      <span>{t(left)}</span>
      <span className="text-foreground">{t(right)}</span>
    </div>);
}
function Meter({ label, hint, value }: {
    label: string;
    hint: string;
    value: number;
}) {
    const { t } = useLanguage();
    return (<div>
      <div className="mb-1 flex justify-between font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
        <span>{t(label)}</span>
        <span className="text-foreground">{Math.round(value * 100)}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
        <div className="h-full rounded-full bg-gradient-volt transition-[width] duration-500" style={{ width: `${value * 100}%` }}/>
      </div>
      <div className="mt-1 text-[11px] text-muted-foreground">{t(hint)}</div>
    </div>);
}
function Stat({ label, value }: {
    label: string;
    value: string;
}) {
    const { t } = useLanguage();
    return (<div className="rounded-xl bg-secondary/60 px-2.5 py-2">
      <div className="text-[9px] tracking-widest text-muted-foreground">{t(label)}</div>
      <div className="text-sm font-semibold text-foreground">{value}</div>
    </div>);
}
function activeColorwayName(build: Build, t: (text: string) => string): string {
    const preset = PRESETS.find((p) => sameBuild(p.build, build));
    return preset?.name ?? `${t(BASES[build.base].label)} · ${t(colorName(build.upper.color))} / ${t(colorName(build.sole.color))}`;
}
