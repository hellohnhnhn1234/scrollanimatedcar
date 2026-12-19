# Emerald Green BMW M4 G82 — Web Asset Pack

This pack is based on the BMW M4 G82 GLB uploaded by the user.

## Contents

### `models/car.glb`
The complete BMW G82 model, recolored with emerald-green metallic body paint and satin-bronze wheel components. The original model's separate objects and PBR materials are retained where possible.

### `models/car_original_reference.glb`
Unmodified backup of the uploaded source model.

### Component exports
- `body_panels.glb` — selected exterior body panels and aero parts.
- `doors.glb` — door meshes and handles.
- `interior.glb` — steering wheel, front/rear seats, dashboard/interior meshes.
- `wheels_bronze.glb` — front/rear wheel assemblies and wheel logos, with bronze rim materials.
- `lights.glb` — front and rear light components.

### Additional original procedural models
- `engine_inline6_turbo.glb` — generic inline-six turbo-inspired engine assembly. It is NOT an authentic BMW S58 engine.
- `battery.glb` — generic automotive battery.
- `hdri/emerald_studio.hdr` — procedurally generated studio environment for reflections.

## Technical inspection of uploaded BMW model
- 89 separate geometry objects.
- Approximately 104,176 triangular faces reported by the GLB importer.
- Bounds: approximately 4.79 m long × 1.41 m high × 2.02 m wide (based on file coordinates).
- Existing objects include hood, trunk, doors, front/rear fenders, bumpers, grille, front/rear wheels, glass, lights, seats, steering wheel, dashboard/interior, exhaust, diffuser and badges.
- The uploaded GLB is already separated into named objects; use mesh names for click interactions.

## React Three Fiber loading example

```jsx
import { useGLTF } from '@react-three/drei'

function Car() {
  const { scene } = useGLTF('/models/car.glb')
  return <primitive object={scene} />
}

useGLTF.preload('/models/car.glb')
```

For clickable parts, traverse `scene` and use each object's `name`. The main car model retains its original object names.

## Attribution / license

The BMW G82 source model is credited in the Sketchfab download dialog to:

**BMW M4 G82 by Rosemarin**  
Source: https://sketchfab.com/3d-models/bmw-m4-g82-5a9007d569a846548dbf352877550c4e

The download dialog shown by the user identifies the license as Creative Commons Attribution (CC BY), with creator credit required and commercial use allowed. Keep this attribution with any redistribution or public use of the adapted car model. Check the model page for the exact license version and any updated terms.

The procedural engine, battery and studio HDRI in this pack were generated for this project and are not representations of genuine BMW components.

## Important limitations
- The engine is generic and only inline-six/turbo-inspired, not a verified S58 replica.
- The battery is generic.
- The separate `body_panels.glb`, `doors.glb`, `interior.glb`, `wheels_bronze.glb` and `lights.glb` are component extracts, not a guarantee that every extracted part can be assembled independently without its original transforms.
- Always test the assets in your target Three.js version before production.
