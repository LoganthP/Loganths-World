import * as T from "three";
import { ponds, surface, bank } from "./land.js";
import { atelier } from "./mesh.js";

// Lakes and other water features drawn on top of the land.
export function coastalRoute() {
  const root = new T.Group();
  const { add } = atelier();
  for (const [cx, cz, rx, rz] of ponds) {
    const positions = [],
      indices = [];
    for (let ring = 0; ring <= 8; ring++)
      for (let i = 0; i <= 48; i++) {
        const a = (i * Math.PI) / 24,
          r = ring / 8;
        positions.push(
          ...surface(
            cx +
              rx *
                r *
                Math.cos(a) *
                (Math.cos(a) < 0 ? bank(r * Math.sin(a)) : 1),
            cz + rz * r * Math.sin(a),
            rz < 1 ? 0.034 : 0.031,
          ).toArray(),
        );
        const k = ring * 49 + i;
        if (ring < 8 && i < 48)
          indices.push(k, k + 49, k + 1, k + 1, k + 49, k + 50);
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    add(
      root,
      geo,
      new T.MeshStandardMaterial({
        color: "#64b7b0",
        roughness: 0.26,
        side: T.DoubleSide,
      }),
    );
  }
  return root;
}
