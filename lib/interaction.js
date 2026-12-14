import { local } from "./land.js";
export const states = Object.freeze(
  Object.fromEntries(
    "LOADING INTRO ON_FOOT RUNNING MOUNTING RIDING DISMOUNTING ENTERING_BUILDING INSIDE_BUILDING EXPLORING_TECH_STACK EXPLORING_PROJECTS VIEWING_DETAILS EXITING_BUILDING PAUSED"
      .split(" ")
      .map((k) => [k, k]),
  ),
);
export const onFoot = (mode) => mode === "ON_FOOT" || mode === "RUNNING";
export const moving = (mode) => onFoot(mode) || mode === "RIDING";
export const switching = (mode) =>
  ["MOUNTING", "DISMOUNTING", "ENTERING_BUILDING", "EXITING_BUILDING"].includes(
    mode,
  );
export function nearby(player, stops, boards) {
  let building = -1,
    best = Infinity;
  const { x, z, yaw, bx, bz } = player;
  for (let i = 0; i < stops.length; i++) {
    const s = stops[i],
      door = local(s, 0, s.door + 0.15);
    for (const p of i === 6 || i === 3 ? [door] : [door, boards[i]]) {
      const dx = p.x - x,
        dz = p.z - z,
        d = Math.hypot(dx, dz);
      const score =
        d - (0.55 * (dx * Math.sin(yaw) + dz * Math.cos(yaw))) / (d || 1);
      if (d < 3.34 && score < best) {
        best = score;
        building = i;
      }
    }
  }
  return { building, vehicle: Math.hypot(x - bx, z - bz) < 2.9 };
}
export function command(mode, key, context = {}) {
  if (context.repeat || context.editing || switching(mode) || !moving(mode))
    return null;
  if (key === "KeyF") {
    if (mode === "RIDING")
      return Math.abs(context.speed) < 0.42 && context.exit
        ? "DISMOUNTING"
        : null;
    if (context.vehicle) return "MOUNTING";
  }
  if (key === "KeyE" && onFoot(mode) && context.building >= 0)
    return "ENTERING_BUILDING";
  if (key === "KeyR") return "recover";
  return null;
}
export function exitPoint(x, z, yaw, free) {
  for (const angle of [
    Math.PI / 2,
    -Math.PI / 2,
    2.1,
    -2.1,
    1,
    -1,
    Math.PI,
    0,
  ]) {
    const d = Math.abs(Math.sin(angle)) < 0.4 ? 1.64 : 1.02;
    const a = x + d * Math.sin(yaw + angle),
      b = z + d * Math.cos(yaw + angle);
    if (free(a, b)) return { x: a, z: b };
  }
  return null;
}
export function keyboardTarget(target) {
  return !!target?.closest?.(
    "input,textarea,select,[contenteditable=true],[role=textbox]",
  );
}
