import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import {
  stops,
  tour,
  doorOf,
  local,
  nearBuilding,
  traversable,
  signs,
  signHit,
} from "../lib/land.js";
import { nearby } from "../lib/interaction.js";
import { profile, portrait, previews, icon } from "../lib/profile.js";
import { technologies } from "../lib/tech.js";

test("the fourth stop is the Pavilion, with a clear veranda and approach", () => {
  const i = tour[3],
    s = stops[i];
  assert.equal(s.label, "Interests Pavilion");
  assert.equal(s.name, s.label);
  assert.deepEqual(doorOf(i), local(s, 0, s.door));
  for (const dz of [s.door - 0.3, s.door, s.door + 0.85]) {
    const { x, z } = local(s, 0, dz);
    assert.ok(traversable(x, z));
    assert.ok(!nearBuilding(x, z) && !signHit(x, z));
    assert.equal(
      nearby({ x, z, bx: 0, bz: 0, yaw: s.heading + Math.PI }, stops, signs)
        .building,
      i,
    );
  }
  for (const side of [-1, 1]) {
    const post = local(s, side * 2.22, 1.71);
    assert.ok(nearBuilding(post.x, post.z));
  }
});

test("EarVan remains a software project only", () => {
  assert.ok(profile.featured.includes("EarVan"));
  assert.ok(!JSON.stringify(profile.achievements).includes("EarVan"));
  assert.ok(!JSON.stringify(stops).includes("EarVan"));
  assert.ok(
    profile.experience.some(
      (entry) => entry[2] === "LRDE, DRDO · Radar digital signal processing",
    ),
  );
  const { repos } = JSON.parse(readFileSync("data/projects.json", "utf8"));
  assert.ok(repos.some((repo) => repo.name === "EarVan"));
});

test("public assets use exact path case, including on Windows", () => {
  const urls = [
    portrait,
    ...Object.values(previews),
    ...technologies.map((t) => icon(t.id)),
    "/models/index.json",
    ...["Technical", "Cyber", "AIML"].map(
      (role) => "/resumes/Loganth_" + role + "_Resume.pdf",
    ),
  ];
  for (const url of urls) {
    let dir = "public";
    for (const part of url.slice(1).split("/")) {
      assert.ok(readdirSync(dir).includes(part), url);
      dir += "/" + part;
    }
  }
});
