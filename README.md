# LIMEVERSE

An immersive, scroll-driven 3D study of a single lime, in five scenes:
**The Lime → Discover (peel macro) → Inside the Lime (the cut) → Citrus World → Return**.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

## Assets

All fruit are real scanned models from Sketchfab (CC BY 4.0), see [CREDITS.md](CREDITS.md).
They live in `public/models/` re-packed with glTF-Transform: WebP textures, meshopt geometry,
original topology untouched. Everything is capped at 1K textures (about 1.6 MB in total) so the whole scene fits in GPU memory on integrated graphics.

## Architecture

- `src/lib/stage.ts`: one mutable state object. The master GSAP timeline writes to it; WebGL and the DOM atmosphere read it every frame. Scrolling never re-renders React.
- `src/lib/choreography.ts`: the master score. One timeline scrubbed by ScrollTrigger; time is measured in vh of scroll, so camera, light, models and type share one clock.
- `src/lib/layout.ts`: section lengths (vh), driving both scroll spacers and the timeline.
- `src/lib/scroll.ts`: Lenis on GSAP's ticker, driving ScrollTrigger. Disabled under `prefers-reduced-motion`.
- `src/gl/assets.ts`: loads the GLBs with progress, bakes node/quantization transforms, normalises each fruit (long axis on X) and finds each half's cut face so it can be choreographed.
- `src/gl/citrus.ts`: re-skins the scans with stock PBR materials (no custom shaders, which took seconds to compile on first sight) and the juice droplet material.
- `src/gl/HeroLime.tsx`, `Halves.tsx`, `CitrusWorld.tsx`, `Atmosphere.tsx`: the scenes, lighting rig, dust and light shafts.
- `src/gl/Experience.tsx`: lazy-loaded R3F canvas, camera rig, fixed pixel ratio, and a warm-up that uploads textures and draws every hidden object once before the preloader releases, so no scroll position stalls on first sight.
