import { create } from 'zustand';
import type {
  EnvOverlayState,
  ExplorationMode,
  GraphicsConfig,
  LandmarkId,
  QualityTier,
  SeasonId,
} from '../types/terravia';

export const QUALITY_PRESETS: Record<QualityTier, GraphicsConfig> = {
  low: {
    dpr: [1, 1],
    shadowMapSize: 1024,
    vineRowStep: 2,
    grassCount: 1600,
    enablePostProcessing: false,
    enableBloom: false,
    waterReflections: false,
    antialias: false,
  },
  medium: {
    dpr: [1, 1.35],
    shadowMapSize: 1536,
    vineRowStep: 1,
    grassCount: 4500,
    enablePostProcessing: true,
    enableBloom: true,
    waterReflections: true,
    antialias: true,
  },
  high: {
    dpr: [1, 1.75],
    shadowMapSize: 2048,
    vineRowStep: 1,
    grassCount: 9500,
    enablePostProcessing: true,
    enableBloom: true,
    waterReflections: true,
    antialias: true,
  },
  ultra: {
    dpr: [1.25, 2],
    shadowMapSize: 4096,
    vineRowStep: 1,
    grassCount: 15000,
    enablePostProcessing: true,
    enableBloom: true,
    waterReflections: true,
    antialias: true,
  },
};

export interface TerraviaState {
  mode: ExplorationMode;
  qualityTier: QualityTier;
  scrollProgress: number;
  activeSceneIndex: number;
  timeOfDay: number;
  lockCinematicTime: boolean;
  season: SeasonId;
  envOverlays: EnvOverlayState;
  activeLandmarkId: LandmarkId;
  engineeringOpen: boolean;
  assumptionsOpen: boolean;
  infoExpanded: boolean;
  reducedMotion: boolean;
  isFullscreen: boolean;
  sceneReady: boolean;
  loadingProgress: number;
  fpsEstimate: number;
  resetToken: number;
  jumpRequest: { progress: number; token: number } | null;
  mobileInput: { moveX: number; moveZ: number; vertical: number; yawDelta: number; pitchDelta: number };

  setMode: (mode: ExplorationMode) => void;
  setQualityTier: (tier: QualityTier) => void;
  setScrollProgress: (progress: number, sceneIndex: number, cinematicTime?: number) => void;
  setTimeOfDay: (hour: number) => void;
  setSeason: (season: SeasonId) => void;
  toggleOverlay: (key: keyof EnvOverlayState) => void;
  setEnvOverlays: (overlays: Partial<EnvOverlayState>) => void;
  selectLandmark: (id: LandmarkId) => void;
  setEngineeringOpen: (open: boolean) => void;
  setAssumptionsOpen: (open: boolean) => void;
  setInfoExpanded: (open: boolean) => void;
  setReducedMotion: (enabled: boolean) => void;
  setFullscreen: (fs: boolean) => void;
  setLoadingState: (progress: number, ready: boolean) => void;
  setFpsEstimate: (fps: number) => void;
  requestChapterJump: (progress: number) => void;
  clearJumpRequest: () => void;
  resetView: () => void;
  setMobileInput: (patch: Partial<TerraviaState['mobileInput']>) => void;
}

const prefersReducedMotion =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const useTerraviaStore = create<TerraviaState>((set) => ({
  mode: 'cinematic',
  qualityTier: 'high',
  scrollProgress: 0,
  activeSceneIndex: 0,
  timeOfDay: 8.6,
  lockCinematicTime: true,
  season: 'winter_harvest',
  envOverlays: {
    solarHeatmap: false,
    sunPath: false,
    rainwaterFlow: false,
    irrigationZones: false,
  },
  activeLandmarkId: 'tasting-pavilion',
  engineeringOpen: false,
  assumptionsOpen: false,
  infoExpanded: true,
  reducedMotion: prefersReducedMotion,
  isFullscreen: false,
  sceneReady: false,
  loadingProgress: 0,
  fpsEstimate: 60,
  resetToken: 0,
  jumpRequest: null,
  mobileInput: { moveX: 0, moveZ: 0, vertical: 0, yawDelta: 0, pitchDelta: 0 },

  setMode: (mode) =>
    set((state) => {
      if (mode === 'environment') {
        return {
          mode,
          lockCinematicTime: false,
          envOverlays: {
            solarHeatmap: true,
            sunPath: true,
            rainwaterFlow: true,
            irrigationZones: true,
          },
        };
      }
      if (mode === 'daynight') {
        return { mode, lockCinematicTime: false };
      }
      if (mode === 'cinematic') {
        return { mode, lockCinematicTime: true };
      }
      return {
        mode,
        lockCinematicTime: state.lockCinematicTime,
      };
    }),

  setQualityTier: (qualityTier) => set({ qualityTier }),

  setScrollProgress: (progress, sceneIndex, cinematicTime) =>
    set((state) => ({
      scrollProgress: progress,
      activeSceneIndex: sceneIndex,
      timeOfDay:
        state.mode === 'cinematic' && state.lockCinematicTime && cinematicTime !== undefined
          ? cinematicTime
          : state.timeOfDay,
    })),

  setTimeOfDay: (hour) =>
    set({
      timeOfDay: ((hour % 24) + 24) % 24,
      lockCinematicTime: false,
    }),

  setSeason: (season) => set({ season }),

  toggleOverlay: (key) =>
    set((state) => ({
      envOverlays: {
        ...state.envOverlays,
        [key]: !state.envOverlays[key],
      },
    })),

  setEnvOverlays: (overlays) =>
    set((state) => ({
      envOverlays: { ...state.envOverlays, ...overlays },
    })),

  selectLandmark: (id) =>
    set({
      activeLandmarkId: id,
      mode: 'inspect',
    }),

  setEngineeringOpen: (engineeringOpen) => set({ engineeringOpen }),
  setAssumptionsOpen: (assumptionsOpen) => set({ assumptionsOpen }),
  setInfoExpanded: (infoExpanded) => set({ infoExpanded }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setFullscreen: (isFullscreen) => set({ isFullscreen }),
  setLoadingState: (loadingProgress, sceneReady) => set({ loadingProgress, sceneReady }),
  setFpsEstimate: (fpsEstimate) => set({ fpsEstimate }),

  requestChapterJump: (progress) =>
    set((state) => ({
      mode: 'cinematic',
      lockCinematicTime: true,
      jumpRequest: {
        progress: Math.max(0, Math.min(1, progress)),
        token: (state.jumpRequest?.token ?? 0) + 1,
      },
    })),

  clearJumpRequest: () => set({ jumpRequest: null }),

  resetView: () =>
    set((state) => ({
      mode: 'cinematic',
      lockCinematicTime: true,
      scrollProgress: 0,
      activeSceneIndex: 0,
      timeOfDay: 8.6,
      envOverlays: {
        solarHeatmap: false,
        sunPath: false,
        rainwaterFlow: false,
        irrigationZones: false,
      },
      resetToken: state.resetToken + 1,
      jumpRequest: { progress: 0, token: (state.jumpRequest?.token ?? 0) + 1 },
    })),

  setMobileInput: (patch) =>
    set((state) => ({
      mobileInput: { ...state.mobileInput, ...patch },
    })),
}));
