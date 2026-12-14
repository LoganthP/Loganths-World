import * as T from "three";
import { atelier, batch, v } from "./mesh.js";
const skin = new T.MeshStandardMaterial({
    color: "#ae7959",
    roughness: 0.82,
    emissive: "#784b35",
    emissiveIntensity: 0.21,
  }),
  ink = "#15151d",
  hair = "#17151c",
  shirt = new T.MeshStandardMaterial({ color: "#faf9f5", roughness: 0.62 }),
  shirtEdge = new T.MeshStandardMaterial({
    color: "#fffdf7",
    roughness: 0.6,
    side: T.DoubleSide,
  }),
  placket = "#e4e3dd",
  cloth = new T.MeshStandardMaterial({ color: "#16171b", roughness: 0.55 }),
  leather = "#141215",
  silver = "#b9b1a3",
  shoe = new T.MeshStandardMaterial({
    color: "#0e0e11",
    roughness: 0.3,
    metalness: 0.12,
  });
// Front surface depth of a superelliptic loft at height y and offset x.
function frontOf(sections, exponent) {
  return (x, y) => {
    let k = 0;
    while (k < sections.length - 2 && sections[k + 1][0] < y) k++;
    const [y0, w0, h0] = sections[k],
      [y1, w1, h1] = sections[k + 1],
      t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0))),
      w = w0 + (w1 - w0) * t,
      h = h0 + (h1 - h0) * t,
      c = Math.min(1, Math.abs(x) / w) ** (1 / exponent);
    return Math.sqrt(Math.max(0, 1 - c * c)) ** exponent * h;
  };
}
// A thin panel that follows the torso, for the shirt opening, lapels and tie.
function sheet(add, p, c, shape, nu = 8, nv = 12) {
  const pos = [],
    idx = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      pos.push(...shape(i / nu, j / nv));
      if (i < nu && j < nv) {
        const k = j * (nu + 1) + i;
        idx.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return add(p, g, c);
}
// Hand-lettered Loganth in card coordinates. Canvas Y points down.
function signature() {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 800;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fffaf0";
  ctx.fillRect(0, 0, 640, 800);
  ctx.translate(320, 400);
  ctx.rotate(-0.78);
  ctx.scale(0.86, 0.86);
  ctx.translate(-385, 20);
  ctx.strokeStyle = "#14345a";
  ctx.lineWidth = 12;
  ctx.lineJoin = ctx.lineCap = "round";
  // L, o, g, a, n, t, h
  for (const path of [
    "M42 -80 C10 -160 187 -208 130 -113 C84 -34 95 27 45 19 C-8 6 87 -29 135 9 Q158 22 178 -18",
    "M222 -54 C180 -90 140 31 197 4 C228 -10 237 -60 217 -59 Q205 -37 252 -48",
    "M320 -51 C293 -100 213 -1 261 7 Q296 11 324 -57 C307 31 271 117 238 79 C218 54 331 3 354 -40",
    "M411 -49 C378 -98 315 2 355 7 Q386 10 414 -56 Q382 68 466 -55",
    "M466 -55 L445 8 C514 -99 521 -60 507 -24 Q492 39 562 -37",
    "M613 -135 Q513 79 637 -32 M547 -73 L653 -82",
    "M622 6 C635 -62 706 -203 715 -143 Q715 -99 639 -37 L624 5 C712 -112 700 -43 687 -16 Q680 23 750 -28",
  ])
    ctx.stroke(new Path2D(path));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return new T.MeshBasicMaterial({ map });
}
export function person() {
  const { group, oval, rod, pipe, box, loft, add } = atelier(),
    root = new T.Group(),
    hips = group(root, 0, 0.84),
    chest = group(hips),
    head = group(chest, 0, 0.77, 0.014);
  loft(
    head,
    skin,
    [
      [-0.219, 0.01, 0.03, 0.06],
      [-0.206, 0.084, 0.111, 0.048],
      [-0.166, 0.137, 0.157, 0.022],
      [-0.099, 0.186, 0.184, 0.008],
      [-0.02, 0.211, 0.193],
      [0.117, 0.198, 0.194, -0.011],
      [0.19, 0.171, 0.164, -0.019],
      [0.222, 0.101, 0.132, -0.02],
      [0.239, 0, 0],
    ],
    "y",
    36,
    0.91,
  );
  const eyes = [];
  for (const s of [-1, 1]) {
    const line = (pts, c, r) =>
      pipe(
        head,
        c,
        pts.map(([x, y, z]) => [x * s, y, z]),
        r,
      );
    // Carve a shallow concha into a single shell. A second overlapping oval
    // used to cast a dark sliver where its edge crossed the ear.
    const ear = oval(
      head,
      skin,
      s * 0.213,
      -0.023,
      -0.023,
      0.026,
      0.053,
      0.038,
      32,
    );
    const pos = ear.geometry.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const u = pos.getY(k),
        w = pos.getZ(k);
      if (s * pos.getX(k) > 0)
        pos.setX(k, pos.getX(k) - s * 0.153 * Math.exp(-4 * u * u - 7 * w * w));
    }
    ear.geometry.computeVertexNormals();
    ear.rotation.y = s * 0.19;
    const eye = group(head, s * 0.089, 0.018, 0.177);
    eye.rotation.y = s * 0.3;
    eyes.push(eye);
    oval(eye, "#fff1d8", 0, 0, 0, 0.042, 0.018, 0.012);
    oval(eye, "#382119", 0, 0, 0.009, 0.018, 0.018, 0.008);
    oval(eye, "#120f14", 0, 0, 0.016, 0.012, 0.012, 0.005);
    oval(eye, "#ffffff", -0.005, 0.006, 0.021, 0.004, 0.004, 0.002, 8);
    pipe(
      eye,
      "#44231c",
      [
        [-0.042, 0, 0],
        [0, 0.019, 0.01],
        [0.042, 0, 0],
      ],
      0.0026,
    );
    line(
      [
        [0.035, 0.07, 0.19],
        [0.083, 0.086, 0.179],
        [0.122, 0.084, 0.158],
        [0.158, 0.069, 0.137],
      ],
      hair,
      0.009,
    );
    line(
      [
        [0.025, 0.016, 0.221],
        [0.04, -0.035, 0.216],
        [0.09, -0.045, 0.205],
        [0.156, -0.033, 0.18],
        [0.181, 0.028, 0.154],
      ],
      silver,
      0.003,
    );
    line(
      [
        [0.023, 0.016, 0.222],
        [0.029, 0.048, 0.222],
        [0.086, 0.059, 0.211],
        [0.161, 0.059, 0.182],
        [0.19, 0.054, 0.155],
        [0.182, 0.015, 0.154],
      ],
      ink,
      0.009,
    );
    // Temple arm runs just outside the head and hooks over the ear.
    line(
      [
        [0.19, 0.047, 0.155],
        [0.207, 0.046, 0.105],
        [0.213, 0.042, 0.02],
        [0.215, 0.035, -0.025],
        [0.213, 0.018, -0.057],
      ],
      ink,
      0.0065,
    );
    oval(head, silver, 0.177 * s, 0.046, 0.17, 0.004, 0.004, 0.004);
    line(
      [
        [0, -0.095, 0.199],
        [0.047, -0.095, 0.192],
        [0.083, -0.089, 0.174],
      ],
      "#572925",
      0.0045,
    );
    line(
      [
        [0.005, -0.075, 0.2],
        [0.051, -0.073, 0.192],
        [0.086, -0.092, 0.169],
      ],
      "#422820",
      0.006,
    );
    // Short, neat sideburn that sits flush with the temple.
    oval(head, hair, s * 0.187, 0.112, -0.03, 0.019, 0.052, 0.058);
  }
  pipe(
    head,
    silver,
    [
      [-0.024, 0.03, 0.222],
      [0, 0.035, 0.227],
      [0.024, 0.03, 0.222],
    ],
    0.004,
  );
  loft(head, skin, [
    [-0.057, 0.008, 0.008, 0.196],
    [-0.048, 0.045, 0.029, 0.195],
    [-0.03, 0.035, 0.034, 0.201],
    [0.046, 0.018, 0.013, 0.18],
  ]);
  oval(head, "#a15543", 0, -0.106, 0.191, 0.052, 0.009, 0.008);
  oval(head, hair, 0, 0.128, -0.057, 0.221, 0.157, 0.214, 28);
  oval(head, hair, 0, 0.034, -0.111, 0.206, 0.161, 0.126);
  // Layered locks follow the part and taper at the temple.
  for (let i = 0; i < 17; i++) {
    const t = i / 16,
      x = t * 0.32 - 0.16,
      y =
        0.106 +
        0.039 * t +
        0.043 * Math.sin(t * 3.14) +
        0.009 * Math.cos(t * 8),
      z = 0.159 - 0.056 * (2 * t - 1) ** 2;
    const lock = oval(
      head,
      i % 3 === 1 ? "#211f27" : hair,
      x,
      y + 0.046,
      z - 0.038,
      0.049 + 0.013 * Math.sin(i),
      0.071 + 0.016 * Math.sin(t * 3),
      0.091,
    );
    lock.rotation.set(0.49, -0.46, -0.69 + 0.29 * t);
    pipe(
      head,
      "#24212a",
      [
        [x - 0.022, y, z],
        [x + 0.012, y + 0.038, z + 0.024],
        [x + 0.043, y + 0.084, z - 0.008],
        [x + 0.049, y + 0.107, z - 0.078],
      ],
      0.005,
    );
  }
  batch(head);
  rod(chest, skin, [0, 0.47, 0], [0, 0.61, 0], 0.096, 0.088);
  // Relaxed shirt with an open neckline.
  const shirtBody = [
    [0.05, 0.184, 0.12],
    [0.15, 0.192, 0.123],
    [0.39, 0.215, 0.137],
    [0.484, 0.226, 0.117],
    [0.535, 0.182, 0.087],
    [0.557, 0.098, 0.09],
  ];
  loft(chest, shirt, shirtBody, "y", 28, 0.84);
  const front = frontOf(shirtBody, 0.84);
  sheet(
    add,
    chest,
    placket,
    (u, v) => {
      const y = 0.525 - 0.47 * v,
        x = (u * 2 - 1) * 0.013;
      return [x, y, front(x, y) + 0.002];
    },
    2,
    10,
  );
  for (const y of [0.39, 0.31, 0.23, 0.15])
    oval(
      chest,
      "#f5f8fc",
      0,
      y,
      front(0, y) + 0.005,
      0.0075,
      0.0075,
      0.004,
      10,
    );
  sheet(add, chest, skin, (u, v) => {
    const x = (2 * u - 1) * 0.066 * (1 - v),
      y = 0.557 - v * 0.112;
    return [x, y, front(x, y) + 0.005];
  });
  const navy = "#173759";
  for (const side of [-1, 1]) {
    sheet(add, chest, shirtEdge, (u, v) => {
      const x = side * (0.05 * (1 - v) + 0.008 + u * (0.057 + 0.037 * v)),
        y = 0.56 - 0.096 * v - 0.028 * u;
      return [x, y, front(x, y) + 0.013 + 0.012 * Math.sin(Math.PI * u)];
    });
    sheet(add, chest, navy, (u, v) => {
      const x = side * 0.11 * (1 - v) + 0.017 * (u - 0.5),
        y = 0.537 - 0.271 * v;
      return [x, y, front(x, y) + 0.011 + 0.007 * (1 - v)];
    });
  }
  box(chest, navy, 0, 0.206, 0.145, 0.119, 0.151, 0.008, 0.006);
  const card = add(
    chest,
    new T.PlaneGeometry(0.109, 0.137),
    signature(),
    0,
    0.205,
    0.15,
  );
  card.name = "Loganth signature";
  box(chest, silver, 0, 0.279, 0.155, 0.026, 0.012, 0.005);
  oval(hips, cloth, 0, 0, 0, 0.178, 0.105, 0.112);
  rod(hips, leather, [0, 0.018, 0], [0, 0.065, 0], 0.185, 0.185, 32).scale.z =
    0.65;
  box(hips, silver, 0, 0.041, 0.118, 0.074, 0.04, 0.012);
  batch(hips);
  batch(chest);
  const limbs = [-1, 1].map((s) => {
    const arm = group(chest, s * 0.219, 0.458),
      elbow = group(arm, 0, -0.304),
      hand = group(elbow, 0, -0.307);
    oval(arm, shirt, 0, 0.002, 0, 0.083, 0.084, 0.086);
    rod(arm, shirt, [0, 0, 0], [0, -0.3, 0], 0.082, 0.065);
    oval(elbow, shirt, 0, 0, 0, 0.06, 0.06, 0.06);
    rod(elbow, shirt, [0, 0, 0], [0, -0.23, 0], 0.06, 0.048);
    rod(elbow, placket, [0, -0.222, 0], [0, -0.258, 0], 0.05, 0.049);
    oval(elbow, "#f5f8fc", s * 0.045, -0.24, 0.01, 0.006, 0.006, 0.004, 8);
    // The exposed wrist joins the cuff to the palm even at full steering lock.
    const wristLink = rod(
      elbow,
      skin,
      [0, -0.245, 0],
      [0, -0.307, 0],
      0.036,
      0.032,
    );
    wristLink.userData.dynamic = true;
    oval(hand, skin, 0, 0, 0, 0.042, 0.066, 0.051);
    for (let i = 0; i < 4; i++)
      oval(
        hand,
        skin,
        -s * 0.009,
        -0.05,
        0.033 - 0.022 * i,
        0.021,
        0.036,
        0.012,
        10,
      );
    oval(hand, skin, -s * 0.031, -0.009, 0.04, 0.021, 0.04, 0.021);
    // Finger arcs run around local X, the axis of each rubber grip.
    const grasp = group(elbow);
    grasp.name = s < 0 ? "hand-left" : "hand-right";
    oval(grasp, skin, 0, 0.024, -0.015, 0.051, 0.023, 0.041);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.022;
      pipe(
        grasp,
        skin,
        [
          [x, 0.03, 0],
          [x, 0.022, 0.022],
          [x, 0.002, 0.031],
          [x, -0.021, 0.023],
          [x, -0.029, 0.005],
        ],
        0.011,
        12,
      );
    }
    pipe(
      grasp,
      skin,
      [
        [-s * 0.028, 0.022, -0.03],
        [-s * 0.041, -0.011, -0.025],
        [-s * 0.034, -0.031, 0],
      ],
      0.014,
      12,
    );
    batch(grasp);
    const leg = group(hips, s * 0.091),
      knee = group(leg, 0, -0.37),
      foot = group(knee, 0, -0.373);
    oval(leg, cloth, 0, 0, 0, 0.089, 0.088, 0.101);
    rod(leg, cloth, [0, 0, 0], [0, -0.37, 0], 0.094, 0.073, 16);
    oval(knee, cloth, 0, 0, 0, 0.073, 0.077, 0.073);
    rod(knee, cloth, [0, 0, 0], [0, -0.399, 0], 0.073, 0.061, 16);
    // Black leather oxford: rounded toe, heel block and slim sole.
    oval(foot, shoe, 0, -0.042, 0.055, 0.06, 0.047, 0.142);
    oval(foot, shoe, 0, -0.046, -0.028, 0.062, 0.044, 0.072);
    box(foot, "#221c1a", 0, -0.084, 0.05, 0.114, 0.016, 0.262, 0.007);
    box(foot, "#221c1a", 0, -0.074, -0.06, 0.104, 0.034, 0.058, 0.007);
    for (let j = 0; j < 3; j++)
      rod(
        foot,
        "#2a2a30",
        [-0.026, 0.004, 0.06 + j * 0.017],
        [0.026, 0.004, 0.06 + j * 0.017],
        0.003,
      );
    [arm, elbow, hand, leg, knee, foot].forEach(batch);
    return { s, arm, elbow, leg, knee, foot, hand, grasp, wristLink };
  });
  let time = 0,
    cycle = 0,
    wave = 0,
    point = 0,
    look = 0,
    walk = 0;
  const { lerp, damp } = T.MathUtils;
  root.userData.animate = (
    dt,
    speed,
    sitting,
    greet,
    ride = 0,
    steer = 0,
    reverse = 0,
    indicate = false,
    glance = 0,
    grips,
  ) => {
    time += dt;
    cycle += dt * (5 + speed * 1.86);
    point = damp(point, Number(indicate), 7, dt);
    look = damp(look, glance, 4, dt);
    wave = damp(wave, Number(greet), 9, dt);
    walk = damp(walk, Math.min(1, speed * 0.54), 10, dt);
    const seat = sitting ? 1 : ride,
      step = walk * (1 - seat),
      stride = Math.sin(cycle) * step;
    hips.position.y = 0.84 + 0.03 * ride + 0.027 * Math.abs(stride);
    chest.rotation.x = 0.29 * ride + 0.07 * step;
    chest.rotation.y = 0.072 * stride + steer * 0.23 * ride;
    chest.scale.y = 1 + 0.012 * Math.sin(time * 2.8) * (1 - ride);
    head.rotation.y =
      look + 0.112 * Math.sin(time * 1.61) * (1 - ride) + steer * 0.18;
    head.rotation.x = 0.034 * Math.sin(time * 2) - 0.12 * ride;
    for (const eye of eyes)
      eye.scale.y = Math.max(
        0.07,
        Math.min(1, Math.abs(((time + 1) % 3.9) - 2) * 13),
      );
    for (const {
      s,
      arm,
      elbow,
      leg,
      knee,
      foot,
      hand,
      grasp,
      wristLink,
    } of limbs) {
      const greet = s < 0 ? wave * (1 - seat) : 0;
      leg.position.x = s * (0.091 + 0.102 * ride);
      leg.rotation.x = lerp(
        s * stride * 0.53 - 0.095 * step,
        sitting ? -1.51 : -1.3,
        seat,
      );
      knee.rotation.x = lerp(
        Math.max(0, -s * Math.cos(cycle)) * 0.74 * step + 0.11 * step,
        sitting ? 1.51 : 1.37,
        seat,
      );
      if (reverse > 0) {
        const paddle = Math.min(1, reverse) * ride;
        leg.rotation.x = lerp(
          leg.rotation.x,
          -0.29 + s * Math.sin(cycle) * 0.25,
          paddle,
        );
        knee.rotation.x = lerp(
          knee.rotation.x,
          0.24 + Math.max(0, s * Math.cos(cycle)) * 0.42,
          paddle,
        );
      }
      foot.rotation.x = -(leg.rotation.x + knee.rotation.x) * seat;
      arm.rotation.set(
        lerp(
          -s * stride * 0.48 - 0.04 - greet * 0.64 - (s > 0 ? point * 1.43 : 0),
          -0.83,
          ride,
        ),
        0,
        s * (0.115 + greet * 1.06),
      );
      elbow.rotation.set(
        lerp(-0.13 - 0.35 * step - greet * 1.43, -0.82, ride),
        0,
        s * greet * (0.49 + 0.26 * Math.sin(time * 8)),
      );
      const cuff = v(0, -0.245, 0),
        palm = v(0, -0.307, 0);
      const curl = grips ? T.MathUtils.smoothstep(ride, 0.58, 1) : 0;
      hand.visible = curl < 1;
      hand.scale.setScalar(1 - curl);
      grasp.visible = curl > 0;
      grasp.scale.setScalar(curl);
      if (ride > 0 && grips) {
        const grip = grips[s];
        // Transform the live steering target through both roots, including
        // fork damping, bike lean, rider offset and chest rotation.
        const wrist = grip.localToWorld(v(0, 0.019, -0.044));
        const reach = chest.worldToLocal(wrist).sub(arm.position);
        const d = T.MathUtils.clamp(reach.length(), 0.02, 0.6109);
        const dir = reach.normalize(),
          pole = v(s * 0.42, -1, -0.13);
        pole.addScaledVector(dir, -dir.dot(pole)).normalize();
        const along = (d * d + 0.304 ** 2 - 0.307 ** 2) / (2 * d);
        const joint = dir
          .clone()
          .multiplyScalar(along)
          .addScaledVector(
            pole,
            Math.sqrt(Math.max(0, 0.304 ** 2 - along ** 2)),
          );
        const down = v(0, -1, 0);
        const lower = new T.Quaternion().setFromUnitVectors(
          down,
          dir.multiplyScalar(d).sub(joint).normalize(),
        );
        const upper = new T.Quaternion().setFromUnitVectors(
          down,
          joint.normalize(),
        );
        arm.quaternion.slerp(upper, ride);
        elbow.quaternion.slerp(upper.invert().multiply(lower), ride);
        if (curl > 0) {
          const anchor = elbow.worldToLocal(grip.getWorldPosition(v()));
          palm.lerp(
            elbow.worldToLocal(grip.localToWorld(v(0, 0.022, -0.032))),
            curl,
          );
          grasp.position.lerpVectors(hand.position, anchor, curl);
          const orientation = elbow
            .getWorldQuaternion(new T.Quaternion())
            .invert()
            .multiply(grip.getWorldQuaternion(new T.Quaternion()));
          grasp.quaternion.identity().slerp(orientation, curl);
        }
      }
      wristLink.position.lerpVectors(cuff, palm, 0.5);
      const axis = palm.sub(cuff);
      wristLink.scale.y = axis.length() / 0.062;
      wristLink.quaternion.setFromUnitVectors(v(0, 1, 0), axis.normalize());
    }
  };
  return root;
}
