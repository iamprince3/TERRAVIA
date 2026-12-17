import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useTerraviaStore, QUALITY_PRESETS } from '../state/useTerraviaStore';
import { getShorelineX, getTerrainHeight } from '../world/terrainMath';
import type { TerraviaMaterialSet } from './useTerraviaMaterials';

interface Props {
  materials: TerraviaMaterialSet;
}

/** Deterministic PRNG so foliage placement never jitters across renders. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Inject smooth GPU wind sway into standard/alpha materials via onBeforeCompile. */
function applyWindShader(
  mat: THREE.MeshStandardMaterial,
  uniformRef: { uTime: { value: number }; uWind: { value: number } },
  swayHeightFactor: number,
  key: string
) {
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniformRef.uTime;
    shader.uniforms.uWind = uniformRef.uWind;
    shader.vertexShader =
      `uniform float uTime;\nuniform float uWind;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       #ifdef USE_INSTANCING
         vec3 worldAnchor = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
       #else
         vec3 worldAnchor = vec3(0.0);
       #endif
       float hMask = clamp((position.y + 0.35) * ${swayHeightFactor.toFixed(2)}, 0.0, 1.4);
       float phase = uTime * 1.45 + worldAnchor.x * 0.21 + worldAnchor.z * 0.17;
       transformed.x += sin(phase) * 0.055 * uWind * hMask;
       transformed.z += cos(phase * 0.82) * 0.042 * uWind * hMask;`
    );
  };
}

export function VegetationAndVineyards({ materials }: Props) {
  const qualityTier = useTerraviaStore((s) => s.qualityTier);
  const season = useTerraviaStore((s) => s.season);
  const reducedMotion = useTerraviaStore((s) => s.reducedMotion);
  const preset = QUALITY_PRESETS[qualityTier];

  const windUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWind: { value: reducedMotion ? 0.15 : 1.0 },
    }),
    []
  );

  useFrame((_, delta) => {
    windUniforms.uTime.value += Math.min(delta, 0.05);
    windUniforms.uWind.value = reducedMotion ? 0.12 : season === 'monsoon' ? 1.55 : 1.0;
  });

  // Load articulated GLB trellis bay (post + gnarled vine trunk + grapes)
  const trellisGltf = useGLTF('/assets/models/vineyard_trellis_bay.glb');

  const trellisPrims = useMemo(() => {
    const meshes: Array<{ geometry: THREE.BufferGeometry; material: THREE.Material }> = [];
    trellisGltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        meshes.push({ geometry: m.geometry, material: m.material as THREE.Material });
      }
    });
    return meshes;
  }, [trellisGltf.scene]);

  // Vineyard trellis bay transforms across terraced western slopes
  const vinePositions = useMemo(() => {
    const items: Array<{ x: number; y: number; z: number; rotY: number; scale: number }> = [];
    const rand = mulberry32(1999);
    const rowStep = preset.vineRowStep;
    const xCols: number[] = [];
    for (let x = -38.5; x <= -7.2; x += 2.75 * rowStep) {
      // Leave clean breathing gap around terrace retaining walls
      if (Math.abs(x - -33.5) < 1.1 || Math.abs(x - -24.2) < 1.1 || Math.abs(x - -15.0) < 1.1) {
        continue;
      }
      xCols.push(x);
    }

    for (const x of xCols) {
      for (let z = -6.0; z <= 56.0; z += 2.05) {
        // Skip retention pond & service road corridor
        if (Math.hypot((x - -32.0) / 8.8, (z - 26.0) / 6.8) < 1.0) continue;
        if (z > 19.5 && z < 24.5 && x > -19.5) continue;
        if (x < getShorelineX(z) + 2.6) continue;
        const y = getTerrainHeight(x, z);
        items.push({
          x,
          y,
          z,
          rotY: (rand() - 0.5) * 0.06,
          scale: 0.94 + rand() * 0.14,
        });
      }
    }
    return items;
  }, [preset.vineRowStep]);

  // Leaf cluster card geometry (crossed angled planes for volumetric vine foliage)
  const vineLeafGeo = useMemo(() => {
    const p1 = new THREE.PlaneGeometry(1.15, 0.86);
    p1.translate(0, 1.12, 0);
    const p2 = new THREE.PlaneGeometry(1.12, 0.84);
    p2.rotateY(Math.PI * 0.34);
    p2.translate(0.14, 1.18, 0.25);
    const p3 = new THREE.PlaneGeometry(1.08, 0.82);
    p3.rotateY(-Math.PI * 0.38);
    p3.translate(-0.14, 1.15, -0.25);

    const geometries = [p1, p2, p3];
    const totalVerts = geometries.reduce((acc, g) => acc + g.attributes.position.count, 0);
    const pos = new Float32Array(totalVerts * 3);
    const nrm = new Float32Array(totalVerts * 3);
    const uv = new Float32Array(totalVerts * 2);
    const indices: number[] = [];

    let vOffset = 0;
    for (const g of geometries) {
      const gp = g.attributes.position as THREE.BufferAttribute;
      const gn = g.attributes.normal as THREE.BufferAttribute;
      const gu = g.attributes.uv as THREE.BufferAttribute;
      pos.set(gp.array as Float32Array, vOffset * 3);
      nrm.set(gn.array as Float32Array, vOffset * 3);
      uv.set(gu.array as Float32Array, vOffset * 2);
      if (g.index) {
        const idxArr = g.index.array;
        for (let i = 0; i < idxArr.length; i++) {
          indices.push(idxArr[i] + vOffset);
        }
      }
      vOffset += gp.count;
      g.dispose();
    }

    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    merged.setIndex(indices);
    return merged;
  }, []);

  const vineLeafMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      map: materials.foliageVineMap,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.72,
      color: new THREE.Color(season === 'summer_dry' ? '#8ea04d' : '#7ba444'),
    });
    applyWindShader(m, windUniforms, 0.85, 'vine-leaf-wind');
    return m;
  }, [materials.foliageVineMap, season, windUniforms]);

  // Ref assignments for vine trellis + canopy leaf instanced meshes
  const trellisMeshRefs = useRef<Array<THREE.InstancedMesh | null>>([]);
  const vineLeafRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const rand = mulberry32(4242);

    vinePositions.forEach((vp, idx) => {
      dummy.position.set(vp.x, vp.y, vp.z);
      dummy.rotation.set(0, vp.rotY, 0);
      dummy.scale.setScalar(vp.scale);
      dummy.updateMatrix();

      trellisMeshRefs.current.forEach((im) => {
        if (im) im.setMatrixAt(idx, dummy.matrix);
      });

      if (vineLeafRef.current) {
        vineLeafRef.current.setMatrixAt(idx, dummy.matrix);
        col.setHSL(0.24 + (rand() - 0.5) * 0.04, 0.48, 0.44 + (rand() - 0.5) * 0.08);
        vineLeafRef.current.setColorAt(idx, col);
      }
    });

    trellisMeshRefs.current.forEach((im) => {
      if (im) {
        im.instanceMatrix.needsUpdate = true;
        im.computeBoundingSphere();
      }
    });
    if (vineLeafRef.current) {
      vineLeafRef.current.instanceMatrix.needsUpdate = true;
      if (vineLeafRef.current.instanceColor) vineLeafRef.current.instanceColor.needsUpdate = true;
      vineLeafRef.current.computeBoundingSphere();
    }
  }, [vinePositions]);

  // === BROADLEAF SAHYADRI SHADE TREES & APPROACH CYPRESSES ===
  const treeCoords = useMemo(() => {
    const spots: Array<{ x: number; z: number; scale: number; kind: 'broadleaf' | 'cypress' }> = [
      // Approach Avenue Cypresses & Broadleaf Canopy Trees
      { x: 52, z: -2, scale: 1.15, kind: 'cypress' },
      { x: 64, z: 2, scale: 1.25, kind: 'cypress' },
      { x: 76, z: 6, scale: 1.18, kind: 'cypress' },
      { x: 88, z: 11, scale: 1.28, kind: 'cypress' },
      { x: 52, z: 16, scale: 1.22, kind: 'cypress' },
      { x: 66, z: 21, scale: 1.15, kind: 'cypress' },
      { x: 80, z: 26, scale: 1.25, kind: 'cypress' },
      { x: 46, z: -12, scale: 1.35, kind: 'broadleaf' },
      { x: 58, z: -14, scale: 1.45, kind: 'broadleaf' },
      { x: 48, z: 24, scale: 1.4, kind: 'broadleaf' },
      { x: 42, z: 34, scale: 1.35, kind: 'broadleaf' },
      // Amphitheater perimeter shade trees
      { x: -5, z: -32, scale: 1.35, kind: 'broadleaf' },
      { x: -12, z: -49, scale: 1.5, kind: 'broadleaf' },
      { x: -28, z: -51, scale: 1.42, kind: 'broadleaf' },
      { x: -37, z: -38, scale: 1.25, kind: 'broadleaf' },
      { x: -38, z: -20, scale: 1.22, kind: 'broadleaf' },
      // Courtyard & lakeside specimen trees
      { x: 16, z: -18, scale: 1.15, kind: 'broadleaf' },
      { x: -19, z: -16, scale: 1.18, kind: 'broadleaf' },
      { x: -34, z: 36, scale: 1.3, kind: 'broadleaf' },
      { x: -24, z: 64, scale: 1.45, kind: 'broadleaf' },
      { x: 4, z: 42, scale: 1.4, kind: 'broadleaf' },
      { x: 22, z: 40, scale: 1.32, kind: 'broadleaf' },
      { x: 38, z: -26, scale: 1.35, kind: 'broadleaf' },
      { x: -41, z: 5, scale: 1.15, kind: 'broadleaf' },
    ];
    return spots.map((s) => ({ ...s, y: getTerrainHeight(s.x, s.z) }));
  }, []);

  // Multi-branch organic tree trunk geometry + foliage canopy cards
  const { broadleafTrunkGeo, broadleafLeafGeo, cypressTrunkGeo, cypressLeafGeo } = useMemo(() => {
    const rand = mulberry32(8080);

    // Build tapered 4-limb broadleaf trunk
    const limbSpecs: Array<[THREE.Vector3, THREE.Vector3, number, number]> = [
      [new THREE.Vector3(0, -0.3, 0), new THREE.Vector3(0, 2.7, 0), 0.34, 0.21],
      [new THREE.Vector3(0, 2.3, 0), new THREE.Vector3(1.4, 4.4, 0.8), 0.17, 0.08],
      [new THREE.Vector3(0, 2.4, 0), new THREE.Vector3(-1.3, 4.5, 0.9), 0.16, 0.08],
      [new THREE.Vector3(0, 2.5, 0), new THREE.Vector3(0.4, 4.6, -1.5), 0.16, 0.08],
      [new THREE.Vector3(0, 2.7, 0), new THREE.Vector3(-0.6, 5.2, -0.2), 0.15, 0.07],
    ];
    const trunkPos: number[] = [];
    const trunkNrm: number[] = [];
    const trunkIdx: number[] = [];
    let tOff = 0;

    for (const [p0, p1, r0, r1] of limbSpecs) {
      const len = p0.distanceTo(p1);
      const cyl = new THREE.CylinderGeometry(r1, r0, len, 7);
      const mid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5);
      const dir = new THREE.Vector3().subVectors(p1, p0).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      const mat4 = new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1));
      cyl.applyMatrix4(mat4);
      const gp = cyl.attributes.position as THREE.BufferAttribute;
      const gn = cyl.attributes.normal as THREE.BufferAttribute;
      for (let i = 0; i < gp.count; i++) {
        trunkPos.push(gp.getX(i), gp.getY(i), gp.getZ(i));
        trunkNrm.push(gn.getX(i), gn.getY(i), gn.getZ(i));
      }
      if (cyl.index) {
        for (let i = 0; i < cyl.index.count; i++) trunkIdx.push(cyl.index.getX(i) + tOff);
      }
      tOff += gp.count;
      cyl.dispose();
    }
    const broadleafTrunkGeo = new THREE.BufferGeometry();
    broadleafTrunkGeo.setAttribute('position', new THREE.Float32BufferAttribute(trunkPos, 3));
    broadleafTrunkGeo.setAttribute('normal', new THREE.Float32BufferAttribute(trunkNrm, 3));
    broadleafTrunkGeo.setIndex(trunkIdx);

    // Broadleaf canopy: 26 overlapping botanical leaf cards arranged organically
    const lPos: number[] = [];
    const lNrm: number[] = [];
    const lUv: number[] = [];
    const lIdx: number[] = [];
    let lOff = 0;
    for (let k = 0; k < 26; k++) {
      const phi = rand() * Math.PI * 2;
      const rad = 0.6 + rand() * 2.1;
      const cx = Math.cos(phi) * rad;
      const cz = Math.sin(phi) * rad;
      const cy = 4.2 + rand() * 2.1 - rad * 0.25;
      const card = new THREE.PlaneGeometry(2.3 + rand() * 0.9, 2.1 + rand() * 0.8);
      card.rotateX((rand() - 0.5) * 1.1);
      card.rotateY(rand() * Math.PI * 2);
      card.rotateZ((rand() - 0.5) * 0.6);
      card.translate(cx, cy, cz);

      const gp = card.attributes.position as THREE.BufferAttribute;
      const gn = card.attributes.normal as THREE.BufferAttribute;
      const gu = card.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < gp.count; i++) {
        lPos.push(gp.getX(i), gp.getY(i), gp.getZ(i));
        lNrm.push(gn.getX(i), gn.getY(i), gn.getZ(i));
        lUv.push(gu.getX(i), gu.getY(i));
      }
      if (card.index) {
        for (let i = 0; i < card.index.count; i++) lIdx.push(card.index.getX(i) + lOff);
      }
      lOff += gp.count;
      card.dispose();
    }
    const broadleafLeafGeo = new THREE.BufferGeometry();
    broadleafLeafGeo.setAttribute('position', new THREE.Float32BufferAttribute(lPos, 3));
    broadleafLeafGeo.setAttribute('normal', new THREE.Float32BufferAttribute(lNrm, 3));
    broadleafLeafGeo.setAttribute('uv', new THREE.Float32BufferAttribute(lUv, 2));
    broadleafLeafGeo.setIndex(lIdx);

    // Cypress trunk + tapered slender column of overlapping leaf tufts
    const cypressTrunkGeo = new THREE.CylinderGeometry(0.08, 0.18, 6.2, 7);
    cypressTrunkGeo.translate(0, 3.0, 0);

    const cPos: number[] = [];
    const cNrm: number[] = [];
    const cUv: number[] = [];
    const cIdx: number[] = [];
    let cOff = 0;
    for (let k = 0; k < 18; k++) {
      const h = 1.4 + (k / 17) * 5.6;
      const taper = 1.0 - (k / 19) * 0.68;
      const card = new THREE.PlaneGeometry(1.45 * taper, 1.55 * taper);
      card.rotateY((k * 1.15) % (Math.PI * 2));
      card.rotateX((rand() - 0.5) * 0.35);
      card.translate((rand() - 0.5) * 0.18, h, (rand() - 0.5) * 0.18);

      const gp = card.attributes.position as THREE.BufferAttribute;
      const gn = card.attributes.normal as THREE.BufferAttribute;
      const gu = card.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < gp.count; i++) {
        cPos.push(gp.getX(i), gp.getY(i), gp.getZ(i));
        cNrm.push(gn.getX(i), gn.getY(i), gn.getZ(i));
        cUv.push(gu.getX(i), gu.getY(i));
      }
      if (card.index) {
        for (let i = 0; i < card.index.count; i++) cIdx.push(card.index.getX(i) + cOff);
      }
      cOff += gp.count;
      card.dispose();
    }
    const cypressLeafGeo = new THREE.BufferGeometry();
    cypressLeafGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
    cypressLeafGeo.setAttribute('normal', new THREE.Float32BufferAttribute(cNrm, 3));
    cypressLeafGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
    cypressLeafGeo.setIndex(cIdx);

    return { broadleafTrunkGeo, broadleafLeafGeo, cypressTrunkGeo, cypressLeafGeo };
  }, []);

  const treeLeafMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      map: materials.foliageTreeMap,
      alphaTest: 0.44,
      side: THREE.DoubleSide,
      roughness: 0.78,
      color: new THREE.Color('#668749'),
    });
    applyWindShader(m, windUniforms, 0.35, 'tree-leaf-wind');
    return m;
  }, [materials.foliageTreeMap, windUniforms]);

  const barkMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#453528', roughness: 0.94 }),
    []
  );

  // === BOUGAINVILLEA ACCENTS OVER GATEHOUSE & COURTYARD PLANTERS ===
  const bougCoords: Array<[number, number, number]> = [
    [39.8, 12.1, -0.8],
    [39.8, 12.1, 9.8],
    [16.8, 8.2, 4.5],
    [16.8, 8.2, 13.8],
    [31.5, 8.2, 14.0],
    [-4.2, 8.4, 12.8],
  ];

  // === INSTANCED MEADOW GRASS BLADES ===
  const grassGeo = useMemo(() => {
    // 3 slender angled meadow blades forming a delicate natural grass tuft
    const geo = new THREE.BufferGeometry();
    const verts = new Float32Array([
      -0.016, 0.0, 0.0, 0.016, 0.0, 0.0, 0.005, 0.21, 0.025,
      -0.012, 0.0, -0.012, 0.012, 0.0, 0.012, -0.032, 0.17, -0.018,
      0.010, 0.0, -0.012, -0.010, 0.0, 0.012, 0.030, 0.16, 0.022,
    ]);
    const nrms = new Float32Array([
      0, 0.55, 0.84, 0, 0.55, 0.84, 0, 0.55, 0.84,
      0.84, 0.55, 0, 0.84, 0.55, 0, 0.84, 0.55, 0,
      -0.6, 0.55, 0.58, -0.6, 0.55, 0.58, -0.6, 0.55, 0.58,
    ]);
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrms, 3));
    return geo;
  }, []);

  const grassMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      color: new THREE.Color(season === 'monsoon' ? '#4f7a30' : '#657a37'),
      roughness: 0.82,
      side: THREE.DoubleSide,
    });
    applyWindShader(m, windUniforms, 2.2, 'meadow-grass-wind');
    return m;
  }, [season, windUniforms]);

  const grassRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (!grassRef.current) return;
    const rand = mulberry32(9911);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    let placed = 0;
    let attempts = 0;

    while (placed < preset.grassCount && attempts < preset.grassCount * 4) {
      attempts++;
      const x = -46 + rand() * 116;
      const z = -66 + rand() * 136;
      // Exclude paved courtyard, building interior, and lake water
      if (x > 13 && x < 39 && z > -13 && z < 34) continue;
      if (x > -15 && x < 15 && z > -16 && z < 15) continue;
      if (x < getShorelineX(z) + 1.4) continue;
      // Exclude gravel road & driveway bands lightly
      if (Math.abs(z - 4.5) < 4.2 && x > 22) continue;

      const y = getTerrainHeight(x, z);
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      const s = 0.75 + rand() * 0.9;
      dummy.scale.set(s, s * (0.85 + rand() * 0.5), s);
      dummy.updateMatrix();
      grassRef.current.setMatrixAt(placed, dummy.matrix);

      col.setHSL(0.24 + (rand() - 0.5) * 0.05, 0.44, 0.36 + rand() * 0.14);
      grassRef.current.setColorAt(placed, col);
      placed++;
    }

    grassRef.current.count = placed;
    grassRef.current.instanceMatrix.needsUpdate = true;
    if (grassRef.current.instanceColor) grassRef.current.instanceColor.needsUpdate = true;
    grassRef.current.computeBoundingSphere();
  }, [preset.grassCount]);

  const broadleafTrees = treeCoords.filter((t) => t.kind === 'broadleaf');
  const cypressTrees = treeCoords.filter((t) => t.kind === 'cypress');

  return (
    <group name="VegetationAndVineyards">
      {/* Instanced GLB Vineyard Trellises (Posts, Wires, Woody Trunks, Grapes) */}
      {trellisPrims.map((prim, pIdx) => (
        <instancedMesh
          key={`trellis-prim-${pIdx}`}
          ref={(el) => {
            trellisMeshRefs.current[pIdx] = el;
          }}
          args={[prim.geometry, prim.material, vinePositions.length]}
          castShadow
          receiveShadow
        />
      ))}

      {/* Instanced Wind-Swayed Grapevine Foliage Canopies */}
      <instancedMesh
        ref={vineLeafRef}
        args={[vineLeafGeo, vineLeafMat, vinePositions.length]}
        castShadow
        receiveShadow
      />

      {/* Sahyadri Broadleaf Shade Trees */}
      {broadleafTrees.map((t, idx) => (
        <group key={`bl-tree-${idx}`} position={[t.x, t.y, t.z]} scale={t.scale}>
          <mesh geometry={broadleafTrunkGeo} material={barkMat} castShadow receiveShadow />
          <mesh geometry={broadleafLeafGeo} material={treeLeafMat} castShadow receiveShadow />
        </group>
      ))}

      {/* Approach Avenue Mediterranean Cypresses */}
      {cypressTrees.map((t, idx) => (
        <group key={`cy-tree-${idx}`} position={[t.x, t.y, t.z]} scale={t.scale}>
          <mesh geometry={cypressTrunkGeo} material={barkMat} castShadow />
          <mesh geometry={cypressLeafGeo} material={treeLeafMat} castShadow />
        </group>
      ))}

      {/* Flowering Bougainvillea Planters & Gatehouse Creepers */}
      {bougCoords.map(([bx, by, bz], idx) => (
        <group key={`boug-${idx}`} position={[bx, by, bz]}>
          <mesh position={[0, -0.25, 0]} material={materials.terracotta} castShadow>
            <cylinderGeometry args={[0.52, 0.38, 0.56, 12]} />
          </mesh>
          {[0, 0.9, 1.8, 2.7].map((ang, ai) => (
            <mesh key={ai} position={[0, 0.35, 0]} rotation={[0.15, ang, 0]}>
              <planeGeometry args={[1.35, 1.1]} />
              <meshStandardMaterial
                map={materials.foliageBougMap}
                alphaTest={0.42}
                side={THREE.DoubleSide}
                roughness={0.75}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Instanced Meadow Grass Blades */}
      <instancedMesh
        ref={grassRef}
        args={[grassGeo, grassMat, preset.grassCount]}
        receiveShadow
      />
    </group>
  );
}
