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
    const jawTaper = 1 - lower * .22;
    const cheekEase = 1 + Math.exp(-Math.pow((y + .05) * 4, 2)) * .055;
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
    scale: [.258, .168, .1], castShadow: false, name: 'sclera'
  });

  const iris = new THREE.Group();
  iris.position.z = .097;
  rig.add(iris);
  mesh(iris, CHAR_GEO.sphere, materials.iris, {
    scale: [.1, .108, .037], castShadow: false, name: 'warm brown iris'
  });
  mesh(iris, CHAR_GEO.sphere, materials.pupil, {
    position: [0, 0, .034], scale: [.052, .06, .019], castShadow: false, name: 'pupil'
  });
  mesh(iris, CHAR_GEO.sphereLow, new THREE.MeshBasicMaterial({ color: 0xffffff }), {
    position: [side < 0 ? -.026 : -.023, .034, .052], scale: [.017, .019, .01], castShadow: false, name: 'catchlight'
  });
  mesh(iris, CHAR_GEO.sphereLow, new THREE.MeshBasicMaterial({ color: 0xfff3d7 }), {
    position: [.026, -.021, .049], scale: [.008, .009, .006], castShadow: false, name: 'soft catchlight'
  });

  const upperLid = new THREE.Group();
  upperLid.name = 'sculpted upper eyelid rig';
  rig.add(upperLid);
  tube(upperLid, [[-.245, .04, .105], [-.14, .126, .118], [0, .158, .123], [.14, .126, .118], [.245, .04, .105]], .019, materials.skin, {
    segments: 28, radialSegments: 8, castShadow: false, name: 'rounded upper eyelid rim'
  });

  const lowerLid = new THREE.Group();
  lowerLid.name = 'sculpted lower eyelid rig';
  rig.add(lowerLid);
  tube(lowerLid, [[-.225, -.045, .105], [-.125, -.112, .116], [0, -.137, .12], [.125, -.112, .116], [.225, -.045, .105]], .0125, materials.skinLight, {
    segments: 26, radialSegments: 7, castShadow: false, name: 'rounded lower eyelid rim'
  });

  const upperLash = new THREE.Group();
  upperLash.name = 'upper eyelash rig';
  rig.add(upperLash);
  tube(upperLash, [[-.238, .048, .108], [-.13, .13, .116], [0, .156, .12], [.13, .13, .116], [.238, .048, .108]], .0065, materials.lash, {
    segments: 24, radialSegments: 7, castShadow: false, name: 'clean upper lash line'
  });

  const lowerLash = new THREE.Group();
  lowerLash.name = 'lower eyelid detail rig';
  rig.add(lowerLash);
  tube(lowerLash, [[-.18, -.07, .104], [-.09, -.125, .112], [0, -.14, .115], [.09, -.125, .112], [.18, -.07, .104]], .003, materials.skinCrease, {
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
    scale: [.29, .05, .038], castShadow: false, name: 'warm open smile'
  });
  mesh(mouthRig, CHAR_GEO.sphere, materials.teeth, {
    position: [0, .019, .036], scale: [.175, .017, .013], castShadow: false, name: 'subtle teeth'
  });
  tube(mouthRig, [[-.305, .014, .047], [-.15, -.024, .054], [0, -.041, .058], [.15, -.024, .054], [.305, .014, .047]], .009, materials.lip, {
    segments: 26, name: 'clean smile contour'
  });
  mesh(mouthRig, CHAR_GEO.sphereLow, materials.lip, {
    position: [-.323, .016, .053], scale: [.025, .023, .015], castShadow: false, name: 'left smile corner'
  });
  mesh(mouthRig, CHAR_GEO.sphereLow, materials.lip, {
    position: [.323, .016, .053], scale: [.025, .023, .015], castShadow: false, name: 'right smile corner'
  });
  mesh(mouthRig, CHAR_GEO.sphereLow, materials.lip, {
    position: [0, -.047, .051], scale: [.18, .012, .01], castShadow: false, name: 'soft lower lip'
  });

  mesh(face, CHAR_GEO.sphereLow, materials.vest, {
    position: [0, .86, .92], scale: [.038, .052, .02], castShadow: false, name: 'tilak on forehead skin'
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
    [-.10, 1.56, .46, .4, .39, .25, -.08, -.05, .08],
    [.28, 1.55, .36, .39, .38, .25, -.08, .05, -.18],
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

  const rearTuftData = [
    [-.72, 1.18, -.39, .34, .4, .26, -.08, -.08, .34],
    [-.43, 1.43, -.58, .39, .43, .27, -.05, -.05, .2],
    [-.08, 1.55, -.69, .4, .43, .27, -.03, 0, .04],
    [.29, 1.49, -.63, .4, .43, .27, -.04, .04, -.16],
    [.62, 1.29, -.48, .36, .4, .26, -.06, .08, -.3],
    [-.83, .91, -.38, .29, .36, .25, 0, -.1, .42],
    [-.57, 1.02, -.7, .35, .4, .27, .02, -.07, .27],
    [-.2, 1.14, -.86, .37, .41, .28, .03, -.02, .1],
    [.2, 1.13, -.87, .37, .41, .28, .03, .02, -.1],
    [.56, 1.01, -.71, .35, .4, .27, .02, .07, -.27],
    [.82, .88, -.39, .29, .35, .24, 0, .1, -.42],
    [-.55, .68, -.57, .31, .34, .25, .05, -.08, .24],
    [-.19, .7, -.83, .34, .35, .27, .06, -.02, .08],
    [.19, .69, -.83, .34, .35, .27, .06, .02, -.08],
    [.55, .67, -.57, .31, .34, .25, .05, .08, -.24]
  ];
  rearTuftData.forEach((data, index) => {
    const [x, y, z, sx, sy, sz, rx, ry, rz] = data;
    const tuft = mesh(hair, CHAR_GEO.sphereHi, index % 4 === 1 ? materials.hairWarm : materials.hair, {
      position: [x, y, z], scale: [sx, sy, sz], rotation: [rx, ry, rz], name: `sculpted rear hair tuft ${index + 1}`
    });
    tuft.userData.baseRotation = tuft.rotation.clone();
    tufts.push(tuft);
  });

  const crownTextureTufts = [
    [-.48, 1.35, .81, .2, .26, .16, -.08, -.02, .36],
    [-.24, 1.52, .88, .21, .28, .17, -.08, -.02, .22],
    [.01, 1.59, .89, .21, .27, .17, -.08, 0, .03],
    [.25, 1.53, .85, .2, .27, .16, -.07, .03, -.2],
    [.47, 1.37, .76, .19, .25, .15, -.05, .05, -.36],
    [-.34, 1.25, .9, .19, .24, .15, -.04, -.02, .3],
    [-.1, 1.3, .95, .2, .25, .16, -.04, -.01, .12],
    [.14, 1.29, .94, .2, .24, .16, -.04, .01, -.09],
    [.36, 1.24, .87, .18, .23, .14, -.03, .03, -.29]
  ];
  crownTextureTufts.forEach((data, index) => {
    const [x, y, z, sx, sy, sz, rx, ry, rz] = data;
    const tuft = mesh(hair, CHAR_GEO.sphereHi, index === 1 || index === 4 ? materials.hairWarm : materials.hair, {
      position: [x, y, z], scale: [sx, sy, sz], rotation: [rx, ry, rz], name: `layered crown hair tuft ${index + 1}`
    });
    tuft.userData.baseRotation = tuft.rotation.clone();
    tufts.push(tuft);
  });

  const rearCurlAccents = [
    [[-.64, 1.2, -1.02], [-.51, 1.36, -1.12], [-.33, 1.4, -1.15], [-.23, 1.28, -1.17]],
    [[-.2, 1.43, -1.13], [-.03, 1.53, -1.18], [.14, 1.46, -1.17], [.18, 1.31, -1.16]],
    [[.25, 1.34, -1.13], [.41, 1.43, -1.11], [.58, 1.32, -1.04], [.6, 1.19, -1.02]],
    [[-.58, .88, -1.01], [-.43, 1.01, -1.11], [-.27, .96, -1.17], [-.23, .82, -1.16]],
    [[-.06, .98, -1.17], [.11, 1.07, -1.18], [.27, .98, -1.15], [.31, .84, -1.12]],
    [[.34, .73, -1.05], [.2, .83, -1.14], [.03, .79, -1.17], [-.03, .67, -1.15]]
  ];
  rearCurlAccents.forEach((points, index) => {
    const accent = tube(hair, points, .022, materials.hairWarm, {
      segments: 22, radialSegments: 7, castShadow: false, name: `subtle rear curl accent ${index + 1}`
    });
    accent.userData.baseRotation = accent.rotation.clone();
    tufts.push(accent);
  });

  const frontLock = tube(hair, [
    [-.64, 1.38, .75], [-.48, 1.64, .86], [-.16, 1.72, .89], [.07, 1.55, .91], [-.02, 1.28, .94]
  ], .095, materials.hair, { segments: 34, radialSegments: 10, name: 'hero front curl' });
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

function createVestPanels(torso, materials) {
  const shell = new THREE.Group();
  shell.name = 'tailored vest wrapping sides and back';
  torso.add(shell);
  mesh(shell, new THREE.CylinderGeometry(.96, .9, 1.88, 56, 8, true, .52, Math.PI * 2 - 1.04), materials.vest, {
    position: [0, 1.1, 0], scale: [1, 1, .72], castShadow: true, name: 'primitive vest lower wrap'
  });
  mesh(shell, new THREE.CylinderGeometry(.8, .96, .36, 48, 4, true, 1.1, Math.PI * 2 - 2.2), materials.vest, {
    position: [0, 2.04, 0], scale: [1, 1, .68], castShadow: true, name: 'primitive vest shoulder yoke'
  });

  const makePanel = side => {
    const shape = new THREE.Shape();
    const inner = side * .08;
    const outer = side * .72;
    shape.moveTo(inner, .15);
    shape.lineTo(outer * .88, .2);
    shape.lineTo(outer, 1.64);
    shape.quadraticCurveTo(side * .72, 1.96, side * .59, 2.17);
    shape.quadraticCurveTo(side * .46, 2.31, side * .34, 2.19);
    shape.quadraticCurveTo(side * .2, 1.96, side * .12, 1.72);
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

  const shoulderCaps = [-1, 1].map(side => {
    const cap = mesh(shell, CHAR_GEO.sphereHi, materials.vest, {
      position: [side * .69, 2.08, .285],
      scale: [.225, .15, .245],
      rotation: [.04, side * -.05, side * -.16],
      name: side < 0 ? 'left rounded vest shoulder bridge' : 'right rounded vest shoulder bridge'
    });

    const armhole = [
      [side * .49, 2.22],
      [side * .62, 2.13],
      [side * .71, 1.97],
      [side * .755, 1.78],
      [side * .72, 1.59]
    ].map(([x, y]) => [x, y, vestFrontZ(x, y) + .082]);
    tube(torso, armhole, .024, materials.vestShade, {
      segments: 28, radialSegments: 7, castShadow: false,
      name: side < 0 ? 'left tailored armhole edge' : 'right tailored armhole edge'
    });
    tube(torso, armhole.map(([x, y, z]) => [x, y, z + .014]), .011, materials.gold, {
      segments: 28, radialSegments: 6, castShadow: false,
      name: side < 0 ? 'left gold armhole piping' : 'right gold armhole piping'
    });

    const shoulderSeam = [
      [side * .42, 2.24, vestFrontZ(side * .42, 2.24) + .095],
      [side * .56, 2.2, .37],
      [side * .66, 2.13, .29],
      [side * .69, 2.08, .19]
    ];
    tube(torso, shoulderSeam, .012, materials.gold, {
      segments: 24, radialSegments: 6, castShadow: false,
      name: side < 0 ? 'left shoulder finish seam' : 'right shoulder finish seam'
    });
    return cap;
  });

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

  return { shell, leftPanel, rightPanel, shoulderCaps, ornaments };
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
    [-.142, -.31, .018, .052, .34, -.09],
    [-.048, -.335, .026, .055, .43, -.028],
    [.052, -.33, .024, .054, .405, .026],
    [.145, -.3, .014, .049, .325, .09]
  ];
  fingerData.forEach(([x, y, z, radius, length, rz], index) => {
    const fingerRig = new THREE.Group();
    fingerRig.position.set(x, y, z);
    fingerRig.rotation.set(-.055, 0, rz);
    hand.add(fingerRig);
    mesh(fingerRig, CHAR_GEO.sphereHi, materials.skin, {
      position: [0, -.012, 0], scale: [radius * 1.08, radius * 1.12, radius * 1.02], name: `soft knuckle base ${index + 1}`
    });
    capsule(fingerRig, length * .56, radius, materials.skin, {
      position: [0, -length * .27, 0], name: `finger proximal ${index + 1}`
    });
    mesh(fingerRig, CHAR_GEO.sphereLow, materials.skinLight, {
      position: [0, -length * .55, .004], scale: [radius * 1.04, radius, radius], name: `finger joint ${index + 1}`
    });
    capsule(fingerRig, length * .45, radius * .88, materials.skinLight, {
      position: [0, -length * .77, .006], name: `finger distal ${index + 1}`
    });
    mesh(fingerRig, CHAR_GEO.sphereHi, materials.skinLight, {
      position: [0, -length * .995, .008], scale: [radius * .88, radius * 1.05, radius * .9], name: `rounded fingertip ${index + 1}`
    });
    mesh(fingerRig, CHAR_GEO.sphereLow, materials.nail, {
      position: [0, -length * .965, .094], scale: [radius * .6, radius * .76, .011], castShadow: false, name: `fingernail ${index + 1}`
    });
    fingers.push(fingerRig);
  });

  const thumbRig = new THREE.Group();
  thumbRig.name = 'greeting thumb rig';
  thumbRig.position.set(.205, -.105, .035);
  thumbRig.rotation.set(-.08, -.06, .94);
  hand.add(thumbRig);
  capsule(thumbRig, .19, .073, materials.skin, { position: [0, -.08, 0], name: 'greeting thumb base' });
  const thumbJoint = new THREE.Group();
  thumbJoint.position.set(0, -.17, .004);
  thumbJoint.rotation.z = -.18;
  thumbRig.add(thumbJoint);
  mesh(thumbJoint, CHAR_GEO.sphereHi, materials.skinLight, {
    scale: [.071, .073, .068], name: 'greeting thumb knuckle'
  });
  capsule(thumbJoint, .16, .064, materials.skinLight, {
    position: [0, -.075, 0], name: 'greeting thumb distal'
  });
  mesh(thumbJoint, CHAR_GEO.sphereHi, materials.skinLight, {
    position: [0, -.158, 0], scale: [.064, .075, .064], name: 'rounded greeting thumb tip'
  });
  const thumb = mesh(thumbJoint, CHAR_GEO.sphereLow, materials.nail, {
    position: [0, -.145, .066], scale: [.04, .052, .011], castShadow: false, name: 'greeting thumb nail'
  });
  tube(hand, [[-.145, -.045, .134], [-.01, -.105, .148], [.115, -.065, .138]], .0075, materials.skinCrease, {
    segments: 14, radialSegments: 5, castShadow: false, name: 'greeting palm crease'
  });
  tube(hand, [[.105, -.04, .137], [.17, -.095, .145], [.19, -.16, .135]], .006, materials.skinCrease, {
    segments: 12, radialSegments: 5, castShadow: false, name: 'greeting thumb fold'
  });
  return { hand, fingers, thumb };
}

function createThumbsUpHand(wrist, materials) {
  const hand = new THREE.Group();
  hand.name = 'playful thumbs up hand';
  hand.position.y = -.02;
  wrist.add(hand);

  mesh(hand, CHAR_GEO.sphereHi, materials.skin, {
    position: [0, -.095, 0], scale: [.225, .25, .145], name: 'thumbs up palm'
  });

  const fingers = [];
  const knuckleData = [
    [-.12, -.275, -.025, -.05],
    [-.04, -.3, .012, -.015],
    [.045, -.292, .018, .018],
    [.125, -.262, -.012, .055]
  ];
  knuckleData.forEach(([x, y, z, rz], index) => {
    const fingerRig = new THREE.Group();
    fingerRig.position.set(x, y, z);
    fingerRig.rotation.z = rz;
    hand.add(fingerRig);
    mesh(fingerRig, CHAR_GEO.sphereHi, index % 2 ? materials.skinLight : materials.skin, {
      scale: [.058, .072, .105], name: `folded knuckle ${index + 1}`
    });
    capsule(fingerRig, .105, .044, materials.skin, {
      position: [0, .02, .075], rotation: [1.16, 0, 0], name: `folded finger ${index + 1}`
    });
    tube(fingerRig, [[-.045, -.012, .13], [0, -.04, .145], [.045, -.012, .13]], .006, materials.skinCrease, {
      segments: 10, radialSegments: 5, castShadow: false, name: `knuckle crease ${index + 1}`
    });
    fingers.push(fingerRig);
  });

  const thumbBaseRig = new THREE.Group();
  thumbBaseRig.position.set(-.18, -.015, .16);
  thumbBaseRig.rotation.z = -.26;
  hand.add(thumbBaseRig);
  capsule(thumbBaseRig, .16, .075, materials.skin, {
    name: 'angled thumb base'
  });

  const thumbTipRig = new THREE.Group();
  thumbTipRig.position.set(0, -.155, 0);
  thumbTipRig.rotation.z = .26;
  thumbBaseRig.add(thumbTipRig);
  mesh(thumbTipRig, CHAR_GEO.sphereHi, materials.skinLight, {
    scale: [.074, .078, .072], name: 'thumb knuckle joint'
  });
  capsule(thumbTipRig, .21, .067, materials.skinLight, {
    name: 'straight raised thumb'
  });
  mesh(thumbTipRig, CHAR_GEO.sphereLow, materials.skinLight, {
    position: [0, -.215, 0], scale: [.067, .083, .067], name: 'rounded thumb tip'
  });
  const thumb = mesh(thumbTipRig, CHAR_GEO.sphereLow, materials.nail, {
    position: [-.006, -.202, .074], scale: [.041, .054, .012], castShadow: false, name: 'thumbs up nail'
  });

  tube(hand, [[-.14, -.075, .145], [0, -.13, .158], [.13, -.08, .145]], .008, materials.skinCrease, {
    segments: 14, radialSegments: 5, castShadow: false, name: 'thumbs up palm crease'
  });
  return { hand, fingers, thumb };
}

function createRelaxedHand(wrist, materials) {
  const hand = new THREE.Group();
  hand.name = 'relaxed greeting hand';
  hand.position.y = -.02;
  wrist.add(hand);
  mesh(hand, CHAR_GEO.sphereHi, materials.skin, {
    position: [0, -.13, 0], scale: [.225, .285, .14], name: 'relaxed palm'
  });
  const fingers = [];
  const relaxedFingerData = [
    [-.135, -.305, .052, .17, -.1],
    [-.045, -.325, .055, .195, -.03],
    [.05, -.32, .054, .185, .035],
    [.14, -.295, .049, .155, .11]
  ];
  relaxedFingerData.forEach(([x, y, radius, length, rz], index) => {
    const fingerRig = new THREE.Group();
    fingerRig.position.set(x, y, .018);
    fingerRig.rotation.set(.18, 0, rz);
    hand.add(fingerRig);
    capsule(fingerRig, length * .56, radius, materials.skin, {
      position: [0, -length * .25, 0], name: `relaxed finger proximal ${index + 1}`
    });
    mesh(fingerRig, CHAR_GEO.sphereHi, materials.skinLight, {
      position: [0, -length * .52, .016], scale: [radius, radius * .92, radius], name: `relaxed finger joint ${index + 1}`
    });
    capsule(fingerRig, length * .43, radius * .88, materials.skinLight, {
      position: [0, -length * .69, .045], rotation: [.62, 0, 0], name: `relaxed finger curl ${index + 1}`
    });
    mesh(fingerRig, CHAR_GEO.sphereHi, materials.skinLight, {
      position: [0, -length * .85, .09], scale: [radius * .87, radius * .96, radius * .9], name: `relaxed fingertip ${index + 1}`
    });
    fingers.push(fingerRig);
  });
  const thumbRig = new THREE.Group();
  thumbRig.position.set(.2, -.105, .035);
  thumbRig.rotation.set(-.08, 0, .72);
  hand.add(thumbRig);
  capsule(thumbRig, .17, .069, materials.skin, {
    position: [0, -.075, 0], name: 'relaxed thumb base'
  });
  mesh(thumbRig, CHAR_GEO.sphereHi, materials.skinLight, {
    position: [0, -.16, .006], scale: [.066, .071, .064], name: 'relaxed thumb joint'
  });
  capsule(thumbRig, .13, .06, materials.skinLight, {
    position: [0, -.215, .018], rotation: [.35, 0, -.18], name: 'relaxed thumb tip'
  });
  mesh(thumbRig, CHAR_GEO.sphereLow, materials.nail, {
    position: [0, -.252, .073], scale: [.038, .047, .01], castShadow: false, name: 'relaxed thumb nail'
  });
  tube(hand, [[-.125, -.075, .142], [0, -.128, .151], [.11, -.082, .143]], .007, materials.skinCrease, {
    segments: 12, radialSegments: 5, castShadow: false, name: 'relaxed palm crease'
  });
  hand.userData.fingers = fingers;
  return hand;
}

function createArm(torso, side, materials, greeting = false) {
  const shoulder = new THREE.Group();
  shoulder.name = greeting ? 'greeting shoulder' : 'relaxed shoulder';
  shoulder.position.set(side * .76, 1.85, 0);
  shoulder.rotation.set(.02, side * -.05, side * .12);
  torso.add(shoulder);

  mesh(shoulder, CHAR_GEO.sphere, materials.kurta, {
    position: [0, -.1, 0], scale: [.34, .38, .34], name: 'kurta shoulder'
  });
  capsule(shoulder, .88, .21, materials.kurta, {
    name: 'anatomically anchored upper arm'
  });

  const elbow = new THREE.Group();
  elbow.name = greeting ? 'greeting elbow' : 'relaxed elbow';
  elbow.position.y = -.86;
  elbow.rotation.z = side * .08;
  shoulder.add(elbow);
  mesh(elbow, CHAR_GEO.sphere, materials.skin, { scale: [.215, .215, .205], name: 'aligned elbow joint' });
  capsule(elbow, .76, .17, materials.skin, {
    name: 'anatomically anchored forearm'
  });

  const wrist = new THREE.Group();
  wrist.name = 'wrist';
  wrist.position.y = -.75;
  elbow.add(wrist);
  const hand = createOpenHand(wrist, side, materials);
  if (greeting) hand.hand.scale.setScalar(.98);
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
  bucket.position.set(-.08, -.34, .02);
  bucket.rotation.set(.02, -.04, .035);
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

function createWaterDrips(torso, headRig, bucket, materials) {
  const drips = [];
  const addDrop = (parent, position, scale, travel, speed, phase, name, options = {}) => {
    const drop = mesh(parent, CHAR_GEO.sphereLow, materials.waterDrop, {
      position, scale, castShadow: false, name
    });
    if (options.opacity !== undefined) {
      drop.material = materials.waterDrop.clone();
      drop.material.opacity = options.opacity;
    }
    drop.userData.baseX = position[0];
    drop.userData.baseY = position[1];
    drop.userData.travel = travel;
    drop.userData.speed = speed;
    drop.userData.phase = phase;
    drop.userData.drift = options.drift || 0;
    drop.userData.baseRotation = options.rotation || 0;
    drop.userData.wobble = options.wobble ?? .035;
    drop.userData.pulse = options.pulse || false;
    drop.userData.baseScaleX = scale[0];
    drop.userData.baseScaleY = scale[1];
    drop.userData.appearStart = options.appearStart ?? 0;
    drop.userData.appearEnd = options.appearEnd ?? .12;
    drop.userData.fadeStart = options.fadeStart ?? .74;
    drop.userData.fadeEnd = options.fadeEnd ?? .96;
    drips.push(drop);
  };

  addDrop(headRig, [.67, 1.05, .68], [.034, .09, .028], .23, .32, .12, 'blue rain drop from hair', {
    drift: -.018, rotation: -.09, wobble: .045, pulse: true
  });
  addDrop(headRig, [-.58, .82, .82], [.008, .034, .008], .15, .29, .2, 'brief rain streak near the left temple', {
    drift: .032, rotation: .16, wobble: .045, pulse: true, opacity: .56, appearEnd: .07, fadeStart: .36, fadeEnd: .48
  });
  addDrop(headRig, [.63, .13, .79], [.006, .025, .006], .085, .31, .63, 'short rain streak on the outer right cheek', {
    drift: -.026, rotation: -.18, wobble: .04, pulse: true, opacity: .5, appearEnd: .06, fadeStart: .24, fadeEnd: .35
  });
  addDrop(headRig, [-.57, .07, .82], [.005, .019, .005], .06, .27, .86, 'tiny intermittent rain streak on the outer left cheek', {
    drift: .02, rotation: .13, wobble: .035, pulse: true, opacity: .46, appearEnd: .05, fadeStart: .2, fadeEnd: .3
  });
  addDrop(headRig, [-.2, -.09, .95], [.008, .022, .007], .07, .37, .42, 'small intermittent rain streak near the jaw', {
    drift: .014, rotation: .07, wobble: .035, pulse: true, opacity: .5, appearEnd: .06, fadeStart: .28, fadeEnd: .39
  });
  addDrop(torso, [-.73, 1.57, .5], [.028, .075, .023], .18, .27, .48, 'blue rain drop from sleeve');
  addDrop(bucket.bucket, [.3, -.1, .39], [.03, .08, .025], .24, .38, .73, 'blue rain drop from bucket rim');
  return drips;
}

export function createMohan(scene, materials) {
  const root = new THREE.Group();
  root.name = 'Mohan';
  root.position.set(-1.65, -.6, .65);
  root.rotation.y = .17;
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

  mesh(torso, new THREE.CylinderGeometry(.2, .255, .44, 24), materials.skin, {
    position: [0, 2.44, 0], name: 'visible stylized neck'
  });
  mesh(torso, CHAR_GEO.sphere, materials.skinLight, {
    position: [0, 2.6, 0], scale: [.205, .15, .18], castShadow: false, name: 'soft neck to jaw transition'
  });
  const necklace = new THREE.Group();
  necklace.name = 'delicate necklace wrapped around the neck';
  torso.add(necklace);
  mesh(necklace, new THREE.TorusGeometry(.225, .014, 8, 48), materials.goldLight, {
    position: [0, 2.36, 0], rotation: [Math.PI / 2, 0, 0], scale: [1, 1, .9],
    castShadow: false, name: 'continuous necklace ring around the neck'
  });
  tube(necklace, [[-.15, 2.345, .17], [-.08, 2.305, .305], [0, 2.275, .39], [.08, 2.305, .305], [.15, 2.345, .17]], .009, materials.goldLight, {
    segments: 28, radialSegments: 7, castShadow: false, name: 'short delicate front necklace drape'
  });
  for (const [x, y, z, scale] of [
    [-.08, 2.305, .305, .019], [0, 2.275, .39, .021], [.08, 2.305, .305, .019]
  ]) {
    mesh(necklace, CHAR_GEO.sphereLow, materials.goldLight, {
      position: [x, y, z], scale: [scale, scale, scale * .72], castShadow: false, name: 'necklace bead'
    });
  }
  mesh(necklace, CHAR_GEO.sphereHi, materials.gold, {
    position: [0, 2.245, .405], scale: [.041, .052, .017], castShadow: false, name: 'delicate necklace pendant setting'
  });
  mesh(necklace, CHAR_GEO.sphereHi, materials.vest, {
    position: [0, 2.247, .422], scale: [.019, .027, .007], castShadow: false, name: 'small red pendant stone'
  });
  mesh(torso, new THREE.CapsuleGeometry(.035, .48, 5, 10), materials.gold, {
    position: [0, 1.84, .515], name: 'kurta placket'
  });
  for (const y of [1.9, 1.7, 1.5]) {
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
  const waterDrips = createWaterDrips(torso, headRig, bucket, materials);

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
    root, torso, hem, chest, headRig, leftEar, rightEar, leftArm, rightArm, leftLeg, rightLeg, bucket, face, hair, waterDrips, base, interactiveMeshes
  };
}
