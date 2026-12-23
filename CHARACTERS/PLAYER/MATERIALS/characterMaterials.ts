import * as THREE from 'three';
import type { CharacterProfile } from '../CONFIG/characterTypes';
import { createCharacterTextures, type ProceduralCharacterTextureSet } from '../TEXTURES/characterTextures';
import { Stage04Textures } from '../../../CORE/ASSET_MANAGER/stage04TextureLibrary';

export interface CharacterMaterialSet {
  textures: ProceduralCharacterTextureSet;
  jacket: THREE.MeshStandardMaterial;
  trousers: THREE.MeshStandardMaterial;
  vest: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
  glove: THREE.MeshStandardMaterial;
  skin: THREE.MeshStandardMaterial;
  helmet: THREE.MeshStandardMaterial;
  visor: THREE.MeshStandardMaterial;
  accent: THREE.MeshStandardMaterial;
  metalBuckle: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createCharacterMaterials(profile: CharacterProfile): CharacterMaterialSet {
  const { palette } = profile;
  const textures = createCharacterTextures(palette.jacket, palette.camoPattern, palette.skin, palette.leather);

  const camoId =
    palette.camoPattern === 'urban_slate'
      ? 'ch_ripstop_slate'
      : palette.camoPattern === 'olive_fleck'
      ? 'ch_camo_olive'
      : palette.camoPattern === 'woodland_worn'
      ? 'ch_camo_woodland'
      : 'ch_ripstop_olive';
  const clothMaps = Stage04Textures.getMaps(camoId);
  const vestMaps = Stage04Textures.getMaps('ch_kevlar_vest');
  const leatherMaps = Stage04Textures.getMaps('ch_leather_glove');
  const metalMaps = Stage04Textures.getMaps('wp_blued_steel');

  const jacket = new THREE.MeshStandardMaterial({
    color: palette.jacket,
    map: clothMaps.map,
    bumpMap: clothMaps.bumpMap,
    bumpScale: 0.02,
    roughnessMap: clothMaps.roughnessMap,
    roughness: 1.0,
    metalness: 0.03,
  });

  const trousers = new THREE.MeshStandardMaterial({
    color: palette.trousers,
    map: clothMaps.map,
    bumpMap: clothMaps.bumpMap,
    bumpScale: 0.018,
    roughnessMap: clothMaps.roughnessMap,
    roughness: 1.0,
    metalness: 0.03,
  });

  const vest = new THREE.MeshStandardMaterial({
    color: palette.vest,
    map: vestMaps.map,
    bumpMap: vestMaps.bumpMap,
    bumpScale: 0.024,
    roughnessMap: vestMaps.roughnessMap,
    roughness: 1.0,
    metalness: 0.14,
  });

  const leather = new THREE.MeshStandardMaterial({
    color: palette.leather,
    map: leatherMaps.map,
    bumpMap: leatherMaps.bumpMap,
    bumpScale: 0.018,
    roughnessMap: leatherMaps.roughnessMap,
    roughness: 1.0,
    metalness: 0.1,
  });

  const glove = new THREE.MeshStandardMaterial({
    color: 0x2a2d31,
    map: leatherMaps.map,
    bumpMap: leatherMaps.bumpMap,
    bumpScale: 0.018,
    roughnessMap: leatherMaps.roughnessMap,
    roughness: 1.0,
    metalness: 0.08,
  });

  const skin = new THREE.MeshStandardMaterial({
    map: textures.skinTone,
    roughness: 0.62,
    metalness: 0.02,
  });

  const helmet = new THREE.MeshStandardMaterial({
    color: palette.helmet,
    map: metalMaps.map,
    bumpMap: metalMaps.bumpMap,
    bumpScale: 0.012,
    roughness: 0.44,
    metalness: 0.42,
  });

  const visor = new THREE.MeshStandardMaterial({
    color: 0x20313d,
    roughness: 0.14,
    metalness: 0.78,
    envMapIntensity: 1.45,
  });

  const accent = new THREE.MeshStandardMaterial({
    color: palette.accent,
    map: vestMaps.map,
    roughness: 0.62,
    metalness: 0.22,
  });

  const metalBuckle = new THREE.MeshStandardMaterial({
    color: 0xa6aeb5,
    roughness: 0.28,
    metalness: 0.88,
  });

  return {
    textures,
    jacket,
    trousers,
    vest,
    leather,
    glove,
    skin,
    helmet,
    visor,
    accent,
    metalBuckle,
    dispose: () => {
      jacket.dispose();
      trousers.dispose();
      vest.dispose();
      leather.dispose();
      glove.dispose();
      skin.dispose();
      helmet.dispose();
      visor.dispose();
      accent.dispose();
      metalBuckle.dispose();
      textures.dispose();
    },
  };
}
