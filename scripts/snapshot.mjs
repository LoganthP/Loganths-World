import { synchronize } from "../lib/github.js";
import { profile } from "../lib/profile.js";
import { writeFile, rename } from "node:fs/promises";
const result = await synchronize(
  {},
  {
    token: process.env.GITHUB_TOKEN,
    exclude: [...profile.hiddenRepos, process.env.GITHUB_EXCLUDE || ""].join(","),
  },
);
const file = "data/projects.json";
await writeFile(
  file + ".tmp",
  JSON.stringify({ repos: result.repos, synced: result.synced }, null, 2),
);
await rename(file + ".tmp", file);
console.log(
  result.repos.length,
  "repositories",
  result.repos.filter((r) => r.partial).length,
  "partial",
  result.repos.filter((r) => r.release).length,
  "releases",
);
