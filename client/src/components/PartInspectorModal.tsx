import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { ArrowLeft, RotateCw } from "lucide-react";
import { CAR_PARTS, type CarPartSpec } from "@/data/carParts";
import {
  addStudioLights,
  getGltfLoader,
  loadStudioEnvironment,
  normalizeModel,
} from "@/lib/threeSetup";

interface PartInspectorModalProps {
  part: CarPartSpec | null;
  onSelectPart: (part: CarPartSpec) => void;
  onClose: () => void;
}

export function PartInspectorModal({
  part,
  onSelectPart,
  onClose,
}: PartInspectorModalProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  useEffect(() => {
    if (!part) return;
    const container = mountRef.current;
    if (!container) return;

    setLoading(true);
    let disposed = false;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      34,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    const dist = 3.6 * (part.cameraScale ?? 1.5);
    camera.position.set(dist * 0.72, dist * 0.36, dist * 0.85);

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
    controls.minDistance = 1.8;
    controls.maxDistance = 8.5;

    const group = new THREE.Group();
    scene.add(group);

    // Subtle studio floor ring
    const ringGeo = new THREE.RingGeometry(1.55, 1.58, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd3ff45,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -1.1;
    scene.add(ring);

    const loader = getGltfLoader();
    loader.load(
      part.glbUrl,
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        normalizeModel(model, 2.6, true);
        group.add(model);
        setLoading(false);
      },
      undefined,
      () => {
        if (!disposed) setLoading(false);
      }
    );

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
      if (autoRotateRef.current) {
        group.rotation.y += 0.005;
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      controls.dispose();
      renderer.dispose();
      container.innerHTML = "";
    };
  }, [part]);

  if (!part) return null;

  return (
    <div
      className="part-inspector-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`${part.name} 3D Inspector`}
    >
      <div className="part-inspector-topbar">
        <button
          type="button"
          className="back-to-car-btn"
          onClick={onClose}
        >
          <ArrowLeft size={16} />
          <span>Back to Inspecting Car</span>
        </button>

        <div className="inspector-badge">
          <span className="wordmark-dot" />
          <span>
            ISOLATED COMPONENT · {part.index} / {part.category}
          </span>
        </div>

        <button
          type="button"
          className={`inspector-spin-btn ${autoRotate ? "is-active" : ""}`}
          onClick={() => setAutoRotate((v) => !v)}
        >
          <RotateCw size={14} />
          <span>{autoRotate ? "Auto-Spin On" : "Auto-Spin Off"}</span>
        </button>
      </div>

      <div className="part-inspector-body">
        <div className="part-inspector-stage">
          <div className="part-stage-glow" aria-hidden="true" />
          <div ref={mountRef} className="part-canvas-mount" />
          {loading && (
            <div className="part-loading-pill">LOADING 3D COMPONENT…</div>
          )}
          <div className="part-orbit-hint">
            DRAG TO ROTATE 360° · SCROLL TO ZOOM
          </div>
        </div>

        <aside className="part-inspector-info">
          <span className="part-info-kicker">
            {part.index} / {part.category}
          </span>
          <h2>{part.name}</h2>
          <div className="part-info-stat">{part.headlineStat}</div>
          <p className="part-info-desc">{part.description}</p>

          <div className="part-specs-list">
            {part.specs.map((s) => (
              <div key={s.label} className="part-spec-row">
                <span>{s.label}</span>
                <strong>{s.value}</strong>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {/* Quick switcher for all spare parts */}
      <div className="part-switcher-bar">
        {CAR_PARTS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`part-chip ${item.id === part.id ? "part-chip-active" : ""}`}
            onClick={() => onSelectPart(item)}
          >
            <span>{item.index}</span>
            <span>{item.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
