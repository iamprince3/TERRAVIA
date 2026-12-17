export type ExplorationMode =
  | 'cinematic'
  | 'drone'
  | 'walk'
  | 'inspect'
  | 'daynight'
  | 'environment';

export type QualityTier = 'low' | 'medium' | 'high' | 'ultra';

export type SeasonId = 'winter_harvest' | 'summer_dry' | 'monsoon';

export type LandmarkId =
  | 'tasting-pavilion'
  | 'sunset-terrace'
  | 'heritage-courtyard'
  | 'amphitheater'
  | 'solar-winery'
  | 'vineyard-terraces'
  | 'conceptual-interior';

export interface SceneChapter {
  index: number;
  code: string;
  title: string;
  subtitle: string;
  verifiedContext: string;
  conceptualScope: string;
  scrollStart: number;
  scrollEnd: number;
  timeOfDay: number;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  landmarkId: LandmarkId;
}

export interface InspectionLandmark {
  id: LandmarkId;
  label: string;
  shortLabel: string;
  category: 'Architecture' | 'Landscape' | 'Interior' | 'Sustainability';
  position: [number, number, number];
  cameraPos: [number, number, number];
  target: [number, number, number];
  verifiedNote: string;
  conceptualNote: string;
  materials: string[];
}

export interface EnvOverlayState {
  solarHeatmap: boolean;
  sunPath: boolean;
  rainwaterFlow: boolean;
  irrigationZones: boolean;
}

export interface GraphicsConfig {
  dpr: [number, number];
  shadowMapSize: number;
  vineRowStep: number;
  grassCount: number;
  enablePostProcessing: boolean;
  enableBloom: boolean;
  waterReflections: boolean;
  antialias: boolean;
}
