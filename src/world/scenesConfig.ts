import * as THREE from 'three';
import type { InspectionLandmark, SceneChapter } from '../types/terravia';

export const SCENE_CHAPTERS: SceneChapter[] = [
  {
    index: 0,
    code: '01',
    title: 'Aerial Introduction',
    subtitle: 'Sahyadri foothills & reservoir basin',
    verifiedContext:
      'Nashik vineyard estate site (~600 m elevation) nestled in the Sahyadri range overlooking Gangapur Dam backwaters.',
    conceptualScope: 'Conceptual valley topography, water-edge embankment & estate massing.',
    scrollStart: 0.0,
    scrollEnd: 0.09,
    timeOfDay: 8.6,
    cameraPos: [-70, 32, 62],
    cameraTarget: [2, 7.6, -2],
    landmarkId: 'vineyard-terraces',
  },
  {
    index: 1,
    code: '02',
    title: 'Complex Descent',
    subtitle: 'Approach avenue & arrival contour',
    verifiedContext:
      'Estate zoning separates visitor approach drives and hospitality wings from production zones.',
    conceptualScope: 'Conceptual East-West approach drive, shade avenue & arrival courtyard loop.',
    scrollStart: 0.09,
    scrollEnd: 0.18,
    timeOfDay: 9.5,
    cameraPos: [58, 21, 34],
    cameraTarget: [16, 8.4, 4],
    landmarkId: 'heritage-courtyard',
  },
  {
    index: 2,
    code: '03',
    title: 'Arrival & Courtyard',
    subtitle: 'Basalt portal & cobblestone court',
    verifiedContext:
      'Tuscan-inspired hospitality courtyards, basalt masonry, cobblestone courts and vintage stone water features.',
    conceptualScope: 'Conceptual basalt entry portal, fountain plaza & shaded perimeter colonnade.',
    scrollStart: 0.18,
    scrollEnd: 0.27,
    timeOfDay: 10.6,
    cameraPos: [42, 9.6, 4.2],
    cameraTarget: [15, 8.6, 8.0],
    landmarkId: 'heritage-courtyard',
  },
  {
    index: 3,
    code: '04',
    title: 'Vineyard Landscape',
    subtitle: 'Laterite terraces & trellised Shiraz rows',
    verifiedContext:
      'Volcanic weathered basalt & red laterite hillside soils contoured down toward the western reservoir.',
    conceptualScope: 'Conceptual 2.8 m trellised vine blocks, wind-swayed foliage & retention bioswale.',
    scrollStart: 0.27,
    scrollEnd: 0.36,
    timeOfDay: 11.4,
    cameraPos: [-25, 6.4, 30],
    cameraTarget: [-14, 5.2, 2],
    landmarkId: 'vineyard-terraces',
  },
  {
    index: 4,
    code: '05',
    title: 'Architectural Facade',
    subtitle: 'Rough-cast plaster, stone plinths & bronze glazing',
    verifiedContext:
      'Material palette blends local basalt stonework, rough-cast plaster bands, MS purlin roofs & expansive toughened glass.',
    conceptualScope: 'Conceptual elevation geometry, timber louver shading & terracotta barrel eaves.',
    scrollStart: 0.36,
    scrollEnd: 0.45,
    timeOfDay: 12.6,
    cameraPos: [4.5, 9.5, -21.5],
    cameraTarget: [4.5, 9.6, -11.5],
    landmarkId: 'tasting-pavilion',
  },
  {
    index: 5,
    code: '06',
    title: 'Conceptual Interior',
    subtitle: 'Tasting hall, cellar wall & timber ceiling',
    verifiedContext:
      'Tasting room merges indoor wine-degustation zones with transparent vineyard & reservoir sightlines.',
    conceptualScope: 'Conceptual curved mosaic-and-teak tasting bar, wine library & barrel alcove.',
    scrollStart: 0.45,
    scrollEnd: 0.55,
    timeOfDay: 14.1,
    cameraPos: [9.8, 9.45, -1.2],
    cameraTarget: [-1.5, 9.15, -1.2],
    landmarkId: 'conceptual-interior',
  },
  {
    index: 6,
    code: '07',
    title: 'Terrace & Amphitheater',
    subtitle: 'Pergola deck & organic hillside bowl',
    verifiedContext:
      'Open-air sunset terraces with pergolas and an organic stone-and-lawn amphitheater carved into site contours.',
    conceptualScope: 'Conceptual cantilevered timber deck, glass balustrades & 5-tier amphitheater.',
    scrollStart: 0.55,
    scrollEnd: 0.64,
    timeOfDay: 15.8,
    cameraPos: [-9.2, 9.7, -6.5],
    cameraTarget: [-24, 5.2, -28],
    landmarkId: 'amphitheater',
  },
  {
    index: 7,
    code: '08',
    title: 'Sustainable Systems',
    subtitle: 'Solar PV canopy & rainwater catchment',
    verifiedContext:
      'Estate-scale rooftop solar generation and wastewater/rainwater irrigation recycling support cold-storage & vineyard loads.',
    conceptualScope: 'Simulated 1,420 m² PV array, runoff bioswale & drip irrigation engineering model.',
    scrollStart: 0.64,
    scrollEnd: 0.73,
    timeOfDay: 16.7,
    cameraPos: [42, 24, 38],
    cameraTarget: [14, 9.4, 16],
    landmarkId: 'solar-winery',
  },
  {
    index: 8,
    code: '09',
    title: 'Golden Hour',
    subtitle: 'Western reservoir sunset transformation',
    verifiedContext:
      'West-sloping terrain frames late-afternoon sun reflections across the reservoir and crisp Sahyadri ridge.',
    conceptualScope: 'Physically computed Nashik solar azimuth/elevation & warm Mie scattering.',
    scrollStart: 0.73,
    scrollEnd: 0.82,
    timeOfDay: 17.15,
    cameraPos: [-11.8, 10.6, 11.5],
    cameraTarget: [-48, 2.5, -4],
    landmarkId: 'sunset-terrace',
  },
  {
    index: 9,
    code: '10',
    title: 'Nocturnal Illumination',
    subtitle: '2700K architectural warmth & courtyard glow',
    verifiedContext:
      'Evening hospitality culture extends across shaded pergolas, courtyard fountains & glowing glazed halls.',
    conceptualScope: 'Conceptual warm architectural uplights, pathway bollards & interior pendants.',
    scrollStart: 0.82,
    scrollEnd: 0.91,
    timeOfDay: 20.15,
    cameraPos: [23.5, 10.4, 15.0],
    cameraTarget: [5.5, 9.4, 0.0],
    landmarkId: 'heritage-courtyard',
  },
  {
    index: 10,
    code: '11',
    title: 'Panoramic Finale',
    subtitle: 'Illuminated estate across the valley',
    verifiedContext:
      'Integrated wine-tourism masterplan balancing agriculture, hospitality architecture & surrounding geography.',
    conceptualScope: 'Final twilight-night aerial reveal across hills, water & architecture.',
    scrollStart: 0.91,
    scrollEnd: 1.0,
    timeOfDay: 21.15,
    cameraPos: [-64, 34, -52],
    cameraTarget: [8, 8.2, 4],
    landmarkId: 'tasting-pavilion',
  },
];

export const INSPECTION_LANDMARKS: InspectionLandmark[] = [
  {
    id: 'tasting-pavilion',
    label: 'Main Tasting Pavilion',
    shortLabel: 'Tasting Pavilion',
    category: 'Architecture',
    position: [5, 9.5, -1],
    cameraPos: [-19, 13.5, -19],
    target: [5, 9.4, -1],
    verifiedNote:
      'Inspired by India’s pioneer vineyard tasting room: elevated west-facing glass frontage overlooking vines and backwaters.',
    conceptualNote:
      'Conceptual 18 m × 22 m structural envelope with honed basalt plinth, timber eaves, bronze mullions & terracotta pitched roof.',
    materials: ['Nashik Basalt Plinth', 'Rough-Cast Lime Plaster', 'Terracotta Barrel Tile', 'Bronze Anodized Mullions'],
  },
  {
    id: 'sunset-terrace',
    label: 'Cantilevered Sunset Terrace',
    shortLabel: 'Sunset Terrace',
    category: 'Architecture',
    position: [-9, 8.8, 0],
    cameraPos: [-23, 12.2, 13],
    target: [-8, 8.4, -1],
    verifiedNote:
      'Open-air dining and tasting terraces with timber pergolas tailored for Nashik’s golden-hour breeze.',
    conceptualNote:
      'Conceptual 10 m cantilevered seasoned teak deck with frameless laminated glass balustrade & louvered pergola bay.',
    materials: ['Seasoned Teak Decking', 'Tempered Low-Iron Glass', 'Matte Bronze Cap Rail', 'Travertine Planters'],
  },
  {
    id: 'heritage-courtyard',
    label: 'Heritage Cobble Courtyard',
    shortLabel: 'Courtyard',
    category: 'Architecture',
    position: [22, 8.2, 11],
    cameraPos: [34, 13.0, -4],
    target: [21, 8.2, 11],
    verifiedNote:
      'Cobblestone microclimatic courtyards with vintage limestone water features bind the older winery wings and new hospitality zones.',
    conceptualNote:
      'Conceptual 16 m × 24 m cobbled court with carved limestone tiered fountain, arcaded verandas & bronze bollards.',
    materials: ['Tumbled Basalt Cobbles', 'Carved Limestone', 'Rough-Cast Plaster Arches', 'Patinated Bronze'],
  },
  {
    id: 'conceptual-interior',
    label: 'Conceptual Pavilion Interior',
    shortLabel: 'Interior Hall',
    category: 'Interior',
    position: [4, 9.0, -1],
    cameraPos: [11.2, 9.45, -1.2],
    target: [0.5, 9.05, -1.0],
    verifiedNote:
      'Indoor-outdoor degustion hall anchored by a signature blue-mosaic tasting bar and transparent winery sightlines.',
    conceptualNote:
      'Conceptual interior spatial study: honed travertine terrazzo floor, curved tasting counter, backlit cellar library & oak barrique alcove.',
    materials: ['Travertine Terrazzo', 'Acoustic Cedar Slats', 'Hand-Set Blue Mosaic', 'French Oak Barriques'],
  },
  {
    id: 'amphitheater',
    label: 'Terraced Hillside Amphitheater',
    shortLabel: 'Amphitheater',
    category: 'Landscape',
    position: [-20, 5.2, -34],
    cameraPos: [-42, 14.0, -22],
    target: [-19, 5.0, -34],
    verifiedNote:
      'Iconic open-air cultural amphitheater carved organically into hillside topography with tiered lawn-and-stone seating.',
    conceptualNote:
      'Conceptual 5-tier curved basalt & emerald-lawn bowl facing an acoustic timber-canopied pavilion stage and western sunset.',
    materials: ['Manicured Turf Risers', 'Battered Basalt Coping', 'Timber Acoustic Canopy', 'Stage Teak Deck'],
  },
  {
    id: 'solar-winery',
    label: 'Solar Winery Wing & Cellar',
    shortLabel: 'Solar Winery',
    category: 'Sustainability',
    position: [27, 10.8, 23],
    cameraPos: [45, 20.0, 40],
    target: [26, 10.0, 23],
    verifiedNote:
      'Winery refrigeration & cold-storage demand is offset at scale by estate rooftop photovoltaic arrays and adaptive-reuse masonry.',
    conceptualNote:
      'Conceptual insulated MS-purlin barrel hall crowned with an 18°-tilted simulated mono-PERC solar PV array (1,420 m² total estate model).',
    materials: ['Insulated Metal Roofing', 'Mono-PERC Silicon Array', 'Anodized Aluminum Rails', 'Basalt Arcade Piers'],
  },
  {
    id: 'vineyard-terraces',
    label: 'Vineyard Terraces & Bioswale',
    shortLabel: 'Vineyards',
    category: 'Landscape',
    position: [-22, 4.2, 14],
    cameraPos: [-40, 12.5, 34],
    target: [-20, 4.0, 12],
    verifiedNote:
      'Red laterite and weathered basalt terraces sloped toward Gangapur backwaters benefit from strong diurnal cooling.',
    conceptualNote:
      'Conceptual 2.8 m trellised vine blocks, stone terrace embankments, drip irrigation zones & rainwater retention pond.',
    materials: ['Red Laterite Loam', 'Galvanized Y-Trellis', 'Gnarled Vine Canopy', 'Retention Bioswale'],
  },
];

/**
 * Rich spline waypoints linking all 11 scenes cleanly without clipping walls.
 * Each entry has: normalized scroll position u in [0, 1], camera pos, lookAt target, and timeOfDay.
 */
interface CameraKeyframe {
  u: number;
  pos: THREE.Vector3;
  target: THREE.Vector3;
  timeOfDay: number;
}

const CAMERA_KEYFRAMES: CameraKeyframe[] = [
  // Scene 01: Aerial Introduction
  { u: 0.0, pos: new THREE.Vector3(-70, 32, 62), target: new THREE.Vector3(2, 7.6, -2), timeOfDay: 8.5 },
  { u: 0.08, pos: new THREE.Vector3(-42, 26, 56), target: new THREE.Vector3(10, 8.0, 2), timeOfDay: 9.0 },
  // Scene 02: Descent toward complex
  { u: 0.14, pos: new THREE.Vector3(60, 21, 34), target: new THREE.Vector3(18, 8.4, 4), timeOfDay: 9.5 },
  // Scene 03: Entrance & Courtyard
  { u: 0.22, pos: new THREE.Vector3(44, 9.8, 4.2), target: new THREE.Vector3(16, 8.6, 7.5), timeOfDay: 10.6 },
  { u: 0.26, pos: new THREE.Vector3(29, 9.4, 6.2), target: new THREE.Vector3(12, 8.8, 4.0), timeOfDay: 11.0 },
  // Scene 04: Vineyard Landscape & Terraces
  { u: 0.32, pos: new THREE.Vector3(-25, 6.4, 30), target: new THREE.Vector3(-14, 5.2, 2), timeOfDay: 11.5 },
  // Scene 05: Detailed Building Facade (North Elevation)
  { u: 0.40, pos: new THREE.Vector3(4.5, 9.5, -21.5), target: new THREE.Vector3(4.5, 9.6, -11.5), timeOfDay: 12.6 },
  // Smooth clearance waypoint around NE corner before sliding inside East courtyard doors (x=14, z=-1.2)
  { u: 0.455, pos: new THREE.Vector3(17.8, 9.55, -7.5), target: new THREE.Vector3(8.0, 9.2, -1.2), timeOfDay: 13.4 },
  // Scene 06: Conceptual Interior Exploration (entering East doors -> tasting bar -> looking West)
  { u: 0.495, pos: new THREE.Vector3(11.4, 9.45, -1.2), target: new THREE.Vector3(1.0, 9.15, -1.2), timeOfDay: 14.0 },
  { u: 0.535, pos: new THREE.Vector3(-0.6, 9.45, -1.6), target: new THREE.Vector3(-14.0, 8.8, -3.0), timeOfDay: 14.6 },
  // Scene 07: Emerging onto Sunset Terrace overlooking Amphitheater & valley
  { u: 0.60, pos: new THREE.Vector3(-9.2, 9.7, -6.5), target: new THREE.Vector3(-24, 5.2, -28), timeOfDay: 15.8 },
  // Scene 08: Sustainable Architecture Visualization (Solar Winery & Bioswale)
  { u: 0.69, pos: new THREE.Vector3(42, 24, 38), target: new THREE.Vector3(14, 9.4, 16), timeOfDay: 16.7 },
  // Scene 09: Golden Hour Transformation (Sun ~6° above western horizon in Winter Harvest)
  { u: 0.78, pos: new THREE.Vector3(-11.8, 10.6, 11.5), target: new THREE.Vector3(-48, 2.5, -4), timeOfDay: 17.15 },
  // Scene 10: Night-time Architectural Lighting
  { u: 0.87, pos: new THREE.Vector3(23.5, 10.4, 15.0), target: new THREE.Vector3(5.5, 9.4, 0.0), timeOfDay: 20.15 },
  // Scene 11: Final Panoramic Cinematic Reveal
  { u: 0.95, pos: new THREE.Vector3(-38, 24, -44), target: new THREE.Vector3(6, 8.5, 2), timeOfDay: 20.8 },
  { u: 1.0, pos: new THREE.Vector3(-64, 34, -52), target: new THREE.Vector3(8, 8.2, 4), timeOfDay: 21.15 },
];

const posCurve = new THREE.CatmullRomCurve3(
  CAMERA_KEYFRAMES.map((k) => k.pos),
  false,
  'catmullrom',
  0.42
);
const targetCurve = new THREE.CatmullRomCurve3(
  CAMERA_KEYFRAMES.map((k) => k.target),
  false,
  'catmullrom',
  0.42
);

export interface CinematicSample {
  position: [number, number, number];
  target: [number, number, number];
  timeOfDay: number;
  sceneIndex: number;
}

/**
 * Evaluate deterministic, strictly reversible camera pose and time-of-day at scroll t in [0, 1].
 */
export function evaluateCinematicCamera(t: number): CinematicSample {
  const clamped = Math.max(0, Math.min(1, t));

  // Piecewise linear mapping from progress u -> uniform spline parameter so keyframes land exactly on scene centers
  let splineT = clamped;
  for (let i = 0; i < CAMERA_KEYFRAMES.length - 1; i++) {
    const a = CAMERA_KEYFRAMES[i];
    const b = CAMERA_KEYFRAMES[i + 1];
    if (clamped >= a.u && clamped <= b.u) {
      const local = (clamped - a.u) / Math.max(1e-6, b.u - a.u);
      splineT = (i + local) / (CAMERA_KEYFRAMES.length - 1);
      break;
    }
  }

  const p = posCurve.getPoint(splineT);
  const tgt = targetCurve.getPoint(splineT);

  // Interpolate time of day smoothly across keyframes
  let tod = CAMERA_KEYFRAMES[0].timeOfDay;
  for (let i = 0; i < CAMERA_KEYFRAMES.length - 1; i++) {
    const a = CAMERA_KEYFRAMES[i];
    const b = CAMERA_KEYFRAMES[i + 1];
    if (clamped >= a.u && clamped <= b.u) {
      const local = (clamped - a.u) / Math.max(1e-6, b.u - a.u);
      tod = a.timeOfDay + (b.timeOfDay - a.timeOfDay) * local;
      break;
    }
  }

  // Determine active scene index
  let sceneIndex = SCENE_CHAPTERS.length - 1;
  for (let i = 0; i < SCENE_CHAPTERS.length; i++) {
    if (clamped >= SCENE_CHAPTERS[i].scrollStart && clamped <= SCENE_CHAPTERS[i].scrollEnd) {
      sceneIndex = i;
      break;
    }
  }

  return {
    position: [p.x, p.y, p.z],
    target: [tgt.x, tgt.y, tgt.z],
    timeOfDay: tod,
    sceneIndex,
  };
}
