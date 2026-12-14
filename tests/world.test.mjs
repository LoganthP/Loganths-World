import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  command,
  nearby,
  exitPoint,
  states,
  keyboardTarget,
} from "../lib/interaction.js";
import { stops, signs, R, local } from "../lib/land.js";
import { arrange, simulate } from "../lib/orbs.js";
import { technologies } from "../lib/tech.js";
import { icon } from "../lib/profile.js";
import { radius, wheelHeight, axles } from "../lib/bullet.js";
test("simultaneous actions do not mask each other", () => {
  for (const [i, b] of stops.entries()) {
    const { x, z } = local(b, 0, b.door + 0.85);
    const yaw = b.heading + Math.PI;
    const c = nearby({ x, z, yaw, bx: x + 1, bz: z }, stops, signs);
    assert.equal(c.building, i);
    assert.equal(command("ON_FOOT", "KeyE", c), "ENTERING_BUILDING");
    assert.equal(command("ON_FOOT", "KeyF", c), "MOUNTING");
    assert.equal(command("RUNNING", "KeyF", { ...c, vehicle: false }), null);
    assert.equal(command("ON_FOOT", "KeyE", { ...c, building: -1 }), null);
  }
});
test("guards for transitions, editors and high speed", () => {
  const c = { exit: true, speed: 0, building: 5, vehicle: true };
  for (const mode of Object.keys(states))
    for (const k of ["KeyR", "KeyF", "KeyE"]) {
      assert.equal(command(mode, k, { ...c, repeat: true }), null);
      assert.equal(command(mode, k, { ...c, editing: true }), null);
      if (!["ON_FOOT", "RUNNING", "RIDING"].includes(mode))
        assert.equal(command(mode, k, c), null);
    }
  assert.ok(keyboardTarget({ closest: (s) => s.includes("input") }));
  assert.equal(command("RIDING", "KeyE", c), null);
  assert.equal(command("RIDING", "KeyF", { ...c, speed: 5 }), null);
  assert.equal(command("RIDING", "KeyF", { ...c, exit: null }), null);
  assert.equal(command("RIDING", "KeyF", c), "DISMOUNTING");
  assert.equal(
    exitPoint(0, 0, 0, () => false),
    null,
  );
  assert.ok(exitPoint(0, 0, 0, (x) => x < 0).x < 0);
});
test("wheel centres follow the same radial offset", () => {
  for (const z of axles)
    assert.ok(Math.abs(Math.hypot(z, R + wheelHeight(z)) - R - radius) < 1e-7);
});
test("all 30 logos exist, spheres collide and settle on mobile and desktop", () => {
  assert.equal(new Set(technologies.map((t) => t.id)).size, 30);
  for (const t of technologies) assert.ok(existsSync("public" + icon(t.id)));
  for (const [w, h] of [
    [331, 520],
    [1090, 540],
  ]) {
    const balls = arrange(technologies, w, h),
      a = balls[0],
      b = balls[1];
    a.x = b.x;
    a.y = b.y;
    simulate(balls, w, h, { x: 0, y: 0 }, 0.016, 0);
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > a.r);
    a.vx = 1200;
    a.vy = -620;
    for (let i = 0; i < 420; i++)
      simulate(balls, w, h, { x: 0, y: 0, active: i < 45 }, 1 / 60, i / 60);
    for (const p of balls) {
      assert.ok(Math.abs(p.x) + p.r <= w / 2 && Math.abs(p.y) + p.r <= h / 2);
      assert.ok(Math.hypot(p.x - p.homeX, p.y - p.homeY) < p.r);
    }
  }
});
