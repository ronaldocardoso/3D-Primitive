import * as THREE from 'three';
import { CONFIG } from './config.js';

export function createInteraction({ canvas, camera, controls, character, animator, resetCamera }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(2, 2);
  const down = new THREE.Vector2();
  let activePointer = null;
  let downHit = false;
  let dragged = false;
  let hovered = false;
  let pointerSeen = false;
  let lastInteraction = performance.now() * .001;

  const updatePointer = event => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    pointerSeen = true;
  };

  const hitsMohan = () => {
    if (!pointerSeen) return false;
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(character.interactiveMeshes, false).length > 0;
  };

  const noteInteraction = () => {
    lastInteraction = performance.now() * .001;
    controls.autoRotate = false;
  };

  canvas.addEventListener('pointerdown', event => {
    updatePointer(event);
    noteInteraction();
    activePointer = event.pointerId;
    down.set(event.clientX, event.clientY);
    downHit = hitsMohan();
    dragged = false;
    canvas.focus({ preventScroll: true });
  });

  canvas.addEventListener('pointermove', event => {
    updatePointer(event);
    if (activePointer !== event.pointerId) return;
    dragged = Math.hypot(event.clientX - down.x, event.clientY - down.y) > CONFIG.interaction.dragThreshold;
  });

  canvas.addEventListener('pointerup', event => {
    if (activePointer !== event.pointerId) return;
    updatePointer(event);
    const distance = Math.hypot(event.clientX - down.x, event.clientY - down.y);
    if (downHit && !dragged && distance <= CONFIG.interaction.dragThreshold && hitsMohan()) animator.greet();
    activePointer = null;
    downHit = false;
    dragged = false;
  });

  canvas.addEventListener('pointerleave', () => {
    if (activePointer === null) pointerSeen = false;
  });
  canvas.addEventListener('pointercancel', () => {
    activePointer = null;
    downHit = false;
    dragged = false;
  });
  canvas.addEventListener('wheel', noteInteraction, { passive: true });
  canvas.addEventListener('dblclick', event => {
    event.preventDefault();
    noteInteraction();
    resetCamera();
  });
  controls.addEventListener('start', noteInteraction);

  const onKey = event => {
    if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      noteInteraction();
      animator.greet();
    } else if (event.code === 'KeyR') {
      event.preventDefault();
      noteInteraction();
      animator.reset();
      resetCamera();
    }
  };
  canvas.addEventListener('keydown', onKey);
  addEventListener('keydown', event => {
    if (document.activeElement !== canvas && event.code === 'KeyR') onKey(event);
  });

  return {
    pointer,
    get hovered() { return hovered; },
    get dragging() { return dragged; },
    update(now, reducedMotion) {
      if (activePointer === null && !dragged) {
        const next = hitsMohan();
        if (next !== hovered) {
          hovered = next;
          canvas.style.cursor = hovered ? 'pointer' : 'grab';
        }
      }
      controls.autoRotate = !reducedMotion && now - lastInteraction > CONFIG.interaction.autoOrbitDelay;
      controls.autoRotateSpeed = .12;
    }
  };
}
