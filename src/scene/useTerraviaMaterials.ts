import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

export interface TerraviaMaterialSet {
  stoneWall: THREE.MeshStandardMaterial;
  cobble: THREE.MeshStandardMaterial;
  plaster: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  teak: THREE.MeshStandardMaterial;
  terrazzo: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  bronzeMetal: THREE.MeshStandardMaterial;
  warmPlasterAccent: THREE.MeshStandardMaterial;
  blueMosaic: THREE.MeshStandardMaterial;
  architecturalGlass: THREE.MeshPhysicalMaterial;
  solarArray: THREE.MeshPhysicalMaterial;
  waterNormalMap: THREE.Texture;
  foliageVineMap: THREE.Texture;
  foliageTreeMap: THREE.Texture;
  foliageBougMap: THREE.Texture;
}

function loadPbrTex(
  loader: THREE.TextureLoader,
  url: string,
  repeatX: number,
  repeatY: number,
  isColor: boolean
): THREE.Texture {
  const tex = loader.load(url);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return tex;
}

/**
 * Shared cached PBR texture & material registry for TERRAVIA's architectural estate.
 * Uses seamless offline-generated normal, roughness, and albedo PNG maps.
 */
export function useTerraviaMaterials(): TerraviaMaterialSet {
  const mats = useMemo(() => {
    const loader = new THREE.TextureLoader();

    const stoneAlbedo = loadPbrTex(loader, '/assets/textures/stone_wall_albedo.png', 2.5, 1.5, true);
    const stoneNormal = loadPbrTex(loader, '/assets/textures/stone_wall_normal.png', 2.5, 1.5, false);
    const stoneRough = loadPbrTex(loader, '/assets/textures/stone_wall_roughness.png', 2.5, 1.5, false);

    const cobbleAlbedo = loadPbrTex(loader, '/assets/textures/cobble_albedo.png', 9, 9, true);
    const cobbleNormal = loadPbrTex(loader, '/assets/textures/cobble_normal.png', 9, 9, false);
    const cobbleRough = loadPbrTex(loader, '/assets/textures/cobble_roughness.png', 9, 9, false);

    const plasterAlbedo = loadPbrTex(loader, '/assets/textures/plaster_albedo.png', 3, 2, true);
    const plasterNormal = loadPbrTex(loader, '/assets/textures/plaster_normal.png', 3, 2, false);
    const plasterRough = loadPbrTex(loader, '/assets/textures/plaster_roughness.png', 3, 2, false);

    const terraAlbedo = loadPbrTex(loader, '/assets/textures/terracotta_albedo.png', 6, 4, true);
    const terraNormal = loadPbrTex(loader, '/assets/textures/terracotta_normal.png', 6, 4, false);
    const terraRough = loadPbrTex(loader, '/assets/textures/terracotta_roughness.png', 6, 4, false);

    const teakAlbedo = loadPbrTex(loader, '/assets/textures/teak_wood_albedo.png', 4, 4, true);
    const teakNormal = loadPbrTex(loader, '/assets/textures/teak_wood_normal.png', 4, 4, false);
    const teakRough = loadPbrTex(loader, '/assets/textures/teak_wood_roughness.png', 4, 4, false);

    const terrazzoAlbedo = loadPbrTex(loader, '/assets/textures/terrazzo_albedo.png', 6, 6, true);
    const terrazzoRough = loadPbrTex(loader, '/assets/textures/terrazzo_roughness.png', 6, 6, false);

    const soilAlbedo = loadPbrTex(loader, '/assets/textures/soil_vineyard_albedo.png', 24, 24, true);
    const soilNormal = loadPbrTex(loader, '/assets/textures/soil_vineyard_normal.png', 24, 24, false);
    const soilRough = loadPbrTex(loader, '/assets/textures/soil_vineyard_roughness.png', 24, 24, false);

    const grassAlbedo = loadPbrTex(loader, '/assets/textures/grass_meadow_albedo.png', 24, 24, true);
    const grassNormal = loadPbrTex(loader, '/assets/textures/grass_meadow_normal.png', 24, 24, false);
    const grassRough = loadPbrTex(loader, '/assets/textures/grass_meadow_roughness.png', 24, 24, false);

    const asphaltAlbedo = loadPbrTex(loader, '/assets/textures/asphalt_road_albedo.png', 18, 2, true);
    const asphaltNormal = loadPbrTex(loader, '/assets/textures/asphalt_road_normal.png', 18, 2, false);
    const asphaltRough = loadPbrTex(loader, '/assets/textures/asphalt_road_roughness.png', 18, 2, false);

    const solarAlbedo = loadPbrTex(loader, '/assets/textures/solar_panel_albedo.png', 8, 4, true);
    const solarRough = loadPbrTex(loader, '/assets/textures/solar_panel_roughness.png', 8, 4, false);

    const waterNormalMap = loadPbrTex(loader, '/assets/textures/water_normal.png', 14, 14, false);

    const foliageVineMap = loader.load('/assets/textures/foliage_vine_albedo.png');
    foliageVineMap.colorSpace = THREE.SRGBColorSpace;
    foliageVineMap.anisotropy = 4;

    const foliageTreeMap = loader.load('/assets/textures/foliage_tree_albedo.png');
    foliageTreeMap.colorSpace = THREE.SRGBColorSpace;
    foliageTreeMap.anisotropy = 4;

    const foliageBougMap = loader.load('/assets/textures/foliage_bougainvillea_albedo.png');
    foliageBougMap.colorSpace = THREE.SRGBColorSpace;
    foliageBougMap.anisotropy = 4;

    return {
      stoneWall: new THREE.MeshStandardMaterial({
        map: stoneAlbedo,
        normalMap: stoneNormal,
        normalScale: new THREE.Vector2(1.15, 1.15),
        roughnessMap: stoneRough,
        roughness: 0.92,
        metalness: 0.04,
      }),
      cobble: new THREE.MeshStandardMaterial({
        map: cobbleAlbedo,
        normalMap: cobbleNormal,
        normalScale: new THREE.Vector2(1.1, 1.1),
        roughnessMap: cobbleRough,
        roughness: 0.85,
        metalness: 0.05,
      }),
      plaster: new THREE.MeshStandardMaterial({
        map: plasterAlbedo,
        normalMap: plasterNormal,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughnessMap: plasterRough,
        roughness: 0.88,
        metalness: 0.02,
      }),
      warmPlasterAccent: new THREE.MeshStandardMaterial({
        map: plasterAlbedo,
        normalMap: plasterNormal,
        color: new THREE.Color('#c88b5b'),
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughness: 0.86,
        metalness: 0.02,
      }),
      terracotta: new THREE.MeshStandardMaterial({
        map: terraAlbedo,
        normalMap: terraNormal,
        normalScale: new THREE.Vector2(1.35, 1.35),
        roughnessMap: terraRough,
        roughness: 0.78,
        metalness: 0.05,
      }),
      teak: new THREE.MeshStandardMaterial({
        map: teakAlbedo,
        normalMap: teakNormal,
        normalScale: new THREE.Vector2(0.8, 0.8),
        roughnessMap: teakRough,
        roughness: 0.66,
        metalness: 0.04,
      }),
      terrazzo: new THREE.MeshStandardMaterial({
        map: terrazzoAlbedo,
        roughnessMap: terrazzoRough,
        roughness: 0.32,
        metalness: 0.06,
      }),
      soil: new THREE.MeshStandardMaterial({
        map: soilAlbedo,
        normalMap: soilNormal,
        roughnessMap: soilRough,
        roughness: 0.94,
      }),
      grass: new THREE.MeshStandardMaterial({
        map: grassAlbedo,
        normalMap: grassNormal,
        roughnessMap: grassRough,
        roughness: 0.88,
      }),
      asphalt: new THREE.MeshStandardMaterial({
        map: asphaltAlbedo,
        normalMap: asphaltNormal,
        roughnessMap: asphaltRough,
        roughness: 0.84,
      }),
      bronzeMetal: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#2d2722'),
        metalness: 0.84,
        roughness: 0.34,
      }),
      blueMosaic: new THREE.MeshStandardMaterial({
        color: new THREE.Color('#275470'),
        roughness: 0.22,
        metalness: 0.14,
      }),
      architecturalGlass: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#d7e6ea'),
        roughness: 0.06,
        metalness: 0.04,
        transmission: 0.72,
        transparent: true,
        opacity: 0.42,
        ior: 1.52,
        reflectivity: 0.85,
        depthWrite: false,
      }),
      solarArray: new THREE.MeshPhysicalMaterial({
        map: solarAlbedo,
        roughnessMap: solarRough,
        roughness: 0.16,
        metalness: 0.42,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
      }),
      waterNormalMap,
      foliageVineMap,
      foliageTreeMap,
      foliageBougMap,
    } satisfies TerraviaMaterialSet;
  }, []);

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((item) => {
        if (item instanceof THREE.Material || item instanceof THREE.Texture) {
          item.dispose();
        }
      });
    };
  }, [mats]);

  return mats;
}
