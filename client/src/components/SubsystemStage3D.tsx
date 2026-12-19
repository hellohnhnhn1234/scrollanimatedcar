import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  addStudioLights,
  getGltfLoader,
  loadStudioEnvironment,
  normalizeModel,
} from "@/lib/threeSetup";

gsap.registerPlugin(ScrollTrigger);

interface SubsystemSpec {
  label: string;
  value: string;
}

interface SubsystemStage3DProps {
  id: string;
  index: string;
  eyebrow: string;
  title: string;
  accentWord: string;
  description: string;
  glbUrl: string;
  mode: "engine-explode" | "battery" | "interior";
  specs: SubsystemSpec[];
  theme?: "dark" | "light";
  refreshPriority?: number;
}

export function SubsystemStage3D({
  id,
  index,
  eyebrow,
  title,
  accentWord,
  description,
  glbUrl,
  mode,
  specs,
  theme = "dark",
  refreshPriority = 1,
}: SubsystemStage3DProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const [explodeProgress, setExplodeProgress] = useState(0);
  const explodeRef = useRef(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    const section = sectionRef.current;
    if (!container || !section) return;

    let disposed = false;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100
    );

    if (mode === "interior") {
      camera.position.set(2.4, 1.5, 2.8);
    } else if (mode === "battery") {
      camera.position.set(2.6, 1.6, 3.2);
    } else {
      camera.position.set(3.4, 1.8, 4.2);
    }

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
  controls.enableZoom = false;
  controls.minDistance = 1.6;
  controls.maxDistance = 8;

    const heroGroup = new THREE.Group();
    const shellGroup = new THREE.Group();
    scene.add(shellGroup);
    scene.add(heroGroup);

    const loader = getGltfLoader();

    // Load primary subsystem model (engine, battery, or interior)
    loader.load(
      glbUrl,
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        const targetSize = mode === "battery" ? 2.4 : mode === "interior" ? 3.2 : 2.7;
        normalizeModel(model, targetSize, true);
        heroGroup.add(model);
        setLoaded(true);
      },
      undefined,
      () => {
        if (!disposed) setLoaded(true);
      }
    );

    // For Engine Explode mode: load outer body shell that explodes & fades away
    // while the engine pops out from below
    const shellPieces: { mesh: THREE.Object3D; dir: THREE.Vector3 }[] = [];
    if (mode === "engine-explode") {
      loader.load("/3d/models/parts/body_shell_no_wheels.glb", (gltf) => {
        if (disposed) return;
        const shell = gltf.scene;
        normalizeModel(shell, 4.4, true);
        shell.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            const mat = child.material;
            if (mat) {
              const cloned = Array.isArray(mat)
                ? mat.map((m) => m.clone())
                : mat.clone();
              child.material = cloned;
              const arr = Array.isArray(cloned) ? cloned : [cloned];
              arr.forEach((m) => {
                m.transparent = true;
              });
            }
            const box = new THREE.Box3().setFromObject(child);
            const c = new THREE.Vector3();
            box.getCenter(c);
            const dir = c.clone().normalize();
            dir.y = Math.max(0.35, Math.abs(dir.y) + 0.3);
            shellPieces.push({ mesh: child, dir });
          }
        });
        shellGroup.add(shell);
      });
    }

    // ScrollTrigger choreography
    const st = ScrollTrigger.create({
      trigger: section,
      start: "top 75%",
      end: mode === "engine-explode" ? "center center" : "center 60%",
      scrub: 0.65,
      refreshPriority,
      onUpdate: (self) => {
        explodeRef.current = self.progress;
        setExplodeProgress(self.progress);
      },
    });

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
      const p = explodeRef.current;

      if (mode === "engine-explode") {
        // Engine pops up smoothly from below (-2.6 -> 0) as scroll advances
        const easeOut = 1 - Math.pow(1 - Math.min(1, p * 1.2), 3);
        heroGroup.position.y = THREE.MathUtils.lerp(-2.6, 0, easeOut);
        heroGroup.scale.setScalar(THREE.MathUtils.lerp(0.7, 1, easeOut));

        // Car shell explodes outward and dissolves away
        const shellFade = Math.max(0, 1 - p * 1.45);
        shellGroup.scale.setScalar(1 + p * 0.55);
        shellPieces.forEach(({ mesh, dir }) => {
          mesh.position.copy(dir).multiplyScalar(p * 2.2);
          if (mesh instanceof THREE.Mesh) {
            const mats = Array.isArray(mesh.material)
              ? mesh.material
              : [mesh.material];
            mats.forEach((m) => {
              m.opacity = shellFade;
            });
          }
        });
        shellGroup.visible = shellFade > 0.02;
      } else {
        // Battery & Interior gently rise into place on scroll
        const ease = 1 - Math.pow(1 - Math.min(1, p * 1.15), 3);
        heroGroup.position.y = THREE.MathUtils.lerp(-0.9, 0, ease);
      }

      heroGroup.rotation.y += 0.0032;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      st.kill();
      window.removeEventListener("resize", onResize);
      controls.dispose();
      renderer.dispose();
      container.innerHTML = "";
    };
  }, [glbUrl, mode, refreshPriority]);

  return (
    <section
      className={`subsystem-section subsystem-${theme}`}
      id={id}
      ref={sectionRef}
    >
      <div className="subsystem-grid">
        <div className="subsystem-copy">
          <p className={`eyebrow ${theme === "dark" ? "eyebrow-light" : ""}`}>
            <span className="eyebrow-line" /> {index} / {eyebrow}
          </p>
          <h2>
            {title}
            <br />
            <em>{accentWord}</em>
          </h2>
          <p className="subsystem-desc">{description}</p>

          <div className="subsystem-specs">
            {specs.map((spec) => (
              <div key={spec.label} className="subsystem-spec-card">
                <span>{spec.label}</span>
                <strong>{spec.value}</strong>
              </div>
            ))}
          </div>

          {mode === "engine-explode" && (
            <div className="subsystem-progress-pill">
              <span>SHELL EXTRACTION</span>
              <strong>{Math.round(explodeProgress * 100)}%</strong>
            </div>
          )}
        </div>

        <div className="subsystem-viewport">
          <div className="subsystem-glow" aria-hidden="true" />
          <div ref={mountRef} className="subsystem-canvas-mount" />
          {!loaded && (
            <div className="part-loading-pill">LOADING 3D MODULE…</div>
          )}
          <div className="subsystem-orbit-hint">
            DRAG TO ROTATE 360° · SCROLL TO ZOOM
          </div>
        </div>
      </div>
    </section>
  );
}
