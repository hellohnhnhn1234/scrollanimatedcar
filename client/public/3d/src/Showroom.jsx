import { Suspense, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Environment, ContactShadows, useGLTF, Html } from "@react-three/drei";

function Model({ url, scale = 1, position = [0, 0, 0], onPick }) {
  const { scene } = useGLTF(url);
  return (
    <primitive
      object={scene}
      scale={scale}
      position={position}
      onClick={(e) => { e.stopPropagation(); onPick?.(e.object); }}
      onPointerOver={(e) => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "auto")}
    />
  );
}

export default function Showroom({ model = "engine" }) {
  const [picked, setPicked] = useState(null);
  const url = `/models/${model}.glb`;
  return (
    <Canvas camera={{ position: model === "car" ? [4.2, 1.6, 5] : [1.2, 0.9, 1.4], fov: 35 }} shadows dpr={[1, 2]}>
      <color attach="background" args={["#0b0b0d"]} />
      <Suspense fallback={null}>
        {/* Generated studio HDRI; swap for preset="studio" if you prefer */}
        <Environment files="/hdri/studio.hdr" />
        <Model url={url} scale={model === "battery" ? 3 : model === "car" ? 1 : 1.4} onPick={setPicked} />
        <ContactShadows position={[0, -0.001, 0]} opacity={0.6} blur={2.5} far={2} />
        {picked && (
          <Html position={picked.getWorldPosition(picked.position.clone())}>
            <div style={{ background: "#000a", color: "#fff", padding: "4px 8px", borderRadius: 6 }}>
              {picked.name}
            </div>
          </Html>
        )}
      </Suspense>
      <OrbitControls makeDefault enableDamping minDistance={0.5} maxDistance={4} />
    </Canvas>
  );
}
