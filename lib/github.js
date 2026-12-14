import { profile } from "./profile.js";
const owner = profile.handle;
const api = "https://api.github.com";

const headers = {
  "User-Agent": "Loganth-World",
  Accept: "application/vnd.github+json",
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export async function request(
  url,
  { etag, token, fetcher = fetch, timeout = 6500 } = {},
) {
  const auth =
    token && url.startsWith(api + "/")
      ? { Authorization: "Bearer " + token }
      : {};
  for (let attempt = 0; attempt < 3; attempt++) {
    let r;
    try {
      r = await fetcher(url, {
        headers: {
          ...headers,
          ...auth,
          ...(etag ? { "If-None-Match": etag } : {}),
        },
        cache: "no-store",
        signal: AbortSignal.timeout(timeout),
      });
    } catch (e) {
      if (attempt === 2 || e.name === "TimeoutError") throw e;
    }
    if (r?.ok || [304, 404].includes(r?.status)) return r;
    if (r?.status === 403 || r?.status === 429)
      throw Object.assign(new Error("GitHub rate limited"), {
        retryAt:
          Number(r.headers.get("x-ratelimit-reset")) * 1000 ||
          Date.now() + 60000,
      });
    if (attempt === 2 || r?.status < 500) throw Error("GitHub request failed");
    await sleep(250 * 2 ** attempt);
  }
}
export function safeUrl(value) {
  try {
    const u = new URL(value);
    if (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !/^(localhost|127\.|0\.0\.|\[)/i.test(u.hostname)
    )
      return u.href;
  } catch {}
  return null;
}
export function overview(markdown) {
  return markdown
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 48 && !/^(#|\||\[|!|\*?https?:|<)/.test(l))
    .join(" ")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 650);
}
export async function collect(previous = {}, options = {}) {
  const pages = [],
    seen = new Map(),
    excluded = new Set(
      (options.exclude || "")
        .toLowerCase()
        .split(",")
        .map((s) => s.trim()),
    );
  for (let page = 1; ; page++) {
    const old = previous.pages?.[page - 1];
    const r = await request(
      api +
        "/users/" +
        owner +
        "/repos?type=owner&sort=full_name&per_page=100&page=" +
        page,
      { ...options, etag: old?.etag },
    );
    if (r.status === 404) throw Error("Account unavailable");
    const items = r.status === 304 ? old.items : await r.json();
    if (!Array.isArray(items) || items.some((repo) => !repo.id || !repo.name))
      throw Error("Invalid repository response");
    const next =
      r.status === 304
        ? old.next
        : /rel="next"/.test(r.headers.get("link") || "") ||
          items.length === 100;
    pages.push({
      items,
      etag: r.headers.get("etag") || (r.status === 304 ? old.etag : null),
      next,
    });
    for (const repo of items) {
      if (
        repo.private ||
        (repo.visibility && repo.visibility !== "public") ||
        excluded.has(repo.name.toLowerCase()) ||
        excluded.has(String(repo.id))
      )
        continue;
      if (seen.has(repo.id)) continue;
      seen.set(repo.id, {
        id: repo.id,
        name: repo.name,
        url: profile.github + "/" + encodeURIComponent(repo.name),
        description: repo.description || "",
        language: repo.language || "",
        topics: repo.topics || [],
        stars: repo.stargazers_count ?? 0,
        forks: repo.forks_count ?? 0,
        updated: repo.updated_at,
        pushed: repo.pushed_at,
        branch: repo.default_branch,
        homepage: safeUrl(repo.homepage),
        featured: profile.featured.includes(repo.name),
      });
    }
    if (!next) break;
    if (!items.length || page > 500) throw Error("Incomplete pagination");
  }
  return {
    pages,
    repos: [...seen.values()].sort(
      (a, b) =>
        Date.parse(b.pushed || b.updated) - Date.parse(a.pushed || a.updated),
    ),
    synced: Date.now(),
  };
}
async function latest(repo, opts) {
  if (opts.token) {
    const r = await request(
      api +
        "/repos/" +
        owner +
        "/" +
        encodeURIComponent(repo.name) +
        "/releases/latest",
      opts,
    );
    if (r.status === 404) return null;
    const release = await r.json();
    return {
      name: release.tag_name,
      date: release.published_at,
      url: release.html_url,
    };
  }
  // Public feeds avoid a REST call per repository on the anonymous quota.
  const r = await request(repo.url + "/releases.atom", {
    ...opts,
    timeout: 4500,
  });
  if (r.status === 404) return null;
  const feed = await r.text();
  if (!feed.includes("<feed")) throw Error("Invalid feed");
  const entry = feed.match(/<entry>([\s\S]*?)<\/entry>/)?.[1];
  if (!entry) return null;
  const url = entry.match(/href="([^"]+\/releases\/tag\/[^"]+)"/)?.[1];
  if (!url?.startsWith(repo.url + "/releases/tag/")) return null;
  return {
    url,
    name: decodeURIComponent(url.split("/tag/")[1]),
    date: entry.match(/<updated>(.*?)<\/updated>/)?.[1],
  };
}
async function publicDemo(url, opts) {
  if (
    !url ||
    new URL(url).port ||
    !/(^|\.)(vercel\.app|github\.io|onrender\.com|netlify\.app|lovable\.app|pages\.dev)$/.test(
      new URL(url).hostname,
    )
  )
    return null;
  const response = await (opts.fetcher || fetch)(url, {
    method: "HEAD",
    redirect: "manual",
    signal: AbortSignal.timeout(4000),
  });
  return response.ok ? url : null;
}
export async function enhance(repo, old, opts = {}) {
  const cached =
    old?.name === repo.name &&
    old?.branch === repo.branch &&
    old?.pushed === repo.pushed;
  const read = async () => {
    if (cached && old.readme !== undefined) return old.readme;
    const resp = await request(
      "https://raw.githubusercontent.com/" +
        owner +
        "/" +
        encodeURIComponent(repo.name) +
        "/" +
        encodeURIComponent(repo.branch || "main") +
        "/README.md",
      { ...opts, timeout: 4500 },
    );
    if (resp.status === 404) return "";
    return overview(await resp.text());
  };
  const [readme, release, demo] = await Promise.allSettled([
    read(),
    latest(repo, opts),
    publicDemo(repo.homepage, opts),
  ]);
  return {
    ...repo,
    demo:
      demo.status === "fulfilled"
        ? demo.value
        : old?.homepage === repo.homepage
          ? old.demo
          : null,
    readme: readme.status === "fulfilled" ? readme.value : old?.readme,
    release: release.status === "fulfilled" ? release.value : old?.release,
    partial: release.status === "rejected" || readme.status === "rejected",
  };
}
export async function synchronize(previous = {}, opts = {}) {
  const result = await collect(previous, opts);
  const prev = new Map(previous.repos?.map((r) => [r.id, r]));
  let cursor = 0;
  async function worker() {
    while (cursor < result.repos.length) {
      const i = cursor++,
        repo = result.repos[i];
      result.repos[i] = await (opts.enrich || enhance)(
        repo,
        prev.get(repo.id),
        opts,
      );
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  return result;
}
export async function refresh(previous, opts) {
  try {
    return await synchronize(previous, opts);
  } catch (error) {
    if (!previous?.repos) throw error;
    return {
      ...previous,
      stale: true,
      retryAt: error.retryAt || Date.now() + 60000,
    };
  }
}
