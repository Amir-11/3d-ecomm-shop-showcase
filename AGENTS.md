<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## AERO // 01 configurator
- Configurator rules (prices, weights, cushion, presets, share codes) live in src/lib/sneaker-config.ts with no React/three imports; tested in src/test/sneaker-config.test.ts.
- The 3D sneaker is a real GLB (CC BY 4.0 Shopify shoe, src/assets/models, credited in the UI and CREDITS.md); split its original connected surfaces with src/lib/sneaker-geometry.ts, not a horizontal clipping plane, so tints and explode follow the curved upper/sole seam without color leaks. The measured bounds apply to this centered model at 1.5× scale. Scene in src/components/aero/SneakerScene.tsx, lazy-loaded on an `ssr: false` route; lighting uses local Lightformers, never remote HDR presets.
- The build state is shared via the URL hash `#b=<code>`.
- Website language uses LanguageProvider with a shared translation dictionary in aero-language.ts; language switches preserve configurator state and persist only the preference. All price displays use formatPrice, while numeric pricing rules stay currency-independent.
- Light/dark theme: light is the default (`:root` tokens in src/styles.css); the `.dark` class on <html> switches to dark, and the choice is saved in localStorage "aero-theme" and re-applied before paint by an inline script in the root shell. The 3D canvas is transparent so the page background shows through.
- T-shirt and hoodie share TShirtScene (modelUrl/color/roughness props) and TShirtControls (a GarmentDef prop); each garment's rules live in its own pure src/lib/<garment>-config.ts and its build rides in its own hash param (`t`, `h`) — add new garments the same way, not by forking the components.
