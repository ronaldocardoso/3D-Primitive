# Casa Serena — Interactive 3D Floor Plan

`house-3d-improved.html` is a self-contained Three.js architectural viewer. The house, openings, furniture, fixtures, landscape details and interaction geometry are generated entirely with JavaScript and WebGL primitives. The reference images are not loaded or displayed by the application.

## Files

- `house-3d-original.html` — original prototype.
- `house-3d-original-backup.html` — preserved backup of the prototype.
- `house-3d-improved.html` — improved interactive application.
- `house-3d-modern.html` — separate high-fidelity edition with procedural material customization, rounded furniture, adaptive labels and camera-aware wall fading.
- `process/Gemini_Generated_Image_fe3k2sfe3k2sfe3k.png` — layout reference only; it is not used at runtime.

## Run locally

From this directory, start a local HTTP server:

```bash
python3 -m http.server 8080
```

Then open:

```text
http://localhost:8080/house-3d-improved.html
```

For the newest visual edition, open:

```text
http://localhost:8080/house-3d-modern.html
```

## Modern edition

`house-3d-modern.html` preserves the improved edition and adds a separate visual layer without external 3D assets:

- reusable `RoundedBoxGeometry` furniture components;
- softer beds, modular sofa, armchairs, tapered chair and table legs;
- detailed wardrobes, kitchen fronts, handles, cooktop, vanity, bathtub and sanitary fixtures;
- procedural wood, stone, fabric, tile, plaster, water and landscape textures generated at runtime;
- compact labels with priority, distance scaling, collision reduction and perspective occlusion;
- camera-aware wall fading in isometric and perspective views;
- reduced point-light shadow cost while retaining whole-house sunlight shadows.

Alternatively:

```bash
npx serve .
```

A local server is recommended because the app uses JavaScript modules and an import map. Browsers can restrict module loading when the file is opened directly through `file://`. Internet access is required for the pinned Three.js modules loaded from jsDelivr.

## Controls

### Mouse

- Floor plan and elevation views: left-drag to pan; wheel to zoom.
- Isometric and perspective views: left-drag to orbit, right-drag to pan, wheel to zoom.
- Click a room floor to select it and move the camera to that room.
- Press `Escape` to clear the current room selection.

### Touch

- Floor plan and elevations: one-finger pan and two-finger zoom.
- Isometric and perspective: one-finger orbit and two-finger pan/zoom.
- Tap a room to select it.
- On small screens, tap the handle at the bottom to expand or collapse the controls.

### Walkthrough

- Drag to look around.
- Use `W`, `A`, `S`, `D` or the arrow keys to move.
- Camera height is maintained at approximately 1.65 m.

## View modes

- **Floor Plan** — orthographic top view with rotation locked.
- **Isometric** — orthographic architectural model view.
- **Perspective** — free orbital perspective camera.
- **Front, Left and Right** — orthographic elevations.
- **Walkthrough** — eye-level perspective navigation.
- **Overview** — returns the active mode to its default framing.

The Display panel controls furniture, labels, interior walls, exterior walls, roof, grid and shadows. Effects include X-Ray and separate Day and Night lighting presets. Reset Scene restores the complete default state.

## Code architecture

The application remains in one HTML file, organized around four small managers:

- `HouseBuilder` creates `houseRoot` and the semantic scene groups, then generates floors, correctly oriented walls, openings, furniture, fixtures, labels and roof panels.
- `ViewManager` owns the orthographic and perspective cameras, view presets, smooth transitions and walkthrough movement.
- `InteractionManager` performs room raycasting, selection and keyboard clearing.
- `UIManager` synchronizes controls, display state, X-Ray, lighting, responsive panel state and room information.

The scene hierarchy is:

```text
scene
└── houseRoot
    ├── foundationGroup
    ├── floorsGroup
    ├── exteriorWallsGroup
    ├── interiorWallsGroup
    ├── doorsGroup
    ├── windowsGroup
    ├── furnitureGroup
    ├── fixturesGroup
    ├── labelsGroup
    ├── roofGroup
    └── interactionGroup
```

## Change room measurements

Room definitions are centralized in the `ROOMS` array near the beginning of `house-3d-improved.html`:

```js
{
  id: 'living-room',
  name: 'Living Room',
  area: 32,
  bounds: { x: 5.15, z: 3.35, width: 7.3, depth: 6.1 },
  label: { x: 5.35, z: 3.6 },
  cameraTarget: { x: 5.15, y: 0.4, z: 3.35 },
  materialKey: 'woodFloor'
}
```

Logical units are metres. Updating room bounds changes its floor and roof panel. Interior and exterior wall segments are defined in `HouseBuilder.buildWalls()` and must also be adjusted when room boundaries or openings change.

## Replacing procedural furniture with GLB models

The current version deliberately has no external 3D assets. To adopt GLB furniture later:

1. Import `GLTFLoader` from `three/addons/loaders/GLTFLoader.js`.
2. Load models through one shared `LoadingManager`.
3. Normalize model scale to metres and correct the local origin.
4. Clone or instance repeated furniture instead of loading it repeatedly.
5. Add every loaded object to `house.groups.furniture` or `house.groups.fixtures` so the existing visibility controls continue working.
6. Configure `castShadow`, `receiveShadow`, texture color space and anisotropy after loading.
7. Provide loading and error states in the interface.

For production, host Three.js and any future GLB assets on the same origin, compress meshes with Meshopt or Draco where justified, and use KTX2 for large textures.
