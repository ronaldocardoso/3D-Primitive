# Mohan — Temple Welcome

## Run

From the repository root:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000/tasks/04/task-04-cartoon-refined/`.

## Controls

- Drag to orbit freely around Mohan in 360° and scroll/pinch to zoom.
- Click or tap Mohan for a friendly greeting performance.
- Press `Enter` or `Space` while the canvas is focused to perform.
- Press `R` or double-click to restore the hero camera.

## Technical choices

Standalone Three.js ES-module scene; all project CSS and JavaScript are embedded in `index.html`, with only Three.js loaded from a CDN. The artwork uses procedural geometry throughout, including the detailed face, eyelids, ears, articulated hands, pink water bucket, instanced rainfall, garments and temple architecture. It also includes a hierarchical character rig, procedural canvas textures, controlled ACES lighting, adaptive pixel and shadow quality, raycast click-vs-drag input, keyboard/touch support and `prefers-reduced-motion` support.

## Delivery

- `index.html` — standalone deliverable containing the complete experience

## Editable sources

The following development files are retained for easier future refinement, but `index.html` does not depend on them:

- `src/character.js` — Mohan's procedural model and rig
- `src/environment.js` — temple, stairs, courtyard and set dressing
- `src/animator.js` — idle, blink, gaze and greeting performance
- `src/interaction.js` — pointer, touch, drag threshold and raycasting
- `src/materials.js` — calibrated materials and procedural textures
- `src/main.js` — renderer, camera, lights and application loop
