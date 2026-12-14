import * as T from "three";
import { atelier, batch } from "./mesh.js";
import { R } from "./land.js";
export const radius = 0.333,
  axles = [-0.68, 0.68];
export function wheelHeight(z) {
  return Math.sqrt((R + radius) ** 2 - z * z) - R;
}
function badge() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#15191c";
  ctx.strokeStyle = "#e7d298";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(7, 7, 498, 178, 84);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffe5ae";
  ctx.font = "bold 77px Georgia";
  ctx.textAlign = "center";
  ctx.fillText("ROYAL", 256, 83);
  ctx.fillText("ENFIELD", 256, 157);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return new T.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.1 });
}
export function bullet() {
  const { add, group, rod, pipe, oval, loft, torus, box } = atelier();
  const root = new T.Group(),
    frame = group(root),
    fork = group(root, 0, 0, 0.68),
    stand = group(frame, -0.127, 0.238, -0.12);
  const grips = (root.userData.grips = {});
  const paint = new T.MeshStandardMaterial({
    color: "#191f23",
    metalness: 0.44,
    roughness: 0.21,
  });
  const chrome = new T.MeshStandardMaterial({
    color: "#dce3e2",
    metalness: 0.64,
    roughness: 0.23,
  });
  const gold = new T.MeshStandardMaterial({
    color: "#ddae64",
    metalness: 0.35,
    roughness: 0.37,
  });
  const tyre = "#181a1e",
    leather = "#28282c",
    steel = "#6b7479",
    amber = "#f39b3a";
  const lamp = new T.MeshStandardMaterial({
    color: "#fff8db",
    emissive: "#ffe8ad",
    emissiveIntensity: 0.22,
  });
  const rear = new T.MeshStandardMaterial({
    color: "#b5271e",
    emissive: "#f71b0b",
    emissiveIntensity: 0.12,
  });
  const wheels = [];
  for (const [i, z] of axles.entries()) {
    const parent = i ? fork : root,
      cz = i ? 0 : z,
      h = wheelHeight(z),
      w = group(parent, 0, h, cz);
    wheels.push(w);
    torus(w, tyre, 0, 0, 0, 0.279, 0.054);
    torus(w, chrome, 0, 0, 0, 0.245, 0.016);
    torus(w, steel, 0, 0, 0, 0.23, 0.006);
    rod(w, chrome, [-0.072, 0, 0], [0.072, 0, 0], 0.066, 0.066, 24);
    for (let k = 0; k < 40; k++) {
      const a = (k * Math.PI) / 20,
        s = k % 2 ? 1 : -1;
      rod(
        w,
        chrome,
        [
          s * 0.042,
          0.058 * Math.sin(a + 0.42 * s),
          0.058 * Math.cos(a + 0.42 * s),
        ],
        [s * 0.009, 0.237 * Math.sin(a), 0.237 * Math.cos(a)],
        0.0026,
        0.0026,
        5,
      );
      const tread = add(
        w,
        new T.BoxGeometry(0.074, 0.011, 0.019),
        "#262729",
        0,
        0.328 * Math.sin(a),
        0.328 * Math.cos(a),
      );
      tread.rotation.order = "XYZ";
      tread.rotation.x = Math.PI / 2 - a;
      tread.rotation.y = s * 0.28;
    }
    if (i) {
      rod(w, steel, [0.043, 0, 0], [0.053, 0, 0], 0.112, 0.112, 32);
      torus(w, chrome, 0.056, 0, 0, 0.097, 0.008);
      for (let k = 0; k < 16; k++) {
        let a = (k * Math.PI) / 8;
        rod(
          w,
          tyre,
          [0.054, 0.083 * Math.cos(a), 0.083 * Math.sin(a)],
          [0.058, 0.083 * Math.cos(a), 0.083 * Math.sin(a)],
          0.007,
        );
      }
    }
    batch(w);
    const guard = group(parent, 0, h, cz);
    const verts = [],
      faces = [];
    for (let j = 0; j <= 36; j++) {
      const a = (i ? -0.99 : -1.43) + (j / 36) * (i ? 2 : 2.59);
      for (let k = 0; k <= 8; k++) {
        const u = k / 4 - 1,
          r = 0.376 - 0.029 * u * u;
        verts.push(0.078 * u, r * Math.cos(a), r * Math.sin(a));
        if (j < 36 && k < 8) {
          const l = j * 9 + k;
          faces.push(l, l + 9, l + 1, l + 1, l + 9, l + 10);
        }
      }
    }
    const shell = new T.BufferGeometry();
    shell.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    shell.setIndex(faces);
    shell.computeVertexNormals();
    const gloss = paint.clone();
    gloss.side = T.DoubleSide;
    add(guard, shell, gloss);
    for (let s of [-1, 1]) {
      const points = [];
      for (let j = 0; j <= 18; j++) {
        let a = (i ? -0.99 : -1.43) + (j / 18) * (i ? 2 : 2.59);
        points.push([s * 0.076, 0.352 * Math.cos(a), 0.352 * Math.sin(a)]);
      }
      pipe(guard, chrome, points, 0.004);
    }
    batch(guard);
  }
  const emblem = badge();
  for (const s of [-1, 1]) {
    const x = s * 0.098;
    pipe(
      frame,
      paint,
      [
        [x, 0.33, -0.68],
        [x, 0.38, -0.22],
        [x, 0.24, 0.03],
        [x, 0.25, 0.34],
        [x, 0.59, 0.39],
        [x, 0.88, 0.41],
        [x, 0.74, -0.25],
        [x, 0.73, -0.67],
      ],
      0.024,
    );
    rod(frame, paint, [x, 0.33, -0.68], [x, 0.73, -0.33], 0.021);
    rod(frame, chrome, [x, 0.34, -0.64], [x, 0.714, -0.495], 0.022);
    const coil = [];
    for (let i = 0; i < 90; i++) {
      const a = i / 89;
      coil.push([
        x + 0.037 * Math.cos(a * 51),
        0.39 + 0.25 * a,
        -0.625 + 0.106 * a + 0.035 * Math.sin(a * 51),
      ]);
    }
    pipe(frame, steel, coil, 0.008, 96);
    rod(frame, chrome, [x, 0.342, -0.638], [x, 0.456, -0.592], 0.037);
    rod(fork, chrome, [x, 0.32, 0], [x, 0.984, -0.228], 0.029);
    rod(fork, steel, [x, 0.319, 0], [x, 0.545, -0.075], 0.038);
    rod(fork, paint, [x, 0.65, -0.114], [x, 1.022, -0.24], 0.045);
    rod(fork, chrome, [x, 0.32, 0], [x, 0.659, 0.078], 0.008);
    rod(fork, amber, [x * 1.34, 0.48, -0.053], [x * 1.34, 0.588, -0.09], 0.012);
    pipe(
      fork,
      chrome,
      [
        [0, 1.01, -0.262],
        [s * 0.15, 1.067, -0.25],
        [s * 0.225, 1.103, -0.35],
        [s * 0.346, 1.085, -0.392],
      ],
      0.014,
    );
    const inner = new T.Vector3(s * 0.234, 1.102, -0.35),
      outer = new T.Vector3(s * 0.355, 1.087, -0.397);
    rod(fork, tyre, inner.toArray(), outer.toArray(), 0.021);
    const grip = (grips[s] = group(fork));
    grip.name = s < 0 ? "grip-left" : "grip-right";
    grip.position.lerpVectors(inner, outer, 0.5);
    grip.quaternion.setFromUnitVectors(
      new T.Vector3(s, 0, 0),
      outer.sub(inner).normalize(),
    );
    pipe(
      fork,
      chrome,
      [
        [s * 0.238, 1.108, -0.36],
        [s * 0.265, 1.22, -0.33],
        [s * 0.374, 1.29, -0.325],
      ],
      0.008,
    );
    oval(fork, paint, s * 0.38, 1.306, -0.313, 0.061, 0.061, 0.023);
    oval(fork, chrome, s * 0.38, 1.306, -0.334, 0.053, 0.053, 0.009);
    for (let [p, y, z] of [
      [fork, 0.857, -0.114],
      [frame, 0.604, -0.984],
    ]) {
      rod(p, chrome, [s * 0.05, y, z], [s * 0.18, y, z], 0.013);
      oval(p, amber, s * 0.178, y, z, 0.038, 0.035, 0.044);
    }
    rod(frame, chrome, [x, 0.278, 0.095], [s * 0.22, 0.278, 0.095], 0.014);
    rod(
      frame,
      tyre,
      [s * 0.136, 0.278, 0.095],
      [s * 0.239, 0.278, 0.095],
      0.026,
    );
    const casing = box(
      frame,
      paint,
      s * 0.112,
      0.545,
      -0.268,
      0.088,
      0.23,
      0.291,
      0.043,
    );
    casing.rotation.x = -0.12;
    pipe(
      frame,
      gold,
      [
        [s * 0.158, 0.635, -0.18],
        [s * 0.158, 0.624, -0.364],
        [s * 0.158, 0.585, -0.385],
        [s * 0.158, 0.457, -0.22],
        [s * 0.158, 0.49, -0.17],
      ],
      0.003,
      30,
      true,
    );
    rod(
      frame,
      chrome,
      [s * 0.102, 0.405, 0.072],
      [s * 0.171, 0.405, 0.072],
      0.119,
      0.107,
      24,
    );
    rod(
      frame,
      steel,
      [s * 0.173, 0.405, 0.072],
      [s * 0.18, 0.405, 0.072],
      0.063,
      0.063,
      24,
    );
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3;
      rod(
        frame,
        chrome,
        [s * 0.176, 0.405 + 0.081 * Math.sin(a), 0.072 + 0.081 * Math.cos(a)],
        [s * 0.185, 0.405 + 0.081 * Math.sin(a), 0.072 + 0.081 * Math.cos(a)],
        0.008,
        0.008,
        6,
      );
    }
  }
  loft(
    frame,
    paint,
    [
      [-0.184, 0.01, 0.01, 0.764],
      [-0.136, 0.106, 0.063, 0.789],
      [-0.048, 0.159, 0.098, 0.821],
      [0.092, 0.183, 0.117, 0.847],
      [0.224, 0.181, 0.119, 0.858],
      [0.314, 0.165, 0.108, 0.857],
      [0.379, 0.115, 0.076, 0.852],
      [0.41, 0.012, 0.015, 0.845],
    ],
    "z",
    32,
    0.86,
  );
  rod(frame, chrome, [0, 0.96, 0.205], [0, 0.984, 0.205], 0.042, 0.038, 24);
  for (let s of [-1, 1]) {
    pipe(
      frame,
      gold,
      [
        [s * 0.153, 0.807, -0.066],
        [s * 0.18, 0.882, 0.055],
        [s * 0.18, 0.923, 0.212],
        [s * 0.166, 0.895, 0.3],
        [s * 0.165, 0.81, 0.313],
        [s * 0.18, 0.78, 0.202],
        [s * 0.18, 0.779, 0.062],
      ],
      0.0034,
      42,
      true,
    );
    const sign = add(
      frame,
      new T.PlaneGeometry(0.192, 0.073),
      emblem,
      s * 0.186,
      0.858,
      0.176,
    );
    sign.rotation.y = (s * Math.PI) / 2;
    for (let k = 0; k < 3; k++)
      rod(
        frame,
        chrome,
        [s * 0.186, 0.853 + k * 0.011, 0.09],
        [s * 0.18, 0.865 + k * 0.011, 0.006 + k * 0.013],
        0.0029,
      );
  }
  loft(
    frame,
    leather,
    [
      [-0.89, 0.01, 0.008, 0.853],
      [-0.852, 0.138, 0.049, 0.849],
      [-0.71, 0.159, 0.059, 0.838],
      [-0.529, 0.155, 0.059, 0.828],
      [-0.444, 0.154, 0.058, 0.789],
      [-0.351, 0.15, 0.055, 0.752],
      [-0.267, 0.146, 0.05, 0.741],
      [-0.199, 0.136, 0.051, 0.748],
      [-0.102, 0.088, 0.048, 0.763],
      [-0.072, 0.008, 0.009, 0.774],
    ],
    "z",
    24,
    0.68,
  );
  for (let i = 0; i < 7; i++) {
    let z = -0.41 + i * 0.039;
    pipe(
      frame,
      "#434246",
      [
        [-0.13, 0.767 + Math.abs(z + 0.275) * 0.26, z],
        [0, 0.792 + Math.abs(z + 0.275) * 0.22, z],
        [0.13, 0.767 + Math.abs(z + 0.275) * 0.26, z],
      ],
      0.003,
    );
  }
  pipe(
    frame,
    chrome,
    [
      [-0.135, 0.795, -0.65],
      [-0.15, 0.815, -0.875],
      [0, 0.869, -0.929],
      [0.15, 0.815, -0.875],
      [0.135, 0.795, -0.65],
    ],
    0.012,
  );
  box(frame, steel, 0, 0.413, 0.111, 0.27, 0.227, 0.329, 0.056);
  rod(frame, tyre, [0, 0.45, 0.144], [0, 0.749, 0.144], 0.102, 0.115, 16);
  for (let j = 0; j < 11; j++)
    box(
      frame,
      j % 2 ? chrome : steel,
      0,
      0.53 + j * 0.019,
      0.143,
      0.244,
      0.011,
      0.221,
      0.004,
    );
  box(frame, chrome, 0, 0.739, 0.141, 0.249, 0.067, 0.23, 0.022);
  pipe(
    frame,
    chrome,
    [
      [0.081, 0.623, 0.231],
      [0.127, 0.599, 0.353],
      [0.161, 0.49, 0.372],
      [0.171, 0.231, 0.242],
      [0.172, 0.211, 0.046],
      [0.175, 0.214, -0.51],
    ],
    0.026,
    36,
  );
  rod(
    frame,
    chrome,
    [0.176, 0.218, -0.32],
    [0.176, 0.239, -0.968],
    0.051,
    0.045,
    24,
  );
  rod(frame, tyre, [0.176, 0.239, -0.97], [0.176, 0.239, -0.972], 0.034);
  box(frame, paint, 0, 0.563, -1.01, 0.15, 0.187, 0.063, 0.018);
  box(frame, rear, 0, 0.643, -1.053, 0.123, 0.071, 0.04, 0.018);
  box(frame, "#f5eddc", 0, 0.536, -1.051, 0.169, 0.071, 0.012);
  for (let j = 0; j < 6; j++)
    box(
      frame,
      paint,
      -0.054 + 0.021 * j,
      0.537,
      -1.059,
      0.009,
      0.028,
      0.003,
      0.001,
    );
  rod(stand, steel, [0, 0, 0], [-0.155, -0.238, 0.015], 0.012);
  box(stand, tyre, -0.155, -0.233, 0.015, 0.062, 0.013, 0.066);
  oval(fork, paint, 0, 0.959, -0.168, 0.13, 0.127, 0.145);
  torus(fork, chrome, 0, 0.952, -0.072, 0.102, 0.013, "z");
  oval(fork, lamp, 0, 0.953, -0.066, 0.098, 0.098, 0.042, 24);
  rod(fork, chrome, [0, 1.029, -0.242], [0, 1.103, -0.242], 0.058, 0.06, 24);
  rod(fork, tyre, [0, 1.101, -0.242], [0, 1.107, -0.242], 0.052);
  const light = new T.SpotLight("#ffedbc", 0, 8, 0.49, 0.6, 1.6);
  light.position.set(0, 0.95, 0);
  light.target.position.set(0, -0.42, 4);
  fork.add(light, light.target);
  batch(stand);
  batch(frame);
  batch(fork);
  root.userData.drive = ({ dt, time, distance, steer, ride, brake, lean }) => {
    wheels.forEach((w) => (w.rotation.x += distance / radius));
    fork.rotation.y = T.MathUtils.damp(fork.rotation.y, steer * 0.34, 9, dt);
    stand.rotation.x = ride * 1.48;
    frame.rotation.z = lean;
    frame.position.y =
      ride * (0.002 * Math.sin(time * 39) + 0.006 * Math.sin(time * 8)) -
      0.008 * Number(brake);
    rear.emissiveIntensity = brake ? 3.4 : 0.16 + ride * 0.25;
    lamp.emissiveIntensity = 0.08 + ride * 1.65;
    light.intensity = ride * 4;
  };
  return root;
}
