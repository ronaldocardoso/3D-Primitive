import * as THREE from 'three';
import { capsule, mesh, setInteractive, tube } from './utils.js';

const CHAR_GEO = {
  sphereHi: new THREE.SphereGeometry(1, 36, 28),
  sphere: new THREE.SphereGeometry(1, 24, 18),
  sphereLow: new THREE.SphereGeometry(1, 14, 10),
  box: new THREE.BoxGeometry(1, 1, 1),
  circle: new THREE.CircleGeometry(1, 40)
};

function createHeadGeometry() {
  const geometry = new THREE.SphereGeometry(1, 40, 30);
  const positions = geometry.attributes.position;
  for (let index = 0; index < positions.count; index++) {
    const x = positions.getX(index);
    const y = positions.getY(index);
    const z = positions.getZ(index);
    const lower = Math.max(0, -y);
    const jawTaper = 1 - lower * .18;
    const cheekEase = 1 + Math.exp(-Math.pow((y + .05) * 4, 2)) * .035;
    positions.setXYZ(index, x * jawTaper * cheekEase, y, z * (1 - lower * .055));
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

function createEye(parent, side, materials) {
  const rig = new THREE.Group();
  rig.name = side < 0 ? 'leftEye' : 'rightEye';
  rig.position.set(side * .35, .48, .79);
  rig.rotation.y = side * -.035;
  parent.add(rig);

  mesh(rig, CHAR_GEO.sphere, materials.skin, {
    position: [0, 0, -.035], scale: [.282, .192, .082], castShadow: false, name: 'eye socket'
  });
  const sclera = mesh(rig, CHAR_GEO.sphereHi, materials.eyeWhite, {
    scale: [.252, .158, .098], castShadow: false, name: 'sclera'
  });

  const iris = new THREE.Group();
  iris.position.z = .097;
  rig.add(iris);
  mesh(iris, CHAR_GEO.sphere, materials.iris, {
    scale: [.088, .096, .035], castShadow: false, name: 'warm brown iris'
  });
  mesh(iris, CHAR_GEO.sphere, materials.pupil, {
    position: [0, 0, .032], scale: [.044, .052, .018], castShadow: false, name: 'pupil'
  });
  mesh(iris, CHAR_GEO.sphereLow, new THREE.MeshBasicMaterial({ color: 0xffffff }), {
    position: [side < 0 ? -.026 : -.023, .034, .052], scale: [.017, .019, .01], castShadow: false, name: 'catchlight'
  });
  mesh(iris, CHAR_GEO.sphereLow, new THREE.MeshBasicMaterial({ color: 0xfff3d7 }), {
    position: [.026, -.021, .049], scale: [.008, .009, .006], castShadow: false, name: 'soft catchlight'
  });

  const upperLid = mesh(rig, CHAR_GEO.sphere, materials.skin, {
    position: [0, .174, .052], scale: [.262, .038, .09], castShadow: false, name: 'sculpted upper eyelid'
  });
  const lowerLid = mesh(rig, CHAR_GEO.sphere, materials.skin, {
    position: [0, -.163, .052], scale: [.25, .026, .087], castShadow: false, name: 'subtle lower eyelid'
  });

  const upperLash = new THREE.Group();
  upperLash.name = 'upper eyelash rig';
  rig.add(upperLash);
  tube(upperLash, [[-.238, .048, .108], [-.13, .13, .116], [0, .156, .12], [.13, .13, .116], [.238, .048, .108]], .011, materials.lash, {
    segments: 24, radialSegments: 7, castShadow: false, name: 'clean upper lash line'
  });

  const lowerLash = new THREE.Group();
  lowerLash.name = 'lower eyelid detail rig';
  rig.add(lowerLash);
  tube(lowerLash, [[-.215, -.055, .104], [-.105, -.125, .112], [0, -.145, .115], [.105, -.125, .112], [.215, -.055, .104]], .005, materials.skinCrease, {
    segments: 20, radialSegments: 6, castShadow: false, name: 'lower eyelid crease'
  });

  mesh(rig, CHAR_GEO.sphereLow, materials.innerEar, {
    position: [-side * .245, -.005, .108], scale: [.021, .026, .012], castShadow: false, name: 'inner eye corner'
  });

  return { rig, sclera, iris, upperLid, lowerLid, upperLash, lowerLash };
}

function createEar(headRig, side, materials) {
  const ear = new THREE.Group();
  ear.name = side < 0 ? 'left detailed ear' : 'right detailed ear';
  ear.position.set(side * .91, .31, -.015);
  ear.rotation.y = side * .25;
  headRig.add(ear);

  mesh(ear, CHAR_GEO.sphereHi, materials.skinLight, {
    scale: [.225, .285, .13], name: 'soft outer ear'
  });
  mesh(ear, CHAR_GEO.sphereHi, materials.innerEar, {
    position: [side * .008, -.005, .122], scale: [.105, .17, .026], castShadow: false, name: 'ear concha'
  });
  tube(ear, [
    [side * -.015, .175, .145], [side * .075, .13, .16], [side * .095, .035, .165],
    [side * .075, -.065, .162], [side * .005, -.135, .148]
  ], .016, materials.skin, { segments: 22, radialSegments: 7, castShadow: false, name: 'ear helix' });
  tube(ear, [
    [side * -.02, .085, .157], [side * .035, .035, .17], [side * .025, -.055, .166]
  ], .011, materials.skinLight, { segments: 14, radialSegments: 6, castShadow: false, name: 'ear antihelix' });
  mesh(ear, CHAR_GEO.sphereLow, materials.skin, {
    position: [side * -.09, -.035, .145], scale: [.052, .075, .035], castShadow: false, name: 'ear tragus'
  });
  return ear;
}

function createFace(headRig, materials) {
  const face = new THREE.Group();
  face.name = 'expressive face';
  headRig.add(face);

  const leftEye = createEye(face, -1, materials);
  const rightEye = createEye(face, 1, materials);

  const leftBrow = new THREE.Group();
  leftBrow.position.set(-.35, .77, .825);
  face.add(leftBrow);
  tube(leftBrow, [[-.22, -.02, 0], [-.1, .055, .012], [.06, .07, .01], [.2, .018, 0]], .034, materials.hair, { segments: 20, name: 'left eyebrow' });

  const rightBrow = new THREE.Group();
  rightBrow.position.set(.35, .77, .825);
  face.add(rightBrow);
  tube(rightBrow, [[-.2, .018, 0], [-.06, .07, .01], [.1, .055, .012], [.22, -.02, 0]], .034, materials.hair, { segments: 20, name: 'right eyebrow' });

  mesh(face, CHAR_GEO.sphere, materials.skin, {
    position: [0, .34, .87], scale: [.075, .16, .075], castShadow: false, name: 'nose bridge'
  });
  mesh(face, CHAR_GEO.sphereHi, materials.skinLight, {
    position: [.012, .17, .94], scale: [.13, .105, .115], castShadow: false, name: 'nose tip'
  });
  mesh(face, CHAR_GEO.sphereLow, materials.innerEar, {
    position: [-.052, .14, 1.035], scale: [.022, .014, .012], castShadow: false, name: 'left nostril'
  });
  mesh(face, CHAR_GEO.sphereLow, materials.innerEar, {
    position: [.075, .14, 1.033], scale: [.022, .014, .012], castShadow: false, name: 'right nostril'
  });

  const cheekL = mesh(face, CHAR_GEO.sphere, materials.blush, {
    position: [-.48, .03, .77], scale: [.17, .085, .025], castShadow: false, name: 'left blush'
  });
  const cheekR = mesh(face, CHAR_GEO.sphere, materials.blush, {
    position: [.48, .03, .77], scale: [.17, .085, .025], castShadow: false, name: 'right blush'
  });

  const mouthRig = new THREE.Group();
  mouthRig.name = 'smile rig';
  mouthRig.position.set(.012, -.17, .86);
  face.add(mouthRig);
  mesh(mouthRig, CHAR_GEO.sphere, materials.mouth, {
    scale: [.32, .09, .05], castShadow: false, name: 'mouth'
  });
  mesh(mouthRig, CHAR_GEO.sphere, materials.teeth, {
    position: [0, .038, .044], scale: [.23, .034, .022], castShadow: false, name: 'teeth'
  });
  tube(mouthRig, [[-.34, .015, .057], [-.18, -.055, .069], [0, -.083, .073], [.18, -.055, .069], [.34, .015, .057]], .014, materials.lip, {
    segments: 26, name: 'smile line'
  });
  mesh(mouthRig, CHAR_GEO.sphereLow, materials.lip, {
    position: [-.345, .012, .055], scale: [.035, .028, .018], castShadow: false, name: 'left smile corner'
  });
  mesh(mouthRig, CHAR_GEO.sphereLow, materials.lip, {
    position: [.345, .012, .055], scale: [.035, .028, .018], castShadow: false, name: 'right smile corner'
  });

  mesh(face, CHAR_GEO.sphereLow, materials.vest, {
    position: [0, .99, .88], scale: [.042, .11, .022], castShadow: false, name: 'tilak'
  });

  return { leftEye, rightEye, leftBrow, rightBrow, cheekL, cheekR, mouthRig };
}

function createHair(headRig, materials) {
  const hair = new THREE.Group();
  hair.name = 'art-directed hair';
  hair.position.set(0, .04, -.015);
  headRig.add(hair);

  const capGeometry = new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, 1.36);
  mesh(hair, capGeometry, materials.hair, {
    position: [0, .6, -.05], scale: [1.01, 1.05, .91], rotation: [-.055, 0, 0], name: 'hair cap'
  });

  const tufts = [];
  const tuftData = [
    [-.72, 1.18, .43, .38, .45, .28, -.12, 0, .42],
    [-.44, 1.42, .49, .43, .48, .29, -.06, -.06, .25],
    [-.10, 1.56, .46, .45, .47, .30, -.08, -.05, .08],
    [.28, 1.55, .36, .43, .44, .29, -.08, .05, -.18],
    [.58, 1.39, .25, .38, .41, .27, -.08, .04, -.34],
    [.79, 1.14, .12, .30, .36, .24, -.04, .04, -.46],
    [-.85, .88, .29, .25, .34, .22, -.03, -.04, .55],
    [.87, .87, .05, .24, .32, .21, -.03, .05, -.55],
    [-.55, 1.05, .74, .31, .41, .21, .12, .05, .47],
    [-.20, 1.19, .82, .34, .43, .22, .13, .02, .28],
    [.16, 1.21, .79, .34, .40, .21, .12, -.02, -.12],
    [.48, 1.11, .65, .29, .36, .20, .12, -.02, -.35]
  ];
  tuftData.forEach((data, index) => {
    const [x, y, z, sx, sy, sz, rx, ry, rz] = data;
    const tuft = mesh(hair, CHAR_GEO.sphereHi, index === 1 || index === 9 ? materials.hairWarm : materials.hair, {
      position: [x, y, z], scale: [sx, sy, sz], rotation: [rx, ry, rz], name: `designed hair tuft ${index + 1}`
    });
    tuft.userData.baseRotation = tuft.rotation.clone();
    tufts.push(tuft);
  });

  const frontLock = tube(hair, [
    [-.64, 1.38, .75], [-.48, 1.64, .86], [-.16, 1.72, .89], [.07, 1.55, .91], [-.02, 1.28, .94]
  ], .11, materials.hair, { segments: 34, radialSegments: 10, name: 'hero front curl' });
  frontLock.castShadow = false;
  frontLock.userData.baseRotation = frontLock.rotation.clone();
  tufts.push(frontLock);

  tube(hair, [[-.66, 1.21, .83], [-.49, 1.47, .96], [-.22, 1.53, 1]], .028, materials.hairWarm, {
    segments: 20, castShadow: false, name: 'left hair highlight'
  });
  tube(hair, [[.08, 1.52, .78], [.29, 1.54, .72], [.49, 1.38, .64]], .025, materials.hairWarm, {
    segments: 20, castShadow: false, name: 'right hair highlight'
  });

  return { hair, tufts };
}

function vestBodyProfile(y) {
  const t = THREE.MathUtils.clamp((y - .15) / 2.1, 0, 1);
  const fullness = Math.sin(t * Math.PI * .82);
  return {
    radiusX: .9 - t * t * .17 + fullness * .12,
    radiusZ: .67 - t * .08 - t * t * .08 + fullness * .02
  };
}

function vestFrontZ(x, y) {
  const { radiusX, radiusZ } = vestBodyProfile(y);
  const normalizedX = THREE.MathUtils.clamp(x / radiusX, -.97, .97);
  return radiusZ * Math.sqrt(1 - normalizedX * normalizedX);
}

function createVestWrapGeometry() {
  const rings = 10;
  const segments = 56;
  const columns = segments + 1;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let ring = 0; ring <= rings; ring++) {
    const t = ring / rings;
    const frontOpening = .13 + Math.pow(t, 4) * .49;

    for (let segment = 0; segment <= segments; segment++) {
      const u = segment / segments;
      const theta = frontOpening + u * (Math.PI * 2 - frontOpening * 2);
      const topY = 2.01 + .26 * Math.pow(Math.abs(Math.cos(theta)), 1.6);
      const y = .16 + t * (topY - .16);
      const { radiusX, radiusZ } = vestBodyProfile(y);

      positions.push(
        Math.sin(theta) * radiusX,
        y,
        Math.cos(theta) * radiusZ
      );
      uvs.push(u, t);
    }
  }

  for (let ring = 0; ring < rings; ring++) {
    for (let segment = 0; segment < segments; segment++) {
      const a = ring * columns + segment;
      const b = a + columns;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, d, b, d, c, b);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createVestPanels(torso, materials) {
  const shell = mesh(torso, createVestWrapGeometry(), materials.vest, {
    castShadow: true, name: 'tailored vest wrapping sides and back'
  });

  const makePanel = side => {
    const shape = new THREE.Shape();
    const inner = side * .08;
    const outer = side * .72;
    shape.moveTo(inner, .15);
    shape.lineTo(outer * .88, .2);
    shape.lineTo(outer, 1.68);
    shape.quadraticCurveTo(side * .64, 2.14, side * .42, 2.26);
    shape.lineTo(side * .12, 1.72);
    shape.lineTo(inner, .15);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: .075, bevelEnabled: true, bevelSegments: 2, bevelSize: .025, bevelThickness: .02, curveSegments: 8
    });
    geometry.translate(0, 0, -.035);
    const positions = geometry.getAttribute('position');
    for (let index = 0; index < positions.count; index++) {
      const x = positions.getX(index);
      const y = positions.getY(index);
      const depth = positions.getZ(index);
      positions.setZ(index, vestFrontZ(x, y) + depth * .65 + .024);
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();
    return mesh(torso, geometry, materials.vest, {
      castShadow: true, name: side < 0 ? 'left fitted embroidered vest panel' : 'right fitted embroidered vest panel'
    });
  };

  const leftPanel = makePanel(-1);
  const rightPanel = makePanel(1);
  const ornaments = [];

  const addMotif = (x, y, scale = 1) => {
    const motif = new THREE.Group();
    motif.position.set(x, y, vestFrontZ(x, y) + .075);
    motif.scale.setScalar(scale);
    torso.add(motif);
    for (const [px, py, rz] of [[0, .055, 0], [0, -.055, 0], [-.055, 0, Math.PI / 2], [.055, 0, Math.PI / 2]]) {
      const petal = mesh(motif, CHAR_GEO.sphereLow, materials.goldLight, {
        position: [px, py, 0], scale: [.022, .055, .012], rotation: [0, 0, rz], castShadow: false, name: 'gold floral stitch'
      });
      ornaments.push(petal);
    }
    mesh(motif, CHAR_GEO.sphereLow, materials.gold, {
      scale: [.024, .024, .014], castShadow: false, name: 'motif center'
    });
  };

  for (const y of [.48, .92, 1.36]) {
    addMotif(-.38, y, y === .92 ? 1.12 : .9);
    addMotif(.38, y, y === .92 ? 1.12 : .9);
  }

  const leftPiping = [[-.08, .16], [-.09, .72], [-.1, 1.25], [-.12, 1.72], [-.42, 2.25]]
    .map(([x, y]) => [x, y, vestFrontZ(x, y) + .075]);
  const rightPiping = leftPiping.map(([x, y, z]) => [-x, y, z]);
  tube(torso, leftPiping, .025, materials.gold, {
    segments: 28, castShadow: false, name: 'left gold piping'
  });
  tube(torso, rightPiping, .025, materials.gold, {
    segments: 28, castShadow: false, name: 'right gold piping'
  });

  const hemSeam = [];
  for (let index = 0; index <= 48; index++) {
    const theta = .14 + (Math.PI * 2 - .28) * (index / 48);
    const { radiusX, radiusZ } = vestBodyProfile(.19);
    hemSeam.push([Math.sin(theta) * radiusX, .19, Math.cos(theta) * radiusZ]);
  }
  tube(torso, hemSeam, .014, materials.vestShade, {
    segments: 64, radialSegments: 6, castShadow: false, name: 'continuous tailored vest hem seam'
  });

  const backSeam = [];
  for (let index = 0; index <= 10; index++) {
    const y = .24 + index * .2;
    const { radiusZ } = vestBodyProfile(y);
    backSeam.push([0, y, -radiusZ - .006]);
  }
  tube(torso, backSeam, .012, materials.vestShade, {
    segments: 30, radialSegments: 6, castShadow: false, name: 'subtle back vest seam'
  });

  return { shell, leftPanel, rightPanel, ornaments };
}

function createOpenHand(wrist, side, materials) {
  const hand = new THREE.Group();
  hand.name = side < 0 ? 'bucket grip hand' : 'detailed greeting hand';
  hand.position.y = -.02;
  wrist.add(hand);

  mesh(hand, CHAR_GEO.sphereHi, materials.skin, {
    scale: [.22, .275, .13], position: [0, -.1, 0], name: 'shaped palm'
  });
  const fingers = [];

  if (side < 0) {
    const gripData = [
      [-.105, -.305, .018, .052, .205, -.055],
      [-.035, -.325, .028, .052, .225, -.018],
      [.038, -.322, .026, .05, .22, .018],
      [.108, -.3, .015, .047, .195, .05]
    ];
    gripData.forEach(([x, y, z, radius, length, rz], index) => {
      const fingerRig = new THREE.Group();
      fingerRig.position.set(x, y, z);
      fingerRig.rotation.set(-.18, 0, rz);
      hand.add(fingerRig);
      capsule(fingerRig, length, radius, materials.skin, {
        position: [0, -length * .45, 0], name: `gripping finger ${index + 1}`
      });
      mesh(fingerRig, CHAR_GEO.sphereLow, materials.skinLight, {
        position: [0, -length * .93, .025], scale: [radius * 1.02, radius * .9, radius * .78], name: `grip fingertip ${index + 1}`
      });
      fingers.push(fingerRig);
    });
    const thumbRig = new THREE.Group();
    thumbRig.position.set(-.19, -.12, .02);
    thumbRig.rotation.set(0, 0, .86);
    hand.add(thumbRig);
    capsule(thumbRig, .25, .066, materials.skin, { position: [0, -.1, 0], name: 'bucket grip thumb' });
    const thumb = mesh(thumbRig, CHAR_GEO.sphereLow, materials.nail, {
      position: [0, -.19, .07], scale: [.038, .052, .012], castShadow: false, name: 'thumb nail'
    });
    tube(hand, [[-.12, -.055, .132], [0, -.105, .142], [.12, -.055, .132]], .008, materials.skinCrease, {
      segments: 14, radialSegments: 5, castShadow: false, name: 'palm crease'
    });
    return { hand, fingers, thumb };
  }

  const fingerData = [
    [-.115, -.31, .004, .049, .29, -.075],
    [-.038, -.335, .012, .051, .35, -.025],
    [.04, -.33, .01, .05, .335, .02],
    [.115, -.3, 0, .046, .27, .072]
  ];
  fingerData.forEach(([x, y, z, radius, length, rz], index) => {
    const fingerRig = new THREE.Group();
    fingerRig.position.set(x, y, z);
    fingerRig.rotation.z = rz;
    hand.add(fingerRig);
    capsule(fingerRig, length * .58, radius, materials.skin, {
      position: [0, -length * .29, 0], name: `finger proximal ${index + 1}`
    });
    mesh(fingerRig, CHAR_GEO.sphereLow, materials.skinLight, {
      position: [0, -length * .57, 0], scale: [radius * 1.05, radius * .95, radius], name: `finger joint ${index + 1}`
    });
    capsule(fingerRig, length * .43, radius * .9, materials.skin, {
      position: [0, -length * .78, .002], name: `finger distal ${index + 1}`
    });
    mesh(fingerRig, CHAR_GEO.sphereLow, materials.nail, {
      position: [0, -length * .98, .083], scale: [radius * .62, radius * .82, .012], castShadow: false, name: `fingernail ${index + 1}`
    });
    fingers.push(fingerRig);
  });

  const thumbRig = new THREE.Group();
  thumbRig.position.set(.205, -.08, .015);
  thumbRig.rotation.set(0, -.08, -.88);
  hand.add(thumbRig);
  capsule(thumbRig, .26, .066, materials.skin, { position: [0, -.105, 0], name: 'greeting thumb' });
  const thumb = mesh(thumbRig, CHAR_GEO.sphereLow, materials.nail, {
    position: [0, -.205, .068], scale: [.039, .055, .012], castShadow: false, name: 'greeting thumb nail'
  });
  tube(hand, [[-.13, -.04, .132], [0, -.1, .145], [.12, -.055, .132]], .008, materials.skinCrease, {
    segments: 14, radialSegments: 5, castShadow: false, name: 'greeting palm crease'
  });
  return { hand, fingers, thumb };
}

function createRelaxedHand(wrist, materials) {
  const hand = new THREE.Group();
  hand.name = 'relaxed greeting hand';
  hand.position.y = -.02;
  wrist.add(hand);
  mesh(hand, CHAR_GEO.sphereHi, materials.skin, {
    position: [0, -.13, 0], scale: [.21, .27, .13], name: 'relaxed palm'
  });
  const knuckles = [];
  [-.105, -.035, .038, .108].forEach((x, index) => {
    const knuckle = mesh(hand, CHAR_GEO.sphereHi, index % 2 ? materials.skinLight : materials.skin, {
      position: [x, -.34 + Math.abs(index - 1.5) * .012, .015], scale: [.062, .12, .105], name: `relaxed knuckle ${index + 1}`
    });
    knuckles.push(knuckle);
  });
  mesh(hand, CHAR_GEO.sphereHi, materials.skin, {
    position: [.185, -.16, .018], scale: [.078, .16, .075], rotation: [0, 0, -.5], name: 'relaxed thumb'
  });
  tube(hand, [[-.11, -.08, .132], [0, -.125, .14], [.1, -.085, .132]], .007, materials.skinCrease, {
    segments: 12, radialSegments: 5, castShadow: false, name: 'relaxed palm crease'
  });
  hand.userData.knuckles = knuckles;
  return hand;
}

function createArm(torso, side, materials, greeting = false) {
  const shoulder = new THREE.Group();
  shoulder.name = greeting ? 'greeting shoulder' : 'relaxed shoulder';
  shoulder.position.set(side * .72, 1.85, 0);
  shoulder.rotation.set(.02, side * -.05, side * (greeting ? .19 : .16));
  torso.add(shoulder);

  mesh(shoulder, CHAR_GEO.sphere, materials.kurta, {
    position: [0, -.08, 0], scale: [.34, .4, .34], name: 'kurta shoulder'
  });
  capsule(shoulder, 1.18, .23, materials.kurta, { name: 'upper arm' });

  const elbow = new THREE.Group();
  elbow.name = greeting ? 'greeting elbow' : 'relaxed elbow';
  elbow.position.y = -1.08;
  elbow.rotation.z = side * (greeting ? -.27 : .12);
  shoulder.add(elbow);
  mesh(elbow, CHAR_GEO.sphere, materials.skin, { scale: [.235, .235, .22], name: 'elbow' });
  capsule(elbow, 1.02, .19, materials.skin, { name: 'forearm' });

  const wrist = new THREE.Group();
  wrist.name = 'wrist';
  wrist.position.y = -1.0;
  elbow.add(wrist);
  const hand = createOpenHand(wrist, side, materials);
  const relaxedHand = greeting ? createRelaxedHand(wrist, materials) : null;
  if (relaxedHand) hand.hand.visible = false;

  return { shoulder, elbow, wrist, relaxedHand, ...hand };
}

function createLeg(root, side, materials) {
  const leg = new THREE.Group();
  leg.name = side < 0 ? 'left leg' : 'right leg';
  leg.position.set(side * .33, 2.5, 0);
  leg.rotation.z = side * -.015;
  root.add(leg);

  capsule(leg, 1.82, .3, materials.trouser, { name: 'churidar leg' });
  for (const y of [-1.34, -1.48, -1.61]) {
    mesh(leg, new THREE.TorusGeometry(.27, .025, 7, 24), materials.kurtaShade, {
      position: [0, y, 0], rotation: [Math.PI / 2, 0, 0], scale: [1, 1, .78], name: 'fabric fold'
    });
  }

  const foot = new THREE.Group();
  foot.position.set(0, -1.76, .10);
  foot.rotation.y = side * -.035;
  leg.add(foot);
  mesh(foot, CHAR_GEO.sphereHi, materials.sandal, {
    position: [0, .02, .14], scale: [.36, .16, .58], name: 'sandal sole'
  });
  mesh(foot, CHAR_GEO.sphereHi, materials.skin, {
    position: [0, .12, .22], scale: [.31, .13, .43], name: 'foot'
  });
  tube(foot, [[-.27, .18, .18], [0, .24, .05], [.27, .18, .18]], .045, materials.sandal, {
    segments: 18, name: 'sandal strap'
  });
  tube(foot, [[0, .23, .04], [0, .17, .32], [0, .14, .48]], .038, materials.sandal, {
    segments: 16, name: 'toe strap'
  });
  return leg;
}

function createPinkBucket(wrist, materials) {
  const bucket = new THREE.Group();
  bucket.name = 'pink bucket rig';
  bucket.position.set(-.25, -.55, .05);
  bucket.rotation.set(.02, -.04, .08);
  wrist.add(bucket);

  mesh(bucket, new THREE.CylinderGeometry(.43, .35, .76, 30, 1, true), materials.bucketPink, {
    position: [0, -.38, 0], name: 'pink bucket body'
  });
  mesh(bucket, new THREE.CylinderGeometry(.355, .355, .055, 30), materials.bucketPinkDark, {
    position: [0, -.77, 0], name: 'bucket base'
  });
  mesh(bucket, new THREE.TorusGeometry(.43, .038, 9, 34), materials.bucketPinkLight, {
    position: [0, 0, 0], rotation: [Math.PI / 2, 0, 0], name: 'pink bucket rim'
  });
  mesh(bucket, new THREE.CylinderGeometry(.375, .39, .07, 30), materials.bucketPinkDark, {
    position: [0, -.045, 0], name: 'bucket interior'
  });
  const water = mesh(bucket, new THREE.CircleGeometry(.365, 36), materials.bucketWater, {
    position: [0, .002, 0], rotation: [-Math.PI / 2, 0, 0], castShadow: false, name: 'water surface'
  });
  const handle = mesh(bucket, new THREE.TorusGeometry(.47, .032, 9, 36, Math.PI), materials.bucketHandle, {
    position: [0, 0, 0], name: 'bucket handle'
  });
  mesh(bucket, CHAR_GEO.sphereLow, materials.bucketHandle, {
    position: [-.47, 0, 0], scale: [.065, .065, .055], name: 'left handle mount'
  });
  mesh(bucket, CHAR_GEO.sphereLow, materials.bucketHandle, {
    position: [.47, 0, 0], scale: [.065, .065, .055], name: 'right handle mount'
  });

  return { bucket, water, handle };
}

export function createMohan(scene, materials) {
  const root = new THREE.Group();
  root.name = 'Mohan';
  root.position.set(-1.65, -.6, .65);
  root.rotation.y = .48;
  scene.add(root);

  const leftLeg = createLeg(root, -1, materials);
  const rightLeg = createLeg(root, 1, materials);

  const torso = new THREE.Group();
  torso.name = 'Mohan torso rig';
  torso.position.y = 2.5;
  root.add(torso);

  const hem = mesh(torso, new THREE.CylinderGeometry(.62, .8, 1.48, 32), materials.kurta, {
    position: [0, .48, 0], scale: [1.2, 1, .86], name: 'long kurta hem'
  });
  mesh(torso, new THREE.TorusGeometry(.69, .035, 8, 36), materials.kurtaShade, {
    position: [0, -.245, 0], scale: [1.08, .82, 1], rotation: [Math.PI / 2, 0, 0], name: 'kurta hem piping'
  });
  const chest = mesh(torso, CHAR_GEO.sphereHi, materials.kurta, {
    position: [0, 1.38, 0], scale: [.94, 1.1, .57], name: 'tailored kurta body'
  });
  mesh(torso, CHAR_GEO.sphere, materials.kurta, {
    position: [0, 1.9, -.01], scale: [.94, .47, .54], name: 'shoulder volume'
  });

  createVestPanels(torso, materials);

  mesh(torso, new THREE.CylinderGeometry(.22, .25, .29, 24), materials.skin, {
    position: [0, 2.36, 0], name: 'neck'
  });
  tube(torso, [[-.22, 2.27, .38], [0, 2.18, .49], [.22, 2.27, .38]], .055, materials.gold, {
    segments: 20, name: 'embroidered collar'
  });
  mesh(torso, new THREE.CapsuleGeometry(.035, .48, 5, 10), materials.gold, {
    position: [0, 1.84, .515], name: 'kurta placket'
  });
  for (const y of [2.03, 1.82, 1.61]) {
    mesh(torso, CHAR_GEO.sphereLow, materials.goldLight, {
      position: [0, y, .55], scale: [.04, .04, .025], castShadow: false, name: 'gold button'
    });
  }

  const leftArm = createArm(torso, -1, materials, false);
  const rightArm = createArm(torso, 1, materials, true);
  mesh(leftArm.wrist, new THREE.TorusGeometry(.205, .035, 8, 28), materials.gold, {
    position: [0, -.04, 0], rotation: [Math.PI / 2, 0, 0], name: 'bracelet'
  });
  const bucket = createPinkBucket(leftArm.wrist, materials);

  const headRig = new THREE.Group();
  headRig.name = 'Mohan head rig';
  headRig.position.set(0, 3.23, .02);
  torso.add(headRig);
  mesh(headRig, createHeadGeometry(), materials.skin, {
    position: [0, .38, 0], scale: [1.03, 1.02, .9], name: 'procedurally shaped head and jaw'
  });
  const leftEar = createEar(headRig, -1, materials);
  const rightEar = createEar(headRig, 1, materials);

  const face = createFace(headRig, materials);
  const hair = createHair(headRig, materials);

  const interactiveMeshes = setInteractive(root);
  root.scale.setScalar(1.07);
  const base = {
    rootY: root.position.y,
    torsoY: torso.position.y,
    chestScale: chest.scale.clone(),
    headPosition: headRig.position.clone(),
    rightShoulder: rightArm.shoulder.rotation.clone(),
    rightElbow: rightArm.elbow.rotation.clone(),
    rightWrist: rightArm.wrist.rotation.clone(),
    leftShoulder: leftArm.shoulder.rotation.clone(),
    leftElbow: leftArm.elbow.rotation.clone(),
    bucketRotation: bucket.bucket.rotation.clone(),
    mouthScale: face.mouthRig.scale.clone(),
    mouthPosition: face.mouthRig.position.clone()
  };

  return {
    root, torso, hem, chest, headRig, leftEar, rightEar, leftArm, rightArm, leftLeg, rightLeg, bucket, face, hair, base, interactiveMeshes
  };
}
