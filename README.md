# TERRAVIA — Photorealistic Interactive Architectural Visualization

An independent, conceptual hospitality visualization study combines a scroll-directed scene sequence with free exploration. The environmental controls explain design choices using explicitly conceptual values.

[Existing cinematic walkthrough](deliverables/recordings/terravia-cinematic-demo.webm) · [Aerial introduction](deliverables/screenshots/scene-01-aerial-intro.png) · [Technical walkthrough](showcase/CASE-STUDY.md)

[![Existing runtime view of the aerial introduction](deliverables/screenshots/scene-01-aerial-intro.png)](deliverables/recordings/terravia-cinematic-demo.webm)

![TERRAVIA architecture](showcase/architecture.svg)


**Developer:** Prince Kumar  
**Public architectural inspiration (reference only):** Sula Vineyards, Nashik, Maharashtra, India  
**Status:** Independent Architectural & Environmental Visualization Study (Not an official commercial website)

---

## Overview

**TERRAVIA** is an interactive 3D architectural and environmental visualization web experience inspired by the landscape, topography, climate, and built vernacular of Sula Vineyards in the Sahyadri foothills of Nashik. Built with **React**, **TypeScript**, **Three.js / React Three Fiber**, **Drei**, **GSAP ScrollTrigger**, **Lenis**, and a **Python-authored Blender-compatible `.glb` & PBR texture pipeline**, TERRAVIA combines deterministic 11-scene cinematic storytelling with free exploration modes and a simulated sustainable architecture workspace.

---

## Preview

![Aerial introduction from the TERRAVIA runtime](deliverables/screenshots/scene-01-aerial-intro.png)

| Scene | Capture |
| --- | --- |
| Courtyard and vineyard terraces | [Courtyard](deliverables/screenshots/scene-03-courtyard-arrival.png) · [Terraces](deliverables/screenshots/scene-04-vineyard-terraces.png) |
| Architecture | [Facade](deliverables/screenshots/scene-05-building-facade.png) · [Concept interior](deliverables/screenshots/scene-06-conceptual-interior.png) |
| Lighting and environment | [Sunset terrace](deliverables/screenshots/scene-07-sunset-terrace-amphitheater.png) · [Solar overlays](deliverables/screenshots/scene-08-sustainable-solar-overlays.png) · [Golden hour](deliverables/screenshots/scene-09-golden-hour.png) · [Night](deliverables/screenshots/scene-10-night-lighting.png) · [Finale](deliverables/screenshots/scene-11-panoramic-finale.png) |
| Operator views | [Engineering workspace](deliverables/screenshots/engineering-workspace.png) · [Mobile viewport](deliverables/screenshots/mobile-viewport.png) |

[Download the cinematic walkthrough (WebM)](deliverables/recordings/terravia-cinematic-demo.webm).

This is an independent academic visualization inspired by publicly described Nashik vineyard landscapes. It is not commissioned, endorsed, operated or affiliated with Sula Vineyards. The modeled buildings and sustainability figures are conceptual, not official surveys, company records or measured operating data. The visual assets and silent runtime recording represent the original simulated scene.

## Key Features

- **11-Scene Scroll-Controlled Architectural Journey (Scenes 01–11):** Smooth, reversible Lenis + GSAP ScrollTrigger camera choreography from high aerial Sahyadri introduction (`01`) through courtyard arrival (`03`), vineyard terraces (`04`), elevation study (`05`), conceptual Tasting Pavilion interior walkthrough (`06`), sunset terrace & amphitheater (`07`), solar & rainwater visualization (`08`), golden-hour transformation (`09`), nocturnal illumination (`10`), and panoramic finale (`11`).
- **6 Interactive Exploration Modes:** Cinematic Scroll, Drone Flight (`WASD` + `Q/E` + pointer look), Grounded Pedestrian Walk (`1.68 m` eye height with wall/water collision boundaries), Architectural Landmark Inspection (`7` selectable landmarks), Day / Night Solar Control (`05:30–22:30` + seasons), and 3D Environmental Visualization Overlays (solar heatmap, Nashik sun-path arc, rainwater runoff streams, drip irrigation blocks).
- **Real-World Scale 3D Environment & GLB Library:** 1 unit = 1 meter terrain sculpted from shared deterministic math (`src/world/terrainMath.ts`), Gangapur-inspired western reservoir reflections, articulated `.glb` vehicles (`estate_sedan.glb`, `vineyard_shuttle.glb`) with curvature steering and true wheel rotation, instanced wind-swayed grapevine canopies and meadow grass, and conceptual interior spaces.
- **Simulated Sustainable Engineering Workspace:** Interactive Nashik latitude (`19.9975° N`) solar PV generation, winery/hospitality electricity demand, interior daylight illuminance (`lux`), monsoon rainwater harvesting, and vineyard drip irrigation model—explicitly labeled as **simulated/conceptual** with documented formulas and units.
- **Adaptive Graphics & Accessibility:** `Low`, `Medium`, `High`, and `Ultra` presets targeting smooth operation on an RTX 3050 6 GB laptop GPU, reduced-motion accessibility, fullscreen toggle, keyboard reset (`R`), and mobile-responsive touch controls.

---

## Installation & Execution

```bash
# 1. Install Node dependencies
npm ci

# 2. (Optional) Regenerate PBR textures and Blender-compatible GLB assets
python scripts/generate_assets.py
python scripts/validate_assets.py

# 3. Start development server
npm run dev

# 4. Type-check and build optimized production bundle
npm run build

# 5. Preview production build locally
npm run preview

# 6. Run unit tests (Vitest) and end-to-end QA (Playwright)
npm test
npm run test:e2e
```

---

## Project Documentation

- [`docs/ARCHITECTURAL_REFERENCE.md`](docs/ARCHITECTURAL_REFERENCE.md) — Verified site context vs. conceptual reconstruction matrix
- [`docs/ENGINEERING_CALCULATIONS.md`](docs/ENGINEERING_CALCULATIONS.md) — Formulas, units, and assumptions for simulated sustainability models
- [`docs/TECHNICAL_ARCHITECTURE.md`](docs/TECHNICAL_ARCHITECTURE.md) — System & rendering architecture diagrams
- [`docs/ASSETS_AND_LICENSING.md`](docs/ASSETS_AND_LICENSING.md) — 3D `.glb` inventory, PBR texture sets, and attribution
- [`docs/KNOWN_LIMITATIONS.md`](docs/KNOWN_LIMITATIONS.md) — Explicit scope boundaries and technical trade-offs
- [`docs/FINAL_VALIDATION_REPORT.md`](docs/FINAL_VALIDATION_REPORT.md) — Post-build automated test & visual QA verification

## Restore and rights

Clone this repository or use GitHub **Code > Download ZIP**, extract it into a fresh directory, and follow the installation steps above using a compatible Node/Python environment. The original app source, lockfile, deterministic asset scripts, all eight native GLB assets, 32 texture maps and existing runtime evidence are retained. The Dec 16 validation results are historical observed results; the public-edition audit reran asset validation only, not the full browser suite. See [last recorded validation](docs/FINAL_VALIDATION_REPORT.md).

Original software: [MIT](LICENSE). [Rights, affiliation and dependency notices](NOTICE.md).



## Corporate technical portfolio

New professional portfolio report and editable animated presentation. Original implementation and earlier evidence remain unchanged.

- [PDF report (7 pages)](Documentation/Corporate_Portfolio/TERRAVIA_Corporate_Engineering_Report.pdf)
- [PowerPoint (8 slides, native Fade)](Documentation/Corporate_Portfolio/TERRAVIA_Corporate_Engineering_Presentation.pptx)
- [Portfolio evidence index and checksums](Documentation/Corporate_Portfolio/README.md)


## Reproduction reference index

Vite/Playwright/Vitest config; avoid photorealism/production guarantees.

- Project-specific technical documentation: [Documentation/Industrial_SOP/TERRAVIA_README_SOP.md](https://github.com/iamprince3/TERRAVIA/blob/d1e2b8380c087ef1a8660779dfc3d3dbd703d746/Documentation/Industrial_SOP/TERRAVIA_README_SOP.md)
- Dependency/installation manifest: [package-lock.json](https://github.com/iamprince3/TERRAVIA/blob/d1e2b8380c087ef1a8660779dfc3d3dbd703d746/package-lock.json)
- Dependency/installation manifest: [package.json](https://github.com/iamprince3/TERRAVIA/blob/d1e2b8380c087ef1a8660779dfc3d3dbd703d746/package.json)


## Selected original runtime screenshots

These previously published frames are actual captures of the original interactive architectural web experience, not photographs of the site. They illustrate software visualization and conceptual environmental systems rather than measured building performance. Existing full-resolution screenshot links and walkthrough remain available above.

| Runtime scene | Runtime scene |
|---|---|
| **Courtyard arrival** | **Vineyard terraces** |
| ![Original browser runtime: Courtyard arrival](deliverables/screenshots/scene-03-courtyard-arrival.png) | ![Original browser runtime: Vineyard terraces](deliverables/screenshots/scene-04-vineyard-terraces.png) |
| **Concept interior** | **Sustainable solar overlays** |
| ![Original browser runtime: Concept interior](deliverables/screenshots/scene-06-conceptual-interior.png) | ![Original browser runtime: Sustainable solar overlays](deliverables/screenshots/scene-08-sustainable-solar-overlays.png) |
| **Night lighting** | **Engineering workspace** |
| ![Original browser runtime: Night lighting](deliverables/screenshots/scene-10-night-lighting.png) | ![Original browser runtime: Engineering workspace](deliverables/screenshots/engineering-workspace.png) |

