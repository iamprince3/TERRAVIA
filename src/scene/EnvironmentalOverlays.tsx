import { useMemo, useRef } from 'react';
import { Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useTerraviaStore } from '../state/useTerraviaStore';
import { computeNashikSolarPosition } from '../world/solarGeometry';
import { getTerrainHeight } from '../world/terrainMath';

/**
 * Interactive 3D Environmental & Sustainable Engineering Overlays:
 * - Calibrated Nashik solar sun-path arc & cardinal compass
 * - Animated rainwater catchment runoff streams toward bioswale retention basin
 * - Simulated vineyard drip irrigation block outlines
 */
export function EnvironmentalOverlays() {
  const mode = useTerraviaStore((s) => s.mode);
  const season = useTerraviaStore((s) => s.season);
  const timeOfDay = useTerraviaStore((s) => s.timeOfDay);
  const envOverlays = useTerraviaStore((s) => s.envOverlays);

  const active =
    mode === 'environment' ||
    envOverlays.sunPath ||
    envOverlays.rainwaterFlow ||
    envOverlays.irrigationZones;

  // Solar path points from 06:15 to 18:15 across Nashik sky dome (radius 58m around estate)
  const { sunArcPoints, currentSunOrbPos, compassPoints } = useMemo(() => {
    const arcPts: Array<[number, number, number]> = [];
    const radius = 58;
    const cx = 8;
    const cz = 2;
    for (let h = 6.2; h <= 18.2; h += 0.25) {
      const sp = computeNashikSolarPosition(h, season);
      if (sp.altitudeDeg >= -1) {
        arcPts.push([
          cx + sp.direction[0] * radius,
          8 + Math.max(0, sp.direction[1]) * radius,
          cz + sp.direction[2] * radius,
        ]);
      }
    }
    const curr = computeNashikSolarPosition(timeOfDay, season);
    const orb: [number, number, number] = [
      cx + curr.direction[0] * radius,
      8 + Math.max(0, curr.direction[1]) * radius,
      cz + curr.direction[2] * radius,
    ];

    const ring: Array<[number, number, number]> = [];
    for (let a = 0; a <= Math.PI * 2 + 0.05; a += Math.PI / 32) {
      ring.push([cx + Math.cos(a) * radius, 8.2, cz + Math.sin(a) * radius]);
    }

    return { sunArcPoints: arcPts, currentSunOrbPos: orb, compassPoints: ring };
  }, [season, timeOfDay]);

  // Rainwater runoff channels from Winery & Pavilion roofs -> Retention Bioswale (-32, 26)
  const { runoffCurveA, runoffCurveB, lineA, lineB } = useMemo(() => {
    const ptsA: THREE.Vector3[] = [
      new THREE.Vector3(27, 11.4, 24),
      new THREE.Vector3(18, 8.2, 23),
      new THREE.Vector3(4, 7.6, 22),
      new THREE.Vector3(-8, getTerrainHeight(-8, 23) + 0.35, 23),
      new THREE.Vector3(-20, getTerrainHeight(-20, 24.5) + 0.35, 24.5),
      new THREE.Vector3(-32, 1.9, 26),
    ];
    const ptsB: THREE.Vector3[] = [
      new THREE.Vector3(5, 12.2, 8),
      new THREE.Vector3(-5, 7.9, 13),
      new THREE.Vector3(-16, getTerrainHeight(-16, 18) + 0.35, 18),
      new THREE.Vector3(-26, getTerrainHeight(-26, 23) + 0.35, 23),
      new THREE.Vector3(-32, 1.9, 26),
    ];
    const runoffCurveA = new THREE.CatmullRomCurve3(ptsA);
    const runoffCurveB = new THREE.CatmullRomCurve3(ptsB);
    return {
      runoffCurveA,
      runoffCurveB,
      lineA: runoffCurveA.getPoints(48).map((p): [number, number, number] => [p.x, p.y, p.z]),
      lineB: runoffCurveB.getPoints(48).map((p): [number, number, number] => [p.x, p.y, p.z]),
    };
  }, []);

  // Drip irrigation 3 simulated block perimeters
  const irrigationBlocks = useMemo(() => {
    const rects = [
      { x0: -14, x1: -6.5, z0: -6, z1: 20, color: '#45b874' },
      { x0: -23.5, x1: -16, z0: -6, z1: 20, color: '#39a792' },
      { x0: -38.5, x1: -25.5, z0: 32, z1: 56, color: '#58c468' },
    ];
    return rects.map((r) => {
      const pts: Array<[number, number, number]> = [];
      const steps = 12;
      for (let i = 0; i <= steps; i++) {
        const x = r.x0 + ((r.x1 - r.x0) * i) / steps;
        pts.push([x, getTerrainHeight(x, r.z0) + 0.45, r.z0]);
      }
      for (let i = 0; i <= steps; i++) {
        const z = r.z0 + ((r.z1 - r.z0) * i) / steps;
        pts.push([r.x1, getTerrainHeight(r.x1, z) + 0.45, z]);
      }
      for (let i = steps; i >= 0; i--) {
        const x = r.x0 + ((r.x1 - r.x0) * i) / steps;
        pts.push([x, getTerrainHeight(x, r.z1) + 0.45, r.z1]);
      }
      for (let i = steps; i >= 0; i--) {
        const z = r.z0 + ((r.z1 - r.z0) * i) / steps;
        pts.push([r.x0, getTerrainHeight(r.x0, z) + 0.45, z]);
      }
      return { pts, color: r.color };
    });
  }, []);

  const dropletsRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!dropletsRef.current || !envOverlays.rainwaterFlow) return;
    const tBase = state.clock.elapsedTime * 0.24;
    dropletsRef.current.children.forEach((child, idx) => {
      const curve = idx % 2 === 0 ? runoffCurveA : runoffCurveB;
      const u = (tBase + idx * 0.14) % 1;
      const pos = curve.getPointAt(u);
      child.position.copy(pos);
    });
  });

  if (!active) return null;

  return (
    <group name="EnvironmentalOverlays">
      {envOverlays.sunPath && (
        <group>
          {sunArcPoints.length > 1 && (
            <Line points={sunArcPoints} color="#f5b041" lineWidth={2.5} transparent opacity={0.85} />
          )}
          <Line points={compassPoints} color="#d6c6a8" lineWidth={1.2} transparent opacity={0.45} />
          <mesh position={currentSunOrbPos}>
            <sphereGeometry args={[1.65, 20, 20]} />
            <meshBasicMaterial color="#ffd56b" />
          </mesh>
        </group>
      )}

      {envOverlays.rainwaterFlow && (
        <group>
          <Line points={lineA} color="#34b3c9" lineWidth={3} transparent opacity={0.85} />
          <Line points={lineB} color="#45c6db" lineWidth={2.5} transparent opacity={0.85} />
          <group ref={dropletsRef}>
            {Array.from({ length: 14 }, (_, i) => (
              <mesh key={i}>
                <sphereGeometry args={[0.32, 10, 10]} />
                <meshBasicMaterial color="#7ce8f7" />
              </mesh>
            ))}
          </group>
        </group>
      )}

      {envOverlays.irrigationZones &&
        irrigationBlocks.map((b, idx) => (
          <Line key={`irr-${idx}`} points={b.pts} color={b.color} lineWidth={2.4} transparent opacity={0.85} />
        ))}
    </group>
  );
}
