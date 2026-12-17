import { describe, expect, it } from 'vitest';
import { evaluateCinematicCamera, SCENE_CHAPTERS } from '../../src/world/scenesConfig';
import { computeNashikSolarPosition } from '../../src/world/solarGeometry';
import {
  getShorelineX,
  getTerrainHeight,
  getWalkableHeight,
  resolveCameraPosition,
} from '../../src/world/terrainMath';

describe('TERRAVIA Terrain, Collision & Cinematic Camera', () => {
  it('maintains coherent elevation gradient from reservoir bed to central architectural ridge', () => {
    const lakeBed = getTerrainHeight(-80, 0);
    const vineyardMid = getTerrainHeight(-22, 10);
    const centralPad = getTerrainHeight(15, 5);

    expect(lakeBed).toBeLessThan(0);
    expect(vineyardMid).toBeGreaterThan(1.5);
    expect(vineyardMid).toBeLessThan(centralPad);
    expect(centralPad).toBeCloseTo(7.4, 1);
  });

  it('returns structural slab heights on sunset terrace and tasting pavilion interior', () => {
    expect(getWalkableHeight(-9, 0)).toBeCloseTo(7.75, 2);
    expect(getWalkableHeight(4, -1)).toBeCloseTo(7.8, 2);
    expect(getWalkableHeight(22, 10)).toBeCloseTo(7.42, 2);
  });

  it('enforces pedestrian collision boundaries while allowing portal entry into interior', () => {
    // Attempting to walk into deep western reservoir is clamped east of shoreline
    const z = 0;
    const shore = getShorelineX(z);
    const wet = resolveCameraPosition({ x: shore - 15, y: 10, z }, 'walk');
    expect(wet.collided).toBe(true);
    expect(wet.x).toBeGreaterThanOrEqual(shore + 1.39);

    // Walking through open west terrace portal (x=-4 -> terrace, x=-3.5 -> interior) passes unobstructed
    const portalThreshold = resolveCameraPosition({ x: -4.0, y: 9.5, z: -1.0 }, 'walk');
    expect(portalThreshold.collided).toBe(false);
    expect(portalThreshold.y).toBeCloseTo(7.75 + 1.68, 2);

    const insidePortal = resolveCameraPosition({ x: -3.5, y: 9.5, z: -1.0 }, 'walk');
    expect(insidePortal.collided).toBe(false);
    expect(insidePortal.y).toBeCloseTo(7.8 + 1.68, 2);

    // Walking directly into solid north wall (z=-12) is deflected
    const wallHit = resolveCameraPosition({ x: 3.0, y: 9.5, z: -12.0 }, 'walk');
    expect(wallHit.collided).toBe(true);
  });

  it('clamps drone exploration within world airspace ceiling and above terrain', () => {
    const underground = resolveCameraPosition({ x: 10, y: -5, z: 5 }, 'drone');
    expect(underground.collided).toBe(true);
    expect(underground.y).toBeGreaterThan(7.5);

    const space = resolveCameraPosition({ x: 250, y: 200, z: 250 }, 'drone');
    expect(space.collided).toBe(true);
    expect(space.x).toBeLessThanOrEqual(118);
    expect(space.y).toBeLessThanOrEqual(92);
  });

  it('evaluates all 11 scenes deterministically and reversibly along the scroll spline', () => {
    expect(SCENE_CHAPTERS).toHaveLength(11);

    const seenScenes = new Set<number>();
    for (let i = 0; i <= 100; i++) {
      const sample = evaluateCinematicCamera(i / 100);
      seenScenes.add(sample.sceneIndex);
      expect(sample.position.every(Number.isFinite)).toBe(true);
      expect(sample.target.every(Number.isFinite)).toBe(true);
    }
    expect(seenScenes.size).toBe(11);

    // Verify forward/backward scrub reversibility at arbitrary scroll offsets
    const forwardSample = evaluateCinematicCamera(0.495);
    evaluateCinematicCamera(0.95);
    const reverseSample = evaluateCinematicCamera(0.495);
    expect(reverseSample.position).toEqual(forwardSample.position);
    expect(reverseSample.target).toEqual(forwardSample.target);
    expect(reverseSample.timeOfDay).toBe(forwardSample.timeOfDay);
  });

  it('computes physical Nashik solar azimuths from East morning to West sunset and Night', () => {
    const morning = computeNashikSolarPosition(8.5, 'winter_harvest');
    const sunset = computeNashikSolarPosition(17.5, 'winter_harvest');
    const night = computeNashikSolarPosition(21.5, 'winter_harvest');

    expect(morning.azimuthDeg).toBeLessThan(180);
    expect(morning.altitudeDeg).toBeGreaterThan(15);
    expect(sunset.azimuthDeg).toBeGreaterThan(180);
    expect(night.nightFactor).toBeGreaterThan(0.8);
  });
});
