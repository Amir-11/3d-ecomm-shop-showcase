import { createFileRoute } from "@tanstack/react-router";
import { Configurator } from "@/components/aero/Configurator";
import { Sections } from "@/components/aero/Sections";
import { LanguageProvider } from "@/components/aero/LanguageProvider";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "AERO // 01 — Build Your Sneaker in 3D | UPGRADRRR" },
      { name: "description", content: "Orbit, explode and customise the AERO // 01 sneaker in real-time 3D. Flagship showcase by UPGRADRRR." },
      { property: "og:title", content: "AERO // 01 — 3D Sneaker Configurator" },
      { property: "og:description", content: "Orbit, explode and customise the AERO // 01 sneaker in real-time 3D." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <LanguageProvider><main>
      <Configurator />
      <Sections />
    </main></LanguageProvider>
  );
}
