import * as THREE from 'three';

export const CONFIG = Object.freeze({
  colors: {
    skyTop: 0x64bdea,
    skyHorizon: 0xe8f3e8,
    fog: 0xcbdcc9,
    stone: 0xd8ad79,
    stoneLight: 0xf0d2a0,
    stoneShade: 0xa87350,
    stoneDeep: 0x755245,
    skin: 0xc97949,
    skinLight: 0xe2915a,
    blush: 0xd76355,
    innerEar: 0xa94d43,
    hair: 0x1b1114,
    hairWarm: 0x3a201d,
    kurta: 0xf2e5c8,
    kurtaShade: 0xdac9a7,
    vest: 0xa7332b,
    vestShade: 0x76261f,
    gold: 0xd7a84e,
    goldLight: 0xf1cf79,
    trouser: 0xeee6d6,
    sandal: 0x5d3022,
    eyeWhite: 0xfff7e8,
    iris: 0x4a2b1e,
    pupil: 0x130f10,
    mouth: 0x5a252d,
    lip: 0x8d3d43,
    leaf: 0x376d42,
    leafLight: 0x6e9e4b,
    flower: 0xd34a6c,
    terracotta: 0x9d4f32,
    flag: 0xe95d32,
    portal: 0x30282a
  },
  camera: {
    fov: 33,
    near: .1,
    far: 70,
    heroPosition: new THREE.Vector3(9.1, 5.25, 15.2),
    heroTarget: new THREE.Vector3(-.25, 3.8, -2.2),
    portraitPosition: new THREE.Vector3(6.8, 5.5, 18.5),
    portraitTarget: new THREE.Vector3(-1.65, 4.3, .65),
    minDistance: 11.2,
    maxDistance: 20.2
  },
  quality: {
    desktopDpr: 1.7,
    compactDpr: 1.2,
    desktopShadow: 1536,
    compactShadow: 768
  },
  interaction: {
    dragThreshold: 7,
    greetingDuration: 1.65,
    autoOrbitDelay: 12
  }
});

export const isCompact = matchMedia('(max-width: 760px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
export const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
