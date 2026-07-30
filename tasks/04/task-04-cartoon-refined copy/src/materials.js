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
    skin: physical(C.skin, .61, { sheen: .08, sheenColor: new THREE.Color(C.skinLight) }),
    skinLight: standard(C.skinLight, .62),
    innerEar: standard(C.innerEar, .76),
    skinCrease: standard(0x8f4438, .8),
    lash: standard(0x3b201d, .72),
    nail: physical(0xf0ae84, .5, { clearcoat: .18, clearcoatRoughness: .35 }),
    blush: standard(C.blush, .85, { transparent: true, opacity: .28, depthWrite: false }),
    hair: standard(C.hair, .71, { metalness: .015 }),
    hairWarm: standard(C.hairWarm, .65),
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
    teeth: standard(0xfff5de, .45),
    bucketPink: standard(0xe23882, .42, { metalness: .04 }),
    bucketPinkLight: standard(0xff69a6, .38),
    bucketPinkDark: standard(0x8f245d, .54),
    bucketHandle: standard(0x573646, .4, { metalness: .3 }),
    bucketWater: physical(0x6bcbd8, .2, { transparent: true, opacity: .78, clearcoat: .7, clearcoatRoughness: .12, depthWrite: false }),
    stone: standard(0xffffff, .96, { map: stoneTexture }),
    stoneLight: standard(C.stoneLight, .94),
    stoneShade: standard(C.stoneShade, .96),
    stoneDeep: standard(C.stoneDeep, .98),
    goldStone: standard(C.gold, .7, { metalness: .08 }),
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
