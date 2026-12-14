import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const up = new T.Vector3(0, 1, 0);
export const v = (...args) => new T.Vector3(...args);
export function atelier() {
  const materials = new Map();
  function add(p, geometry, c, x = 0, y = 0, z = 0) {
    if (!materials.has(c))
      materials.set(
        c,
        c.isMaterial
          ? c
          : new T.MeshStandardMaterial({ color: c, roughness: 0.73 }),
      );
    const m = new T.Mesh(geometry, materials.get(c));
    p.add(m);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  function group(p, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    p.add(g);
    return g;
  }
  function oval(p, c, x, y, z, w, h, d, n = 16) {
    const m = add(
      p,
      new T.SphereGeometry(1, n, Math.max(6, n / 2)),
      c,
      x,
      y,
      z,
    );
    m.scale.set(w, h, d);
    return m;
  }
  function box(p, c, x, y, z, w, h, d, r = 0.008) {
    return add(p, new RoundedBoxGeometry(w, h, d, 1, r), c, x, y, z);
  }
  function rod(p, c, a, b, r, r2 = r, n = 10) {
    const axis = v(...b).sub(v(...a)),
      center = v(...a).lerp(v(...b), 0.5);
    const m = add(
      p,
      new T.CylinderGeometry(r2, r, axis.length(), n),
      c,
      ...center.toArray(),
    );
    m.quaternion.setFromUnitVectors(up, axis.normalize());
    return m;
  }
  function pipe(p, c, pts, r, n = 20, closed = false) {
    return add(
      p,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          pts.map((a) => v(...a)),
          closed,
        ),
        n,
        r,
        7,
        closed,
      ),
      c,
    );
  }
  function torus(p, c, x, y, z, r, width, axis = "x", arc = Math.PI * 2) {
    const m = add(p, new T.TorusGeometry(r, width, 9, 40, arc), c, x, y, z);
    if (axis === "x") m.rotation.y = Math.PI / 2;
    if (axis === "y") m.rotation.x = Math.PI / 2;
    return m;
  }
  // Each section specifies longitudinal position, lateral and vertical radius, then centre offsets.
  function loft(p, c, sections, axis = "y", sides = 24, exponent = 1) {
    const points = [],
      index = [],
      pow = (a) => Math.sign(a) * Math.pow(Math.abs(a), exponent);
    for (let j = 0; j < sections.length; j++) {
      const [u, w, h, offset = 0, side = 0] = sections[j];
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * 2 * Math.PI,
          x = side + pow(Math.cos(a)) * w,
          b = offset + pow(Math.sin(a)) * h;
        points.push(x, axis === "y" ? u : b, axis === "y" ? b : u);
        if (j) {
          const k = (j - 1) * sides + i,
            l = (j - 1) * sides + ((i + 1) % sides);
          if (axis === "y")
            index.push(k, k + sides, l, l, k + sides, l + sides);
          else index.push(k, l, k + sides, l, l + sides, k + sides);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    return add(p, geo, c);
  }
  return { add, group, oval, box, rod, pipe, torus, loft };
}
// Collapse only rigid children. Pivot groups and texture coordinates stay independent.
export function batch(root) {
  const groups = new Map();
  for (const m of [...root.children]) {
    if (!m.isMesh || m.material.map || m.userData.dynamic) continue;
    m.updateMatrix();
    const geometry = m.geometry.index
      ? m.geometry.toNonIndexed()
      : m.geometry.clone();
    geometry.applyMatrix4(m.matrix);
    geometry.deleteAttribute("uv");
    if (!groups.has(m.material)) groups.set(m.material, []);
    groups.get(m.material).push(geometry);
    root.remove(m);
    m.geometry.dispose();
  }
  for (const [material, parts] of groups) {
    const m = new T.Mesh(mergeGeometries(parts), material);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    parts.forEach((p) => p.dispose());
  }
  return root;
}
// Conform the contact patch to the island so it never cuts through the ground.
export function contact(root, width, length, radius) {
  const geo = new T.PlaneGeometry(width, length, 6, 12);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, 0.009 - (pos.getX(i) ** 2 + pos.getZ(i) ** 2) / (2 * radius));
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      "varying vec2 p; void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "varying vec2 p; void main(){gl_FragColor=vec4(.14,.09,.04,.36*(1.-smoothstep(.05,.5,length(p))));}",
  });
  const mesh = new T.Mesh(geo, mat);
  root.add(mesh);
  return mesh;
}
