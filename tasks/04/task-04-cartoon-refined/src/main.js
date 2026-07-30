import * as THREE from 'three';
import { TrackballControls } from 'three/addons/controls/TrackballControls.js';
import { CONFIG, isCompact, motionPreference } from './config.js?v=20260718-monsoon';
import { createMaterials } from './materials.js?v=20260718-detailpass2';
import { createMohan } from './character.js?v=20260718-detailpass2';
import { createEnvironment, updateEnvironment } from './environment.js?v=20260718-monsoon';
import { MohanAnimator } from './animator.js?v=20260718-detailpass2';
import { createInteraction } from './interaction.js?v=20260718-monsoon';
import { createSoftCircleTexture, damp } from './utils.js?v=20260718-monsoon';

const mount = document.getElementById('experience');
const loading = document.getElementById('loading');
const statusLabel = document.getElementById('statusLabel');
const statusDot = document.getElementById('statusDot');
const a11yStatus = document.getElementById('a11yStatus');
const debugEnabled = new URLSearchParams(location.search).has('debug');

let reducedMotion = motionPreference.matches;
let pageVisible = !document.hidden;

const renderer = new THREE.WebGLRenderer({
  antialias: !isCompact,
  alpha: false,
  powerPreference: 'high-performance'
});
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, isCompact ? CONFIG.quality.compactDpr : CONFIG.quality.desktopDpr));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.domElement.tabIndex = 0;
renderer.domElement.setAttribute('role', 'application');
renderer.domElement.setAttribute('aria-label', 'Mohan holds a pink bucket in a rainy temple courtyard. Drag to orbit, tap Mohan or press Enter to receive a greeting, and press R to reset the camera.');
renderer.domElement.style.cursor = 'grab';
mount.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const materials = createMaterials();
const environment = createEnvironment(scene, materials);
const character = createMohan(scene, materials);

// Preserve shadows on the primary silhouette while excluding tiny decorative meshes.
const secondaryDetailPattern = /(highlight|crease|nail|button|motif|piping|seam|necklace|bead|pendant|drop|ornament|rib|petal|cloud|rain|catchlight|iris|pupil|eyelid|lash|nostril)/i;
scene.traverse(object => {
  if (object.isMesh && secondaryDetailPattern.test(object.name)) object.castShadow = false;
});

const camera = new THREE.PerspectiveCamera(CONFIG.camera.fov, innerWidth / innerHeight, CONFIG.camera.near, CONFIG.camera.far);
const activeHeroPosition = new THREE.Vector3();
const activeHeroTarget = new THREE.Vector3();
let portraitMode = innerWidth / innerHeight < .78;
const chooseHeroFraming = () => {
  const portrait = innerWidth / innerHeight < .78;
  portraitMode = portrait;
  activeHeroPosition.copy(portrait ? CONFIG.camera.portraitPosition : CONFIG.camera.heroPosition);
  activeHeroTarget.copy(portrait ? CONFIG.camera.portraitTarget : CONFIG.camera.heroTarget);
};
chooseHeroFraming();
camera.position.copy(activeHeroPosition);

const controls = new TrackballControls(camera, renderer.domElement);
controls.target.copy(activeHeroTarget);
controls.minDistance = CONFIG.camera.minDistance;
controls.maxDistance = CONFIG.camera.maxDistance;
controls.rotateSpeed = 1.65;
controls.zoomSpeed = 1.05;
controls.panSpeed = .72;
controls.noRotate = false;
controls.noZoom = false;
controls.noPan = false;
controls.staticMoving = false;
controls.dynamicDampingFactor = .12;

const hemi = new THREE.HemisphereLight(0xffe5c7, 0x6d6158, 1.38);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffcb91, 3.35);
sun.position.set(-11.5, 9.5, 11.5);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(isCompact ? CONFIG.quality.compactShadow : CONFIG.quality.desktopShadow);
sun.shadow.camera.left = -12;
sun.shadow.camera.right = 12;
sun.shadow.camera.top = 15;
sun.shadow.camera.bottom = -4;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 35;
sun.shadow.bias = -.00035;
sun.shadow.normalBias = .025;
scene.add(sun);

const faceFill = new THREE.PointLight(0xffd8b0, 9.8, 12, 1.55);
faceFill.position.set(-2.6, 6.4, 6.4);
scene.add(faceFill);

const coolFill = new THREE.DirectionalLight(0xa9d5df, .72);
coolFill.position.set(8, 7, 3);
scene.add(coolFill);

const rim = new THREE.SpotLight(0xffb87a, 22, 24, .55, .78, 1.45);
rim.position.set(-7, 9, -5);
rim.target.position.set(-1.6, 4.3, .5);
scene.add(rim, rim.target);

const templeGlow = new THREE.PointLight(0xffbc72, 7.2, 11, 1.7);
templeGlow.position.set(1.55, 4.15, -5.75);
scene.add(templeGlow);

const templeWash = new THREE.SpotLight(0xffd6a5, 48, 32, .64, .84, 1.3);
templeWash.position.set(-7.5, 10.5, 4.5);
templeWash.target.position.set(1.55, 5.1, -8.2);
scene.add(templeWash, templeWash.target);

const towerGlow = new THREE.PointLight(0xffc98b, 6.4, 15, 1.85);
towerGlow.position.set(1.55, 8.6, -7.7);
scene.add(towerGlow);

const contactTexture = createSoftCircleTexture();
const contactShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(3.25, 2.05),
  new THREE.MeshBasicMaterial({ map: contactTexture, transparent: true, depthWrite: false, opacity: .62 })
);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.set(-1.65, .012, .72);
scene.add(contactShadow);

const setStatus = state => {
  const copy = {
    idle: 'A warm welcome awaits',
    ready: 'Mohan sees you',
    greeting: 'Namaste — welcome'
  };
  statusLabel.textContent = copy[state] || copy.idle;
  statusDot.classList.toggle('is-active', state === 'greeting');
  if (state === 'greeting') a11yStatus.textContent = 'Mohan smiles, winks, and waves hello with an open hand.';
};

const animator = new MohanAnimator(character, {
  duration: CONFIG.interaction.greetingDuration,
  reducedMotion,
  onStateChange: setStatus
});

let cameraReset = null;
const cameraDefaultUp = new THREE.Vector3(0, 1, 0);
const resetCamera = () => {
  cameraReset = {
    fromPosition: camera.position.clone(),
    fromTarget: controls.target.clone(),
    fromUp: camera.up.clone(),
    elapsed: 0
  };
};

const interaction = createInteraction({
  canvas: renderer.domElement,
  camera,
  controls,
  character,
  animator,
  resetCamera
});

const clock = new THREE.Clock();
let elapsed = 0;
const orbitOffset = new THREE.Vector3();
let debugPanel = null;
let debugFrames = 0;
let debugElapsed = 0;
if (debugEnabled) {
  debugPanel = document.createElement('pre');
  debugPanel.id = 'performanceDebug';
  debugPanel.setAttribute('aria-label', 'Rendering diagnostics');
  Object.assign(debugPanel.style, {
    position: 'fixed', right: '14px', bottom: '14px', zIndex: '20', margin: '0', padding: '10px 12px',
    color: '#fff8e9', background: 'rgba(27,18,22,.78)', border: '1px solid rgba(255,255,255,.2)',
    borderRadius: '12px', font: '12px/1.45 ui-monospace, monospace', backdropFilter: 'blur(12px)', pointerEvents: 'none'
  });
  document.body.appendChild(debugPanel);
}

function updateOrbitSafety(dt) {
  orbitOffset.copy(camera.position).sub(controls.target);
  const distance = orbitOffset.length();
  if (distance < .001) return;

  const directionZ = orbitOffset.z / distance;
  const rearAmount = THREE.MathUtils.smoothstep(-directionZ, .12, .78);
  const templeSafetyPlaneZ = -5.05;

  if (directionZ < -.08 && camera.position.z < templeSafetyPlaneZ) {
    const distanceToPlane = (templeSafetyPlaneZ - controls.target.z) / directionZ;
    const safeDistance = Math.max(CONFIG.camera.minDistance, distanceToPlane - .16);
    orbitOffset.setLength(Math.min(distance, safeDistance));
    camera.position.copy(controls.target).add(orbitOffset);
  }

  const targetFov = CONFIG.camera.fov + rearAmount * 40;
  const nextFov = damp(camera.fov, targetFov, 8, dt);
  if (Math.abs(nextFov - camera.fov) > .001) {
    camera.fov = nextFov;
    camera.updateProjectionMatrix();
  }
}

function updateCameraReset(dt) {
  if (!cameraReset) return;
  cameraReset.elapsed += dt;
  const t = Math.min(cameraReset.elapsed / .75, 1);
  const eased = 1 - Math.pow(1 - t, 3);
  camera.position.lerpVectors(cameraReset.fromPosition, activeHeroPosition, eased);
  controls.target.lerpVectors(cameraReset.fromTarget, activeHeroTarget, eased);
  camera.up.lerpVectors(cameraReset.fromUp, cameraDefaultUp, eased).normalize();
  if (t >= 1) cameraReset = null;
}

function frame() {
  requestAnimationFrame(frame);
  const rawDelta = pageVisible ? clock.getDelta() : 0;
  const dt = Math.min(rawDelta, .033);
  elapsed += dt;
  const now = performance.now() * .001;

  interaction.update(now, reducedMotion);
  const previousHover = statusDot.dataset.hover === 'true';
  if (!animator.performing && previousHover !== interaction.hovered) {
    statusDot.dataset.hover = String(interaction.hovered);
    setStatus(interaction.hovered ? 'ready' : 'idle');
  }
  animator.update(dt, elapsed, interaction);
  updateEnvironment(environment, elapsed, reducedMotion, dt);
  updateCameraReset(dt);
  if (controls.autoRotate && !animator.performing) {
    orbitOffset.copy(camera.position).sub(controls.target);
    orbitOffset.applyAxisAngle(cameraDefaultUp, dt * .012);
    camera.position.copy(controls.target).add(orbitOffset);
  }
  controls.update();
  updateOrbitSafety(dt);

  contactShadow.material.opacity = damp(contactShadow.material.opacity, animator.performing ? .5 : .62, 4, dt);
  renderer.render(scene, camera);
  if (debugPanel) {
    debugFrames += 1;
    debugElapsed += rawDelta;
    if (debugElapsed >= .5) {
      const fps = Math.round(debugFrames / debugElapsed);
      const info = renderer.info;
      debugPanel.textContent = `FPS ${fps}\nDraw calls ${info.render.calls}\nTriangles ${info.render.triangles.toLocaleString()}\nGeometries ${info.memory.geometries}\nTextures ${info.memory.textures}\nDPR ${renderer.getPixelRatio().toFixed(2)}`;
      debugFrames = 0;
      debugElapsed = 0;
    }
  }
}

function resize() {
  const previousPortraitMode = portraitMode;
  chooseHeroFraming();
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, isCompact ? CONFIG.quality.compactDpr : CONFIG.quality.desktopDpr));
  renderer.setSize(innerWidth, innerHeight);
  controls.handleResize();
  if (previousPortraitMode !== portraitMode) {
    cameraReset = null;
    camera.position.copy(activeHeroPosition);
    controls.target.copy(activeHeroTarget);
    controls.update();
  }
}

addEventListener('resize', resize, { passive: true });
document.addEventListener('visibilitychange', () => {
  pageVisible = !document.hidden;
  if (pageVisible) clock.getDelta();
});
motionPreference.addEventListener('change', event => {
  reducedMotion = event.matches;
  animator.setReducedMotion(reducedMotion);
});

setStatus('idle');
frame();

requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    loading.classList.add('is-ready');
    window.__MOHAN_READY__ = true;
    window.__MOHAN_SCENE__ = {
      greet: () => animator.greet(),
      reset: resetCamera,
      get state() { return animator.state; },
      renderer,
      scene,
      camera
    };
  });
});
