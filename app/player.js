import { MathUtils as M } from "three";
import {
  stops,
  signs,
  signHit,
  local,
  palms,
  traversable,
  wrapZ,
  nearBuilding,
  place,
  roadDist,
  surface,
} from "../lib/land";
import { command, nearby, exitPoint, onFoot, moving } from "../lib/interaction";
const angle = (x, y, t) => x + Math.atan2(Math.sin(y - x), Math.cos(y - x)) * t;
export function updatePlayer(sim, s, trees, bike, hero, dust, t, dt, reduced) {
  const keys = s.keys;
  function free(a, b) {
    return (
      traversable(a, wrapZ(b)) &&
      !nearBuilding(a, b) &&
      !trees.userData.trunks.some(
        (tree) => Math.hypot(tree.x - a, tree.z - b) < 0.46,
      ) &&
      !palms.some(([u, v]) => Math.hypot(u - a, v - b) < 0.46) &&
      !signHit(a, b)
    );
  }
  function outside(a, b) {
    const x = a - sim.bx,
      z = wrapZ(b - sim.bz),
      c = Math.cos(sim.bearing),
      d = Math.sin(sim.bearing);
    return (
      free(a, b) &&
      (Math.abs(x * c - z * d) > 0.49 || Math.abs(x * d + z * c) > 1.19)
    );
  }
  const reset = (id = 0, intro = false) => {
    const b = stops[id],
      spot = local(b, 0, b.door + (intro ? 0.15 : 0.85));
    Object.assign(sim, {
      start: s.start,
      age: 0,
      walking: false,
      manual: false,
      orbit: 0,
      pitch: 0,
      zoom: 1,
      yaw: intro ? b.heading : b.heading + Math.PI,
      velocity: 0,
      speed: 0,
      ride: 0,
      lean: 0,
      steer: 0,
      coast: 0,
      x: spot.x,
      z: spot.z,
      intro,
      transition: null,
      door: null,
    });
    if (!outside(sim.x, sim.z))
      Object.assign(
        sim,
        exitPoint(sim.x, sim.z, sim.yaw, outside) || { x: 0, z: 0 },
      );
  };
  if (s.walk && sim.start !== s.start)
    reset(s.destination, s.intro && !reduced);
  if (!s.walk) {
    sim.ride = sim.velocity = sim.speed = 0;
    sim.transition = null;
    sim.door = null;
  }
  const can = s.walk && s.modal === null && !s.hidden;
  if (can) sim.age += dt;
  else dt = 0;
  const riding = s.mode === "RIDING",
    active = can && moving(s.mode);
  const turn = active
    ? Number(!!(keys.KeyA || keys.ArrowLeft)) -
      Number(!!(keys.KeyD || keys.ArrowRight))
    : 0;
  const input = active
    ? Number(!!(keys.KeyW || keys.ArrowUp)) -
      Number(!!(keys.KeyS || keys.ArrowDown))
    : 0;
  const brake = riding && (input < 0 || !!keys.Space);
  const running =
    active && !riding && input && (keys.ShiftLeft || keys.ShiftRight);
  if (active && !riding) s.change(running ? "RUNNING" : "ON_FOOT");
  if (input || turn) {
    sim.walking = true;
    sim.manual = false;
    sim.intro = false;
  }
  const leaving = sim.intro && sim.age > 0.55 && sim.age < 2.55;
  const start = surface(sim.x, sim.z);
  if (active) {
    sim.steer = M.damp(sim.steer, riding ? turn : 0, 8, dt);
    const previousYaw = sim.yaw;
    sim.yaw +=
      (riding
        ? sim.steer * M.clamp(sim.velocity * 0.64, -1, 1) * 1.82
        : turn * 2.3) * dt;
    if (riding) {
      const stopping = keys.Space || sim.velocity * input < 0;
      const target = stopping ? 0 : input > 0 ? 7 : input < 0 ? -1.35 : 0;
      const rate = keys.Space
        ? 15
        : input < 0 && sim.velocity > 0
          ? 9
          : input < 0
            ? 1.8
            : input > 0
              ? 4
              : 2.1;
      sim.velocity += M.clamp(target - sim.velocity, -rate * dt, rate * dt);
    } else
      sim.velocity = M.damp(
        sim.velocity,
        leaving ? 1.68 : input * (running ? 4.35 : 2.55),
        15,
        dt,
      );
    const dx = Math.sin(sim.yaw),
      dz = Math.cos(sim.yaw);
    const valid = (x, z) =>
      riding
        ? [0, 0.76, -0.76].every((d) => free(x + d * dx, z + d * dz))
        : outside(x, z);
    const nx = sim.x + dx * sim.velocity * dt,
      nz = wrapZ(sim.z + dz * sim.velocity * dt);
    if (valid(nx, nz)) {
      sim.x = nx;
      sim.z = nz;
    } else if (!riding) {
      if (valid(nx, sim.z)) sim.x = nx;
      else if (valid(sim.x, nz)) sim.z = nz;
    } else {
      sim.velocity = 0;
      sim.yaw = previousYaw;
    }
    if (riding) {
      sim.bx = sim.x;
      sim.bz = sim.z;
      sim.bearing = sim.yaw;
    }
    const cafe = stops[4],
      near = local(cafe, 0, 2.9),
      stool = local(cafe, 0, 2.21);
    sim.coast =
      !riding &&
      !input &&
      !turn &&
      Math.hypot(sim.x - near.x, sim.z - near.z) < 1.85
        ? sim.coast + dt
        : 0;
    if (sim.coast > 0.9) {
      sim.x = M.damp(sim.x, stool.x, 5, dt);
      sim.z = M.damp(sim.z, stool.z, 5, dt);
      sim.yaw = angle(sim.yaw, cafe.heading, 1 - Math.exp(-dt * 5));
    }
  }
  const distance = start.distanceTo(surface(sim.x, sim.z));
  const seated = sim.coast > 1.65;
  const context = nearby(sim, stops, signs);
  sim.closest = context.building;
  context.exit = riding && exitPoint(sim.x, sim.z, sim.yaw, outside);
  context.speed = sim.velocity;
  context.canExit = !!context.exit && Math.abs(sim.velocity) < 0.42;
  const hint = [context.building, context.vehicle, context.canExit].join();
  if (active && sim.hint !== hint) {
    sim.hint = hint;
    s.setNear(context);
  }
  function begin(mode, to) {
    sim.intro = false;
    sim.coast = 0;
    sim.velocity = 0;
    sim.transition = {
      from: { x: sim.x, z: sim.z, yaw: sim.yaw, ride: sim.ride },
      to,
      mode,
      progress: 0,
    };
    s.keys = {};
    s.change(mode);
  }
  s.enter = (id) => {
    if (!s.walk) return s.open(id);
    if (!onFoot(s.mode) || s.modal !== null) return;
    if (context.building !== id) return s.open(id);
    const { x, z, yaw, orbit, manual, walking } = sim;
    sim.door = { x, z, yaw, orbit, manual, walking, id };
    const b = stops[id],
      front = local(b, 0, b.door - 0.3),
      facing = b.heading + Math.PI;
    sim.walking = true;
    sim.manual = false;
    s.chime?.();
    begin(
      "ENTERING_BUILDING",
      outside(front.x, front.z)
        ? { x: front.x, z: front.z, yaw: facing }
        : { x, z, yaw: facing },
    );
  };
  s.halt = () => {
    sim.velocity = 0;
    sim.steer = 0;
  };
  s.leave = () => {
    if (!sim.door) return false;
    begin("EXITING_BUILDING", sim.door);
    return true;
  };
  s.action = (key) => {
    if (s.modal !== null || !s.walk || s.hidden) return;
    const mode = command(s.mode, key, context);
    if (mode === "recover") {
      if (s.mode === "RIDING") {
        Object.assign(sim, {
          x: 1.2,
          z: -1.92,
          bx: 1.2,
          bz: -1.92,
          yaw: 0.15,
          bearing: 0.15,
          velocity: 0,
          manual: false,
          zoom: 1,
        });
      } else reset();
      s.keys = {};
      return;
    }
    if (mode === "ENTERING_BUILDING") s.enter(context.building);
    if (mode === "MOUNTING") {
      sim.manual = true;
      sim.walking = true;
      begin(mode, { x: sim.bx, z: sim.bz, yaw: sim.bearing, ride: 1 });
    }
    if (mode === "DISMOUNTING")
      begin(mode, { ...context.exit, yaw: sim.bearing, ride: 0 });
  };
  let lift = 0;
  if (sim.transition && can) {
    const a = sim.transition,
      { from, to, mode } = a;
    const progress = (a.progress = Math.min(
        1,
        a.progress +
          dt / (reduced ? 0.08 : to.ride === undefined ? 0.68 : 0.88),
      )),
      f = progress * progress * (3 - 2 * progress);
    sim.x = M.lerp(from.x, to.x, f);
    sim.z = M.lerp(from.z, to.z, f);
    sim.yaw = angle(from.yaw, to.yaw, f);
    if (to.ride !== undefined) {
      sim.ride = M.lerp(from.ride, to.ride, f);
      lift = Math.sin(f * Math.PI) * 0.184;
    }
    if (progress === 1) {
      sim.transition = null;
      if (mode === "ENTERING_BUILDING") s.open(sim.door.id, true);
      else {
        if (mode === "EXITING_BUILDING") {
          Object.assign(sim, sim.door);
          sim.door = null;
        }
        s.change(mode === "MOUNTING" ? "RIDING" : "ON_FOOT");
      }
    }
  }
  sim.speed = M.damp(
    sim.speed,
    sim.transition && sim.transition.to.ride === undefined
      ? 1.8
      : distance / Math.max(0.001, dt),
    12,
    dt,
  );
  // Footsteps follow the same stride clock as the character's legs.
  if (can && !riding && sim.ride < 0.1 && sim.speed > 0.35 && !seated) {
    sim.stride = (sim.stride || 0) + dt * (5 + sim.speed * 1.86);
    if (sim.stride > Math.PI) {
      sim.stride -= Math.PI;
      s.step?.(Math.min(1, 0.55 + sim.speed * 0.12));
    }
  }
  s.where = { x: sim.x, z: sim.z, yaw: sim.yaw, ride: sim.ride };
  sim.lean = M.damp(
    sim.lean,
    riding ? (-0.18 * sim.steer * sim.velocity) / 7 : 0,
    7,
    dt,
  );
  const { ride, steer, lean } = sim;
  place(bike, sim.bx, sim.bz, 0, sim.bearing);
  bike.userData.drive({
    dt,
    time: t,
    distance: riding ? distance * Math.sign(sim.velocity) : 0,
    steer,
    ride,
    brake,
    lean,
  });
  s.engine?.(
    can && (riding || s.mode === "MOUNTING"),
    Math.max(0, sim.velocity),
  );
  place(hero, sim.x, sim.z, (seated ? 0.065 : 0.006) + lift, sim.yaw);
  hero.rotateZ(lean);
  hero.translateZ(-0.225 * ride);
  const idle = !reduced && active && !riding && !seated && !input && !turn;
  const exhibit = stops[context.building];
  const bearing = exhibit
    ? Math.atan2(exhibit.x - sim.x, wrapZ(exhibit.z - sim.z)) - sim.yaw
    : 0;
  s.hintReady = idle && sim.age > (sim.intro ? 2.55 : 1.3);
  hero.userData.animate(
    dt,
    sim.speed,
    seated,
    idle && sim.intro && sim.age > 2.55 && sim.age < 5.1,
    ride,
    steer,
    Math.max(0, -sim.velocity),
    idle && !sim.intro && !sim.walking && sim.age > 1.25 && sim.age < 3.8,
    idle && sim.age % 9 > 4
      ? M.clamp(Math.atan2(Math.sin(bearing), Math.cos(bearing)), -0.59, 0.59)
      : 0,
    bike.userData.grips,
  );
  dust.visible =
    !reduced && riding && sim.velocity > 1.9 && roadDist(sim.x, sim.z) < 1.24;
  if (dust.visible) {
    place(dust, sim.x, sim.z, 0, sim.yaw);
    dust.children.forEach((m, i) => {
      const u = (t * 1.75 + i * 0.137) % 1;
      m.position.set(
        0.21 * Math.sin(i * 43) * u,
        0.055 + 0.32 * u,
        -0.8 - u * 0.94,
      );
      m.scale.setScalar(0.081 * Math.sin(Math.PI * u));
    });
  }
  return seated;
}
