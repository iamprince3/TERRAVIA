# 3D Asset Library, PBR Textures & Attribution

All 3D models and PBR texture sets in **TERRAVIA** were procedurally authored specifically for this project by Prince Kumar using Python (`scripts/generate_assets.py`, `scripts/generate_textures.py`, `scripts/glb_builder.py`), ensuring full Blender compatibility, zero proprietary external asset dependencies, and clean MIT / CC0 project licensing.

---

## 1. Blender-Compatible `.glb` Asset Inventory (`public/assets/models/`)

| Asset Filename | File Size | Triangles | Materials | Articulated Nodes / Notes |
|---|---:|---:|---:|---|
| `estate_sedan.glb` | 172.7 KB | 4,024 | 9 | `Chassis`, `Steer_FL`, `Wheel_FL`, `Steer_FR`, `Wheel_FR`, `Wheel_RL`, `Wheel_RR` (4.72 m scale, steerable front knuckles, 5-spoke alloys) |
| `vineyard_shuttle.glb` | 171.0 KB | 3,996 | 10 | `ShuttleBody`, `Steer_FL`, `Wheel_FL`, `Steer_FR`, `Wheel_FR`, `Wheel_RL`, `Wheel_RR` (2.95 m open-air electric hospitality buggy) |
| `oak_barrique.glb` | 54.3 KB | 1,580 | 3 | Lathe-turned French oak wine barrel (0.95 m height) with 6 galvanized steel hoops and brass bung |
| `terrace_bistro_set.glb` | 59.5 KB | 1,520 | 6 | Fluted cast-bronze pedestal, travertine tabletop, wine bottle, crystal glasses, 2 teak-and-linen chairs |
| `heritage_fountain.glb` | 34.3 KB | 1,040 | 3 | Carved limestone tiered octagonal basin (3.2 m diameter), water disc, and aged bronze finial |
| `architectural_bollard.glb` | 19.7 KB | 544 | 2 | 0.85 m patinated bronze louvered pathway luminaire with warm emissive diffuser |
| `vineyard_trellis_bay.glb` | 17.6 KB | 468 | 3 | Galvanized Y-trellis post, tension wires, gnarled woody vine trunk/cordons, and grape clusters |
| `solar_pv_module.glb` | 8.4 KB | 60 | 2 | 2.10 m × 1.05 m anodized-frame monocrystalline silicon PV panel |

---

## 2. Seamless PBR Texture Maps (`public/assets/textures/`)

Generated via multi-octave periodic value noise and height-to-tangent normal synthesis (`1024×1024` for structural surfaces, `512×512` for asphalt, water normals, solar grid, and botanical alpha cards):

- **Architectural Masonry & Surfaces:** `stone_wall_{albedo,normal,roughness}.png`, `cobble_{albedo,normal,roughness}.png`, `plaster_{albedo,normal,roughness}.png`, `terracotta_{albedo,normal,roughness}.png`, `teak_wood_{albedo,normal,roughness}.png`, `terrazzo_{albedo,roughness}.png`
- **Landscape & Infrastructure:** `soil_vineyard_{albedo,normal,roughness}.png`, `grass_meadow_{albedo,normal,roughness}.png`, `asphalt_road_{albedo,normal,roughness}.png`, `water_normal.png`, `solar_panel_{albedo,roughness}.png`
- **Botanical Cutout Foliage (RGBA):** `foliage_vine_albedo.png`, `foliage_tree_albedo.png`, `foliage_bougainvillea_albedo.png`

---

## 3. Open-Source Software & Attribution

- **3D Rendering & Scene:** `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `postprocessing` (MIT)
- **Motion & Scroll:** `gsap` (Standard "No Charge" GSAP License), `lenis` (MIT)
- **Application & State:** `react`, `react-dom`, `zustand`, `lucide-react` (MIT / ISC)
- **Tooling & Testing:** `vite`, `typescript`, `vitest`, `@playwright/test` (MIT / Apache-2.0)
- **Custom Assets:** All `.glb` geometry and `.png` PBR maps authored cleanly for TERRAVIA under MIT / CC0-compatible terms.
