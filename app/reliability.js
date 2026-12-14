"use client";
import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
export function ContextWatch({ state }) {
  const { gl } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    function lost(e) {
      e.preventDefault();
      state.current.lost();
    }
    function restored() {
      state.current.loaded();
    }
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    return () => {
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
    };
  }, [gl, state]);
  return null;
}
export function dispose(root) {
  const materials = new Set(),
    geometries = new Set();
  root.traverse((o) => {
    if (o.geometry) geometries.add(o.geometry);
    if (o.material) for (const m of [o.material].flat()) materials.add(m);
    if (o.isInstancedMesh) o.dispose();
  });
  for (const geo of geometries) geo.dispose();
  for (const m of materials) {
    for (const texture of Object.values(m))
      if (texture?.isTexture) texture.dispose();
    m.dispose();
  }
}
