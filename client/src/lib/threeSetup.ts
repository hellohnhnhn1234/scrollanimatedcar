import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import type { PaintOption } from "@/data/carParts";

let sharedLoader: GLTFLoader | null = null;

export function getGltfLoader(): GLTFLoader {
  if (sharedLoader) return sharedLoader;
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
  loader.setDRACOLoader(draco);
  sharedLoader = loader;
  return loader;
}

export function loadStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  hdrUrl = "/3d/hdri/studio.hdr"
) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const rgbeLoader = new RGBELoader();
  rgbeLoader.load(
    hdrUrl,
    (texture) => {
      const envMap = pmrem.fromEquirectangular(texture).texture;
      scene.environment = envMap;
      texture.dispose();
      pmrem.dispose();
    },
    undefined,
    () => {
      pmrem.dispose();
    }
  );
}

export function addStudioLights(scene: THREE.Scene) {
  const ambient = new THREE.AmbientLight(0xffffff, 0.85);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
  keyLight.position.set(5, 8, 6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xf2f1e9, 1.1);
  fillLight.position.set(-6, 4, 4);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xd3ff45, 0.9);
  rimLight.position.set(0, 4, -7);
  scene.add(rimLight);
}

/**
 * Centers an arbitrary GLTF root at the origin (resting on Y = 0 or centered)
 * and scales it so its largest dimension equals `targetSize`.
 */
export function normalizeModel(
  root: THREE.Object3D,
  targetSize = 4.2,
  centerY = true
) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = targetSize / maxDim;

  root.scale.multiplyScalar(scale);
  root.position.x -= center.x * scale;
  root.position.z -= center.z * scale;
  root.position.y -= centerY ? center.y * scale : box.min.y * scale;
  root.updateMatrixWorld(true);

  return { scale, size: size.multiplyScalar(scale) };
}

/**
 * Updates body-paint materials on the full 3D car without altering tires,
 * glass, chrome, brake calipers, or interior trim.
 */
export function applyCarPaint(root: THREE.Object3D, paint: PaintOption) {
  const targetColor = new THREE.Color(paint.hex);

  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const materials = Array.isArray(child.material)
      ? child.material
      : [child.material];

    materials.forEach((mat) => {
      if (!(mat instanceof THREE.MeshStandardMaterial)) return;
      const matName = (mat.name || "").toLowerCase();
      const meshName = (child.name || "").toLowerCase();

      const isExplicitPaint =
        mat.userData.isCarPaint === true ||
        matName.includes("arm4_main") ||
        matName.includes("paint") ||
        matName.includes("body") ||
        matName.includes("car_color") ||
        matName.includes("emerald") ||
        matName.includes("green") ||
        meshName.includes("body") ||
        meshName.includes("door") ||
        meshName.includes("hood") ||
        meshName.includes("fender") ||
        meshName.includes("bumper");

      const isExcluded =
        matName.includes("glass") ||
        matName.includes("window") ||
        matName.includes("tire") ||
        matName.includes("rubber") ||
        matName.includes("wheel") ||
        matName.includes("rim") ||
        matName.includes("brake") ||
        matName.includes("caliper") ||
        matName.includes("light") ||
        matName.includes("lamp") ||
        matName.includes("chrome") ||
        matName.includes("carbon") ||
        matName.includes("interior") ||
        matName.includes("seat") ||
        matName.includes("grille");

      // Match green-tinted procedural paint on initial load, then remember via userData
      const hsl = { h: 0, s: 0, l: 0 };
      mat.color.getHSL(hsl);
      const isGreenishBody =
        !isExcluded && hsl.s > 0.25 && hsl.h >= 0.25 && hsl.h <= 0.55;

      if ((isExplicitPaint && !isExcluded) || isGreenishBody) {
        mat.userData.isCarPaint = true;
        mat.color.copy(targetColor);
        mat.metalness = paint.metalness;
        mat.roughness = paint.roughness;
        mat.needsUpdate = true;
      }
    });
  });
}
