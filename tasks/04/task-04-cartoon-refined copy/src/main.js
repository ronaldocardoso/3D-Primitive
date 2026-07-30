import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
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
renderer.toneMappingExposure = .98;
renderer.domElement.tabIndex = 0;
renderer.domElement.setAttribute('role', 'application');
renderer.domElement.setAttribute('aria-label', 'Mohan holds a pink bucket in a rainy temple courtyard. Drag to orbit, tap Mohan or press Enter to receive a greeting, and press R to reset the camera.');
renderer.domElement.style.cursor = 'grab';
mount.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const materials = createMaterials();
const environment = createEnvironment(scene, materials);
const character = createMohan(scene, materials);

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

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(activeHeroTarget);
controls.enableDamping = true;
controls.dampingFactor = .06;
controls.enablePan = false;
controls.minDistance = CONFIG.camera.minDistance;
controls.maxDistance = CONFIG.camera.maxDistance;
controls.minPolarAngle = .67;
controls.maxPolarAngle = 1.39;
controls.minAzimuthAngle = -.52;
controls.maxAzimuthAngle = .67;
controls.rotateSpeed = .48;
controls.zoomSpeed = .7;

const hemi = new THREE.HemisphereLight(0xdaf3ff, 0x9a613f, 1.85);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffe2b7, 3.45);
sun.position.set(-8.5, 14.5, 9.5);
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

const faceFill = new THREE.PointLight(0xffd6b0, 13, 12, 1.55);
faceFill.position.set(-2.6, 6.4, 6.4);
scene.add(faceFill);

const coolFill = new THREE.DirectionalLight(0x9bd7ee, .8);
coolFill.position.set(8, 7, 3);
scene.add(coolFill);

const rim = new THREE.SpotLight(0xffc778, 25, 24, .55, .75, 1.4);
rim.position.set(-7, 9, -5);
rim.target.position.set(-1.6, 4.3, .5);
scene.add(rim, rim.target);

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
  if (state === 'greeting') a11yStatus.textContent = 'Mohan smiles, winks, and raises his hand in greeting.';
};

const animator = new MohanAnimator(character, {
  duration: CONFIG.interaction.greetingDuration,
  reducedMotion,
  onStateChange: setStatus
});

let cameraReset = null;
const resetCamera = () => {
  cameraReset = {
    fromPosition: camera.position.clone(),
    fromTarget: controls.target.clone(),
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

function updateCameraReset(dt) {
  if (!cameraReset) return;
  cameraReset.elapsed += dt;
  const t = Math.min(cameraReset.elapsed / .75, 1);
  const eased = 1 - Math.pow(1 - t, 3);
  camera.position.lerpVectors(cameraReset.fromPosition, activeHeroPosition, eased);
  controls.target.lerpVectors(cameraReset.fromTarget, activeHeroTarget, eased);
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
  controls.update();

  contactShadow.material.opacity = damp(contactShadow.material.opacity, animator.performing ? .5 : .62, 4, dt);
  renderer.render(scene, camera);
}

function resize() {
  const previousPortraitMode = portraitMode;
  chooseHeroFraming();
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, isCompact ? CONFIG.quality.compactDpr : CONFIG.quality.desktopDpr));
  renderer.setSize(innerWidth, innerHeight);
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
