import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useTerraviaStore } from '../state/useTerraviaStore';
import { computeNashikSolarPosition } from '../world/solarGeometry';
import type { TerraviaMaterialSet } from './useTerraviaMaterials';

interface Props {
  materials: TerraviaMaterialSet;
}

/**
 * Main Tasting Pavilion, Conceptual Interior (tasting bar, wine library, oak barrique alcove)
 * and Cantilevered Sunset Viewing Terrace with louvered teak pergola.
 */
export function TastingPavilion({ materials }: Props) {
  const timeOfDay = useTerraviaStore((s) => s.timeOfDay);
  const season = useTerraviaStore((s) => s.season);
  const solarHeatmap = useTerraviaStore((s) => s.envOverlays.solarHeatmap);

  const solar = useMemo(() => computeNashikSolarPosition(timeOfDay, season), [timeOfDay, season]);
  const lampPower = THREE.MathUtils.clamp(solar.nightFactor * 1.4 + solar.goldenFactor * 0.45, 0, 1.4);

  const bistroGltf = useGLTF('/assets/models/terrace_bistro_set.glb');
  const barrelGltf = useGLTF('/assets/models/oak_barrique.glb');

  const bistroClones = useMemo(() => {
    return Array.from({ length: 6 }, () => bistroGltf.scene.clone(true));
  }, [bistroGltf.scene]);

  const barrelClones = useMemo(() => {
    return Array.from({ length: 8 }, () => barrelGltf.scene.clone(true));
  }, [barrelGltf.scene]);

  // Curved tasting bar arc geometry centered at (4.8, 7.80, -1.0)
  const { barBodyGeo, barCounterGeo } = useMemo(() => {
    const outerR = 3.2;
    const innerR = 2.35;
    const arcShape = new THREE.Shape();
    const startA = Math.PI * 0.58;
    const endA = Math.PI * 1.42;
    arcShape.absarc(0, 0, outerR, startA, endA, false);
    arcShape.absarc(0, 0, innerR, endA, startA, true);
    arcShape.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(arcShape, { depth: 0.98, bevelEnabled: false, curveSegments: 32 });
    bodyGeo.rotateX(-Math.PI / 2);

    const counterShape = new THREE.Shape();
    counterShape.absarc(0, 0, outerR + 0.14, startA - 0.03, endA + 0.03, false);
    counterShape.absarc(0, 0, innerR - 0.12, endA + 0.03, startA - 0.03, true);
    counterShape.closePath();
    const counterGeo = new THREE.ExtrudeGeometry(counterShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 32,
    });
    counterGeo.rotateX(-Math.PI / 2);

    return { barBodyGeo: bodyGeo, barCounterGeo: counterGeo };
  }, []);

  // Pitched terracotta roof slope angle (~15.5 deg) spanning x in [-6.2, 16.2], ridge at x=5.0
  const roofHalfRun = 11.4;
  const roofRise = 2.95;
  const roofSlopeAngle = Math.atan2(roofRise, roofHalfRun);
  const roofSlopeLen = Math.hypot(roofHalfRun, roofRise);

  const bistroCoords: Array<[number, number, number]> = [
    [-11.2, 7.75, -12.0],
    [-7.2, 7.75, -12.0],
    [-11.2, 7.75, -7.2],
    [-7.2, 7.75, -7.2],
    [-11.2, 7.75, 4.8],
    [-11.2, 7.75, 10.2],
  ];

  // Wine library bottle positions along east display wall (x = 13.0)
  const bottleDisplayCoords = useMemo(() => {
    const items: Array<[number, number, number]> = [];
    for (const zStart of [-9.0, 3.2]) {
      for (let col = 0; col < 7; col++) {
        for (let row = 0; row < 4; row++) {
          items.push([12.95, 8.65 + row * 0.48, zStart + col * 0.56]);
        }
      }
    }
    return items;
  }, []);

  return (
    <group name="TastingPavilionAndTerrace">
      {/* === 1. TASTING PAVILION STRUCTURAL PLINTH & INTERIOR FLOOR === */}
      {/* Basalt plinth base */}
      <mesh position={[5.0, 7.2, -1.0]} material={materials.stoneWall} castShadow receiveShadow>
        <boxGeometry args={[18.6, 1.2, 22.6]} />
      </mesh>
      {/* Honed travertine terrazzo interior floor slab */}
      <mesh position={[5.0, 7.81, -1.0]} material={materials.terrazzo} receiveShadow>
        <boxGeometry args={[17.8, 0.04, 21.8]} />
      </mesh>

      {/* East Courtyard Ceremonial Basalt Entrance Steps (at x=14.3..15.7, z=-3.8..1.8) */}
      {[0, 1, 2].map((step) => (
        <mesh
          key={`east-step-${step}`}
          position={[14.45 + step * 0.46, 7.68 - step * 0.12, -1.0]}
          material={materials.stoneWall}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.52, 0.14, 6.0]} />
        </mesh>
      ))}

      {/* === 2. PERIMETER ARCHITECTURAL MASONRY PIERS, WALLS & BRONZE GLAZING === */}
      {/* Corner & Structural Masonry Piers (Rough-cast lime plaster + basalt base) */}
      {[
        [-4.0, -12.0], [2.0, -12.0], [8.0, -12.0], [14.0, -12.0],
        [-4.0, 10.0], [2.0, 10.0], [8.0, 10.0], [14.0, 10.0],
        [-4.0, -5.6], [-4.0, 1.6], [14.0, -4.0], [14.0, 2.0],
      ].map(([px, pz], idx) => (
        <group key={`pier-${idx}`} position={[px, 7.8, pz]}>
          <mesh position={[0, 0.45, 0]} material={materials.stoneWall} castShadow receiveShadow>
            <boxGeometry args={[0.74, 0.9, 0.74]} />
          </mesh>
          <mesh position={[0, 2.65, 0]} material={materials.plaster} castShadow receiveShadow>
            <boxGeometry args={[0.64, 3.55, 0.64]} />
          </mesh>
        </group>
      ))}

      {/* Overhead Perimeter Plaster Lintels / Spandrel Fasciae */}
      <mesh position={[5.0, 11.82, -12.0]} material={materials.plaster} castShadow receiveShadow>
        <boxGeometry args={[18.6, 0.85, 0.56]} />
      </mesh>
      <mesh position={[5.0, 11.82, 10.0]} material={materials.plaster} castShadow receiveShadow>
        <boxGeometry args={[18.6, 0.85, 0.56]} />
      </mesh>
      <mesh position={[-4.0, 11.82, -1.0]} material={materials.plaster} castShadow receiveShadow>
        <boxGeometry args={[0.56, 0.85, 22.4]} />
      </mesh>
      <mesh position={[14.0, 11.82, -1.0]} material={materials.plaster} castShadow receiveShadow>
        <boxGeometry args={[0.56, 0.85, 22.4]} />
      </mesh>

      {/* Low Stone Sill Dwarf Walls along North & South Glazed Bays */}
      <mesh position={[5.0, 8.18, -12.0]} material={materials.stoneWall} castShadow receiveShadow>
        <boxGeometry args={[17.6, 0.76, 0.42]} />
      </mesh>
      <mesh position={[5.0, 8.18, 10.0]} material={materials.stoneWall} castShadow receiveShadow>
        <boxGeometry args={[17.6, 0.76, 0.42]} />
      </mesh>
      {/* East Courtyard Articulated Masonry, Recessed Gallery Glazing & Timber Batten Screen */}
      <mesh position={[13.9, 8.2, 6.0]} material={materials.stoneWall} castShadow receiveShadow>
        <boxGeometry args={[0.42, 0.8, 7.6]} />
      </mesh>
      <mesh position={[13.9, 9.95, 6.0]} material={materials.architecturalGlass}>
        <boxGeometry args={[0.06, 2.75, 7.3]} />
      </mesh>
      {Array.from({ length: 14 }, (_, idx) => (
        <mesh
          key={`east-batten-${idx}`}
          position={[14.08, 9.95, 2.6 + idx * 0.52]}
          material={materials.teak}
          castShadow
        >
          <boxGeometry args={[0.09, 2.8, 0.08]} />
        </mesh>
      ))}

      {/* Architectural Bronze Mullions & Glazing — North & South Elevations */}
      {[-12.0, 10.0].map((gz, sideIdx) => (
        <group key={`ns-glaze-${sideIdx}`}>
          {[-1.0, 5.0, 11.0].map((bx, bIdx) => (
            <group key={`bay-${bIdx}`} position={[bx, 9.95, gz]}>
              <mesh material={materials.architecturalGlass}>
                <boxGeometry args={[5.35, 2.9, 0.04]} />
              </mesh>
              {/* Intermediate bronze vertical mullions */}
              {[-1.75, 0, 1.75].map((mx) => (
                <mesh key={mx} position={[mx, 0, 0]} material={materials.bronzeMetal} castShadow>
                  <boxGeometry args={[0.07, 2.95, 0.12]} />
                </mesh>
              ))}
              {/* Horizontal bronze transom */}
              <mesh position={[0, 0.72, 0]} material={materials.bronzeMetal}>
                <boxGeometry args={[5.4, 0.07, 0.12]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* West Terrace Curtain Wall (Open wide portal at z in [-5.2, 1.2]) */}
      {[
        { z: -8.8, len: 6.1 },
        { z: 5.8, len: 8.1 },
      ].map((seg, i) => (
        <group key={`west-glaze-${i}`} position={[-4.0, 9.62, seg.z]}>
          <mesh material={materials.architecturalGlass}>
            <boxGeometry args={[0.04, 3.6, seg.len]} />
          </mesh>
          {[-seg.len * 0.25, seg.len * 0.25].map((mz, mi) => (
            <mesh key={mi} position={[0, 0, mz]} material={materials.bronzeMetal} castShadow>
              <boxGeometry args={[0.12, 3.62, 0.07]} />
            </mesh>
          ))}
          <mesh position={[0, 1.05, 0]} material={materials.bronzeMetal}>
            <boxGeometry args={[0.12, 0.07, seg.len]} />
          </mesh>
        </group>
      ))}

      {/* East Courtyard Glazing North of Portal (z in [-11.5, -4.1]) */}
      <group position={[14.0, 9.62, -7.8]}>
        <mesh material={materials.architecturalGlass}>
          <boxGeometry args={[0.04, 3.6, 7.2]} />
        </mesh>
        {[-2.2, 0, 2.2].map((mz) => (
          <mesh key={mz} position={[0, 0, mz]} material={materials.bronzeMetal} castShadow>
            <boxGeometry args={[0.12, 3.62, 0.07]} />
          </mesh>
        ))}
      </group>

      {/* South Facade Louvered Teak Sun-Shading Screens */}
      {[-1.0, 5.0, 11.0].map((lx, idx) => (
        <group key={`louver-bay-${idx}`} position={[lx, 10.65, 10.42]}>
          {[0, 0.26, 0.52, 0.78].map((ly) => (
            <mesh key={ly} position={[0, ly, 0]} rotation={[0.38, 0, 0]} material={materials.teak} castShadow>
              <boxGeometry args={[5.1, 0.05, 0.28]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* === 3. PITCHED TERRACOTTA ROOF, TIMBER CEILING SOFFIT & EXPOSED STEEL TRUSSES === */}
      {/* Exposed Dark MS Steel Roof Trusses inside Pavilion */}
      {[-9.0, -5.0, -1.0, 3.0, 7.0].map((tz) => (
        <group key={`truss-${tz}`} position={[5.0, 12.15, tz]}>
          <mesh material={materials.bronzeMetal}>
            <boxGeometry args={[17.8, 0.14, 0.14]} />
          </mesh>
          <mesh position={[0, 1.28, 0]} material={materials.bronzeMetal}>
            <boxGeometry args={[0.14, 2.55, 0.14]} />
          </mesh>
          <mesh position={[-4.4, 0.85, 0]} rotation={[0, 0, 0.27]} material={materials.bronzeMetal}>
            <boxGeometry args={[9.2, 0.12, 0.12]} />
          </mesh>
          <mesh position={[4.4, 0.85, 0]} rotation={[0, 0, -0.27]} material={materials.bronzeMetal}>
            <boxGeometry args={[9.2, 0.12, 0.12]} />
          </mesh>
        </group>
      ))}

      {/* West & East Pitched Roof Slopes (Terracotta Barrel Tiles + Timber Soffit) */}
      <group position={[5.0, 13.55, -1.0]}>
        {/* West Slope */}
        <group position={[-roofHalfRun * 0.5, 0, 0]} rotation={[0, 0, roofSlopeAngle]}>
          <mesh position={[0, 0.11, 0]} material={materials.terracotta} castShadow receiveShadow>
            <boxGeometry args={[roofSlopeLen, 0.14, 26.2]} />
          </mesh>
          <mesh position={[0, -0.02, 0]} material={materials.teak} receiveShadow>
            <boxGeometry args={[roofSlopeLen - 0.1, 0.1, 25.8]} />
          </mesh>
          {solarHeatmap && (
            <mesh position={[0, 0.22, 0]}>
              <boxGeometry args={[roofSlopeLen - 0.2, 0.04, 25.8]} />
              <meshBasicMaterial color="#e8792f" transparent opacity={0.45} />
            </mesh>
          )}
        </group>

        {/* East Slope */}
        <group position={[roofHalfRun * 0.5, 0, 0]} rotation={[0, 0, -roofSlopeAngle]}>
          <mesh position={[0, 0.11, 0]} material={materials.terracotta} castShadow receiveShadow>
            <boxGeometry args={[roofSlopeLen, 0.14, 26.2]} />
          </mesh>
          <mesh position={[0, -0.02, 0]} material={materials.teak} receiveShadow>
            <boxGeometry args={[roofSlopeLen - 0.1, 0.1, 25.8]} />
          </mesh>
          {solarHeatmap && (
            <mesh position={[0, 0.22, 0]}>
              <boxGeometry args={[roofSlopeLen - 0.2, 0.04, 25.8]} />
              <meshBasicMaterial color="#f5a623" transparent opacity={0.48} />
            </mesh>
          )}
        </group>

        {/* Terracotta Ridge Cap */}
        <mesh position={[0, 1.56, 0]} material={materials.terracotta} castShadow>
          <boxGeometry args={[0.52, 0.24, 26.4]} />
        </mesh>
      </group>

      {/* === 4. CONCEPTUAL INTERIOR: TASTING BAR, WINE LIBRARY, BARREL ALCOVE & LOUNGE === */}
      {/* Signature Curved Blue-Mosaic & Travertine Tasting Bar + Barstools + Glassware */}
      <group position={[5.2, 7.82, -1.0]}>
        <mesh geometry={barBodyGeo} material={materials.blueMosaic} castShadow receiveShadow />
        <mesh position={[0, 0.98, 0]} geometry={barCounterGeo} material={materials.terrazzo} castShadow receiveShadow />
        {/* Brass foot-rail & warm under-counter LED strip */}
        <mesh position={[-2.6, 0.08, 0]}>
          <boxGeometry args={[0.06, 0.06, 3.8]} />
          <meshStandardMaterial color="#ffd599" emissive="#ffaa44" emissiveIntensity={1.6 + lampPower} />
        </mesh>
        {/* Decanter & crystal tasting glasses along bar counter */}
        {[-1.5, -0.5, 0.5, 1.5].map((dz, gi) => (
          <group key={`bar-glass-${gi}`} position={[-2.75 + Math.abs(dz) * 0.25, 1.08, dz]}>
            <mesh position={[0, 0.08, 0]}>
              <cylinderGeometry args={[0.04, 0.025, 0.16, 12]} />
              <meshPhysicalMaterial color="#eef6f8" roughness={0.05} transmission={0.85} transparent opacity={0.7} />
            </mesh>
            {gi % 2 === 0 && (
              <mesh position={[0.14, 0.12, 0.12]}>
                <cylinderGeometry args={[0.02, 0.05, 0.24, 12]} />
                <meshStandardMaterial color="#2a0d16" roughness={0.15} metalness={0.1} />
              </mesh>
            )}
          </group>
        ))}
        {/* 5 Sculpted Teak & Bronze Counter Stools on West Guest Side */}
        {[-1.8, -0.9, 0.0, 0.9, 1.8].map((sz, si) => {
          const sx = -3.72 + Math.abs(sz) * 0.26;
          return (
            <group key={`stool-${si}`} position={[sx, 0, sz]}>
              <mesh position={[0, 0.36, 0]} material={materials.bronzeMetal} castShadow>
                <cylinderGeometry args={[0.03, 0.18, 0.72, 12]} />
              </mesh>
              <mesh position={[0, 0.73, 0]} material={materials.teak} castShadow>
                <cylinderGeometry args={[0.21, 0.19, 0.06, 16]} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* 5 Suspended Brass & Warm-Glass Pendant Luminaires over Tasting Bar */}
      {[-2.8, -1.9, -1.0, -0.1, 0.8].map((pz, idx) => {
        const px = 2.6 + Math.abs(pz + 1.0) * 0.22;
        return (
          <group key={`pendant-${idx}`} position={[px, 10.65, pz]}>
            <mesh position={[0, 0.85, 0]} material={materials.bronzeMetal}>
              <cylinderGeometry args={[0.012, 0.012, 1.7, 6]} />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.14, 0.19, 0.26, 16]} />
              <meshStandardMaterial
                color="#fff1d8"
                emissive="#ffba66"
                emissiveIntensity={0.8 + lampPower * 1.4}
                roughness={0.25}
              />
            </mesh>
          </group>
        );
      })}

      {/* Backlit East Interior Wine Library & Display Wall */}
      {[-7.3, 4.9].map((wz, wIdx) => (
        <group key={`wine-wall-${wIdx}`} position={[13.15, 9.65, wz]}>
          <mesh material={materials.teak} castShadow receiveShadow>
            <boxGeometry args={[0.45, 3.55, 4.4]} />
          </mesh>
          {/* Warm backlit cove plate */}
          <mesh position={[-0.24, 0.15, 0]}>
            <boxGeometry args={[0.02, 2.8, 3.9]} />
            <meshStandardMaterial color="#f5d5a7" emissive="#e8a254" emissiveIntensity={0.55 + lampPower * 0.65} />
          </mesh>
        </group>
      ))}
      {bottleDisplayCoords.map((pos, idx) => (
        <mesh key={`btl-${idx}`} position={pos} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.045, 0.3, 8]} />
          <meshStandardMaterial color={idx % 3 === 0 ? '#1b3b24' : '#26141a'} roughness={0.2} metalness={0.1} />
        </mesh>
      ))}

      {/* Cradled Oak Barriques inside Southeast Cellar Alcove */}
      {barrelClones.map((clone, idx) => {
        const col = idx % 4;
        const tier = Math.floor(idx / 4);
        return (
          <primitive
            key={`interior-barrique-${idx}`}
            object={clone}
            position={[8.4 + col * 1.15, 7.95 + tier * 0.98, 6.8]}
            rotation={[0, 0, Math.PI / 2]}
          />
        );
      })}

      {/* Western Glass-Side Lounge Seating Booths */}
      {[-7.2, 5.2].map((lz, lIdx) => (
        <group key={`lounge-${lIdx}`} position={[-1.4, 7.82, lz]}>
          {/* Travertine low coffee table */}
          <mesh position={[0, 0.22, 0]} material={materials.terrazzo} castShadow receiveShadow>
            <cylinderGeometry args={[0.55, 0.42, 0.42, 20]} />
          </mesh>
          {/* Two linen lounge chairs */}
          {[-1.1, 1.1].map((dz, ci) => (
            <group key={ci} position={[0, 0, dz]}>
              <mesh position={[0, 0.24, 0]} material={materials.teak} castShadow>
                <boxGeometry args={[0.85, 0.14, 0.85]} />
              </mesh>
              <mesh position={[0, 0.38, 0]} castShadow>
                <boxGeometry args={[0.78, 0.18, 0.78]} />
                <meshStandardMaterial color="#d8cfc0" roughness={0.88} />
              </mesh>
              <mesh position={[0.32, 0.62, 0]} castShadow>
                <boxGeometry args={[0.18, 0.44, 0.78]} />
                <meshStandardMaterial color="#d8cfc0" roughness={0.88} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Interior Warm Architectural Lighting (scales smoothly with evening/night) */}
      <pointLight
        position={[4.5, 11.1, -1.0]}
        color="#ffbe73"
        intensity={4.5 + lampPower * 18}
        distance={24}
        decay={1.8}
      />
      <pointLight
        position={[10.8, 10.6, 5.5]}
        color="#ffa852"
        intensity={2.5 + lampPower * 12}
        distance={16}
        decay={1.8}
      />

      {/* === 5. CANTILEVERED SUNSET VIEWING TERRACE & PERGOLA === */}
      {/* Structural Cantilevered Steel Support Beams */}
      {[-14.5, -10.5, -6.5, -2.5, 1.5, 5.5, 9.5, 13.0].map((bz) => (
        <mesh key={`cbeam-${bz}`} position={[-9.0, 7.42, bz]} material={materials.bronzeMetal} castShadow>
          <boxGeometry args={[10.4, 0.32, 0.22]} />
        </mesh>
      ))}
      {/* Seasoned Teak Terrace Deck (x in [-14, -4], z in [-16, 14]) */}
      <mesh position={[-9.0, 7.68, -1.0]} material={materials.teak} castShadow receiveShadow>
        <boxGeometry args={[10.2, 0.14, 30.2]} />
      </mesh>
      {/* Stone Terrace Perimeter Coping Edge */}
      <mesh position={[-14.05, 7.68, -1.0]} material={materials.stoneWall} receiveShadow>
        <boxGeometry args={[0.25, 0.22, 30.4]} />
      </mesh>

      {/* Frameless Laminated Glass Balustrades */}
      <mesh position={[-14.0, 8.28, -1.0]} material={materials.architecturalGlass}>
        <boxGeometry args={[0.04, 1.05, 29.8]} />
      </mesh>
      <mesh position={[-14.0, 8.82, -1.0]} material={materials.bronzeMetal}>
        <boxGeometry args={[0.07, 0.05, 30.0]} />
      </mesh>
      <mesh position={[-9.0, 8.28, -16.0]} material={materials.architecturalGlass}>
        <boxGeometry args={[10.0, 1.05, 0.04]} />
      </mesh>
      <mesh position={[-9.0, 8.82, -16.0]} material={materials.bronzeMetal}>
        <boxGeometry args={[10.0, 0.05, 0.07]} />
      </mesh>

      {/* Sculpted Teak Pergola Canopy over North Sunset Terrace (z in [-14.8, -1.4]) */}
      <group name="TerracePergola">
        {[-13.3, -4.5].map((px, ci) =>
          [-14.4, -10.0, -5.6, -1.4].map((pz, ri) => (
            <mesh key={`pp-${ci}-${ri}`} position={[px, 9.25, pz]} material={materials.teak} castShadow>
              <boxGeometry args={[0.22, 3.0, 0.22]} />
            </mesh>
          ))
        )}
        {/* Main longitudinal beams */}
        {[-13.3, -4.5].map((px, i) => (
          <mesh key={`pb-${i}`} position={[px, 10.78, -7.9]} material={materials.teak} castShadow>
            <boxGeometry args={[0.26, 0.24, 14.0]} />
          </mesh>
        ))}
        {/* 22 crisp cross-purlins casting dramatic rhythmic sunlight stripes */}
        {Array.from({ length: 22 }, (_, i) => {
          const pz = -14.6 + i * 0.64;
          return (
            <mesh key={`purlin-${i}`} position={[-8.9, 10.96, pz]} material={materials.teak} castShadow>
              <boxGeometry args={[9.7, 0.14, 0.08]} />
            </mesh>
          );
        })}
        {/* Warm Festoon Pergola Bulbs */}
        {[-13.0, -9.8, -6.6, -3.4].map((bz, i) => (
          <mesh key={`festoon-${i}`} position={[-8.9, 10.62, bz]}>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshStandardMaterial
              color="#ffe6ba"
              emissive="#ffaa44"
              emissiveIntensity={0.4 + lampPower * 2.2}
            />
          </mesh>
        ))}
        {lampPower > 0.15 && (
          <pointLight position={[-8.9, 10.2, -8.0]} color="#ffb25e" intensity={lampPower * 8} distance={18} decay={2} />
        )}
      </group>

      {/* Outdoor Terrace Bistro Sets */}
      {bistroClones.map((clone, idx) => (
        <primitive key={`bistro-${idx}`} object={clone} position={bistroCoords[idx]} rotation={[0, idx * 0.5, 0]} />
      ))}

      {/* South Terrace Basalt Steps leading down toward Vineyard Walk */}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh
          key={`terrace-step-${i}`}
          position={[-9.0, 7.6 - i * 0.24, 14.3 + i * 0.65]}
          material={materials.stoneWall}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[5.4, 0.28, 0.72]} />
        </mesh>
      ))}
    </group>
  );
}
