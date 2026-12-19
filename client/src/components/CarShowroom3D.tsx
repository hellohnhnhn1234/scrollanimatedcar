import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  CAR_PARTS,
  type CarPartSpec,
  type PaintOption,
} from "@/data/carParts";
import {
  addStudioLights,
  applyCarPaint,
  getGltfLoader,
  loadStudioEnvironment,
  normalizeModel,
} from "@/lib/threeSetup";

interface CarShowroom3DProps {
  /** 0 = Hero tilted pose on right, 1 = Centered front-facing Showroom */
  scrollProgress: number;
  paint: PaintOption;
  interactive: boolean;
  zoomMode: boolean;
  isZoomedIn: boolean;
  onToggleZoomIn: () => void;
  onSelectPart: (part: CarPartSpec) => void;
}

function matchMeshToPart(
  obj: THREE.Object3D,
  worldPoint: THREE.Vector3
): CarPartSpec {
  // 1. Check mesh and ancestor names for explicit part keywords
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    const name = (curr.name || "").toLowerCase();
    for (const part of CAR_PARTS) {
      if (part.meshKeywords.some((kw) => name.includes(kw))) {
        return part;
      }
    }
    curr = curr.parent;
  }

  // 2. Smart spatial fallback based on normalized car bounding box (+Z = front)
  const { x, y, z } = worldPoint;
  if (z > 1.25) {
    if (Math.abs(x) < 0.42 && y < 0.15) {
      return CAR_PARTS.find((p) => p.id === "grille") ?? CAR_PARTS[0];
    }
    return CAR_PARTS.find((p) => p.id === "headlight") ?? CAR_PARTS[0];
  }
  if (z < -1.25) {
    if (y < -0.1) {
      return CAR_PARTS.find((p) => p.id === "diffuser") ?? CAR_PARTS[8];
    }
    return CAR_PARTS.find((p) => p.id === "taillamp") ?? CAR_PARTS[7];
  }
  if (y < -0.12 && Math.abs(x) > 0.55) {
    return CAR_PARTS.find((p) => p.id === "wheel") ?? CAR_PARTS[2];
  }
  if (y > 0.28 && Math.abs(x) > 0.68) {
    return CAR_PARTS.find((p) => p.id === "mirror") ?? CAR_PARTS[5];
  }
  if (y > 0.18 && z > 0.35 && Math.abs(x) < 0.65) {
    return CAR_PARTS.find((p) => p.id === "hood_vents") ?? CAR_PARTS[6];
  }
  return CAR_PARTS.find((p) => p.id === "door") ?? CAR_PARTS[4];
}

export function CarShowroom3D({
  scrollProgress,
  paint,
  interactive,
  zoomMode,
  isZoomedIn,
  onToggleZoomIn,
  onSelectPart,
}: CarShowroom3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stageGroupRef = useRef<THREE.Group | null>(null);
  const carRootRef = useRef<THREE.Group | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const progressRef = useRef(scrollProgress);
  progressRef.current = scrollProgress;

  const interactiveRef = useRef(interactive);
  interactiveRef.current = interactive;

  const zoomModeRef = useRef(zoomMode);
  zoomModeRef.current = zoomMode;

  const onToggleZoomInRef = useRef(onToggleZoomIn);
  onToggleZoomInRef.current = onToggleZoomIn;

  const onSelectPartRef = useRef(onSelectPart);
  onSelectPartRef.current = onSelectPart;

  const [modelLoaded, setModelLoaded] = useState(false);
  const [loadPct, setLoadPct] = useState(0);

  // Instant 0ms paint swap on the loaded F82 M4 (recolors ARm4_main material directly)
  useEffect(() => {
    if (carRootRef.current) {
      applyCarPaint(carRootRef.current, paint);
    }
  }, [paint, modelLoaded]);

  // Toggle OrbitControls & reset camera smoothly when leaving showroom back to hero
  useEffect(() => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    if (!controls || !camera) return;
    controls.enabled = interactive;
    if (!interactive) {
      camera.position.set(0, 1.05, 6.2);
      controls.target.set(0, 0, 0);
      controls.update();
    }
  }, [interactive]);

  // Smooth click-to-zoom camera distance transition
  useEffect(() => {
    const camera = cameraRef.current;
    if (!camera || !interactive) return;
    const targetDist = isZoomedIn ? 3.9 : 6.2;
    const dir = camera.position.clone().normalize();
    if (dir.lengthSq() === 0) dir.set(0, 0.17, 1).normalize();
    const targetPos = dir.multiplyScalar(targetDist);

    let frame = 0;
    const startPos = camera.position.clone();
    const startTime = performance.now();
    const duration = 380;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const ease = t * (2 - t);
      camera.position.lerpVectors(startPos, targetPos, ease);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [isZoomedIn, interactive]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      34,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(0, 1.05, 6.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    addStudioLights(scene);
    loadStudioEnvironment(renderer, scene);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = false; // Never hijack page wheel scroll
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.enabled = interactiveRef.current;
    controlsRef.current = controls;

    // Group animated by scrollProgress (hero tilted right -> front-facing center)
    const stageGroup = new THREE.Group();
    stageGroupRef.current = stageGroup;
    scene.add(stageGroup);

    // Subtle ground shadow disc
    const shadowGeo = new THREE.CircleGeometry(2.4, 48);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x10110f,
      transparent: true,
      opacity: 0.16,
    });
    const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = -0.68;
    stageGroup.add(shadowDisc);

    // Load the F82 M4 once on mount with ARm4_main intact for instant 0ms color swaps
    const loader = getGltfLoader();
    loader.load(
      "/3d-f82/BMW_M4_Isle_of_Man_Green.glb",
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        normalizeModel(model, 4.3, true);
        applyCarPaint(model, paint);
        carRootRef.current = model;
        stageGroup.add(model);
        setModelLoaded(true);
      },
      (xhr) => {
        if (!disposed && xhr.total > 0) {
          setLoadPct(Math.min(99, Math.round((xhr.loaded / xhr.total) * 100)));
        }
      },
      (err) => {
        console.warn("Primary F82 GLB failed, loading fallback:", err);
        loader.load(
          "/3d-g82/bmw_g82_complete_assets/models/car_original_reference.glb",
          (gltf) => {
            if (disposed) return;
            const model = gltf.scene;
            normalizeModel(model, 4.3, true);
            applyCarPaint(model, paint);
            carRootRef.current = model;
            stageGroup.add(model);
            setModelLoaded(true);
          },
          undefined,
          () => {
            if (!disposed) setModelLoaded(true);
          }
        );
      }
    );

    // Raycast click-to-inspect part (ignoring drag gestures)
    const raycaster = new THREE.Raycaster();
    const pointerDown = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDown.x = e.clientX;
      pointerDown.y = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!interactiveRef.current || !carRootRef.current) return;
      const dist = Math.hypot(
        e.clientX - pointerDown.x,
        e.clientY - pointerDown.y
      );
      if (dist > 6) return; // User was orbiting, not clicking

      // If Zoom Mode is active, clicking zooms in/out instead of opening a part
      if (zoomModeRef.current) {
        onToggleZoomInRef.current();
        return;
      }

      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );

      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObject(carRootRef.current, true);
      if (hits.length > 0) {
        const hit = hits[0];
        const matched = matchMeshToPart(hit.object, hit.point);
        onSelectPartRef.current(matched);
      }
    };

    const dom = renderer.domElement;
    dom.addEventListener("pointerdown", onPointerDown);
    dom.addEventListener("pointerup", onPointerUp);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", onResize);

    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const p = progressRef.current;
      const ease = p * p * (3 - 2 * p); // smoothstep

      // Hero pose: tilted on right side -> Showroom pose: centered facing front
      const isNarrow = window.innerWidth < 860;
      const startX = isNarrow ? 0.15 : 1.32;
      const startY = isNarrow ? -0.35 : -0.18;
      const startRotY = -0.62;
      const endRotY = 0.08;

      stageGroup.position.x = THREE.MathUtils.lerp(startX, 0, ease);
      stageGroup.position.y = THREE.MathUtils.lerp(startY, -0.08, ease);
      stageGroup.rotation.y = THREE.MathUtils.lerp(startRotY, endRotY, ease);
      const scaleVal = THREE.MathUtils.lerp(
        isNarrow ? 0.78 : 0.96,
        isNarrow ? 0.88 : 1.12,
        ease
      );
      stageGroup.scale.setScalar(scaleVal);

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      dom.removeEventListener("pointerdown", onPointerDown);
      dom.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("resize", onResize);
      controls.dispose();
      renderer.dispose();
      stageGroupRef.current = null;
      carRootRef.current = null;
      container.innerHTML = "";
    };
  }, []);

  const cursorClass = !interactive
    ? ""
    : zoomMode
    ? isZoomedIn
      ? "car-3d-zoom-out"
      : "car-3d-zoom-in"
    : "car-3d-interactive";

  return (
    <div
      className={`car-3d-layer ${cursorClass}`}
      aria-label="Interactive 3D BMW M4"
    >
      <div ref={mountRef} className="car-3d-mount" />
      {!modelLoaded && (
        <div className="car-3d-loading">
          LOADING 3D M4 CHASSIS {loadPct > 0 ? `${loadPct}%` : "…"}
        </div>
      )}
    </div>
  );
}
