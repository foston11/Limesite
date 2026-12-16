# CHROME

An immersive scroll-driven study of liquid chrome, in five movements.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

## Architecture

- `src/lib/stage.ts`: one mutable state object. The master GSAP timeline writes to it, and WebGL and the atmosphere layer read from it every frame. Scrolling never triggers a React re-render.
- `src/lib/choreography.ts`: the master score. It is one timeline scrubbed 1:1 by ScrollTrigger. Time is measured in vh of scroll, so the 3D camera, shaders and typography all run on the same clock.
- `src/lib/layout.ts`: section lengths (vh). These drive both the scroll spacers and the timeline.
- `src/lib/scroll.ts`: Lenis runs on GSAP's ticker and drives ScrollTrigger.update. It is disabled under `prefers-reduced-motion`.
- `src/lib/reveal.ts`: reusable SplitText reveal and exit helpers with masked words.
- `src/gl/glsl/chunks.ts`: simplex noise, an analytic HDR studio environment and the chrome BRDF. Every surface shares them.
- `src/gl/chromeMaterial.ts`: parametric sphere↔torus surface with twist, ribs and domain-warped noise. Normals are rebuilt on the GPU.
- `src/gl/LiquidField.tsx`: raymarched smooth-min metaballs, rendered to a half-res target and composited.
- `src/gl/Experience.tsx`: lazy-loaded R3F canvas, camera rig, adaptive DPR and shader precompilation.
