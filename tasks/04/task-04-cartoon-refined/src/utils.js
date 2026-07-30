import * as THREE from 'three';

export const clamp = THREE.MathUtils.clamp;
export const lerp = THREE.MathUtils.lerp;
export const damp = (current, target, lambda, dt) => lerp(current, target, 1 - Math.exp(-lambda * dt));
export const easeInOutCubic = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOutCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / Math.max(.0001, b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export function mesh(parent, geometry, material, options = {}) {
  const object = new THREE.Mesh(geometry, material);
  if (options.position) object.position.fromArray(options.position);
  if (options.scale) object.scale.fromArray(options.scale);
  if (options.rotation) object.rotation.set(...options.rotation);
  object.castShadow = options.castShadow ?? true;
  object.receiveShadow = options.receiveShadow ?? false;
  object.name = options.name || '';
  parent.add(object);
  return object;
}

export function tube(parent, points, radius, material, options = {}) {
  const curve = options.curve === 'bezier'
    ? new THREE.CubicBezierCurve3(...points.map(point => new THREE.Vector3(...point)))
    : new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  return mesh(parent, new THREE.TubeGeometry(curve, options.segments || 24, radius, options.radialSegments || 8, false), material, options);
}

export function capsule(parent, length, radius, material, options = {}) {
  return mesh(parent, new THREE.CapsuleGeometry(radius, Math.max(.02, length - radius * 2), 8, 14), material, {
    ...options,
    position: options.position || [0, -length * .5, 0]
  });
}

export function lathe(parent, profile, material, options = {}) {
  const points = profile.map(([radius, y]) => new THREE.Vector2(radius, y));
  return mesh(parent, new THREE.LatheGeometry(points, options.segments || 40), material, options);
}

export function setInteractive(root) {
  const meshes = [];
  root.traverse(object => {
    if (!object.isMesh) return;
    object.userData.characterHit = true;
    meshes.push(object);
  });
  return meshes;
}

export function createSoftCircleTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(52,31,20,.33)');
  gradient.addColorStop(.45, 'rgba(52,31,20,.18)');
  gradient.addColorStop(1, 'rgba(52,31,20,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createStoneTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  context.fillStyle = '#d6ab78';
  context.fillRect(0, 0, size, size);
  context.globalAlpha = .18;
  for (let i = 0; i < 2200; i++) {
    const tone = 150 + (i * 47) % 80;
    context.fillStyle = `rgb(${tone + 18},${tone},${tone - 25})`;
    const radius = .4 + ((i * 19) % 13) / 10;
    context.fillRect((i * 83) % size, (i * 151) % size, radius, radius);
  }
  context.globalAlpha = .12;
  context.strokeStyle = '#805238';
  context.lineWidth = 1;
  for (let y = 0; y <= size; y += 64) {
    context.beginPath(); context.moveTo(0, y); context.lineTo(size, y); context.stroke();
  }
  for (let x = 0; x <= size; x += 96) {
    context.beginPath(); context.moveTo(x, 0); context.lineTo(x, size); context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createGroundTexture(size = 768) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, '#d7ad78');
  gradient.addColorStop(1, '#bd8a5e');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  context.strokeStyle = 'rgba(99,61,42,.20)';
  context.lineWidth = 3;
  const tile = 128;
  for (let y = 0; y <= size; y += tile) {
    context.beginPath(); context.moveTo(0, y); context.lineTo(size, y); context.stroke();
  }
  for (let row = 0; row < size / tile; row++) {
    const offset = row % 2 ? tile / 2 : 0;
    for (let x = -offset; x <= size; x += tile) {
      context.beginPath(); context.moveTo(x, row * tile); context.lineTo(x, (row + 1) * tile); context.stroke();
    }
  }
  context.globalAlpha = .1;
  for (let i = 0; i < 500; i++) {
    context.fillStyle = i % 2 ? '#fff4d9' : '#6d432e';
    context.fillRect((i * 97) % size, (i * 211) % size, 2, 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
