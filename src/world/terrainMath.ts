import type { ExplorationMode } from '../types/terravia';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function mix(a: number, b: number, t: number): number {
  return a * (1 - t) + b * t;
}

/** Organic Gangapur-inspired western reservoir shoreline X-coordinate for a given Z. */
export function getShorelineX(z: number): number {
  return -44.0 + 6.8 * Math.sin(z * 0.032) + 3.4 * Math.cos(z * 0.071) - 0.0012 * z * z * 0.25;
}

/** Smoothly sculpted pad blending helper for rectangular architectural zones. */
function rectBlend(x: number, z: number, x0: number, x1: number, z0: number, z1: number, feather: number): number {
  const bx = smoothstep(x0 - feather, x0, x) * (1 - smoothstep(x1, x1 + feather, x));
  const bz = smoothstep(z0 - feather, z0, z) * (1 - smoothstep(z1, z1 + feather, z));
  return bx * bz;
}

/**
 * Deterministic real-world-scale terrain height (1 unit = 1 meter, Y-up).
 * Shared across terrain geometry, vineyard trellises, roads, vegetation, and collision checks.
 */
export function getTerrainHeight(x: number, z: number): number {
  const shoreX = getShorelineX(z);

  // 1. Reservoir bed west of shoreline
  if (x < shoreX - 1.5) {
    const depth = smoothstep(shoreX - 1.5, shoreX - 24, x);
    // Far Sahyadri mountain mesas across the lake (x < -125)
    const farHillsMask = smoothstep(-115, -175, x);
    const rawRidge =
      26.0 +
      18.0 * Math.sin(z * 0.014 + 0.6) * Math.cos(x * 0.011) +
      11.0 * Math.sin(x * 0.02 + z * 0.018);
    // Soft Deccan basalt mesa flattening
    const farRidge = Math.tanh(rawRidge / 38.0) * 44.0;
    return mix(-2.2 * depth, Math.max(0.5, farRidge), farHillsMask);
  }

  // 2. Base gradual slope rising from shoreline (1.8m) toward eastern ridge (8.2m)
  const eastT = smoothstep(shoreX - 1.5, 48, x);
  let h = mix(0.2, 7.65, eastT);

  // Subtle natural hillside undulations outside built pads
  const microUndulation =
    0.42 * Math.sin(x * 0.048 + 0.4) * Math.cos(z * 0.041) +
    0.24 * Math.sin(x * 0.11 - z * 0.08);
  h += microUndulation * smoothstep(shoreX + 2, shoreX + 18, x);

  // 3. Sculpted vineyard agricultural bench terraces in western slopes
  const vineMask = rectBlend(x, z, -42, -5.5, -10, 62, 6.0) * smoothstep(shoreX + 2, shoreX + 8, x);
  if (vineMask > 0.001) {
    // Smooth bench steps spaced every ~9.2m along X
    const benchCoord = (x + 42) / 9.2;
    const stepIdx = Math.floor(benchCoord);
    const frac = benchCoord - stepIdx;
    const smoothStep = stepIdx + smoothstep(0.0, 0.24, frac) * 0.92;
    const terracedH = 1.65 + smoothStep * 1.38 + 0.16 * Math.sin(z * 0.055);
    h = mix(h, terracedH, vineMask);
  }

  // 4. Organic semi-circular Terraced Amphitheater carved into NW hillside (-19, -34)
  const ampDx = x - -20.5;
  const ampDz = z - -34.0;
  const ampDist = Math.hypot(ampDx, ampDz);
  const ampAngle = Math.atan2(ampDz, ampDx);
  // Bowl opens westward (PI) and curves eastward (|angle| < 2.25)
  const inArc = 1 - smoothstep(1.85, 2.55, Math.abs(ampAngle));
  const ampMask = (1 - smoothstep(14.5, 22.5, ampDist)) * inArc;
  if (ampMask > 0.001) {
    const tierNorm = clamp((ampDist - 4.5) / 11.5, 0, 1);
    const tierQuant = Math.floor(tierNorm * 5) / 5 + smoothstep(0, 0.22, (tierNorm * 5) % 1) * 0.2;
    const ampElevation = mix(3.8, 7.35, tierQuant);
    h = mix(h, ampElevation, ampMask);
  }

  // 5. Level Central Architectural Ridge Pad (Tasting Pavilion, Courtyard, Winery Wing, Arrival Loop)
  const mainPad = rectBlend(x, z, -5.5, 44.0, -17.0, 36.0, 5.5);
  h = mix(h, 7.4, mainPad);

  // Arrival road east approach gentle grade (x from 44 to 118, z near 4..26)
  const roadZone = rectBlend(x, z, 40, 118, -4, 34, 8.0);
  if (roadZone > 0.001) {
    const roadGrade = 7.4 + smoothstep(42, 118, x) * 1.9;
    h = mix(h, roadGrade, roadZone * 0.85);
  }

  // 6. Conceptual Rainwater Retention Bioswale Pond (-32, 26)
  const pondDist = Math.hypot((x - -32.0) / 7.5, (z - 26.0) / 5.2);
  const pondMask = 1 - smoothstep(0.65, 1.25, pondDist);
  if (pondMask > 0.001) {
    h = mix(h, 1.35, pondMask);
  }

  // 7. Distant surrounding Sahyadri hills (east, north, south outer ring)
  const radial = Math.hypot(x - 10, z);
  const outerHills = smoothstep(88, 185, radial) * smoothstep(shoreX + 10, shoreX + 35, x);
  if (outerHills > 0.001) {
    const rawOuter =
      20.0 +
      16.0 * Math.sin(x * 0.018 + 0.5) * Math.cos(z * 0.015) +
      9.0 * Math.cos(x * 0.029 - z * 0.022);
    const ridge = Math.tanh(rawOuter / 34.0) * 38.0;
    h += outerHills * Math.max(4.0, ridge);
  }

  return h;
}

/** Surface height including structural architectural slabs (Sunset Terrace deck & Tasting Pavilion floor). */
export function getWalkableHeight(x: number, z: number): number {
  // Sunset Terrace cantilevered timber deck: x in [-14.2, -3.8], z in [-16.2, 14.2]
  if (x >= -14.2 && x <= -3.8 && z >= -16.2 && z <= 14.2) {
    return 7.75;
  }
  // Main Tasting Pavilion interior plinth: x in [-3.8, 14.2], z in [-12.2, 10.2]
  if (x >= -3.8 && x <= 14.2 && z >= -12.2 && z <= 10.2) {
    return 7.8;
  }
  // Heritage Courtyard cobblestones & Barrel Wing apron:
  if (x >= 14.0 && x <= 37.5 && z >= -12.0 && z <= 33.0) {
    return 7.42;
  }
  return getTerrainHeight(x, z);
}

export interface RoadWaypoint {
  x: number;
  z: number;
}

/** Estate arrival road & courtyard loop for the sculpted luxury sedan. */
export const SEDAN_ROAD_POINTS: RoadWaypoint[] = [
  { x: 112, z: 26 },
  { x: 86, z: 18 },
  { x: 60, z: 10 },
  { x: 42, z: 4.5 },
  { x: 31, z: 2.0 },
  { x: 24, z: -4.0 },
  { x: 18, z: -1.5 },
  { x: 19, z: 6.5 },
  { x: 27, z: 7.5 },
  { x: 42, z: 8.5 },
  { x: 64, z: 14.5 },
  { x: 92, z: 23.0 },
];

/** Service lane loop for the electric vineyard hospitality shuttle. */
export const SHUTTLE_LOOP_POINTS: RoadWaypoint[] = [
  { x: 25, z: -13 },
  { x: 15, z: -18 },
  { x: -1, z: -22 },
  { x: -12, z: -19 },
  { x: -18, z: -14 },
  { x: -17, z: 16 },
  { x: -6, z: 22 },
  { x: 11, z: 24 },
  { x: 18, z: 16 },
  { x: 24, z: 4 },
];

export interface ObstacleBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Solid architectural wall & feature obstacle footprints for walking collision avoidance. */
export const WALK_OBSTACLES: ObstacleBox[] = [
  // Tasting pavilion north solid wall pier
  { minX: -4.2, maxX: 14.4, minZ: -12.4, maxZ: -11.4 },
  // Tasting pavilion south wall pier
  { minX: -4.2, maxX: 14.4, minZ: 9.6, maxZ: 10.6 },
  // Tasting pavilion east spine segments (leaving doorway opening z in [-3.5, 1.5])
  { minX: 13.5, maxX: 14.4, minZ: -11.6, maxZ: -3.6 },
  { minX: 13.5, maxX: 14.4, minZ: 1.6, maxZ: 9.8 },
  // Tasting pavilion west glass wall segments (leaving wide terrace portal z in [-5.2, 1.2])
  { minX: -4.3, maxX: -3.5, minZ: -11.6, maxZ: -5.3 },
  { minX: -4.3, maxX: -3.5, minZ: 1.3, maxZ: 9.8 },
  // Curved interior tasting bar counter
  { minX: 2.2, maxX: 6.2, minZ: -4.2, maxZ: 2.2 },
  // Sunset terrace west balustrade rail (prevent walking off deck edge)
  { minX: -14.4, maxX: -13.9, minZ: -16.4, maxZ: 14.4 },
  { minX: -14.2, maxX: -4.0, minZ: -16.4, maxZ: -15.9 },
  // Heritage fountain basin in courtyard (radius ~1.9m around (15, 11) -> box approx)
  { minX: 20.5, maxX: 24.0, minZ: 9.2, maxZ: 12.8 },
  // Winery barrel hall main block
  { minX: 18.0, maxX: 36.2, minZ: 14.5, maxZ: 32.5 },
  // Arrival gatehouse piers
  { minX: 38.6, maxX: 41.2, minZ: -3.2, maxZ: 0.4 },
  { minX: 38.6, maxX: 41.2, minZ: 8.6, maxZ: 12.2 },
];

export interface CollisionResult {
  x: number;
  y: number;
  z: number;
  collided: boolean;
}

/**
 * Clamp camera or pedestrian position within estate boundaries and resolve collisions.
 */
export function resolveCameraPosition(
  pos: { x: number; y: number; z: number },
  mode: ExplorationMode
): CollisionResult {
  let x = clamp(pos.x, -95, 118);
  let z = clamp(pos.z, -105, 105);
  let y = pos.y;
  let collided = x !== pos.x || z !== pos.z;

  const shoreX = getShorelineX(z);

  if (mode === 'walk') {
    // Keep pedestrian east of reservoir shoreline
    if (x < shoreX + 1.4) {
      x = shoreX + 1.4;
      collided = true;
    }

    // Push out of solid wall/obstacle AABBs with 0.45m pedestrian radius
    const pad = 0.45;
    for (const box of WALK_OBSTACLES) {
      const exMinX = box.minX - pad;
      const exMaxX = box.maxX + pad;
      const exMinZ = box.minZ - pad;
      const exMaxZ = box.maxZ + pad;
      if (x > exMinX && x < exMaxX && z > exMinZ && z < exMaxZ) {
        const dLeft = x - exMinX;
        const dRight = exMaxX - x;
        const dTop = z - exMinZ;
        const dBottom = exMaxZ - z;
        const minD = Math.min(dLeft, dRight, dTop, dBottom);
        if (minD === dLeft) x = exMinX;
        else if (minD === dRight) x = exMaxX;
        else if (minD === dTop) z = exMinZ;
        else z = exMaxZ;
        collided = true;
      }
    }

    y = getWalkableHeight(x, z) + 1.68;
  } else {
    let roofFloor = 0;
    if (x >= -6.5 && x <= 16.5 && z >= -14.2 && z <= 12.2) {
      roofFloor = 16.0;
    } else if (x >= 17.5 && x <= 37.0 && z >= 14.2 && z <= 33.2) {
      roofFloor = 13.6;
    }
    const floorMin = Math.max(0.65, getWalkableHeight(x, z) + 0.65, roofFloor);
    const ceilingMax = 92;
    if (y < floorMin) {
      y = floorMin;
      collided = true;
    }
    if (y > ceilingMax) {
      y = ceilingMax;
      collided = true;
    }
  }

  return { x, y, z, collided };
}
