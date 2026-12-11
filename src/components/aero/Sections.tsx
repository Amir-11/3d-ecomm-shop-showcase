import { ArrowRight, Footprints, Layers, Palette, Share2, Shield, Wind, Zap } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { BASES, PRESETS, colorName, encodeBuild, priceOf, weightOf, FINISHES } from "@/lib/sneaker-config";

const TECH = [
  { icon: Wind, title: "Breathable upper", plain: "Fabric that hugs your foot like a sock and lets air through, so feet stay cool.", stat: "42% recycled" },
  { icon: Zap, title: "Bouncy midsole", plain: "A springy foam layer that softens every landing and pushes you forward.", stat: "Up to 87% return" },
  { icon: Shield, title: "Locked-in heel", plain: "A firm cup at the back holds your heel in place — no slipping, fewer blisters.", stat: "TPU clip" },
  { icon: Footprints, title: "Grippy outsole", plain: "Rubber grips facing every direction keep you steady on wet or dusty ground.", stat: "3.5 mm lugs" },
];

const STEPS = [
  { icon: Palette, title: "Pick a look", body: "Start from a preset or a base colorway, then tint the upper and sole." },
  { icon: Layers, title: "Choose materials", body: "Knit, suede, carbon or metallic — each card explains how it feels and what it costs." },
  { icon: Share2, title: "Lock & share", body: "Lock your build to get a summary, or copy a link anyone can open." },
];

const FAQ = [
  { q: "What is “stack height”?", a: "It's how thick the shoe is under your foot. A taller stack means more cushioning and softer landings." },
  { q: "What does “drop” mean?", a: "The difference in height between heel and toes. 8 mm is a comfortable middle ground for most people." },
  { q: "Do materials change the price?", a: "Yes. Knit is included; suede, carbon, TPU and metallic finishes add a small surcharge shown on each card." },
  { q: "Can I share my design?", a: "Yes — click “Save Build / Share”. The link opens your exact colors and materials for anyone." },
  { q: "Who built this?", a: "AERO // 01 is a concept showcase designed and built by the agency UPGRADRRR." },
];

const BASE_SWATCH: Record<string, string> = { midnight: "#1E293B", beach: "#E7D8B9", street: "#B91C1C" };

function goTo(code: string) {
  window.location.hash = `b=${code}`;
  document.getElementById("configure")?.scrollIntoView({ behavior: "smooth" });
}

function Eyebrow({ children }: { children: string }) {
  return <div className="font-mono text-[11px] tracking-[0.25em] text-volt">{children}</div>;
}

export function Sections() {
  return (
    <div className="bg-background text-foreground">
      {/* marquee */}
      <div className="overflow-hidden border-y border-border py-3">
        <div className="flex w-max animate-[marquee_30s_linear_infinite] gap-10 font-display text-2xl font-black tracking-tight text-muted-foreground">
          {Array.from({ length: 2 }).flatMap((_, k) =>
            ["ENGINEERED TO FLOAT", "★", "DESIGN IN 3D", "★", "87% ENERGY RETURN", "★", "BUILT BY UPGRADRRR", "★"].map((t, i) => <span key={`${k}-${i}`}>{t}</span>),
          )}
        </div>
      </div>

      {/* technology */}
      <section id="technology" className="mx-auto max-w-6xl scroll-mt-8 px-6 py-24">
        <Eyebrow>01 // TECHNOLOGY</Eyebrow>
        <h2 className="mt-3 max-w-2xl font-display text-5xl leading-[0.9] font-black tracking-tight md:text-7xl">
          Serious tech. <span className="bg-gradient-volt bg-clip-text text-transparent">Simple words.</span>
        </h2>
        <p className="mt-4 max-w-xl text-muted-foreground">Every part of AERO // 01 has a job. Here's what each one does for you — no jargon.</p>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TECH.map((t) => (
            <article key={t.title} className="group rounded-3xl border border-border bg-card p-6 transition-colors hover:border-violet">
              <div className="grid size-11 place-items-center rounded-2xl bg-primary/15 text-volt">
                <t.icon className="size-5" />
              </div>
              <h3 className="mt-5 font-display text-2xl font-black">{t.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.plain}</p>
              <div className="mt-5 font-mono text-[11px] tracking-widest text-foreground">{t.stat.toUpperCase()}</div>
            </article>
          ))}
        </div>
      </section>

      {/* stats band */}
      <section className="border-y border-border bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-6 py-14 md:grid-cols-4">
          {[
            ["39 mm", "Heel cushioning"],
            ["8 mm", "Heel-to-toe drop"],
            ["From 230 g", "Weight per shoe"],
            ["5", "Material options"],
          ].map(([v, l]) => (
            <div key={l}>
              <div className="font-display text-5xl font-black tracking-tight">{v}</div>
              <div className="mt-1 text-sm text-muted-foreground">{l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* how it works */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-8 px-6 py-24">
        <Eyebrow>02 // HOW IT WORKS</Eyebrow>
        <h2 className="mt-3 font-display text-5xl leading-[0.9] font-black tracking-tight md:text-7xl">Design yours in 3 steps.</h2>
        <ol className="mt-12 grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative rounded-3xl border border-border p-6">
              <div className="font-display text-7xl font-black text-foreground/10">0{i + 1}</div>
              <s.icon className="mt-2 size-6 text-volt" />
              <h3 className="mt-3 font-display text-2xl font-black">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* colorways */}
      <section id="colorways" className="scroll-mt-8 border-t border-border py-24">
        <div className="mx-auto max-w-6xl px-6">
          <Eyebrow>03 // COLORWAYS</Eyebrow>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-5xl leading-[0.9] font-black tracking-tight md:text-7xl">Start from a drop.</h2>
            <p className="max-w-sm text-sm text-muted-foreground">Tap a colorway to load it into the 3D studio, then make it your own.</p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {PRESETS.map((p) => (
              <button key={p.id} onClick={() => goTo(encodeBuild(p.build))} className="group overflow-hidden rounded-3xl border border-border bg-card text-left transition-colors hover:border-volt">
                <div className="relative h-48 overflow-hidden">
                  <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${BASE_SWATCH[p.build.base]}, ${p.build.upper.color === "#FFFFFF" ? "#d4d4d8" : p.build.upper.color})` }} />
                  <div className="absolute -right-6 -bottom-10 h-28 w-56 rotate-[-8deg] rounded-[50%] opacity-90 blur-[1px]" style={{ backgroundColor: p.build.sole.color }} />
                  <div className="absolute top-4 left-4 font-mono text-[10px] tracking-widest text-foreground mix-blend-difference">AERO // 01</div>
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-2xl font-black">{p.name}</h3>
                    <span className="font-display text-xl font-black">${priceOf(p.build)}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {BASES[p.build.base].label} base · {colorName(p.build.upper.color)} {FINISHES[p.build.upper.finish].label.toLowerCase()} · {weightOf(p.build)} g
                  </p>
                  <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-volt">
                    Customise in 3D <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl scroll-mt-8 px-6 py-24">
        <Eyebrow>04 // FAQ</Eyebrow>
        <h2 className="mt-3 font-display text-5xl leading-[0.9] font-black tracking-tight md:text-7xl">Questions, answered.</h2>
        <Accordion type="single" collapsible className="mt-10">
          {FAQ.map((f) => (
            <AccordionItem key={f.q} value={f.q}>
              <AccordionTrigger className="text-left text-base">{f.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* CTA */}
      <section className="px-6 pb-24">
        <div className="mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-gradient-volt p-10 text-accent-foreground md:p-16">
          <h2 className="max-w-3xl font-display text-5xl leading-[0.9] font-black tracking-tight md:text-8xl">Your pair. Your rules.</h2>
          <p className="mt-4 max-w-md text-sm opacity-80">Jump back into the studio and design an AERO // 01 nobody else has.</p>
          <a href="#configure" className="mt-8 inline-flex items-center gap-2 rounded-full bg-background px-6 py-3 text-sm font-semibold text-foreground transition-transform hover:scale-[1.03]">
            Open the 3D studio <ArrowRight className="size-4" />
          </a>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-10 text-xs text-muted-foreground md:flex-row md:items-center md:justify-between">
          <div className="font-display text-2xl font-black text-foreground">
            AERO <span className="text-volt">//</span> 01
          </div>
          <div>Concept product · Designed & built by UPGRADRRR · MOD-02 // WEBSITES</div>
          <div>
            3D model © Shopify,{" "}
            <a className="underline hover:text-foreground" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
              CC BY 4.0
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
