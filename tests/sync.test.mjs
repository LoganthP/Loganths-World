import test from "node:test";
import assert from "node:assert/strict";
import { collect, refresh, enhance, request, safeUrl } from "../lib/github.js";
const repo = (id, name) => ({
  id,
  name,
  default_branch: "main",
  topics: ["python"],
});
const json = (body, headers) => Response.json(body, { headers });
const enrich = (r) => r;
test("walk all pages, dedupe IDs, exclude names, remove private and deleted after full sync", async () => {
  const pages = [
    [repo(1, "New"), repo(4, "hidden")],
    [
      repo(2, "Older"),
      repo(1, "Old Name"),
      { ...repo(5, "Private"), private: true },
    ],
  ];
  const result = await refresh(
    { repos: [repo(3, "Gone"), repo(1, "Old Name")] },
    {
      fetcher: async (url) => {
        const i = Number(new URL(url).searchParams.get("page")) - 1;
        return json(pages[i], {
          link: i ? "" : '<page2>; rel="next"',
          etag: "revision",
        });
      },
      enrich,
      exclude: "HIDDEN",
    },
  );
  assert.deepEqual(
    result.repos.map((r) => r.name),
    ["New", "Older"],
  );
  let count = 0;
  const cached = await collect(result, {
    exclude: "hidden",
    fetcher: async (url, opts) => {
      count++;
      assert.equal(opts.headers["If-None-Match"], "revision");
      return new Response(null, { status: 304 });
    },
  });
  assert.equal(count, 2);
  assert.deepEqual(cached.repos, result.repos);
});
test("preserve the whole last result on partial pagination or quota failure", async () => {
  const previous = { repos: [repo(5, "Established")] };
  let calls = 0;
  const result = await refresh(previous, {
    enrich,
    fetcher: async () =>
      ++calls === 1
        ? json([repo(6, "New")], { link: '<>; rel="next"' })
        : new Response(null, { status: 429 }),
  });
  assert.ok(result.stale && result.retryAt > Date.now());
  assert.deepEqual(result.repos, previous.repos);
});
test("latest release changes independently of pushes and survives transient errors", async () => {
  const r = {
    ...repo(4, "A"),
    url: "https://github.com/LoganthP/A",
    branch: "main",
  };
  const old = { ...r, readme: "saved", release: { name: "v1" } };
  const next = await enhance(r, old, {
    token: "test",
    fetcher: async () =>
      json({ tag_name: "v2", html_url: r.url + "/releases/tag/v2" }),
  });
  assert.equal(next.release.name, "v2");
  const partial = await enhance(r, next, {
    token: "test",
    fetcher: async () => new Response(null, { status: 403 }),
  });
  assert.equal(partial.release.name, "v2");
  assert.equal(partial.readme, "saved");
});
test("credentials stay scoped to GitHub REST, retry on 5xx", async () => {
  let n = 0;
  await request("https://raw.githubusercontent.com/example", {
    token: "test",
    fetcher: async (_, opts) => {
      assert.equal(opts.headers.Authorization, undefined);
      return new Response(null, { status: ++n === 1 ? 503 : 200 });
    },
  });
  assert.equal(n, 2);
  assert.equal(safeUrl("javascript:bad"), null);
});
