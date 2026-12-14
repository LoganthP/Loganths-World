import { unstable_cache } from "next/cache";
import { refresh } from "../../../lib/github";
import snapshot from "../../../data/projects.json";
import { profile } from "../../../lib/profile";
export const maxDuration = 60;
const exclude = [...profile.hiddenRepos, process.env.GITHUB_EXCLUDE || ""]
  .filter(Boolean)
  .join(",");
const hidden = new Set(
  exclude
    .toLowerCase()
    .split(",")
    .map((s) => s.trim()),
);
let last = {
  ...snapshot,
  repos: snapshot.repos.filter(
    (r) => !hidden.has(r.name.toLowerCase()) && !hidden.has(String(r.id)),
  ),
};
let pending,
  retryAt = 0;
const cached = unstable_cache(
  async () => {
    if (Date.now() < retryAt) throw Error("Backoff");
    if (!pending)
      pending = refresh(last, { token: process.env.GITHUB_TOKEN, exclude })
        .then((result) => {
          if (result.stale)
            throw Object.assign(Error("GitHub temporarily unavailable"), {
              retryAt: result.retryAt,
            });
          last = result;
          retryAt = 0;
          return result;
        })
        .catch((e) => {
          retryAt = e.retryAt || Date.now() + 60000;
          throw e;
        })
        .finally(() => {
          pending = null;
        });
    return pending;
  },
  ["loganth-repositories-v5", exclude],
  { revalidate: 360, tags: ["portfolio-projects"] },
);
export async function GET() {
  let result;
  try {
    result = await cached();
    if (result.synced > last.synced) last = result;
  } catch {
    result = { ...last, stale: true };
  }
  return Response.json(
    {
      repos: result.repos,
      synced: result.synced,
      stale: !!result.stale || Date.now() - result.synced > 900000,
      partial: result.repos.some((r) => r.partial),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
