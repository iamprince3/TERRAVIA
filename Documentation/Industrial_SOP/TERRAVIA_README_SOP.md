# TERRAVIA — Architectural and Environmental Visualization

**Prince Kumar | Sandip University | v1.0 | 27 December 2026**

Source: https://github.com/iamprince3/TERRAVIA — commit `a30be5519fc03565bfecdff7d3cc56932dc9c286`

## 1. Project metadata
Target: React, TypeScript, Three.js/R3F, GSAP, Lenis, Node and optional Python asset tools

## 2. Executive summary
Convey conceptual vineyard architecture using a reversible cinematic journey and a transparent sustainability workspace.

Eleven scenes, six exploration modes, scaled environment and Blender-compatible GLB/PBR pipeline, with conceptual solar, demand, daylight, rainwater and irrigation calculations.

> **Recorded evidence:** Archived Dec 16: build PASS, 11/11 unit tests, 1 E2E Playwright, 8/8 GLB and 32 texture maps checked; no page/console errors in E2E. Public-edition asset validation reran; full browser checks not rerun. Captures showed 12–25 desktop FPS and 31 mobile viewport FPS on RTX3050 host.

> **Scope:** Independent visualization inspired by a publicly described vineyard setting; no Sula endorsement, official survey, real facility measurements, building engineering approval or physical system control.

## 3. Software & PC environment
| Dependency | Requirement |
| --- | --- |
| Runtime | Node/npm with preserved lockfile |
| UI | React/TypeScript, Vite, Three.js/R3F, GSAP, Lenis |
| Assets | Eight included GLB; 32 PBR maps |
| Optional QA | Python asset scripts, Playwright/Edge |
| Preview | 127.0.0.1:4173 archived production preview |

## 4. System architecture and BOM

```mermaid
flowchart LR
  N0["Terrain / GLB assets"] --> N1
  N1["Cinematic camera & modes"] --> N2
  N2["Conceptual sustainability engine"] --> N3
  N3["Charts and overlays"]
```

| Component | Specification | Qty |
| --- | --- | --- |
| Local PC | WebGL-capable browser | 1 |
| GLB models | Bundled native assets | 8 |
| PBR maps | Bundled textures | 32 |
| Physical installation | Not provided | 0 |

Local Vite frontend with bundled assets; no fieldbus, physical PLC or utility control.

## 5. I/O and tags
| Address | Tag | Type | Meaning |
| --- | --- | --- | --- |
| Geometry | world scale | m | 1 unit = 1 meter concept |
| Modes | scroll/fly/walk | camera state | Virtual movement |
| Model | solar/location | degrees / conceptual kWh | Nashik latitude 19.9975° N |
| Model | daylight | lux | Simulation |
| Model | rainwater / irrigation | scenario | Conceptual quantities |

## 6. Sequence
1. Restore repo, install lockfile and run dev or preview.
2. Move forward/back through 11 scenes.
3. Use six exploration modes, select landmarks and lighting.
4. Enable environmental overlay and read model disclosure.
5. Open engineering workspace; preserve assumed inputs and simulated outputs.

Cinematic, Drone, Walk, Inspect, Day/Night and Environment; low/medium/high/ultra with reduced-motion option.

## 7. Program structure
| Layer | Responsibility |
| --- | --- |
| src/world/terrainMath.ts | Shared deterministic terrain math |
| scripts/generate_assets.py | Optional procedural asset regeneration |
| scripts/validate_assets.py | GLB and texture checks |
| docs/ENGINEERING_CALCULATIONS.md | Formula, unit, assumption details |
| tests/e2e/terravia.spec.ts | Archived E2E test |
| deliverables/ | Genuine screenshots and recording |

## 8. Key logic
### Spatial scale
1 model unit = 1 meter conceptual; terrain and collision boundaries are approximate not surveyed dimensions.

### Sustainability
Solar PV, electricity, daylight, monsoon and drip irrigation calculations are explicitly conceptual; use documented formula assumptions without field inference.

### Observed QA
11 scenes and six modes in archived E2E. Golden-hour timing adjusted from 18:05 to 17:09 (+5.8° simulated solar altitude); mobile dock overlap addressed in historical test.

## 9. Safety / alarms
| Condition | Cause | Action |
| --- | --- | --- |
| Graphics load | GPU capability/texture load | Choose lower preset or accessibility mode |
| Asset validation fail | GLB or texture missing | Run validate_assets.py |
| Engineering output | Conceptual assumption only | Verify real measured inputs separately |

## 10. Commissioning
1. Clone public repo and preserve revision.
2. npm ci
3. Optional: python scripts/generate_assets.py and python scripts/validate_assets.py.
4. npm run dev
5. npm run build
6. npm run preview
7. npm test
8. npm run test:e2e; record fresh results separately.

## 11. Troubleshooting
| Issue | Response |
| --- | --- |
| Poor FPS | Historical desktop 12–25 FPS high capture; tune graphics rather than claim performance. |
| Viewport overlap | Prior fixes archived; retest on intended physical device. |
| Site-specific measurement | Concept visuals not survey or real facility performance. |

## 12. HMI / evidence and conclusion
A self-contained local visualization study with source, native assets and documented historical verification. Future work requires surveyed geometry and measured sustainability models.

![Actual published aerial runtime](https://github.com/iamprince3/TERRAVIA/blob/a30be5519fc03565bfecdff7d3cc56932dc9c286/deliverables/screenshots/scene-01-aerial-intro.png?raw=true)

![Actual facade runtime](https://github.com/iamprince3/TERRAVIA/blob/a30be5519fc03565bfecdff7d3cc56932dc9c286/deliverables/screenshots/scene-05-building-facade.png?raw=true)

![Actual simulated engineering workspace](https://github.com/iamprince3/TERRAVIA/blob/a30be5519fc03565bfecdff7d3cc56932dc9c286/deliverables/screenshots/engineering-workspace.png?raw=true)

![Actual mobile viewport capture](https://github.com/iamprince3/TERRAVIA/blob/a30be5519fc03565bfecdff7d3cc56932dc9c286/deliverables/screenshots/mobile-viewport.png?raw=true)

Sources:
- https://github.com/iamprince3/TERRAVIA/blob/a30be5519fc03565bfecdff7d3cc56932dc9c286/README.md
- https://github.com/iamprince3/TERRAVIA/blob/a30be5519fc03565bfecdff7d3cc56932dc9c286/docs/FINAL_VALIDATION_REPORT.md
- https://github.com/iamprince3/TERRAVIA/blob/a30be5519fc03565bfecdff7d3cc56932dc9c286/docs/ENGINEERING_CALCULATIONS.md
- https://github.com/iamprince3/TERRAVIA/blob/a30be5519fc03565bfecdff7d3cc56932dc9c286/docs/TECHNICAL_ARCHITECTURE.md
- https://github.com/iamprince3/TERRAVIA/blob/a30be5519fc03565bfecdff7d3cc56932dc9c286/docs/KNOWN_LIMITATIONS.md