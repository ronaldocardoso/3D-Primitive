import * as THREE from 'three';
import { lathe, mesh, tube } from './utils.js';

const ENV_GEO = {
  sphere: new THREE.SphereGeometry(1, 20, 14),
  sphereLow: new THREE.SphereGeometry(1, 12, 8),
  box: new THREE.BoxGeometry(1, 1, 1)
};

function createSky(scene) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x79b7d1) },
      horizonColor: { value: new THREE.Color(0xffddb0) },
      bottomColor: { value: new THREE.Color(0xc77e58) },
      offset: { value: 4.5 },
      exponent: { value: .72 }
    },
    vertexShader: `varying vec3 vWorld; void main(){ vec4 world = modelMatrix * vec4(position,1.0); vWorld=world.xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vWorld;
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      uniform float offset;
      uniform float exponent;
      void main(){
        float h=normalize(vWorld+vec3(0.0,offset,0.0)).y;
        float upper=pow(max(h,0.0),exponent);
        float lower=smoothstep(-0.5,0.05,h);
        vec3 low=mix(bottomColor,horizonColor,lower);
        gl_FragColor=vec4(mix(low,topColor,upper),1.0);
      }
    `
  });
  const dome = mesh(scene, new THREE.SphereGeometry(45, 36, 22), material, {
    position: [0, 3, -4], castShadow: false, receiveShadow: false, name: 'sunlit sky dome'
  });
  dome.frustumCulled = false;
  return dome;
}

function createCloud(parent, materials, x, y, z, scale) {
  const cloud = new THREE.Group();
  cloud.position.set(x, y, z);
  cloud.scale.setScalar(scale);
  cloud.userData.basePosition = new THREE.Vector3(x, y, z);
  cloud.userData.baseScale = scale;
  parent.add(cloud);
  const pieces = [
    [-.82, 0, 0, .65, .33, .32], [-.25, .2, .02, .75, .5, .42], [.36, .14, 0, .65, .42, .37], [.87, -.02, .01, .54, .29, .29], [0, -.1, .02, 1.15, .28, .34]
  ];
  pieces.forEach(([px, py, pz, sx, sy, sz]) => mesh(cloud, ENV_GEO.sphere, materials.cloud, {
    position: [px, py, pz], scale: [sx, sy, sz], castShadow: false, name: 'soft cloud'
  }));
  return cloud;
}

function createPot(parent, materials, position, scale = 1) {
  const pot = new THREE.Group();
  pot.position.fromArray(position);
  pot.scale.setScalar(scale);
  parent.add(pot);
  lathe(pot, [[0, 0], [.42, .02], [.47, .12], [.39, .25], [.34, .62], [.47, .7], [.5, .76], [.5, .82], [.37, .86], [0, .86]], materials.terracotta, {
    segments: 28, name: 'terracotta pot'
  });
  mesh(pot, new THREE.TorusGeometry(.46, .045, 8, 30), materials.stoneShade, {
    position: [0, .76, 0], rotation: [Math.PI / 2, 0, 0], name: 'pot rim'
  });
  return pot;
}

function createPlant(parent, materials, position, scale = 1, flowering = false) {
  const plant = new THREE.Group();
  plant.position.fromArray(position);
  plant.scale.setScalar(scale);
  parent.add(plant);
  createPot(plant, materials, [0, 0, 0], 1);
  const stemPositions = [
    [0, .82, 0, 0], [-.15, .84, .02, -.34], [.15, .84, -.01, .34], [-.26, .78, .04, -.62], [.26, .78, -.04, .62], [0, .86, -.1, .08]
  ];
  const leaves = [];
  stemPositions.forEach(([x, y, z, rz], index) => {
    const leaf = mesh(plant, ENV_GEO.sphere, index % 2 ? materials.leafLight : materials.leaf, {
      position: [x, y + .56 + Math.abs(x) * .2, z], scale: [.23, .62, .11], rotation: [.12, index * .32, rz], name: 'designed leaf'
    });
    leaves.push(leaf);
  });
  if (flowering) {
    for (const [x, y, color] of [[-.34, 1.27, 0], [.31, 1.39, 1], [-.12, 1.61, 1], [.12, 1.19, 0]]) {
      const blossom = new THREE.Group();
      blossom.position.set(x, y, .12);
      plant.add(blossom);
      for (let i = 0; i < 5; i++) {
        const angle = i / 5 * Math.PI * 2;
        mesh(blossom, ENV_GEO.sphereLow, color ? materials.flowerGold : materials.flower, {
          position: [Math.cos(angle) * .09, Math.sin(angle) * .09, 0], scale: [.08, .045, .035], rotation: [0, 0, angle], castShadow: false, name: 'flower petal'
        });
      }
      mesh(blossom, ENV_GEO.sphereLow, materials.goldLight, { scale: [.045, .045, .035], castShadow: false, name: 'flower center' });
    }
  }
  return { plant, leaves };
}

function createColumn(parent, materials, x, z, height = 3.55, scale = 1) {
  const column = new THREE.Group();
  column.position.set(x, 0, z);
  column.scale.setScalar(scale);
  parent.add(column);
  mesh(column, new THREE.CylinderGeometry(.34, .41, .28, 20), materials.stoneShade, {
    position: [0, .14, 0], receiveShadow: true, name: 'column foot'
  });
  mesh(column, new THREE.CylinderGeometry(.27, .31, height - .58, 20), materials.stoneLight, {
    position: [0, height * .5, 0], receiveShadow: true, name: 'fluted column shaft'
  });
  for (const y of [.42, height - .48]) {
    mesh(column, new THREE.TorusGeometry(.31, .055, 8, 28), materials.stoneShade, {
      position: [0, y, 0], rotation: [Math.PI / 2, 0, 0], name: 'column ring'
    });
  }
  mesh(column, new THREE.CylinderGeometry(.46, .32, .28, 8), materials.stoneLight, {
    position: [0, height - .16, 0], rotation: [0, Math.PI / 8, 0], name: 'lotus capital'
  });
  mesh(column, ENV_GEO.box, materials.stoneShade, {
    position: [0, height, 0], scale: [.86, .18, .78], receiveShadow: true, name: 'column capital'
  });
  return column;
}

function shikharaRadius(y) {
  if (y < .6) return 2.12 - y * .08;
  const t = (y - .6) / 5.7;
  return 2.02 * Math.pow(1 - Math.min(t, 1), .58) + .25;
}

function createShikhara(parent, materials, options = {}) {
  const group = new THREE.Group();
  group.position.fromArray(options.position || [0, 0, 0]);
  group.scale.setScalar(options.scale || 1);
  group.name = options.name || 'central shikhara';
  parent.add(group);

  const profile = [
    [2.18, 0], [2.2, .2], [2.04, .38], [2.11, .62], [1.96, .82], [2.0, 1.05],
    [1.83, 1.3], [1.88, 1.58], [1.66, 1.88], [1.71, 2.16], [1.49, 2.5],
    [1.54, 2.82], [1.29, 3.2], [1.34, 3.5], [1.08, 3.88], [1.12, 4.18],
    [.85, 4.57], [.89, 4.85], [.62, 5.2], [.66, 5.47], [.39, 5.72], [.34, 6.0]
  ];
  lathe(group, profile, materials.stoneLight, { segments: 48, receiveShadow: true, name: 'sculpted temple tower' });

  const ringLevels = [.2, .62, 1.06, 1.58, 2.16, 2.82, 3.5, 4.18, 4.85, 5.47];
  ringLevels.forEach((y, index) => {
    const radius = shikharaRadius(y) * (index % 2 ? 1.01 : .96);
    mesh(group, new THREE.TorusGeometry(radius, index < 3 ? .07 : .055, 7, 46), index % 3 === 0 ? materials.goldStone : materials.stoneShade, {
      position: [0, y, 0], rotation: [Math.PI / 2, 0, 0], receiveShadow: true, name: 'shikhara carved band'
    });
  });

  for (let i = 0; i < 12; i++) {
    const angle = i / 12 * Math.PI * 2;
    const rib = tube(group, [
      [Math.cos(angle) * 2.08, .25, Math.sin(angle) * 2.08],
      [Math.cos(angle) * 1.75, 1.8, Math.sin(angle) * 1.75],
      [Math.cos(angle) * 1.16, 3.65, Math.sin(angle) * 1.16],
      [Math.cos(angle) * .55, 5.35, Math.sin(angle) * .55]
    ], .045, materials.stoneShade, { segments: 26, radialSegments: 6, castShadow: false, name: 'vertical tower rib' });
    rib.receiveShadow = true;
  }

  lathe(group, [[0, 0], [.48, .04], [.55, .13], [.42, .23], [.36, .34], [.25, .42], [0, .44]], materials.goldStone, {
    position: [0, 6.03, 0], segments: 28, name: 'golden amalaka'
  });
  mesh(group, new THREE.SphereGeometry(.13, 16, 12), materials.gold, {
    position: [0, 6.64, 0], scale: [1, 1.35, 1], name: 'tower finial'
  });
  return group;
}

function createMandala(parent, materials, position, scale = 1) {
  const mandala = new THREE.Group();
  mandala.position.fromArray(position);
  mandala.scale.setScalar(scale);
  parent.add(mandala);
  mesh(mandala, new THREE.TorusGeometry(.46, .075, 9, 36), materials.goldStone, {
    name: 'sun mandala ring'
  });
  mesh(mandala, ENV_GEO.sphereLow, materials.goldLight, {
    scale: [.16, .16, .08], castShadow: false, name: 'sun mandala center'
  });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    mesh(mandala, ENV_GEO.box, materials.goldStone, {
      position: [Math.cos(a) * .3, Math.sin(a) * .3, 0], scale: [.035, .35, .035], rotation: [0, 0, -a], castShadow: false, name: 'mandala ray'
    });
  }
  return mandala;
}

function createFlag(parent, materials, position, scale = 1) {
  const flag = new THREE.Group();
  flag.position.fromArray(position);
  flag.scale.setScalar(scale);
  parent.add(flag);
  mesh(flag, new THREE.CylinderGeometry(.035, .05, 2.2, 10), materials.goldStone, {
    position: [0, 1.1, 0], name: 'flag pole'
  });
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(1.1, -.18);
  shape.lineTo(.74, -.46);
  shape.lineTo(1.08, -.72);
  shape.lineTo(0, -.62);
  shape.closePath();
  const cloth = mesh(flag, new THREE.ShapeGeometry(shape, 10), materials.flag, {
    position: [.02, 2.14, .01], rotation: [0, .08, 0], castShadow: false, name: 'saffron flag'
  });
  cloth.userData.baseY = cloth.rotation.y;
  return cloth;
}

function createTemple(scene, materials) {
  const temple = new THREE.Group();
  temple.name = 'procedural Hindu temple';
  temple.position.set(1.55, 1.6, -8.2);
  scene.add(temple);

  mesh(temple, ENV_GEO.box, materials.stoneShade, {
    position: [0, .05, 0], scale: [9.7, .5, 4.9], receiveShadow: true, name: 'temple plinth shadow'
  });
  mesh(temple, ENV_GEO.box, materials.stone, {
    position: [0, .42, .12], scale: [9.2, .48, 4.45], receiveShadow: true, name: 'temple plinth'
  });
  for (const z of [2.05, 1.72]) {
    mesh(temple, ENV_GEO.box, z === 2.05 ? materials.stoneLight : materials.stoneShade, {
      position: [0, .72, z], scale: [8.9, .24, .25], receiveShadow: true, name: 'front carved plinth band'
    });
  }

  mesh(temple, ENV_GEO.box, materials.portal, {
    position: [0, 2.34, 2.0], scale: [2.35, 3.35, .35], receiveShadow: true, name: 'deep temple entrance'
  });
  mesh(temple, ENV_GEO.box, materials.wood, {
    position: [-.85, 2.32, 2.22], scale: [.58, 3.02, .16], rotation: [0, -.18, 0], name: 'open carved door left'
  });
  mesh(temple, ENV_GEO.box, materials.wood, {
    position: [.85, 2.32, 2.22], scale: [.58, 3.02, .16], rotation: [0, .18, 0], name: 'open carved door right'
  });
  for (const x of [-.85, .85]) {
    for (const y of [1.45, 2.25, 3.05]) {
      mesh(temple, ENV_GEO.box, materials.goldStone, {
        position: [x, y, 2.33], scale: [.32, .045, .04], castShadow: false, name: 'door ornament'
      });
    }
  }

  for (const x of [-3.35, -2.2, 2.2, 3.35]) createColumn(temple, materials, x, 2.12, 3.75, 1);
  createColumn(temple, materials, -1.38, 2.08, 3.72, .86);
  createColumn(temple, materials, 1.38, 2.08, 3.72, .86);

  const arch = mesh(temple, new THREE.TorusGeometry(1.32, .19, 10, 42, Math.PI), materials.stoneLight, {
    position: [0, 3.9, 2.3], rotation: [0, 0, 0], receiveShadow: true, name: 'entrance arch'
  });
  arch.rotation.z = 0;
  mesh(temple, ENV_GEO.box, materials.stoneLight, {
    position: [-1.32, 3.25, 2.26], scale: [.38, 1.34, .38], receiveShadow: true, name: 'left arch pier'
  });
  mesh(temple, ENV_GEO.box, materials.stoneLight, {
    position: [1.32, 3.25, 2.26], scale: [.38, 1.34, .38], receiveShadow: true, name: 'right arch pier'
  });

  mesh(temple, ENV_GEO.box, materials.stoneShade, {
    position: [0, 4.06, .45], scale: [8.6, .35, 4.15], receiveShadow: true, name: 'portico roof base'
  });
  mesh(temple, ENV_GEO.box, materials.stoneLight, {
    position: [0, 4.37, .56], scale: [9.25, .3, 4.45], receiveShadow: true, name: 'portico cornice'
  });
  mesh(temple, ENV_GEO.box, materials.goldStone, {
    position: [0, 4.58, 2.45], scale: [7.55, .14, .16], castShadow: false, name: 'gold cornice accent'
  });
  for (let x = -3.55; x <= 3.55; x += .72) {
    mesh(temple, ENV_GEO.sphereLow, materials.stoneShade, {
      position: [x, 4.66, 2.42], scale: [.18, .2, .13], castShadow: false, name: 'lotus roof detail'
    });
  }

  createMandala(temple, materials, [0, 4.88, 2.48], .72);

  createShikhara(temple, materials, { position: [0, 4.43, -.35], scale: .88, name: 'great central shikhara' });
  createShikhara(temple, materials, { position: [-3.42, 4.2, -.6], scale: .43, name: 'left shrine tower' });
  createShikhara(temple, materials, { position: [3.42, 4.2, -.6], scale: .43, name: 'right shrine tower' });
  createShikhara(temple, materials, { position: [-5.45, -1.58, .35], scale: .31, name: 'left grounded pavilion spire' });
  createShikhara(temple, materials, { position: [5.45, -1.58, .35], scale: .31, name: 'right grounded pavilion spire' });

  const flags = [
    createFlag(temple, materials, [0, 10.95, -.35], .72),
    createFlag(temple, materials, [-3.42, 7.18, -.6], .45),
    createFlag(temple, materials, [3.42, 7.18, -.6], .45)
  ];

  return { temple, flags };
}

function createStairs(scene, materials) {
  const stairs = new THREE.Group();
  stairs.name = 'central ceremonial stairs';
  scene.add(stairs);
  const count = 11;
  for (let i = 0; i < count; i++) {
    const width = 7.25 - i * .08;
    const y = .075 + i * .145;
    const z = -1.95 - i * .48;
    mesh(stairs, ENV_GEO.box, i % 3 === 0 ? materials.stoneLight : materials.stone, {
      position: [1.55, y, z], scale: [width, .17, .62], receiveShadow: true, name: `ceremonial step ${i + 1}`
    });
  }

  for (const side of [-1, 1]) {
    const rail = tube(stairs, [
      [1.55 + side * 4.05, .24, -1.65],
      [1.55 + side * 3.85, .77, -3.55],
      [1.55 + side * 3.72, 1.54, -6.82]
    ], .13, materials.stoneShade, { segments: 34, radialSegments: 9, name: 'carved stair rail' });
    rail.receiveShadow = true;
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      const x = 1.55 + side * (4.02 - t * .3);
      const z = -1.85 - t * 4.72;
      const y = .25 + t * 1.2;
      lathe(stairs, [[0, 0], [.28, .02], [.31, .16], [.18, .34], [.21, .52], [.1, .64], [0, .69]], materials.stoneLight, {
        position: [x, y, z], scale: [.72, .72, .72], segments: 20, name: 'stair baluster'
      });
    }
  }
  return stairs;
}

function createBell(scene, materials) {
  const bellRig = new THREE.Group();
  bellRig.name = 'foreground temple bell';
  bellRig.position.set(-6.0, 0, -1.6);
  scene.add(bellRig);
  mesh(bellRig, new THREE.CylinderGeometry(.13, .17, 6.7, 16), materials.wood, {
    position: [0, 3.35, 0], name: 'bell post'
  });
  tube(bellRig, [[0, 6.5, 0], [.75, 6.5, 0], [1.15, 6.1, 0]], .13, materials.wood, {
    segments: 24, radialSegments: 9, name: 'bell beam'
  });
  mesh(bellRig, new THREE.CylinderGeometry(.028, .028, 1.35, 8), materials.goldStone, {
    position: [1.13, 5.48, 0], name: 'bell rope'
  });
  lathe(bellRig, [[0, 0], [.44, .05], [.5, .18], [.42, .45], [.28, .68], [.16, .79], [0, .82]], materials.gold, {
    position: [1.13, 4.67, 0], segments: 30, name: 'brass temple bell'
  });
  mesh(bellRig, ENV_GEO.sphereLow, materials.stoneDeep, {
    position: [1.13, 4.57, 0], scale: [.1, .14, .1], name: 'bell clapper'
  });
  return bellRig;
}

function createDiya(parent, materials, position, scale = 1) {
  const diya = new THREE.Group();
  diya.position.fromArray(position);
  diya.scale.setScalar(scale);
  parent.add(diya);
  lathe(diya, [[0, 0], [.31, .03], [.38, .11], [.32, .2], [.2, .27], [0, .28]], materials.gold, {
    segments: 24, name: 'brass diya'
  });
  const flame = mesh(diya, ENV_GEO.sphereLow, materials.flame, {
    position: [0, .47, 0], scale: [.09, .25, .07], castShadow: false, name: 'diya flame'
  });
  mesh(diya, ENV_GEO.sphereLow, materials.flameCore, {
    position: [0, .42, .02], scale: [.035, .11, .03], castShadow: false, name: 'flame core'
  });
  return flame;
}

function createPetals(scene, materials) {
  const positions = [
    [-4.25, .055, .9, -.2, 0], [-3.76, .06, .15, .4, 1], [-2.85, .055, -.45, -.6, 1], [-1.2, .06, -.72, .2, 0],
    [.2, .055, .22, .8, 1], [1.18, .057, -.45, -.1, 0], [2.62, .058, .28, .5, 0], [3.7, .055, -.58, -.4, 1],
    [4.82, .055, .15, .25, 0], [5.3, .055, -1.1, -.65, 1], [-4.8, .055, -1.0, .55, 0], [-.2, .056, 1.18, -.25, 1]
  ];
  return positions.map(([x, y, z, rz, gold], index) => mesh(scene, ENV_GEO.sphereLow, gold ? materials.petalGold : materials.petalRed, {
    position: [x, y, z], scale: [.13, .025, .06], rotation: [0, rz, .2], castShadow: false, receiveShadow: true, name: `courtyard petal ${index + 1}`
  }));
}

function createRain(scene, materials) {
  const fraction = value => value - Math.floor(value);
  const layerData = [
    { name: 'near rain layer', count: 42, material: materials.rainNear, radius: .015, length: .74, zMin: -1.5, zRange: 8, speed: 9.2, order: 6 },
    { name: 'middle rain layer', count: 78, material: materials.rain, radius: .01, length: .54, zMin: -7, zRange: 9, speed: 7.1, order: 5 },
    { name: 'far rain layer', count: 54, material: materials.rainFar, radius: .007, length: .38, zMin: -14, zRange: 8, speed: 5.2, order: 3 }
  ];
  const dummy = new THREE.Object3D();
  const layers = layerData.map((layer, layerIndex) => {
    const geometry = new THREE.CylinderGeometry(layer.radius, layer.radius * .62, layer.length, 5);
    const rainMesh = new THREE.InstancedMesh(geometry, layer.material, layer.count);
    rainMesh.name = layer.name;
    rainMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    rainMesh.castShadow = false;
    rainMesh.receiveShadow = false;
    rainMesh.frustumCulled = false;
    rainMesh.renderOrder = layer.order;
    scene.add(rainMesh);
    const drops = Array.from({ length: layer.count }, (_, index) => ({
      x: -8.8 + fraction(index * .618033 + layerIndex * .23) * 17.6,
      y: .2 + fraction(index * .414214 + layerIndex * .31) * 12.8,
      z: layer.zMin + fraction(index * .732051 + layerIndex * .19) * layer.zRange,
      speed: layer.speed + fraction(index * .271828) * 3.6,
      drift: -.1 - fraction(index * .193) * .14,
      length: .78 + fraction(index * .347) * .58
    }));
    return { mesh: rainMesh, drops, layerIndex };
  });

  const update = (dt, time, reducedMotion) => {
    const motionAmount = reducedMotion ? .32 : 1;
    layers.forEach(({ mesh: rainMesh, drops, layerIndex }) => {
      drops.forEach((drop, index) => {
        drop.y -= drop.speed * dt * motionAmount;
        drop.x += drop.drift * dt * motionAmount;
        if (drop.y < .06) {
          drop.y = 12.3 + fraction(index * .419 + time * .017 + layerIndex) * 2.4;
          drop.x = -8.8 + fraction(index * .618033 + time * .009 + layerIndex * .27) * 17.6;
        }
        dummy.position.set(drop.x, drop.y, drop.z);
        dummy.rotation.set(0, 0, -.16);
        dummy.scale.set(1, drop.length, 1);
        dummy.updateMatrix();
        rainMesh.setMatrixAt(index, dummy.matrix);
      });
      rainMesh.instanceMatrix.needsUpdate = true;
    });
  };

  update(0, 0, false);
  return { layers, update };
}

function createGroundWetness(scene, materials) {
  const puddlePositions = [
    [-2.45, .012, .72, .95, .48], [-.8, .013, .28, .72, .38], [2.8, .014, .6, 1.18, .46], [4.8, .015, -1.15, .82, .34]
  ];
  const puddles = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 40), materials.puddle, puddlePositions.length);
  puddles.name = 'selective shallow courtyard puddles';
  puddles.renderOrder = 2;
  puddles.castShadow = false;
  puddles.receiveShadow = false;
  const dummy = new THREE.Object3D();
  puddlePositions.forEach(([x, y, z, sx, sz], index) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(-Math.PI / 2, 0, -.18 + index * .22);
    dummy.scale.set(sx, sz, 1);
    dummy.updateMatrix();
    puddles.setMatrixAt(index, dummy.matrix);
  });
  scene.add(puddles);

  const splashPoints = [
    [-2.05, .026, .65], [-1.25, .025, .4], [-.35, .026, .15], [1.1, .026, .72], [2.25, .026, -.2],
    [3.65, .026, .55], [4.55, .026, -1], [-3.4, .026, -.35], [-4.4, .026, .7], [.45, .026, -1.05]
  ];
  const ripples = new THREE.InstancedMesh(new THREE.TorusGeometry(1, .025, 5, 28), materials.splash, splashPoints.length);
  ripples.name = 'animated rain splash ripples';
  ripples.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  ripples.renderOrder = 5;
  ripples.castShadow = false;
  scene.add(ripples);

  const update = (time, reducedMotion) => {
    const motionAmount = reducedMotion ? .35 : 1;
    splashPoints.forEach(([x, y, z], index) => {
      const cycle = (time * (.52 + index * .011) * motionAmount + index * .137) % 1;
      const visible = cycle < .72;
      const scale = visible ? .07 + cycle * .34 : .001;
      dummy.position.set(x, y, z);
      dummy.rotation.set(Math.PI / 2, 0, index * .41);
      dummy.scale.set(scale, scale * .7, 1);
      dummy.updateMatrix();
      ripples.setMatrixAt(index, dummy.matrix);
    });
    ripples.instanceMatrix.needsUpdate = true;
  };
  update(0, false);
  return { puddles, ripples, update };
}

export function createEnvironment(scene, materials) {
  const sky = createSky(scene);
  scene.fog = new THREE.Fog(0xe5c498, 25, 53);

  mesh(scene, new THREE.PlaneGeometry(42, 42), materials.ground, {
    position: [0, -.04, -4], rotation: [-Math.PI / 2, 0, 0], receiveShadow: true, castShadow: false, name: 'warm stone courtyard'
  });

  const clouds = [
    createCloud(scene, materials, -9, 11.5, -24, 2.4),
    createCloud(scene, materials, 10, 12.8, -28, 2.8),
    createCloud(scene, materials, 1.5, 14.2, -31, 1.8)
  ];
  const stairs = createStairs(scene, materials);
  const temple = createTemple(scene, materials);
  const bell = createBell(scene, materials);
  bell.visible = false;

  const plants = [
    createPlant(scene, materials, [-5.35, 0, .1], .9, true),
    createPlant(scene, materials, [6.0, 0, -.5], 1.02, true),
    createPlant(scene, materials, [-5.15, 0, -3.2], .66, false),
    createPlant(scene, materials, [6.75, 0, -3.6], .72, false),
    createPlant(scene, materials, [5.05, 1.58, -7.25], .5, true),
    createPlant(scene, materials, [-1.95, 1.58, -7.25], .5, true)
  ];
  const flames = [
    createDiya(scene, materials, [-4.15, 0, 1.1], .72),
    createDiya(scene, materials, [4.95, 0, .85], .72),
    createDiya(scene, materials, [1.55, 1.58, -6.8], .5)
  ];
  const petals = createPetals(scene, materials);
  const rain = createRain(scene, materials);
  const wetness = createGroundWetness(scene, materials);

  return { sky, clouds, stairs, temple: temple.temple, flags: temple.flags, bell, plants, flames, petals, rain, wetness };
}

export function updateEnvironment(environment, time, reducedMotion, dt = 0) {
  const amount = reducedMotion ? .18 : 1;
  environment.flags.forEach((flag, index) => {
    flag.rotation.y = flag.userData.baseY + Math.sin(time * (1.4 + index * .12) + index) * .055 * amount;
    flag.rotation.z = Math.sin(time * .86 + index * .7) * .018 * amount;
  });
  environment.flames.forEach((flame, index) => {
    const flicker = 1 + Math.sin(time * (5.2 + index * .3) + index) * .06 * amount;
    flame.scale.set(.09 / flicker, .25 * flicker, .07 / flicker);
    flame.rotation.z = Math.sin(time * 2.5 + index) * .045 * amount;
  });
  environment.clouds.forEach((cloud, index) => {
    const base = cloud.userData.basePosition;
    const phase = index * 1.87;
    const drift = time * (.052 + index * .006) + phase;
    cloud.position.x = base.x + Math.sin(drift) * (1.65 + index * .24) * amount;
    cloud.position.y = base.y + Math.cos(drift * .67) * (.1 + index * .015) * amount;
    cloud.position.z = base.z + Math.sin(drift * .43 + phase) * .16 * amount;
    cloud.rotation.z = Math.sin(drift * .58) * .008 * amount;
    const breathe = 1 + Math.sin(drift * .81) * .008 * amount;
    cloud.scale.setScalar(cloud.userData.baseScale * breathe);
  });
  environment.plants.forEach(({ leaves }, plantIndex) => {
    leaves.forEach((leaf, index) => {
      leaf.rotation.z += Math.sin(time * .7 + plantIndex + index * .4) * .00025 * amount;
    });
  });
  environment.rain.update(dt, time, reducedMotion);
  environment.wetness.update(time, reducedMotion);
}
