import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useTerraviaStore, QUALITY_PRESETS } from '../state/useTerraviaStore';
import {
  getShorelineX,
  getTerrainHeight,
  SEDAN_ROAD_POINTS,
  SHUTTLE_LOOP_POINTS,
} from '../world/terrainMath';
import { computeNashikSolarPosition } from '../world/solarGeometry';
import type { TerraviaMaterialSet } from './useTerraviaMaterials';

interface Props {
  materials: TerraviaMaterialSet;
}

function buildRibbonGeometry(
  waypoints: Array<{ x: number; z: number }>,
  width: number,
  yOffset: number,
  closed: boolean,
  segments: number
): THREE.BufferGeometry {
  const pts = waypoints.map((p) => new THREE.Vector3(p.x, getTerrainHeight(p.x, p.z) + yOffset, p.z));
  const curve = new THREE.CatmullRomCurve3(pts, closed, 'catmullrom', 0.45);

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const halfW = width * 0.5;
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const p = curve.getPointAt(u % 1);
    const t = curve.getTangentAt(u % 1);
    const side = new THREE.Vector3(-t.z, 0, t.x).normalize();

    const lx = p.x - side.x * halfW;
    const lz = p.z - side.z * halfW;
    const rx = p.x + side.x * halfW;
    const rz = p.z + side.z * halfW;

    const ly = getTerrainHeight(lx, lz) + yOffset;
    const ry = getTerrainHeight(rx, rz) + yOffset;

    positions.push(lx, ly, lz, rx, ry, rz);
    normals.push(0, 1, 0, 0, 1, 0);
    uvs.push(0, u * 18, 1, u * 18);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Battered stone retaining wall running along a path or arc. */
function buildCurvedWallGeometry(
  points: Array<[number, number]>,
  height: number,
  thickness: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const ht = thickness * 0.5;
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i];
    const [nx, nz] = i < points.length - 1 ? points[i + 1] : points[i];
    const [px, pz] = i > 0 ? points[i - 1] : points[i];
    const tx = nx - px;
    const tz = nz - pz;
    const len = Math.hypot(tx, tz) || 1;
    const sx = -tz / len;
    const sz = tx / len;

    const baseY = getTerrainHeight(x, z) - 0.65;
    const topY = baseY + height;
    const u = i / Math.max(1, points.length - 1);

    // 4 profile vertices per station: outer bottom, outer top, inner top, inner bottom
    positions.push(
      x + sx * ht, baseY, z + sz * ht,
      x + sx * ht * 0.85, topY, z + sz * ht * 0.85,
      x - sx * ht * 0.85, topY, z - sz * ht * 0.85,
      x - sx * ht, baseY, z - sz * ht
    );
    uvs.push(u * 8, 0, u * 8, 1, u * 8, 1.3, u * 8, 0);

    if (i < points.length - 1) {
      const a = i * 4;
      const b = (i + 1) * 4;
      for (let f = 0; f < 3; f++) {
        indices.push(a + f, b + f, a + f + 1);
        indices.push(a + f + 1, b + f, b + f + 1);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function TerrainAndWater({ materials }: Props) {
  const timeOfDay = useTerraviaStore((s) => s.timeOfDay);
  const season = useTerraviaStore((s) => s.season);
  const qualityTier = useTerraviaStore((s) => s.qualityTier);
  const solarHeatmap = useTerraviaStore((s) => s.envOverlays.solarHeatmap);
  const preset = QUALITY_PRESETS[qualityTier];

  const solar = useMemo(() => computeNashikSolarPosition(timeOfDay, season), [timeOfDay, season]);

  // High-detail core terrain + surrounding Sahyadri valley (480m x 480m)
  const terrainGeo = useMemo(() => {
    const segs = 208;
    const size = 480;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    const cSoil = new THREE.Color('#6f4734'); // Nashik red laterite loam
    const cGrass = new THREE.Color(season === 'monsoon' ? '#3d6328' : season === 'summer_dry' ? '#636835' : '#4a692f');
    const cShore = new THREE.Color('#8f7e67');
    const cRidge = new THREE.Color('#47533b');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const shoreX = getShorelineX(z);
      const inVineZone = x > -42 && x < -5.5 && z > -10 && z < 62 && x > shoreX + 2;
      const inAmpBowl = Math.hypot(x - -20.5, z - -34) < 16.5;

      if (x < shoreX + 1.2 && x > -105) {
        tmp.copy(cShore);
      } else if (inVineZone) {
        // Alternate slight green alleyways and rich red laterite beneath vines
        const stripe = 0.5 + 0.5 * Math.cos((x / 2.8) * Math.PI * 2);
        tmp.copy(cSoil).lerp(cGrass, stripe * 0.35);
      } else if (inAmpBowl) {
        tmp.copy(cGrass).multiplyScalar(1.06);
      } else if (y > 16) {
        tmp.copy(cRidge);
      } else {
        tmp.copy(cGrass);
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [season]);

  // Solar heatmap tint overlay when Environmental Visualization mode is active
  const solarHeatmapGeo = useMemo(() => {
    if (!solarHeatmap) return null;
    const segs = 110;
    const geo = new THREE.PlaneGeometry(170, 140, segs, segs);
    geo.rotateX(-Math.PI / 2);
    geo.translate(5, 0, 8);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const sunVec = new THREE.Vector3(...solar.direction).normalize();
    const nVec = new THREE.Vector3();
    const col = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z) + 0.22;
      pos.setY(i, y);

      // Finite-difference normal
      const dx = getTerrainHeight(x + 0.8, z) - getTerrainHeight(x - 0.8, z);
      const dz = getTerrainHeight(x, z + 0.8) - getTerrainHeight(x, z - 0.8);
      nVec.set(-dx, 1.6, -dz).normalize();
      const incidence = Math.max(0.05, nVec.dot(sunVec));
      // Cool cyan (shade) -> amber -> deep solar gold-coral (high exposure)
      col.setHSL(0.56 - incidence * 0.52, 0.85, 0.45 + incidence * 0.15);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [solarHeatmap, solar.direction]);

  // Road, service loop & bioswale geometry
  const { mainRoadGeo, serviceRoadGeo, terraceWalls, amphitheaterTiers } = useMemo(() => {
    const mainRoadGeo = buildRibbonGeometry(SEDAN_ROAD_POINTS, 6.0, 0.04, true, 160);
    const serviceRoadGeo = buildRibbonGeometry(SHUTTLE_LOOP_POINTS, 3.0, 0.035, true, 140);

    // 4 stone terrace retaining walls stepping down the vineyard hillside
    const wallXs = [-33.5, -24.2, -15.0, -6.0];
    const terraceWalls = wallXs.map((wx) => {
      const pts: Array<[number, number]> = [];
      for (let z = -8; z <= 58; z += 4) {
        pts.push([wx + 0.8 * Math.sin(z * 0.06), z]);
      }
      return buildCurvedWallGeometry(pts, 1.35, 0.42);
    });

    // 5 curved stone amphitheater tier coping arcs around (-20.5, -34)
    const amphitheaterTiers = [6.2, 8.6, 11.0, 13.4, 15.8].map((r) => {
      const pts: Array<[number, number]> = [];
      for (let a = -1.85; a <= 1.85; a += 0.18) {
        pts.push([-20.5 + Math.cos(a) * r, -34.0 + Math.sin(a) * r]);
      }
      return buildCurvedWallGeometry(pts, 0.88, 0.34);
    });

    return { mainRoadGeo, serviceRoadGeo, terraceWalls, amphitheaterTiers };
  }, []);

  // Animate reservoir normal map gently for flowing water reflections
  const waterMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  useFrame((_, delta) => {
    if (materials.waterNormalMap) {
      materials.waterNormalMap.offset.x += delta * 0.015;
      materials.waterNormalMap.offset.y += delta * 0.011;
    }
    if (waterMatRef.current) {
      const targetColor = new THREE.Color(
        solar.nightFactor > 0.5 ? '#0f2030' : solar.goldenFactor > 0.35 ? '#354854' : '#1b4754'
      );
      waterMatRef.current.color.lerp(targetColor, 0.1);
    }
  });

  return (
    <group name="TerrainAndWater">
      {/* Main sculpted terrain */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial
          map={materials.grass.map}
          normalMap={materials.grass.normalMap}
          roughnessMap={materials.grass.roughnessMap}
          vertexColors
          roughness={0.88}
          metalness={0.02}
        />
      </mesh>

      {/* Environmental Solar Exposure Heatmap Overlay */}
      {solarHeatmap && solarHeatmapGeo && (
        <mesh geometry={solarHeatmapGeo} position={[0, 0.05, 0]}>
          <meshBasicMaterial vertexColors transparent opacity={0.48} depthWrite={false} />
        </mesh>
      )}

      {/* Vineyard basalt retaining terrace walls */}
      {terraceWalls.map((geo, idx) => (
        <mesh key={`tw-${idx}`} geometry={geo} material={materials.stoneWall} castShadow receiveShadow />
      ))}

      {/* Amphitheater curved stone riser bands */}
      {amphitheaterTiers.map((geo, idx) => (
        <mesh key={`amp-${idx}`} geometry={geo} material={materials.stoneWall} castShadow receiveShadow />
      ))}

      {/* Estate Approach Road (asphalt) */}
      <mesh geometry={mainRoadGeo} material={materials.asphalt} receiveShadow />

      {/* Hospitality Shuttle Loop / Cobble-Travertine Service Path */}
      <mesh geometry={serviceRoadGeo} material={materials.cobble} receiveShadow />

      {/* Gangapur-Inspired Western Reservoir Backwaters */}
      <mesh position={[-112, 0.0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[175, 360, 1, 1]} />
        <meshPhysicalMaterial
          ref={waterMatRef}
          color="#1b4754"
          roughness={preset.waterReflections ? 0.08 : 0.22}
          metalness={0.14}
          clearcoat={1.0}
          clearcoatRoughness={0.08}
          reflectivity={0.95}
          normalMap={materials.waterNormalMap}
          normalScale={new THREE.Vector2(0.55, 0.55)}
        />
      </mesh>

      {/* Conceptual Rainwater Retention Bioswale Pond (-32, 26) */}
      <mesh position={[-32, 1.58, 26]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[5.4, 32]} />
        <meshPhysicalMaterial
          color="#1e545b"
          roughness={0.07}
          metalness={0.12}
          clearcoat={0.95}
          normalMap={materials.waterNormalMap}
          normalScale={new THREE.Vector2(0.45, 0.45)}
        />
      </mesh>
    </group>
  );
}
