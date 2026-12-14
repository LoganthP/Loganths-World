import fs from "node:fs/promises";
import { join } from "node:path";
const dir = process.argv[2];
if (!dir) throw Error("Pass a completed character job directory under .tripo/");
const clips = ["idle", "walk", "run", "greet_01", "sit"];
const files = await Promise.all(
  clips.map(async (key) => [key, await fs.readFile(join(dir, key + ".glb"))]),
);
const folder = "public/models";
await fs.mkdir(folder, { recursive: true });
const index = JSON.parse(await fs.readFile(folder + "/index.json", "utf8"));
for (const [key, data] of files) {
  const path = "character-" + key + ".glb";
  await fs.writeFile(join(folder, path), data);
  index["character-" + key] = "/models/" + path;
}
await fs.writeFile(folder + "/index.json.tmp", JSON.stringify(index, null, 2));
await fs.rename(folder + "/index.json.tmp", folder + "/index.json");
