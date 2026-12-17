import { Suspense, useEffect } from 'react';
import { Html, useGLTF, useProgress } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useTerraviaStore, QUALITY_PRESETS } from '../state/useTerraviaStore';
import { INSPECTION_LANDMARKS } from '../world/scenesConfig';
import { AtmosphereAndLighting } from './AtmosphereAndLighting';
import { CameraRig } from './CameraRig';
import { CourtyardAndWinery } from './CourtyardAndWinery';
import { EnvironmentalOverlays } from './EnvironmentalOverlays';
import { TastingPavilion } from './TastingPavilion';
import { TerrainAndWater } from './TerrainAndWater';
import { useTerraviaMaterials } from './useTerraviaMaterials';
import { VegetationAndVineyards } from './VegetationAndVineyards';
import { VehiclesTraffic } from './VehiclesTraffic';

const PRELOAD_MODELS = [
  '/assets/models/estate_sedan.glb',
  '/assets/models/vineyard_shuttle.glb',
  '/assets/models/oak_barrique.glb',
  '/assets/models/terrace_bistro_set.glb',
  '/assets/models/heritage_fountain.glb',
  '/assets/models/architectural_bollard.glb',
  '/assets/models/solar_pv_module.glb',
  '/assets/models/vineyard_trellis_bay.glb',
];
PRELOAD_MODELS.forEach((url) => useGLTF.preload(url));

function LoadingWatcher() {
  const { progress, active } = useProgress();
  const setLoadingState = useTerraviaStore((s) => s.setLoadingState);

  useEffect(() => {
    const pct = Math.min(100, Math.round(progress));
    if (pct > 0) {
      setLoadingState(pct, !active && pct >= 99);
    }
  }, [progress, active, setLoadingState]);

  return null;
}

function MountReadySignal() {
  const setLoadingState = useTerraviaStore((s) => s.setLoadingState);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLoadingState(100, true);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [setLoadingState]);
  return null;
}

function LandmarkPins() {
  const mode = useTerraviaStore((s) => s.mode);
  const activeLandmarkId = useTerraviaStore((s) => s.activeLandmarkId);
  const selectLandmark = useTerraviaStore((s) => s.selectLandmark);

  if (mode !== 'inspect') return null;

  return (
    <group name="LandmarkPins">
      {INSPECTION_LANDMARKS.map((lm) => {
        const active = lm.id === activeLandmarkId;
        return (
          <Html
            key={lm.id}
            position={[lm.position[0], lm.position[1] + 2.8, lm.position[2]]}
            center
            distanceFactor={26}
            zIndexRange={[10, 0]}
          >
            <button
              type="button"
              onClick={() => selectLandmark(lm.id)}
              className={`terravia-pin ${active ? 'is-active' : ''}`}
              aria-label={`Inspect ${lm.label}`}
            >
              <span className="terravia-pin-dot" />
              <span>{lm.shortLabel}</span>
            </button>
          </Html>
        );
      })}
    </group>
  );
}

function TerraviaWorld() {
  const materials = useTerraviaMaterials();
  const qualityTier = useTerraviaStore((s) => s.qualityTier);
  const preset = QUALITY_PRESETS[qualityTier];

  return (
    <>
      <AtmosphereAndLighting />
      <TerrainAndWater materials={materials} />
      <TastingPavilion materials={materials} />
      <CourtyardAndWinery materials={materials} />
      <VegetationAndVineyards materials={materials} />
      <VehiclesTraffic />
      <EnvironmentalOverlays />
      <LandmarkPins />
      <CameraRig />
      <MountReadySignal />

      {preset.enablePostProcessing && (
        <EffectComposer multisampling={0}>
          <Bloom
            intensity={preset.enableBloom ? 0.36 : 0}
            luminanceThreshold={1.04}
            luminanceSmoothing={0.28}
            mipmapBlur
          />
          <Vignette eskil={false} offset={0.22} darkness={0.34} />
        </EffectComposer>
      )}
    </>
  );
}

export function TerraviaCanvas() {
  const qualityTier = useTerraviaStore((s) => s.qualityTier);
  const preset = QUALITY_PRESETS[qualityTier];

  return (
    <div className="terravia-canvas-layer" aria-label="TERRAVIA 3D Architectural Viewport">
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={preset.dpr}
        camera={{ fov: 44, near: 0.25, far: 780, position: [-70, 32, 62] }}
        gl={{
          antialias: preset.antialias,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
      >
        <Suspense fallback={null}>
          <TerraviaWorld />
        </Suspense>
        <LoadingWatcher />
      </Canvas>
    </div>
  );
}
