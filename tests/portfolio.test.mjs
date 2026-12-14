import test from "node:test";
import assert from "node:assert/strict";
import { phase } from "../lib/moon.js";
import { classify } from "../lib/project-tags.js";
import { sweep } from "../lib/orbs.js";
// https://aa.usno.navy.mil/api/moon/phases/year?year=2025
test("USNO phase instants, including waxing and waning quarters", () => {
  for (const [date, expected] of [
    ["06T23:56", 90],
    ["13T22:27", 180],
    ["21T20:31", 270],
    ["29T12:36", 0],
  ]) {
    const angle = phase(Date.parse("2025-01-" + date + "Z"));
    assert.ok(Math.abs(((angle - expected + 540) % 360) - 180) < 1);
  }
});
test("repository topics stay separate from technology aliases", () => {
  const result = classify({
    name: "Example",
    topics: [
      "academic-research",
      "torch",
      "pytorch",
      "reactjs",
      "react",
      "sqlite3",
      "sqlite",
    ],
  });
  assert.deepEqual(result, {
    topics: ["academic research"],
    tech: ["PyTorch", "React", "SQLite"],
  });
});
test("an unheld sweep through a sphere scales with speed", () => {
  function impulse(speed) {
    const b = { item: { id: 1 }, x: 0, y: 10, r: 28, vx: 0, vy: 0 };
    sweep([b], { x: -60, y: 0, speed }, 60, 0);
    return Math.hypot(b.vx, b.vy);
  }
  assert.ok(impulse(100) > 0);
  assert.ok(impulse(1400) > impulse(100) * 5);
});
