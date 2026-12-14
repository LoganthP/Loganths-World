"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { person } from "../lib/avatar";
import { dispose } from "./reliability";
function Figure() {
  const avatar = useMemo(person, []);
  useEffect(() => () => dispose(avatar), [avatar]);
  useFrame((_, dt) =>
    avatar.userData.animate(Math.min(dt, 0.05), 0, false, false),
  );
  return (
    <primitive object={avatar} position={[0, -1.466, 0]} rotation-y={0.19} />
  );
}
export default function Portrait({ fallback }) {
  return (
    <div className="portrait">
      <Canvas
        fallback={fallback}
        camera={{ position: [0, 0, 1.86], fov: 30 }}
        dpr={[1, 1.5]}
      >
        <hemisphereLight intensity={1.69} />
        <directionalLight position={[-3, 5, 4]} intensity={2.2} />
        <Figure />
      </Canvas>
    </div>
  );
}
