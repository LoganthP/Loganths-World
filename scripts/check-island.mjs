import assert from "node:assert/strict";
import {
  circumference,
  inland,
  nearBuilding,
  stops,
  path,
  palms,
  roadDist,
  signs,
  surface,
  beltX,
  doorOf,
  traversable,
  wrapZ,
  toLocal,
  local,
} from "../lib/land.js";
for (const [i, s] of stops.entries()) {
  for (const p of path) {
    const q = toLocal(s, p.x, p.z),
      x = Math.abs(q.x),
      z = Math.abs(q.z);
    const distance =
      i === 4 || i === 6
        ? Math.hypot(x, z) - 2.46
        : Math.hypot(Math.max(0, x - 2.96), Math.max(0, z - 1.95));
    assert(distance > 0.96, s.name + " overlaps path at " + p.x + ", " + p.z);
  }
  for (const dx of [-2.8, 0, 2.8])
    for (const dz of [-1.8, 0, 1.8]) {
      const w = local(s, dx, dz);
      assert(inland(w.x, w.z, 0.95), s.name + " overlaps shore");
    }
  for (const [j, t] of stops.entries())
    if (j !== i)
      assert(
        Math.hypot(s.x - t.x, wrapZ(s.z - t.z)) > 11,
        s.name + " is crowded by " + t.name,
      );
  const sign = signs[i];
  assert(inland(sign.x, sign.z), s.name + " sign is offshore");
  const door = local(s, 0, s.door + 0.85);
  assert(
    traversable(door.x, door.z) && !nearBuilding(door.x, door.z),
    s.name + " door is blocked",
  );
}
for (const [x, z] of palms) {
  assert(inland(x, z, 0.97), "Palm offshore " + x + "," + z);
  assert(roadDist(x, z) > 1.06, "Palm on road " + x + "," + z);
}
// Buildings are spread evenly all the way round the globe.
const longitudes = stops.map((s) => wrapZ(s.z)).sort((a, b) => a - b);
longitudes.forEach((z, i) => {
  const gap = wrapZ(longitudes[(i + 1) % longitudes.length] - z + circumference);
  assert(Math.abs(Math.abs(gap) - circumference / 7) < 0.01, "Uneven spacing");
});
// The road must be walkable all the way round the planet.
for (let z = 0; z < circumference; z += 0.1) {
  const t = wrapZ(z);
  for (const offset of [-0.4, 0, 0.4]) {
    const x = beltX(t) + offset;
    assert(
      traversable(x, t) && !nearBuilding(x, t),
      "Blocked road at " + [x, t],
    );
    assert(surface(x, t).distanceTo(surface(x, t + circumference)) < 1e-8);
  }
}
console.log(
  "All " +
    stops.length +
    " stops and " +
    palms.length +
    " palms clear the road and shoreline.",
);
