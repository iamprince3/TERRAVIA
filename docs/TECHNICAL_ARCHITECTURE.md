# TERRAVIA Technical Architecture

## 1. High-Level System Architecture

```mermaid
flowchart TB
    UI[Editorial UI Layer<br/>TopBar · SceneHUD · EngineeringWorkspace · LoadingScreen]
    Store[Zustand Reactive Store<br/>useTerraviaStore.ts]
    Scroll[Lenis + GSAP ScrollTrigger<br/>11-Scene Deterministic Spline]
    Sim[Engineering & Solar Engine<br/>engineeringModel.ts · solarGeometry.ts]
    Math[Shared Terrain & Collision Math<br/>terrainMath.ts]
    Scene[R3F / Three.js 3D World<br/>TerraviaCanvas.tsx]
    Assets[Offline Asset Pipeline<br/>Python GLB Exporter + PBR Texture Synth]

    Scroll --> Store
    UI --> Store
    Store --> Scene
    Store --> Sim
    Math --> Scene
    Math --> Scroll
    Assets --> Scene
```

---

## 2. Camera & Exploration State Pipeline

```mermaid
flowchart LR
    Mode{Exploration Mode}
    Mode -->|Cinematic| Spline[evaluateCinematicCamera(scrollProgress)<br/>16-Keyframe CatmullRomCurve3]
    Mode -->|Drone| Flight[WASD + Q/E + Pointer Look<br/>resolveCameraPosition(..., 'drone')]
    Mode -->|Walk| Ped[1.68m Eye-Height Grounded Walk<br/>resolveCameraPosition(..., 'walk') + Wall AABB]
    Mode -->|Inspect| Orbit[OrbitControls centered on 7 Landmarks<br/>Damped Polar/Distance Clamping]
    Mode -->|Day/Night| OrbitDN[Solar Hour & Season Orbit]
    Mode -->|Environment| OrbitEnv[Solar Heatmap, Sun Arc & Runoff Orbit]
```

---

## 3. Rendering & Performance Strategy (RTX 3050 6 GB Target)

1. **Quantized PMREM Environment Lighting:** Procedural `<Environment frames={1}>` refreshes only on 0.5-hour solar buckets (`envBucket`), eliminating per-frame cubemap render overhead while preserving real sky/sunset reflections on water, glass, and metallic alloys.
2. **Instanced Geometry Batching:** Hundreds of vineyard trellis bays, foliage canopy clusters, and up to 15,000 grass tufts render via `THREE.InstancedMesh` with GPU `onBeforeCompile` wind sway shaders.
3. **Articulated GLB Vehicles:** Vehicles load once via `useGLTF` and animate wheel rotation (`ds / r`) and front-wheel steering pivots (`Steer_FL`, `Steer_FR`) directly in `useFrame` with zero React re-renders.
4. **Adaptive Quality Tiers:** `Low`, `Medium`, `High`, and `Ultra` scale DPR (`[1,1]` to `[1.25,2]`), shadow map size (`1024` to `4096`), grass density (`1,600` to `15,000`), and post-processing bloom/vignette.
