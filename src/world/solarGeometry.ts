import type { SeasonId } from '../types/terravia';

/** Site latitude/longitude for Sula-inspired Nashik reference (~19.9975° N, 73.7431° E). */
export const NASHIK_LAT_DEG = 19.9975;
export const NASHIK_LON_DEG = 73.7431;

export interface SolarPosition {
  altitudeDeg: number;
  azimuthDeg: number;
  /** Normalized directional vector from scene origin toward the sun. */
  direction: [number, number, number];
  /** Direct sun color hex / RGB in 0..1 */
  sunColor: [number, number, number];
  sunIntensity: number;
  ambientIntensity: number;
  /** 0 = crisp midday, 1 = full golden hour, >0 night factor */
  goldenFactor: number;
  nightFactor: number;
  skyTurbidity: number;
  skyRayleigh: number;
}

const SEASON_DECLINATION_DEG: Record<SeasonId, number> = {
  winter_harvest: -18.5, // Jan/Feb harvest sun sits southerly in sky
  summer_dry: 16.5, // Apr/May high overhead sun
  monsoon: 14.0, // Jul/Aug overcast monsoon sky
};

const SEASON_TURBIDITY: Record<SeasonId, number> = {
  winter_harvest: 3.4,
  summer_dry: 5.8,
  monsoon: 9.5,
};

/**
 * Compute physically consistent solar altitude, azimuth, and atmospheric lighting
 * for Nashik (19.9975° N) at a given local solar hour [0..24] and season.
 *
 * Coordinate convention:
 *   +X = East, -X = West (toward reservoir), -Z = North, +Z = South, +Y = Up.
 */
export function computeNashikSolarPosition(hour: number, season: SeasonId): SolarPosition {
  const latRad = (NASHIK_LAT_DEG * Math.PI) / 180;
  const decRad = (SEASON_DECLINATION_DEG[season] * Math.PI) / 180;
  // Solar hour angle: 12:00 = 0 rad, morning negative, afternoon positive
  const omega = ((hour - 12.0) * 15.0 * Math.PI) / 180;

  const sinAlt =
    Math.sin(latRad) * Math.sin(decRad) +
    Math.cos(latRad) * Math.cos(decRad) * Math.cos(omega);
  const altRad = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  const altitudeDeg = (altRad * 180) / Math.PI;

  const cosAz =
    (Math.sin(decRad) - Math.sin(latRad) * sinAlt) /
    Math.max(0.001, Math.cos(latRad) * Math.cos(altRad));
  let azRad = Math.acos(Math.max(-1, Math.min(1, cosAz)));
  // Morning: East (azimuth 0..180 deg clockwise from North); Afternoon: West (180..360)
  if (omega > 0) {
    azRad = 2 * Math.PI - azRad;
  }
  const azimuthDeg = (azRad * 180) / Math.PI;

  // Map meteorological azimuth (0=North=-Z, 90=East=+X, 180=South=+Z, 270=West=-X)
  const cosAlt = Math.cos(altRad);
  const dx = cosAlt * Math.sin(azRad);
  const dy = Math.sin(altRad);
  const dz = -cosAlt * Math.cos(azRad);

  const nightFactor = clamp01((-altitudeDeg + 1.5) / 7.5);
  const goldenFactor = clamp01(1.0 - Math.abs(altitudeDeg - 6.0) / 11.0) * (1.0 - nightFactor * 0.8);

  // Sun tint shifts smoothly from deep amber at low elevation to crisp warm daylight overhead
  const warmMix = clamp01(1.0 - altitudeDeg / 26.0);
  const seasonCloudDim = season === 'monsoon' ? 0.68 : 1.0;
  const sunR = lerp(1.0, 1.0, warmMix);
  const sunG = lerp(0.95, 0.63, warmMix);
  const sunB = lerp(0.86, 0.34, warmMix);

  const dayStrength = clamp01((altitudeDeg + 2.5) / 14.0);
  const sunIntensity = dayStrength * lerp(2.85, 2.15, warmMix) * seasonCloudDim;
  const ambientIntensity = lerp(0.78, 0.18, nightFactor) * (season === 'monsoon' ? 0.85 : 1.0);

  return {
    altitudeDeg,
    azimuthDeg,
    direction: [dx, dy, dz],
    sunColor: [sunR, sunG, sunB],
    sunIntensity,
    ambientIntensity,
    goldenFactor,
    nightFactor,
    skyTurbidity: SEASON_TURBIDITY[season] + goldenFactor * 4.5,
    skyRayleigh: lerp(1.4, 3.3, goldenFactor),
  };
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function formatTimeOfDay(hour: number): string {
  const norm = ((hour % 24) + 24) % 24;
  const h = Math.floor(norm);
  const m = Math.floor((norm - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
