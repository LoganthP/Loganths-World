import { profile } from "./profile.js";
import { Vector3, Quaternion, Euler } from "three";
export const R = 19;
// The land is one continent belt that wraps all the way round the planet.
// Coordinates: z runs round the belt (it wraps every `circumference`), x runs
// across it towards the poles. Seven villages sit at equal intervals along it,
// so buildings appear on every side of the globe.
export const circumference = Math.PI * 2 * R;
export function wrapZ(z) {
  return z - circumference * Math.floor(z / circumference + 0.5);
}
const VILLAGES = 7,
  SPACING = circumference / VILLAGES;
const turn = (z) => {
  const t = ((2 * Math.PI * z) / circumference) % (2 * Math.PI);
  return t < 0 ? t + 2 * Math.PI : t;
};
// Centre line of the belt and of the main road. It is straight through each
// village and swings gently to alternate sides between them.
export function beltX(z) {
  const w = Math.sin(3.5 * turn(z));
  return 2.6 * w * Math.abs(w);
}
const villageZ = (k) => wrapZ(k * SPACING);
function villageBump(z) {
  let b = 0;
  for (let k = 0; k < VILLAGES; k++)
    b += Math.exp(-((wrapZ(z - villageZ(k)) / 6.5) ** 2));
  return b;
}
export function beltHalf(z) {
  const t = turn(z);
  return (
    9.1 +
    0.8 * Math.sin(5 * t + 0.3) +
    0.6 * Math.cos(11 * t + 1.2) +
    0.45 * Math.sin(17 * t + 2.1) +
    2.5 * villageBump(z)
  );
}
// Stop index for each village, in walking order starting with About Me.
const visitOrder = [0, 5, 6, 3, 1, 2, 4];
const base = [
  {
    name: "About Me",
    label: "About Me",
    kind: "Computer Science & Engineering · VVCE",
    color: "#3f9c88",
    board:
      "Final-year CSE student building AI, cybersecurity and full-stack software.",
    tech: "Ex-DRDO intern · GDSC Lead · Mysuru",
    text: profile.bio,
    door: 3.5,
  },
  {
    name: "Experience",
    label: "Experience",
    kind: "Internships, leadership & education",
    color: "#d9902f",
    board:
      "Radar software at DRDO, React at Incture, and leading GDSC on campus.",
    tech: "DRDO · Incture · GDSC VVCE",
    text: "Real projects with real teams, from defence research software to campus community leadership.",
    door: 3.5,
  },
  {
    name: "Achievements",
    label: "Achievements",
    kind: "Hackathons & certifications",
    color: "#4e74b0",
    board: "Hackathon results and cloud credentials.",
    tech: "GLYTCH · Google Cloud · Wipro",
    text: "Milestones I'm proud of, earned through hackathons and certification programmes.",
    door: 3.5,
  },
  {
    name: "Interests Pavilion",
    label: "Interests Pavilion",
    kind: "Editing · Community · Hobbies · Sports",
    color: "#ac5445",
    board: "See what I do beyond software.",
    tech: "Editing · Campus life",
    text: "Here’s how I spend my time away from software projects.",
    door: 2.35,
  },
  {
    name: "Chai by the sea",
    label: "Contact Me",
    kind: "Get in touch",
    color: "#c5694e",
    board: "Have a role, a research idea or a project in mind? Say hello.",
    tech: "Email · LinkedIn · GitHub",
    text: "I’d love to hear about software engineering opportunities, research ideas or something you’re building. You can reach me by email or on LinkedIn.",
    door: 3.1,
  },
  {
    name: "Tech Stack Lab",
    label: "Tech Stack Lab",
    kind: "Interactive skills exhibition",
    color: "#2f9f99",
    board:
      "Throw the spheres around and discover the tools behind my projects.",
    tech: "30 technologies · AI · Cloud · DevOps",
    door: 2.9,
  },
  {
    name: "Project Observatory",
    label: "Project Observatory",
    kind: "Live GitHub gallery",
    color: "#7562aa",
    board: "Browse every public repository, featured work and live demos.",
    tech: "Synced from GitHub · Search · Filters",
    door: 3.0,
  },
];
export const stops = base.map((s, i) => {
  const k = visitOrder.indexOf(i),
    side = k % 2 ? 1 : -1,
    z = +villageZ(k).toFixed(3),
    x = +(beltX(z) + side * 6.3).toFixed(3);
  // heading turns the building's local +z (its front door) towards the road.
  return { ...s, x, z, side, village: k, heading: (-side * Math.PI) / 2 };
});
// Convert an offset in a stop's own frame (x right, z out of the front door) to world.
export function local(s, dx, dz) {
  const c = Math.cos(s.heading),
    n = Math.sin(s.heading);
  return { x: s.x + dx * c + dz * n, z: wrapZ(s.z - dx * n + dz * c) };
}
export function toLocal(s, x, z) {
  const dx = x - s.x,
    dz = wrapZ(z - s.z),
    c = Math.cos(s.heading),
    n = Math.sin(s.heading);
  return { x: dx * c - dz * n, z: dx * n + dz * c };
}
// Stop indices in walking order and the number each stop shows on maps.
export const tour = visitOrder;
export const numberOf = (i) => tour.indexOf(i) + 1;
export const lamps = stops.flatMap((s) =>
  [-1, 1].map((side) => [beltX(s.z) - s.side * 1.75, s.z + side * 3.65]),
);
export const doorOf = (i) => local(stops[i], 0, stops[i].door);
// One road loops the whole planet along the belt's centre line.
export const path = Array.from({ length: 840 }, (_, i) => {
  const z = -circumference / 2 + (i * circumference) / 840;
  return new Vector3(beltX(z), 0, z);
});
// Paved village squares between the road and each front door.
export const plazas = stops.map((s) => ({
  x: beltX(s.z) + s.side * 1.7,
  z: s.z,
  r: 2.5,
}));
export function onPlaza(x, z, pad = 0) {
  return plazas.some((p) => Math.hypot(p.x - x, wrapZ(p.z - z)) < p.r + pad);
}
// Kept for the island map outline: the belt edge on each side at a given z.
export function shore(z) {
  return [beltX(z) - beltHalf(z), beltX(z) + beltHalf(z)];
}
export function inland(x, z, margin = 1) {
  return Math.abs(x - beltX(z)) < beltHalf(z) * margin;
}
export function nearBuilding(x, z) {
  return stops.some((s, i) => {
    if (Math.abs(x - s.x) > 4 || Math.abs(wrapZ(z - s.z)) > 4) return false;
    const p = toLocal(s, x, z);
    if (i === 3)
      return (
        (Math.abs(p.x) < 2.66 && p.z < 1.27 && p.z > -1.98) ||
        (Math.abs(Math.abs(p.x) - 2.22) < 0.42 && Math.abs(p.z - 1.71) < 0.45)
      );
    if (i === 4 || i === 6) return Math.hypot(p.x, p.z) < 2.5;
    if (i === 5) return Math.abs(p.x) < 2.86 && Math.abs(p.z) < 1.98;
    return (
      (Math.abs(p.x) < 3.06 && Math.abs(p.z) < 2.15) ||
      (Math.abs(p.x) < 1.02 && p.z < 2.62 && p.z > 0)
    );
  });
}
export function roadDist(x, z) {
  // The road follows beltX exactly, so sample only the nearby stretch.
  let d = Infinity;
  for (let dz = -3; dz <= 3; dz += 0.25) {
    const zz = z + dz;
    d = Math.min(d, (beltX(zz) - x) ** 2 + dz * dz);
  }
  return Math.sqrt(d);
}
export function elevation() {
  return 0;
}
// A lake between the Experience and Achievements villages, off the road.
const lakeZ = wrapZ(4.5 * SPACING);
export const lake = { x: beltX(lakeZ) - 4.3, z: lakeZ };
export const bridgeZ = lake.z + 2.15;
export const ponds = [
  [lake.x, lake.z, 2, 3.3],
  [beltX(bridgeZ) - 0.65, bridgeZ, 3.64, 0.73],
];
export const onJetty = (x, z) =>
  x >= lake.x && x <= lake.x + 4.3 && Math.abs(wrapZ(z - lake.z)) < 0.6;
export const bank = (y) =>
  1 + 0.099 * Math.sin(y * 6) + 0.052 * Math.cos(y * 9);
export function wet(x, z) {
  return ponds.some(
    ([cx, cz, rx, rz]) =>
      ((x - cx) / (rx * (x < cx ? bank(wrapZ(z - cz) / rz) : 1))) ** 2 +
        (wrapZ(z - cz) / rz) ** 2 <
      1,
  );
}
export function traversable(x, z) {
  return (
    inland(x, z, 0.965) &&
    (!wet(x, z) ||
      onJetty(x, z) ||
      (Math.abs(wrapZ(z - bridgeZ)) < 1 && Math.abs(x - beltX(z)) < 1.65))
  );
}
export function surface(x, z, h = 0) {
  const a = x / R,
    b = z / R,
    r = R + h + elevation(x, z);
  return new Vector3(
    Math.sin(a),
    Math.cos(a) * Math.cos(b),
    Math.cos(a) * Math.sin(b),
  ).multiplyScalar(r);
}
export function tilt(x, z) {
  return new Quaternion().setFromEuler(new Euler(z / R, 0, -x / R, "XYZ"));
}
export function place(object, x, z, h = 0, heading = 0) {
  object.position.copy(surface(x, z, h));
  object.quaternion.copy(tilt(x, z));
  object.rotateY(heading);
  return object;
}
// Each sign stands left of its door and faces the plaza road.
export const signs = stops.map((s, i) =>
  local(s, i === 4 ? -2.75 : i === 6 ? -2.85 : -2.45, i === 6 ? 2.75 : 2.9),
);
// True when (x, z) is inside the footprint of a signboard, in the sign's own frame.
export function signHit(x, z, w = 1.63, d = 0.38) {
  return signs.some((p, i) => {
    if (i === 6 || i === 3) return false;
    if (Math.abs(x - p.x) > 3 || Math.abs(z - p.z) > 3) return false;
    const q = toLocal({ x: p.x, z: p.z, heading: stops[i].heading }, x, z);
    return Math.abs(q.x) < w && Math.abs(q.z) < d;
  });
}
// Palms flank every building and line both beaches all the way round.
const palmCandidates = [
  ...stops.flatMap((s) => [local(s, 4.1, -0.7), local(s, -4.1, -0.9)]),
  ...Array.from({ length: 46 }, (_, i) => {
    const z = wrapZ(-circumference / 2 + i * 2.6 + 0.9),
      side = i % 2 ? 1 : -1;
    return {
      x: beltX(z) + side * (beltHalf(z) - 1.7 - (i % 3) * 0.6),
      z,
    };
  }),
];
export const palms = palmCandidates
  .filter(
    ({ x, z }) =>
      inland(x, z, 0.95) &&
      !wet(x, z) &&
      roadDist(x, z) > 1.3 &&
      !onPlaza(x, z, 1) &&
      !nearBuilding(x, z) &&
      !signs.some((b) => Math.hypot(b.x - x, wrapZ(b.z - z)) < 2.2) &&
      !stops.some((s, i) => {
        const d = doorOf(i);
        return Math.hypot(d.x - x, wrapZ(d.z - z)) < 2.6;
      }),
  )
  .map(({ x, z }) => [+x.toFixed(2), +z.toFixed(2)]);
