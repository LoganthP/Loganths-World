import { manifest } from "../lib/profile";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { useEffect, useState } from "react";
import * as T from "three";
export function useModels() {
  const [models, setModels] = useState({});
  useEffect(() => {
    let live = true;
    const abort = new AbortController();
    async function read() {
      let res = await fetch(manifest.models, {
        signal: AbortSignal.any([abort.signal, AbortSignal.timeout(5000)]),
      });
      if (!res.ok) return;
      const index = await res.json();
      if (!live || !Object.keys(index).length) return;
      const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
        import("three/examples/jsm/loaders/GLTFLoader.js"),
        import("three/examples/jsm/libs/meshopt_decoder.module.js"),
      ]);
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const entries = await Promise.all(
        Object.entries(index)
          .filter(([key]) =>
            [
              "studio",
              "experience",
              "achievements",
              "chai",
              "palm",
              "rain-tree",
              "mango-tree",
              "oval-tree",
            ].includes(key),
          )
          .map(async ([key, url]) => {
            try {
              if (!/^\/models\/[\w.-]+\.glb$/i.test(url)) return [key, null];
              let gltf;
              for (let i = 0; i < 2 && !gltf; i++) {
                try {
                  const r = await fetch(url, {
                    signal: AbortSignal.any([
                      abort.signal,
                      AbortSignal.timeout(6500),
                    ]),
                  });
                  if (r.ok)
                    gltf = await loader.parseAsync(
                      await r.arrayBuffer(),
                      "/models/",
                    );
                } catch {}
              }
              if (!live || !gltf) return [key, null];
              const size = new T.Box3()
                .setFromObject(gltf.scene)
                .getSize(new T.Vector3());
              if (!size.toArray().every((v) => Number.isFinite(v) && v > 0))
                return [key, null];
              gltf.scene.animations = gltf.animations;
              return [key, gltf.scene];
            } catch {
              return [key, null];
            }
          }),
      );
      if (live && entries.length)
        setModels(Object.fromEntries(entries.filter(([, v]) => v)));
    }
    read().catch(() => {});
    return () => {
      live = false;
      abort.abort();
    };
  }, []);
  return models;
}
export function fitted(source, width, height, depth) {
  let model = clone(source),
    bounds = new T.Box3().setFromObject(model),
    size = bounds.getSize(new T.Vector3()),
    center = bounds.getCenter(new T.Vector3()),
    scale = Math.min(width / size.x, height / size.y, depth / size.z);
  let wrapper = new T.Group();
  model.position.sub(new T.Vector3(center.x, bounds.min.y, center.z));
  wrapper.add(model);
  wrapper.scale.setScalar(scale);
  wrapper.traverse((m) => {
    if (m.isMesh) m.castShadow = m.receiveShadow = true;
  });
  return wrapper;
}
