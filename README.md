# KOVA — Round Object Concept

KOVA is an independent portfolio concept for a fictional, gloriously over-engineered round desk object. The site is a cinematic vanilla HTML/CSS/JavaScript build with original generated editorial imagery, GSAP scroll choreography and a Three.js product reveal.

## Run locally

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:4173/`.

Production check:

```bash
npm run build
```

## Structure

- `index.html` — semantic scene structure, comparison, disclosure and attribution.
- `styles.css` — exact KOVA palette, Inter Tight type system, desktop/mobile compositions and reduced-motion mode.
- `app.js` — real asset loader, Three.js model scene, GSAP ScrollTrigger choreography, menu and dialog.
- `assets/v2/` — nine original source PNGs plus optimized WebP production assets.
- `assets/models/` — local OBJ base and its MIT license.
- `scripts/qa.mjs` — responsive screenshot and runtime QA at five required viewports.
- `REBUILD-MAP.md` — ORYZO-to-KOVA correspondence map recorded before implementation.
- `qa/v2-cycle-1..3/` — three visual QA cycles.

## Third-party model attribution

The Three.js reveal uses `oryzo-1-168b-instruct-a0b.obj` from [ORYZO-1 by Lusion Ltd](https://github.com/lusionltd/ORYZO-1) as its technical geometry base. ORYZO-1 is MIT licensed; the original license is preserved at `assets/models/ORYZO-1-LICENSE.txt` and the upstream repository is retained under `third-party/ORYZO-1/`.

KOVA, its copy, styling and generated photographic assets are an independent fictional portfolio study. The displayed studio email and social destinations are explicitly marked as demo placeholders.
