import { pavilion } from "./pavilion.js";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  stops,
  roadDist,
  wet,
  bank,
  lamps,
  bridgeZ,
  onJetty,
  inland,
  nearBuilding,
  place,
  palms,
  signs,
  toLocal,
  lake,
  beltX,
  beltHalf,
  onPlaza,
  wrapZ,
  circumference,
} from "./land";
let seed = 12;
function rand() {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
}
const white = "#fff0ce",
  wood = "#976a47",
  dark = "#355347",
  leaf = ["#688645", "#7c9c4f", "#90a950", "#517b48", "#9caf58"];
const mat = new Map();
function mesh(g, c, x, y, z, p) {
  if (!mat.has(c))
    mat.set(
      c,
      new T.MeshStandardMaterial({
        color: c,
        flatShading: true,
        roughness: 0.95,
      }),
    );
  let m = new T.Mesh(g, mat.get(c));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  p.add(m);
  return m;
}
const box = (p, x, y, z, w, h, d, c) =>
  mesh(new T.BoxGeometry(w, h, d), c, x, y, z, p);
const ball = (p, x, y, z, a, b, d, c) => {
  let m = mesh(new T.IcosahedronGeometry(1, 1), c, x, y, z, p);
  m.scale.set(a, b, d);
  m.rotation.y = rand() * 4;
  return m;
};
function cyl(p, x, y, z, t, b, h, c, n = 10) {
  return mesh(new T.CylinderGeometry(t, b, h, n), c, x, y, z, p);
}
function line(p, a, b, r, c, r2 = r) {
  const v = new T.Vector3(...a),
    w = new T.Vector3(...b),
    u = w.clone().sub(v),
    m = cyl(p, 0, 0, 0, r2, r, u.length(), c, 7);
  m.position.copy(v.add(w).multiplyScalar(0.5));
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), u.normalize());
  return m;
}
function group(p, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
}
function disk(p, x, y, z, r, d, c) {
  let m = cyl(p, x, y, z, r, r, d, c, 20);
  m.rotation.x = Math.PI / 2;
  return m;
}
function palm(p, x, z, h) {
  let g = group(p, x, 0, z),
    bend = (rand() - 0.5) * 1.1;
  for (let i = 0; i < 7; i++) {
    let u = i / 7,
      v = (i + 1) / 7;
    line(
      g,
      [bend * u * u, h * u, 0],
      [bend * v * v, h * v, 0],
      0.12 * (1 - 0.47 * u),
      i % 2 ? "#986d43" : "#a47e50",
      0.105 * (1 - 0.47 * u),
    );
  }
  for (let i = 0; i < 11; i++) {
    let ang = i * 2.4 + rand() * 0.25,
      L = h * (0.36 + rand() * 0.26),
      rise = 0.35 + rand() * 0.45,
      dip = 0.22 + rand() * 0.5,
      w = 0.18 + rand() * 0.11;
    let verts = [];
    const v = (s, side) => [
      s * L,
      Math.sin(Math.PI * s) * rise -
        s * s * dip +
        (side === 0 ? 0.11 : 0) * Math.sin(Math.PI * s),
      side * w * Math.sin(Math.PI * s),
    ];
    for (let j = 0; j < 5; j++) {
      let u = j / 5,
        t = (j + 1) / 5;
      for (let k of [-1, 1])
        verts.push(
          ...v(u, 0),
          ...v(t, k),
          ...v(t, 0),
          ...v(u, 0),
          ...v(u, k),
          ...v(t, k),
        );
    }
    let geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    let m = mesh(geo, leaf[i % 5], bend, h, 0, g);
    m.material.side = T.DoubleSide;
    m.rotation.y = ang;
  }
  for (let i = 0; i < 3; i++)
    ball(
      g,
      bend + 0.13 * Math.cos(i * 2),
      h - 0.1,
      0.13 * Math.sin(i * 2),
      0.15,
      0.18,
      0.14,
      "#836744",
    );
}
function ring(g, x, y, z, r, t, color) {
  return mesh(new T.TorusGeometry(r, t, 8, 32), color, x, y, z, g);
}
function building(parent, id) {
  const s = stops[id],
    g = place(group(parent), s.x, s.z, -0.34, s.heading),
    paint = ["#ffefdf", "#f2bb67", "#577caa", "#e78c90"][id],
    trim = ["#67af9a", "#598e87", "#dae4ec", "#fff0d8"][id],
    glass = ["#468788", "#386b71", "#2b4b72", "#874e61"][id];
  box(g, 0, 0.15, 0, 5.92, 0.48, 3.9, "#e4d6bb");
  const floors = id === 0 ? 3 : id === 3 ? 2 : 3;
  for (let i = 0; i < floors; i++) {
    const y = i * 1.55 + 0.42;
    box(g, 0, y + 0.74, 0, 5.44, 1.55, 3.42, paint);
    box(g, 0, y + 1.46, 0, 5.73, 0.15, 3.66, trim);
    box(g, 0, y + 1.31, 0, 5.56, 0.07, 3.55, white);
    for (const side of [-1, 1]) {
      for (let j of [0, 1]) {
        const x = side * (1.28 + j * 0.83);
        box(g, x, y + 0.77, 1.739, 0.72, 1.03, 0.09, white);
        box(g, x, y + 0.77, 1.8, 0.6, 0.9, 0.05, glass);
        box(g, x, y + 0.77, -1.739, 0.72, 1.03, 0.09, white);
        box(g, x, y + 0.77, -1.8, 0.6, 0.9, 0.05, glass);
        box(g, x, y + 0.87, 1.84, 0.62, 0.047, 0.045, white);
        box(g, x, y + 0.77, 1.85, 0.036, 0.91, 0.04, white);
        box(g, side * 2.74, y + 0.76, j * 1.45 - 0.72, 0.09, 0.95, 1.05, white);
        box(g, side * 2.8, y + 0.76, j * 1.45 - 0.72, 0.06, 0.8, 0.9, glass);
      }
      if (id === 3 || id === 2) {
        box(g, side * 1.69, y + 0.14, 2, 1.97, 0.12, 0.73, trim);
        for (let j = 0; j < 10; j++)
          box(
            g,
            side * (0.8 + j * 0.2),
            y + 0.44,
            2.34,
            0.035,
            0.54,
            0.04,
            white,
          );
        box(g, side * 1.69, y + 0.71, 2.34, 1.98, 0.05, 0.055, white);
      }
    }
  }
  const h = floors * 1.55 + 0.42;
  box(g, 0, h + 0.07, 0, 5.43, 0.14, 3.4, white);
  box(g, 0, h + 0.21, 0, 4.95, 0.17, 3.04, trim);
  box(g, 0, h + 0.32, 0, 4.65, 0.095, 2.86, "#e6cdb2");
  cyl(g, 0, h * 0.5 + 0.24, 1.66, 0.91, 0.91, h + 0.48, paint, 36);
  for (let y = 2.1; y < h - 0.18; y += 0.32) {
    cyl(g, 0, y, 1.67, 0.93, 0.93, 0.3, glass, 32);
    cyl(g, 0, y + 0.15, 1.67, 0.95, 0.95, 0.046, white, 32);
  }
  for (let i = -4; i <= 4; i++) {
    let a = i * 0.31;
    box(
      g,
      Math.sin(a) * 0.945,
      (h + 1.85) / 2,
      1.67 + Math.cos(a) * 0.945,
      0.047,
      h - 1.88,
      0.05,
      white,
    );
  }
  for (let y of [1.87, h + 0.44])
    cyl(g, 0, y, 1.68, 1.03, 1.03, 0.14, trim, 36);
  box(g, 0, 1.09, 2.49, 1.18, 1.83, 0.14, white);
  box(g, 0, 1.08, 2.58, 1.02, 1.7, 0.09, glass);
  box(g, 0, 1.07, 2.65, 0.042, 1.65, 0.05, white);
  for (let side of [-1, 1])
    box(g, side * 0.095, 1.03, 2.69, 0.035, 0.32, 0.055, "#e1c078");
  for (let i = 0; i < 3; i++)
    box(g, 0, 0.18 - i * 0.1, 2.76 + i * 0.22, 1.9, 0.21, 0.25, "#ead8bf");
  if (id === 0) {
    cyl(g, 0, h + 0.85, 1.68, 0.9, 0.9, 0.91, paint, 32);
    cyl(g, 0, h + 1.33, 1.68, 0.99, 0.99, 0.115, trim, 36);
    ring(g, 0, h + 0.88, 2.57, 0.26, 0.06, trim);
    disk(g, 0, h + 0.88, 2.56, 0.21, 0.09, glass);
    line(g, [1.83, h, 0], [1.83, h + 1.72, 0], 0.026, wood);
  }
  if (id === 1) {
    let points = [
      [-1, h + 0.66, 0],
      [0, h + 1.98, 0],
      [1, h + 0.69, 0],
      [0, h + 0.78, 0.7],
      [-0.9, h + 1.72, -0.24],
      [0.88, h + 1.6, 0.12],
    ];
    for (let [i, j] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [0, 4],
      [4, 1],
      [1, 5],
      [5, 2],
      [1, 3],
    ])
      line(g, points[i], points[j], 0.054, glass);
    points.forEach(([x, y, z], i) =>
      ball(g, x, y, z, 0.245, 0.245, 0.245, i % 2 ? white : trim),
    );
  }
  if (id === 2) {
    box(g, 0, h + 1, 0, 2.7, 1.38, 1.06, "#2a4356");
    box(g, -0.46, h + 1.78, 0, 0.92, 0.33, 0.79, glass);
    disk(g, 0.29, h + 1, 0.65, 0.59, 0.46, white);
    disk(g, 0.29, h + 1, 0.91, 0.48, 0.14, glass);
    disk(g, 0.29, h + 1, 1, 0.34, 0.08, "#152d40");
    disk(g, 0.4, h + 1.14, 1.05, 0.092, 0.04, "#7ac9ca");
    box(g, -0.89, h + 1.36, 0.56, 0.43, 0.225, 0.1, white);
  }
  if (id === 3) {
    let arc = mesh(
      new T.TorusGeometry(1.11, 0.14, 10, 36, Math.PI),
      glass,
      0,
      h + 0.93,
      0,
      g,
    );
    for (let side of [-1, 1]) {
      box(g, side * 1.1, h + 0.68, 0, 0.39, 0.88, 0.68, glass);
      box(g, side * 0.88, h + 0.68, 0, 0.14, 0.71, 0.58, white);
    }
  }
  for (let side of [-1, 1]) {
    cyl(g, side * 2.42, 0.398, 2.14, 0.32, 0.23, 0.65, "#c47d53");
    for (let i = 0; i < 7; i++) {
      let b = ball(
        g,
        side * 2.42 + Math.sin(i * 4) * 0.18,
        0.798 + rand() * 0.3,
        2.14 + Math.cos(i * 4) * 0.18,
        0.16,
        0.41,
        0.16,
        leaf[i % 5],
      );
      b.rotation.z = Math.sin(i) * 0.7;
    }
  }
}
function cafe(root) {
  const s = stops[4],
    g = place(group(root), s.x, s.z, -0.05, s.heading);
  cyl(g, 0, -0.09, 0, 2.42, 2.46, 0.52, wood, 36);
  cyl(g, 0, 0.62, 0, 1.65, 1.65, 1.1, "#ad744a", 32);
  for (let i = 0; i < 36; i++)
    box(
      g,
      Math.sin((i * Math.PI) / 18) * 1.65,
      0.65,
      Math.cos((i * Math.PI) / 18) * 1.65,
      0.052,
      1.02,
      0.075,
      "#865530",
    );
  cyl(g, 0, 1.21, 0, 1.93, 1.93, 0.14, white, 36);
  for (let x of [-1.54, 1.54]) cyl(g, x, 2.11, 0, 0.079, 0.09, 2.3, white);
  cyl(g, 0, 3.12, 0, 2.05, 2.2, 0.32, "#c5694e", 40);
  cyl(g, 0, 3.53, 0, 1.62, 2.13, 0.56, white, 40);
  cyl(g, 0, 3.85, 0, 1.34, 1.65, 0.12, "#efad80", 40);
  for (let x of [-1.1, 0, 1.1]) {
    line(g, [x, 3, 0.85], [x, 2.7, 0.85], 0.022, wood);
    ball(g, x, 2.57, 0.85, 0.2, 0.2, 0.2, "#ffeab5");
    cyl(g, x, 0.44, 1.98, 0.1, 0.136, 0.8, wood);
    cyl(g, x, 0.83, 1.98, 0.338, 0.34, 0.13, "#efb678", 20);
  }
  for (let x of [-0.32, 0.22, 0.55]) {
    cyl(g, x, 1.44, 1.35, 0.115, 0.084, 0.28, white);
    cyl(g, x, 1.582, 1.35, 0.092, 0.092, 0.01, "#975f33");
  }
  ball(g, -0.85, 1.54, 1.06, 0.36, 0.32, 0.33, "#d86339");
  ring(g, -0.86, 1.78, 1.06, 0.27, 0.035, wood);
  line(g, [-1, 1.48, 1.08], [-1.34, 1.73, 1.08], 0.12, "#d86339", 0.07);
}
function pack(root) {
  root.updateMatrixWorld(true);
  const byMaterial = new Map(),
    out = new T.Group();
  root.traverse((m) => {
    if (!m.isMesh) return;
    let geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    geo.deleteAttribute("uv");
    geo.applyMatrix4(m.matrixWorld);
    if (!byMaterial.has(m.material)) byMaterial.set(m.material, []);
    byMaterial.get(m.material).push(geo);
  });
  for (const [material, geos] of byMaterial) {
    const m = new T.Mesh(mergeGeometries(geos), material);
    m.castShadow = m.receiveShadow = true;
    out.add(m);
    geos.forEach((g) => g.dispose());
  }
  return out;
}
function studio(root, s) {
  const g = place(group(root), s.x, s.z, 0, s.heading),
    teal = "#247974",
    terracotta = "#be6046";
  // Low planked veranda, with the stair centred on the clear approach.
  box(g, 0, -0.12, 0, 5.22, 0.32, 4.22, wood);
  for (let k = -10; k <= 10; k++)
    box(g, 0, 0.051, k * 0.2, 5.17, 0.04, 0.19, "#dfb47e");
  box(g, 0, 0.018, 2.21, 2.45, 0.06, 0.22, wood);
  for (const x of [-2.22, 2.22]) {
    for (const z of [-1.62, 1.71]) {
      box(g, x, 1.37, z, 0.16, 2.72, 0.16, white);
      box(g, x, 0.32, z, 0.27, 0.63, 0.27, teal);
      line(g, [x, 2.02, z], [x * 0.72, 2.63, z], 0.064, wood);
    }
    for (let j = 0; j < 7; j++)
      box(g, x, 1.23, -1.48 + j * 0.28, 0.11, 2.34, 0.085, wood);
    ball(g, x * 0.74, 2.14, 1.8, 0.13, 0.18, 0.13, "#fff4ce");
  }
  box(g, 0, 1.3, -1.6, 4.58, 2.6, 0.12, teal);
  // Editing monitor with a timeline, alongside a community noticeboard.
  for (const x of [-1.03, 1.03]) {
    box(g, x, 1.48, -1.47, 1.7, 1.02, 0.12, white);
    box(g, x, 1.48, -1.38, 1.57, 0.89, 0.08, x < 0 ? dark : wood);
  }
  for (let i = 0; i < 4; i++) {
    box(
      g,
      -1.56 + i * 0.35,
      1.28 + (i % 2) * 0.13,
      -1.315,
      0.32,
      0.09,
      0.06,
      i % 2 ? terracotta : "#8dd1c6",
    );
    box(
      g,
      0.57 + (i % 2) * 0.71,
      1.67 - Math.floor(i / 2) * 0.4,
      -1.313,
      0.49,
      0.3,
      0.06,
      i % 2 ? white : "#8dd1c6",
    ).rotation.z = 0.1 * (i - 1);
  }
  box(g, -1, 1.7, -1.31, 1.28, 0.3, 0.06, "#8dd1c6");
  box(g, 0, 2.58, 0, 5.85, 0.17, 4.93, white);
  for (let j = 0; j < 7; j++)
    box(
      g,
      0,
      2.72 + j * 0.115,
      0,
      6 - j * 0.52,
      0.15,
      5 - j * 0.52,
      j % 2 ? terracotta : "#cc7656",
    );
  box(g, 0, 2.76, 2.45, 4.27, 0.64, 0.15, teal);
}
export function makeWorld(models, fitted) {
  seed = 17;
  const root = new T.Group(),
    custom = new T.Group();
  for (let i = 0; i < 5; i++) {
    if (i === 3) {
      studio(root, stops[i]);
      continue;
    }
    const key = ["studio", "experience", "achievements", null, "chai"][i],
      s = stops[i];
    if (models[key])
      custom.add(
        place(fitted(models[key], 5.8, 6.3, 4.4), s.x, s.z, 0, s.heading),
      );
    else if (i === 4) cafe(root);
    else building(root, i);
  }
  // Follow the road bend with short planks spanning the inlet.
  for (let k = -6; k <= 6; k++) {
    const z = bridgeZ + k * 0.18;
    const g = place(group(root), beltX(z), z, 0.043);
    for (let j = -4; j <= 4; j++) {
      const x = j * 0.4;
      box(g, x, (-x * x) / 38, 0, 0.403, 0.042, 0.17, k % 2 ? wood : "#bc8754");
    }
    if (k % 3 === 0)
      for (const side of [-1, 1])
        cyl(g, side * 1.8, 0.052, 0, 0.057, 0.061, 0.39, wood);
  }
  // A jetty following the globe all the way to the path.
  for (let i = 0; i <= 21; i++) {
    const g = place(group(root), lake.x + i * 0.2, lake.z, 0.05);
    box(g, 0, 0, 0, 0.189, 0.049, 1.22, i % 2 ? wood : "#b98351");
    if (i % 6 === 0)
      for (const side of [-1, 1])
        cyl(g, 0, 0.09, side * 0.6, 0.047, 0.056, 0.41, wood);
  }
  for (let i = 0; i < 40; i++) {
    const t = (i - 20) / 26,
      h = 0.22 + 0.18 * Math.sin(i * 3.4) ** 2;
    const g = place(
      group(root),
      lake.x - 2 * Math.sqrt(1 - t * t) * bank(t) + 0.1 * Math.cos(i),
      lake.z + t * 3.3,
    );
    cyl(g, 0, h / 2, 0, 0.013, 0.028, h, "#669148");
    if (i % 3 === 0) cyl(g, 0, h, 0, 0.027, 0.026, 0.13, "#945930");
  }
  if (models.palm) {
    for (const [x, z] of palms)
      custom.add(
        place(fitted(models.palm, 4.5, 3.5 + rand() * 1.7, 4.5), x, z),
      );
  } else {
    // Bake the trunk and leaf colours once and reuse the geometry around the coast.
    const source = new T.Group();
    palm(source, 0, 0, 4.2);
    const parts = pack(source).children.map(({ geometry, material }) => {
      const colors = new Float32Array(geometry.attributes.position.count * 3);
      for (let j = 0; j < colors.length; j += 3)
        material.color.toArray(colors, j);
      geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
      return geometry;
    });
    const grove = new T.InstancedMesh(
      mergeGeometries(parts),
      new T.MeshStandardMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        flatShading: true,
      }),
      palms.length,
    );
    parts.forEach((part) => part.dispose());
    const transform = new T.Object3D();
    palms.forEach(([x, z], i) => {
      place(transform, x, z, -0.08, i * 2.4);
      transform.scale.setScalar(0.84 + 0.37 * rand());
      transform.updateMatrix();
      grove.setMatrixAt(i, transform.matrix);
    });
    grove.castShadow = grove.receiveShadow = true;
    custom.add(grove);
  }
  for (const [i, b] of signs.entries()) {
    if (i === 6 || i === 3) continue;
    const g = place(
      group(root),
      b.x,
      b.z,
      i === 0 ? -0.68 : -0.04,
      stops[i].heading,
    );
    for (const x of [-1.08, 1.08]) {
      box(g, x, 1.14, 0, 0.117, 2.34, 0.15, "#3d3a36");
      box(g, x, 0.15, 0, 0.19, 0.3, 0.21, "#2c2a27");
    }
    box(g, 0, 1.76, 0, 2.95, 1.48, 0.14, "#2f2c29");
    box(g, 0, 2.52, 0, 3.05, 0.075, 0.18, stops[i].color);
  }
  // Beach umbrellas on the shore across the road from the tea stall.
  const tea = stops[4];
  for (let i = 0; i < 5; i++) {
    const z = tea.z - 5 + i * 2.5,
      x = beltX(z) - tea.side * (beltHalf(z) - 2.2 - (i % 2) * 0.8),
      g = place(group(root), x, z, -0.07, i * 0.8);
    cyl(g, 0, 0.88, 0, 0.037, 0.038, 1.85, wood);
    for (let j = 0; j < 10; j++) {
      const wedge = mesh(
        new T.CylinderGeometry(
          0.04,
          1,
          0.45,
          4,
          1,
          false,
          (j * Math.PI) / 5,
          Math.PI / 5,
        ),
        j % 2 ? white : ["#eb7054", "#f4ad47", "#56b5b2"][i % 3],
        0,
        1.78,
        0,
        g,
      );
      wedge.material.side = T.DoubleSide;
    }
    box(g, 0.56, 0.012, 0, 0.55, 0.04, 1.56, i % 2 ? "#ffda88" : "#e98d74");
  }
  // Two street lamps light each village square.
  for (const p of lamps) {
    const g = place(group(root), p[0], p[1], -0.016);
    cyl(g, 0, 1.14, 0, 0.047, 0.075, 2.32, "#355650");
    cyl(g, 0, 0.19, 0, 0.13, 0.16, 0.39, dark);
    cyl(g, 0, 2.33, 0, 0.22, 0.09, 0.14, dark);
    ball(g, 0, 2.57, 0, 0.21, 0.28, 0.21, "#fff4ce");
    cyl(g, 0, 2.84, 0, 0.045, 0.255, 0.18, dark);
  }
  const result = pack(root);
  result.add(custom, pavilion(5), pavilion(6));
  return result;
}
export function forest(models, fitted) {
  seed = 53;
  let trees = [],
    root = new T.Group();
  const near = (ax, az, bx, bz, d) => Math.hypot(ax - bx, wrapZ(az - bz)) < d;
  for (let i = 0; i < 900; i++) {
    const z = wrapZ(rand() * circumference),
      x = beltX(z) + (rand() * 2 - 1) * beltHalf(z) * 0.86;
    if (
      !inland(x, z, 0.89) ||
      wet(x, z) ||
      onJetty(x, z) ||
      nearBuilding(x, z) ||
      roadDist(x, z) < 1.95 ||
      onPlaza(x, z, 1.4) ||
      trees.some((p) => near(p.x, p.z, x, z, 1.67)) ||
      stops.some((s) => near(x, z, s.x, s.z, 4.68)) ||
      palms.some(([a, b]) => near(x, z, a, b, 2)) ||
      signs.some((b) => near(x, z, b.x, b.z, 2.6))
    )
      continue;
    if (
      stops.some((s) => {
        const p = toLocal(s, x, z);
        return Math.abs(p.x) < 4.2 && p.z > 1 && p.z < 15.5;
      })
    )
      continue;
    trees.push({ x, z, type: i % 3, scale: 0.6 + rand() * 0.6 });
  }
  for (let type = 0; type < 3; type++) {
    const source = models[["rain-tree", "mango-tree", "oval-tree"][type]];
    if (source) {
      const prepared = fitted(source, 2.6, 3.7, 2.5);
      prepared.updateMatrixWorld(true);
      const groupTrees = trees.filter((tree) => tree.type === type);
      prepared.traverse((part) => {
        if (!part.isMesh) return;
        const instances = new T.InstancedMesh(
          part.geometry,
          part.material,
          groupTrees.length,
        );
        instances.castShadow = instances.receiveShadow = true;
        groupTrees.forEach(({ x, z, scale }, i) => {
          const obj = place(new T.Object3D(), x, z, -0.06, i);
          obj.scale.setScalar(scale);
          obj.updateMatrix();
          instances.setMatrixAt(i, obj.matrix.multiply(part.matrixWorld));
        });
        root.add(instances);
      });
      continue;
    }
    const tree = new T.Group(),
      h = [1.66, 2.1, 2.65][type],
      colors = [
        ["#679938", "#86b43b", "#599335"],
        ["#397f4d", "#4c9851", "#69a743"],
        ["#a2bb43", "#92b948", "#7a9e3a"],
      ][type];
    cyl(tree, 0, h * 0.42, 0, 0.094, 0.21, h * 0.91, "#84502f", 8);
    for (let j = 0; j < 13; j++) {
      const a = j * 2.4,
        d = type === 2 ? 0.38 : 0.8,
        y = h + Math.sin(j * 7.3) * 0.33;
      ball(
        tree,
        Math.cos(a) * d * (j % 3 ? 1 : 0.35),
        y,
        Math.sin(a) * d * (j % 3 ? 1 : 0.35),
        0.64,
        type === 2 ? 1.12 : 0.65,
        0.63,
        colors[j % 3],
      );
    }
    const batch = pack(tree),
      list = trees.filter((p) => p.type === type);
    for (const part of batch.children) {
      const m = new T.InstancedMesh(part.geometry, part.material, list.length);
      m.castShadow = m.receiveShadow = true;
      list.forEach(({ x, z, scale }, i) => {
        const d = place(new T.Object3D(), x, z, -0.08, i);
        d.scale.setScalar(scale);
        d.updateMatrix();
        m.setMatrixAt(i, d.matrix);
      });
      root.add(m);
    }
  }
  root.userData.trunks = trees;
  const breeze = { value: 0 };
  root.userData.breeze = breeze;
  for (const part of root.children) {
    part.material = part.material.clone();
    part.material.onBeforeCompile = (shader) => {
      shader.uniforms.breeze = breeze;
      shader.vertexShader =
        "uniform float breeze;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
         float windPhase = dot(instanceMatrix[3].xz, vec2(0.75,0.42));
         transformed.x += 0.009 * position.y * position.y * sin(breeze * 1.3 + windPhase);
         transformed.z += 0.013 * position.y * cos(breeze * 0.97 + windPhase);`,
        );
    };
  }
  return root;
}
