import * as T from "three";
import { atelier, batch } from "./mesh.js";
import { place, stops } from "./land.js";
import { icon } from "./profile.js";
export function pavilion(id) {
  const lab = id === 5,
    s = stops[id],
    root = place(new T.Group(), s.x, s.z, -0.18, s.heading);
  const { box, oval, rod, torus, add, pipe } = atelier(),
    white = "#fff9e5",
    trim = lab ? "#30aba7" : "#5c6fa2",
    glass = lab ? "#8fdbdf" : "#87badd";
  const glow = new T.MeshStandardMaterial({
    color: white,
    emissive: "#ffda8c",
    emissiveIntensity: 0.55,
  });
  if (lab) {
    box(root, glass, 0, 1.85, 0, 5.12, 3.5, 3.17, 0.54);
    for (const y of [0.14, 1.99, 3.58]) {
      box(root, white, 0, y, 0, 5.54, 0.26, 3.64, 0.125);
      box(root, trim, 0, y + 0.156, 0, 5.41, 0.09, 3.55, 0.04);
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++)
        box(root, white, i * 0.5, 1.93, side * 1.59, 0.065, 3.32, 0.07);
      for (let i = -4; i < 0; i++)
        box(root, white, i * 0.5, 1.93, side * 1.59, 0.065, 3.32, 0.07);
      for (let i = -1; i <= 1; i++)
        box(root, white, side * 2.57, 1.93, i, 0.07, 3.32, 0.07);
      box(root, trim, side * 0.69, 1.05, 1.68, 0.14, 1.94, 0.2);
      box(root, glow, side * 0.72, 1.05, 1.79, 0.042, 1.77, 0.03);
      box(root, white, side * 1.86, 0.35, 1.82, 1.28, 0.39, 0.48, 0.15);
      for (let i = -1; i <= 1; i++)
        oval(
          root,
          i ? "#82b451" : "#51a977",
          side * 1.86 + i * 0.36,
          0.59,
          1.82,
          0.28,
          i ? 0.27 : 0.39,
          0.27,
        );
      if (lab)
        for (let j = 0; j < 3; j++) {
          const x = side * (1 + j * 0.41);
          rod(root, white, [x, 2.14, 1.64], [x, 2.64 + j * 0.24, 1.64], 0.018);
          oval(root, glow, x, 2.64 + j * 0.24, 1.64, 0.067, 0.067, 0.046);
        }
    }
    box(root, trim, 0, 1.05, 1.61, 1.36, 1.93, 0.09);
    box(root, white, 0, 1.05, 1.67, 0.046, 1.93, 0.05);
    box(root, trim, 0, 2.1, 1.88, 4.38, 0.51, 0.34, 0.084);
  }
  const loader = new T.TextureLoader();
  function display(x, y, z, w, h, label, url) {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = Math.round((1024 * h) / w);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff8da";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold " + Math.round(canvas.height * 0.78) + "px Georgia";
    ctx.fillText(label, 512, canvas.height / 2, 991);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const material = new T.MeshBasicMaterial({ map, transparent: true });
    if (url)
      loader.load(
        url,
        (t) => {
          t.colorSpace = T.SRGBColorSpace;
          material.map = t;
          map.dispose();
        },
        undefined,
        () => {},
      );
    return add(root, new T.PlaneGeometry(w, h), material, x, y, z);
  }
  if (lab) {
    display(0, 2.1, 2.06, 4, 0.39, s.label);
    oval(root, trim, 0, 3.76, 0, 1.56, 0.19, 1.42);
    oval(root, "#58c4cb", 0, 3.76, 0, 1.28, 0.53, 1.27);
    for (const angle of [-0.96, 0, 0.96])
      torus(root, white, 0, 4.62, 0, 0.72, 0.037, "z").rotation.set(
        angle,
        0.62,
        angle,
      );
    oval(root, glow, 0, 4.62, 0, 0.19, 0.19, 0.19);
    display(0, 2.87, 1.65, 1.23, 0.8, "</>");
  } else {
    const stone = "#eadfc7",
      copper = "#497b78",
      sea = "#8dd1c6";
    const drum = (y, top, bottom, height, material) =>
      add(
        root,
        new T.CylinderGeometry(top, bottom, height, 40),
        material,
        0,
        y,
        0,
      );
    drum(0.21, 2.77, 2.83, 0.42, stone);
    drum(1.22, 2.12, 2.28, 1.92, stone);
    drum(0.48, 2.29, 2.32, 0.13, "#c7b89a");
    for (let i = 1; i <= 7; i++) {
      const angle = (i * Math.PI) / 4;
      const x = Math.sin(angle),
        z = Math.cos(angle);
      const frame = box(
        root,
        copper,
        2.2 * x,
        1.31,
        2.2 * z,
        0.57,
        0.96,
        0.14,
        0.065,
      );
      frame.rotation.y = angle;
      for (const level of [1.12, 1.51]) {
        box(
          root,
          sea,
          2.28 * x,
          level,
          2.28 * z,
          0.43,
          0.34,
          0.04,
          0.023,
        ).rotation.y = angle;
      }
      box(
        root,
        white,
        2.28 * x,
        0.82,
        2.28 * z,
        0.72,
        0.09,
        0.24,
        0.028,
      ).rotation.y = angle;
    }
    drum(2.24, 2.32, 2.32, 0.17, copper);
    drum(2.65, 1.69, 1.72, 0.74, sea);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8,
        x = Math.sin(a),
        z = Math.cos(a);
      rod(
        root,
        copper,
        [1.72 * x, 2.27, 1.72 * z],
        [1.69 * x, 3.03, 1.69 * z],
        0.032,
      );
      if (z < 0.4) {
        rod(
          root,
          copper,
          [2.67 * x, 0.38, 2.67 * z],
          [2.67 * x, 0.92, 2.67 * z],
          0.033,
        );
        const b = a + Math.PI / 8;
        if (Math.cos(b) < 0.4)
          rod(
            root,
            copper,
            [2.67 * x, 0.92, 2.67 * z],
            [2.67 * Math.sin(b), 0.92, 2.67 * Math.cos(b)],
            0.029,
          );
      }
    }
    drum(3.05, 1.8, 1.8, 0.12, copper);
    const lantern = new T.MeshPhysicalMaterial({
      color: "#bce9ed",
      transparent: true,
      opacity: 0.81,
      roughness: 0.23,
      metalness: 0.22,
      clearcoat: 0.8,
    });
    add(
      root,
      new T.SphereGeometry(1.75, 32, 16, 0, 2 * Math.PI, 0, Math.PI / 2),
      lantern,
      0,
      3.09,
      0,
    ).scale.y = 0.79;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const points = Array.from({ length: 12 }, (_, j) => {
        const t = (j * Math.PI) / 22;
        return [
          1.76 * Math.sin(a) * Math.cos(t),
          3.09 + 1.39 * Math.sin(t),
          1.76 * Math.cos(a) * Math.cos(t),
        ];
      });
      pipe(root, copper, points, 0.026);
    }
    oval(root, "#ceab71", 0, 4.53, 0, 0.09, 0.13, 0.09);
    box(root, copper, 0, 1.12, 2.25, 1.14, 1.51, 0.21, 0.09);
    for (const side of [-1, 1]) {
      box(root, sea, side * 0.253, 1.36, 2.36, 0.41, 0.73, 0.04, 0.04);
      box(root, "#d7b573", side * 0.089, 0.83, 2.4, 0.029, 0.21, 0.055);
    }
    box(root, "#325b5a", 0, 2.34, 2.3, 3.44, 0.48, 0.22, 0.08);
    display(0, 2.34, 2.42, 3.23, 0.34, s.label);
    display(-0.9, 1.15, 2.15, 0.37, 0.37, "GH", icon("github"));
  }
  return batch(root);
}
