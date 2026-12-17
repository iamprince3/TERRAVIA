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
 * Heritage Cobble Courtyard, Arrival Basalt Portal, Adaptive-Reuse Barrel Winery Wing,
 * Simulated Rooftop Solar PV Arrays, and Organic Amphitheater Acoustic Stage.
 */
export function CourtyardAndWinery({ materials }: Props) {
  const timeOfDay = useTerraviaStore((s) => s.timeOfDay);
  const season = useTerraviaStore((s) => s.season);
  const solarHeatmap = useTerraviaStore((s) => s.envOverlays.solarHeatmap);

  const solar = useMemo(() => computeNashikSolarPosition(timeOfDay, season), [timeOfDay, season]);
  const lampPower = THREE.MathUtils.clamp(solar.nightFactor * 1.5 + solar.goldenFactor * 0.5, 0, 1.5);

  const fountainGltf = useGLTF('/assets/models/heritage_fountain.glb');
  const bollardGltf = useGLTF('/assets/models/architectural_bollard.glb');
  const solarModuleGltf = useGLTF('/assets/models/solar_pv_module.glb');

  const bollardCoords: Array<[number, number, number]> = [
    [17.5, 7.43, 5.2],
    [17.5, 7.43, 14.5],
    [27.2, 7.43, 14.5],
    [35.2, 7.43, 9.2],
    [35.2, 7.43, -0.5],
    [28.0, 7.43, -6.5],
    [18.5, 7.43, -9.2],
    [-16.2, 6.2, 16.5],
    [-16.2, 6.2, 26.0],
  ];

  const bollardClones = useMemo(
    () => bollardCoords.map(() => bollardGltf.scene.clone(true)),
    [bollardGltf.scene]
  );

  // Solar PV arrays tilted 18 degrees on the Winery Wing roof & Pergola Carport
  const winerySolarModules = useMemo(() => {
    const items: Array<{ pos: [number, number, number]; clone: THREE.Object3D }> = [];
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 6; col++) {
        items.push({
          pos: [21.5 + col * 2.25, 11.75 + row * 0.25, 19.2 + row * 1.4],
          clone: solarModuleGltf.scene.clone(true),
        });
      }
    }
    return items;
  }, [solarModuleGltf.scene]);

  const carportSolarModules = useMemo(() => {
    const items: Array<{ pos: [number, number, number]; clone: THREE.Object3D }> = [];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        items.push({
          pos: [27.5 + col * 2.25, 10.95 + row * 0.32, -11.5 + row * 1.35],
          clone: solarModuleGltf.scene.clone(true),
        });
      }
    }
    return items;
  }, [solarModuleGltf.scene]);

  return (
    <group name="CourtyardAndWinery">
      {/* === 1. COBBLESTONE HERITAGE COURTYARD & LIMESTONE FOUNTAIN === */}
      <mesh position={[24.0, 7.41, 6.0]} material={materials.cobble} receiveShadow>
        <boxGeometry args={[22.0, 0.14, 29.0]} />
      </mesh>
      {/* Carved Limestone Heritage Fountain at (22.2, 7.45, 11.0) */}
      <primitive object={fountainGltf.scene} position={[22.2, 7.46, 11.0]} />
      {lampPower > 0.1 && (
        <pointLight position={[22.2, 9.2, 11.0]} color="#ffd59a" intensity={lampPower * 6.5} distance={14} decay={2} />
      )}

      {/* === 2. ARRIVAL BASALT GATEHOUSE PORTAL (x=39.8, z=4.5) === */}
      <group position={[39.8, 7.4, 4.5]}>
        {/* North & South Stone Masonry Gate Piers */}
        <mesh position={[0, 2.25, -5.8]} material={materials.stoneWall} castShadow receiveShadow>
          <boxGeometry args={[1.6, 4.5, 1.8]} />
        </mesh>
        <mesh position={[0, 2.25, 5.8]} material={materials.stoneWall} castShadow receiveShadow>
          <boxGeometry args={[1.6, 4.5, 1.8]} />
        </mesh>
        {/* Plaster Caps */}
        <mesh position={[0, 4.6, -5.8]} material={materials.plaster} castShadow>
          <boxGeometry args={[1.85, 0.24, 2.05]} />
        </mesh>
        <mesh position={[0, 4.6, 5.8]} material={materials.plaster} castShadow>
          <boxGeometry args={[1.85, 0.24, 2.05]} />
        </mesh>
        {/* Heavy Teak Gatehouse Pergola Beams spanning over arrival driveway */}
        <mesh position={[-0.45, 4.75, 0]} material={materials.teak} castShadow>
          <boxGeometry args={[0.28, 0.34, 14.2]} />
        </mesh>
        <mesh position={[0.45, 4.75, 0]} material={materials.teak} castShadow>
          <boxGeometry args={[0.28, 0.34, 14.2]} />
        </mesh>
        {Array.from({ length: 13 }, (_, i) => (
          <mesh key={`gbeam-${i}`} position={[0, 4.98, -6.0 + i * 1.0]} material={materials.teak} castShadow>
            <boxGeometry args={[2.6, 0.16, 0.12]} />
          </mesh>
        ))}
      </group>

      {/* === 3. ADAPTIVE-REUSE BARREL WINERY WING & SOLAR ROOFTOP === */}
      <group name="SolarWineryWing">
        {/* Main stone & rough-cast plaster envelope (x in [18, 36], z in [15, 32]) */}
        <mesh position={[27.0, 9.25, 23.5]} material={materials.plaster} castShadow receiveShadow>
          <boxGeometry args={[18.0, 3.8, 16.5]} />
        </mesh>
        {/* Lower basalt plinth band */}
        <mesh position={[27.0, 7.85, 23.5]} material={materials.stoneWall} castShadow receiveShadow>
          <boxGeometry args={[18.3, 1.0, 16.8]} />
        </mesh>
        {/* Courtyard-facing Arched Arcade Piers & Glazed Cellar Portals (North facade z=15.1) */}
        {[20.0, 23.5, 27.0, 30.5, 34.0].map((ax, i) => (
          <mesh key={`arcade-${i}`} position={[ax, 9.25, 14.8]} material={materials.stoneWall} castShadow receiveShadow>
            <boxGeometry args={[0.9, 3.8, 0.9]} />
          </mesh>
        ))}
        {/* Warm recessed glazed portals along barrel cellar wall */}
        {[21.75, 25.25, 28.75, 32.25].map((gx, i) => (
          <mesh key={`cellar-win-${i}`} position={[gx, 9.0, 15.22]} material={materials.architecturalGlass}>
            <boxGeometry args={[2.3, 2.35, 0.08]} />
          </mesh>
        ))}

        {/* Insulated MS-Purlin Sloped Winery Roof tilted gently South */}
        <mesh position={[27.0, 11.45, 23.5]} rotation={[0.14, 0, 0]} material={materials.bronzeMetal} castShadow receiveShadow>
          <boxGeometry args={[19.4, 0.22, 18.0]} />
        </mesh>

        {/* Conceptual Tilted Mono-PERC Rooftop Solar PV Array */}
        {winerySolarModules.map((mod, idx) => (
          <primitive
            key={`winery-pv-${idx}`}
            object={mod.clone}
            position={mod.pos}
            rotation={[0.31, 0, 0]}
          />
        ))}
        {solarHeatmap && (
          <mesh position={[27.2, 12.35, 21.3]} rotation={[0.31, 0, 0]}>
            <boxGeometry args={[13.6, 0.04, 5.8]} />
            <meshBasicMaterial color="#ff5522" transparent opacity={0.42} />
          </mesh>
        )}
      </group>

      {/* === 4. SOLAR CARPORT PERGOLA CANOPY (NORTH COURTYARD EDGE) === */}
      <group name="SolarCarportCanopy">
        {[26.5, 32.0, 37.5].map((cx, i) =>
          [-12.2, -7.2].map((cz, j) => (
            <mesh key={`cp-${i}-${j}`} position={[cx, 9.0, cz]} material={materials.bronzeMetal} castShadow>
              <cylinderGeometry args={[0.12, 0.14, 3.3, 10]} />
            </mesh>
          ))
        )}
        <mesh position={[32.0, 10.68, -9.7]} rotation={[0.22, 0, 0]} material={materials.teak} castShadow>
          <boxGeometry args={[12.8, 0.16, 6.6]} />
        </mesh>
        {carportSolarModules.map((mod, idx) => (
          <primitive
            key={`cp-pv-${idx}`}
            object={mod.clone}
            position={mod.pos}
            rotation={[0.31, 0, 0]}
          />
        ))}
      </group>

      {/* === 5. TERRACED AMPHITHEATER ACOUSTIC STAGE (-27.5, 3.85, -34) === */}
      <group position={[-27.5, 3.85, -34.0]}>
        {/* Basalt stage plinth & teak performance deck */}
        <mesh position={[0, 0.25, 0]} material={materials.stoneWall} castShadow receiveShadow>
          <boxGeometry args={[7.4, 0.65, 9.8]} />
        </mesh>
        <mesh position={[0, 0.60, 0]} material={materials.teak} receiveShadow>
          <boxGeometry args={[7.0, 0.08, 9.4]} />
        </mesh>
        {/* Sculptural steel-and-timber acoustic canopy arches */}
        {[-3.6, 0, 3.6].map((az, idx) => (
          <group key={`stage-rib-${idx}`} position={[-2.2, 0.6, az]}>
            <mesh position={[0, 2.2, 0]} material={materials.bronzeMetal} castShadow>
              <boxGeometry args={[0.24, 4.4, 0.24]} />
            </mesh>
            <mesh position={[2.2, 4.4, 0]} rotation={[0, 0, -0.14]} material={materials.teak} castShadow>
              <boxGeometry args={[5.8, 0.22, 0.22]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 5.05, 0]} rotation={[0, 0, -0.14]} material={materials.terracotta} castShadow>
          <boxGeometry args={[6.2, 0.12, 9.2]} />
        </mesh>
      </group>

      {/* === 6. ARCHITECTURAL PATHWAY BOLLARDS === */}
      {bollardClones.map((clone, idx) => (
        <primitive key={`bollard-${idx}`} object={clone} position={bollardCoords[idx]} />
      ))}

      {/* Courtyard Warm Architectural Illumination */}
      {lampPower > 0.15 && (
        <>
          <pointLight position={[28, 11.2, 16]} color="#ffb869" intensity={lampPower * 8} distance={22} decay={2} />
          <pointLight position={[39, 10.6, 4.5]} color="#ffbf74" intensity={lampPower * 7} distance={18} decay={2} />
        </>
      )}
    </group>
  );
}
