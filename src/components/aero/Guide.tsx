import { useLanguage } from "./LanguageProvider";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
export const GUIDE_STEPS = [
    { title: "Welcome to AERO // 01", body: "This is a real 3D sneaker you can design yourself. No experience needed — just tap and play." },
    { title: "Move the shoe", body: "Drag on the shoe to spin it around. Use the camera buttons to jump to the side, sole or top." },
    { title: "Pick your look", body: "In the Design tab, choose a base colorway, then tint the Upper (the fabric part) and the Sole Unit (the bottom) separately." },
    { title: "Choose a material", body: "Each material changes how the shoe looks, feels and weighs — and the price. Every card explains it in plain words." },
    { title: "See inside", body: "Hit “Exploded” to pull the shoe apart. The green dots are tech callouts: tap one to learn what that part does for you." },
    { title: "Understand the tech", body: "The Tech Specs tab turns numbers like “stack” and “drop” into simple explanations. When you're happy, lock your build or share the link." },
] as const;
export function Guide({ step, onStep, onClose }: {
    step: number;
    onStep: (n: number) => void;
    onClose: () => void;
}) {
    const { t } = useLanguage();
    const s = GUIDE_STEPS[step] ?? GUIDE_STEPS[0];
    const last = step >= GUIDE_STEPS.length - 1;
    return (<div role="dialog" aria-label={t("Guide")} className="absolute top-20 left-1/2 z-30 w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 rounded-2xl hud-panel p-4 lg:left-6 lg:translate-x-0">
      <div className="flex items-center justify-between font-mono text-[10px] tracking-widest text-volt">
        <span>{t("GUIDE \u00B7")}{step + 1}/{GUIDE_STEPS.length}
        </span>
        <button aria-label={t("Close guide")} onClick={onClose} className="text-muted-foreground hover:text-foreground">
          <X className="size-4"/>
        </button>
      </div>
      <div className="mt-1 font-display text-2xl font-black">{t(s.title)}</div>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t(s.body)}</p>
      <div className="mt-3 flex items-center gap-1">
        {GUIDE_STEPS.map((_, i) => (<span key={i} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-volt" : "bg-secondary"}`}/>))}
      </div>
      <div className="mt-3 flex justify-between">
        <button disabled={step === 0} onClick={() => onStep(step - 1)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground disabled:opacity-30">
          <ArrowLeft className="size-3.5"/>{t("Back")}</button>
        <button onClick={() => (last ? onClose() : onStep(step + 1))} className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground">
          {last ? t("Start designing") : t("Next")} {!last && <ArrowRight className="size-3.5"/>}
        </button>
      </div>
    </div>);
}
