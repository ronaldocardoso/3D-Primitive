import * as THREE from 'three';
import { CONFIG } from './config.js';
import { createGroundTexture, createStoneTexture } from './utils.js';

const C = CONFIG.colors;
const standard = (color, roughness = .75, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const physical = (color, roughness = .5, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, ...extra });

export function createMaterials() {
  const stoneTexture = createStoneTexture();
  const groundTexture = createGroundTexture();
  stoneTexture.anisotropy = groundTexture.anisotropy = 4;

  return {
    skin: physical(C.skin, .46, { sheen: .24, sheenRoughness: .48, sheenColor: new THREE.Color(C.skinLight), clearcoat: .075, clearcoatRoughness: .56 }),
    skinLight: physical(C.skinLight, .48, { sheen: .17, sheenRoughness: .5, sheenColor: new THREE.Color(0xffc098), clearcoat: .045, clearcoatRoughness: .62 }),
    innerEar: standard(C.innerEar, .76),
    skinCrease: standard(0x8f4438, .8),
    lash: standard(0x3b201d, .72),
    nail: physical(0xf0ae84, .5, { clearcoat: .18, clearcoatRoughness: .35 }),
    blush: standard(C.blush, .85, { transparent: true, opacity: .22, depthWrite: false }),
    hair: physical(C.hair, .58, { sheen: .2, sheenRoughness: .42, sheenColor: new THREE.Color(C.hairWarm), clearcoat: .1, clearcoatRoughness: .48 }),
    hairWarm: physical(C.hairWarm, .56, { sheen: .16, sheenRoughness: .46, clearcoat: .08, clearcoatRoughness: .52 }),
    kurta: standard(C.kurta, .91),
    kurtaShade: standard(C.kurtaShade, .92),
    vest: standard(C.vest, .74),
    vestShade: standard(C.vestShade, .78),
    gold: standard(C.gold, .48, { metalness: .22 }),
    goldLight: standard(C.goldLight, .46, { metalness: .18 }),
    trouser: standard(C.trouser, .9),
    sandal: standard(C.sandal, .67),
    eyeWhite: physical(C.eyeWhite, .26, { clearcoat: .42, clearcoatRoughness: .18 }),
    iris: physical(C.iris, .28, { clearcoat: .5, clearcoatRoughness: .14 }),
    pupil: standard(C.pupil, .3),
    mouth: standard(C.mouth, .78),
    lip: standard(C.lip, .7),
    teeth: physical(0xfff5de, .36, { clearcoat: .12, clearcoatRoughness: .28 }),
    bucketPink: standard(0xe23882, .42, { metalness: .04 }),
    bucketPinkLight: standard(0xff69a6, .38),
    bucketPinkDark: standard(0x8f245d, .54),
    bucketHandle: standard(0x573646, .4, { metalness: .3 }),
    bucketWater: physical(0x6bcbd8, .2, { transparent: true, opacity: .78, clearcoat: .7, clearcoatRoughness: .12, depthWrite: false }),
    waterDrop: physical(0x8de4f2, .16, { transparent: true, opacity: .82, clearcoat: .82, clearcoatRoughness: .08, depthWrite: false }),
    stone: standard(0xffffff, .92, { map: stoneTexture, emissive: 0x6e3015, emissiveIntensity: .055 }),
    stoneLight: standard(C.stoneLight, .9, { emissive: 0x7c3f1c, emissiveIntensity: .075 }),
    stoneShade: standard(C.stoneShade, .94, { emissive: 0x3c1d12, emissiveIntensity: .035 }),
    stoneDeep: standard(C.stoneDeep, .98),
    goldStone: standard(C.gold, .64, { metalness: .08, emissive: 0x7a3d12, emissiveIntensity: .12 }),
    portal: standard(C.portal, .92),
    leaf: standard(C.leaf, .88),
    leafLight: standard(C.leafLight, .86),
    flower: standard(C.flower, .8),
    flowerGold: standard(0xf09a35, .8),
    terracotta: standard(C.terracotta, .9),
    wood: standard(0x68412d, .9),
    flag: standard(C.flag, .76, { side: THREE.DoubleSide }),
    ground: standard(0xffffff, .97, { map: groundTexture }),
    cloud: standard(0xfffae9, 1, { transparent: true, opacity: .82, depthWrite: false }),
    flame: new THREE.MeshBasicMaterial({ color: 0xffc064, transparent: true, opacity: .92 }),
    flameCore: new THREE.MeshBasicMaterial({ color: 0xffffd5 }),
    shadow: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, opacity: .78 }),
    petalRed: standard(0xce4b52, .82),
    petalGold: standard(0xf0a442, .82),
    rain: new THREE.MeshBasicMaterial({ color: 0xc9ecff, transparent: true, opacity: .64, depthWrite: false })
  };
}
