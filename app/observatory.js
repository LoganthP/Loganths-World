"use client";
import { useState, useEffect, useMemo, useRef } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Search,
  Star,
  GitFork,
  X,
} from "lucide-react";
import { previews, profile } from "../lib/profile";
const interval = 600000;
const storageKey = "world.gallery.v1";
let gallery;
function saved() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (
      Array.isArray(stored?.repos) &&
      (!gallery || stored.synced > gallery.synced)
    )
      gallery = stored;
  } catch {}
  return gallery || null;
}
function remember(result) {
  const current = saved();
  if (result.stale && current?.synced > result.synced)
    return { ...current, stale: true };
  gallery = result;
  try {
    localStorage.setItem(storageKey, JSON.stringify(result));
  } catch {}
  return result;
}

import snapshot from "../data/projects.json";
import { classify, technologyName } from "../lib/project-tags";
const fallback = {
  ...snapshot,
  repos: snapshot.repos.filter((r) => !profile.hiddenRepos.includes(r.name)),
};
const date = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-GB", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "";
function tags(r) {
  return [...r.tech, ...r.topics];
}
function Link({ href, children }) {
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <ArrowUpRight size={14} />
    </a>
  ) : null;
}
function Screen({ project, detail = false }) {
  const [failed, error] = useState(false);
  const src =
    previews[project.name] ||
    "https://opengraph.githubassets.com/" +
      encodeURIComponent(project.pushed || project.id) +
      "/" +
      profile.handle +
      "/" +
      encodeURIComponent(project.name);
  return (
    <div className="cover">
      <span aria-hidden="true">
        <small>
          {profile.handle} / {project.language || "GitHub"}
        </small>
        {project.name}
      </span>
      {!failed && (detail || previews[project.name]) && (
        <img
          loading="lazy"
          onLoad={(e) => e.target.parentElement.classList.add("pictured")}
          className="repoImage"
          src={src}
          alt={project.name + " preview"}
          onError={() => error(true)}
        />
      )}
    </div>
  );
}
function Showcase({ projects, open }) {
  const [current, setCurrent] = useState(0);
  if (!projects.length) return null;
  const first = current % projects.length;
  const at = (offset) =>
    projects[(first + offset + projects.length) % projects.length];
  return (
    <section className="showcase" aria-label="Featured displays">
      <div className="galleryFloor" />
      {[-1, 0, 1].map((offset) => {
        const project = at(offset);
        return (
          <button
            key={project.id}
            className={"display display" + (offset + 1)}
            onClick={() =>
              offset
                ? setCurrent(first + offset + projects.length)
                : open(project)
            }
            aria-label={(offset ? "Rotate to " : "Show ") + project.name}
          >
            <Screen key={project.id} project={project} detail />
            <b>{project.name}</b>
          </button>
        );
      })}
      <button
        className="prev"
        aria-label="Previous display"
        onClick={() => setCurrent(first + projects.length - 1)}
      >
        <ChevronLeft />
      </button>
      <button
        className="next"
        aria-label="Next display"
        onClick={() => setCurrent(first + 1)}
      >
        <ChevronRight />
      </button>
    </section>
  );
}
export default function Observatory({
  detail,
  state,
  simple,
  initialQuery = "",
  selected,
  openProject,
  openPanel,
}) {
  const [data, update] = useState(() => saved() || fallback),
    [failed, fail] = useState(false),
    [checked, done] = useState(false),
    [reload, retry] = useState(0),
    [query, search] = useState(initialQuery),
    [language, lang] = useState(""),
    [tech, filter] = useState(""),
    [sort, order] = useState("Recent activity"),
    [tab, switchTab] = useState("All projects"),
    [topic, subject] = useState(""),
    [copied, copy] = useState("");
  const previous = useRef(""),
    scroll = useRef(),
    savedScroll = useRef(0);
  function show(p) {
    savedScroll.current = scroll.current.scrollTop;
    openProject(p.name);
    scroll.current.scrollTop = 0;
  }
  function close() {
    if (history.state?.fromPanel === "#projects") history.back();
    else openPanel(6);
  }
  useEffect(() => {
    copy("");
    if (selected) {
      previous.current = selected;
      scroll.current.querySelector(".return")?.focus();
      return;
    }

    requestAnimationFrame(() => {
      if (scroll.current) {
        scroll.current.scrollTop = savedScroll.current;
        scroll.current
          .querySelector(
            "[data-project=" + JSON.stringify(previous.current) + "]",
          )
          ?.focus({ preventScroll: true });
      }
    });
  }, [selected]);
  useEffect(() => {
    state.current.change(selected ? "VIEWING_DETAILS" : "EXPLORING_PROJECTS");
    detail.current = selected
      ? history.state?.fromPanel === "#profile"
        ? () => history.back()
        : close
      : null;
    return () => {
      detail.current = null;
    };
  }, [selected, detail]);
  useEffect(() => {
    let alive = true,
      busy = false;
    const abort = new AbortController();
    async function refresh() {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const res = await fetch("/api/projects", {
          signal: abort.signal,
          cache: "no-store",
        });
        if (!res.ok) throw Error();
        const result = await res.json();
        if (!alive) return;
        if (!Array.isArray(result.repos))
          throw Error("Invalid repository list");
        update(remember(result));
        fail(false);
      } catch {
        if (alive) fail(true);
      } finally {
        busy = false;
        if (alive) done(true);
      }
    }
    refresh();
    const timer = setInterval(refresh, interval / 3);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      alive = false;
      clearInterval(timer);
      abort.abort();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [reload]);
  const repos = useMemo(
    () => data.repos.map((r) => ({ ...r, ...classify(r) })),
    [data],
  );
  const matches = (values, term) =>
    !term ||
    values.some(
      (t) =>
        t
          .toLowerCase()
          .includes(term.trim().toLowerCase().replaceAll("-", " ")) ||
        t.toLowerCase() === term.toLowerCase(),
    );
  const projects = useMemo(
    () =>
      repos
        .filter(
          (r) =>
            (!language || r.language === language) &&
            matches(r.tech, technologyName(tech)) &&
            matches(r.topics, topic) &&
            (tab === "All projects" ||
              (tab === "Featured"
                ? r.featured
                : tab === "Latest releases"
                  ? r.release
                  : true)) &&
            [r.name, r.description, r.language, ...tags(r), r.readme]
              .join(" ")
              .toLowerCase()
              .includes(query.trim().toLowerCase()),
        )
        .sort((a, b) => {
          if (tab === "Latest releases")
            return Date.parse(b.release.date) - Date.parse(a.release.date);
          if (sort === "Name") return a.name.localeCompare(b.name);
          if (sort === "Most stars") return b.stars - a.stars;
          const activity = (r) =>
            Math.max(
              ...[r.updated, r.pushed, r.release?.date].map(
                (d) => Date.parse(d) || 0,
              ),
            );
          return (
            (sort === "Oldest first" ? -1 : 1) * (activity(b) - activity(a))
          );
        }),
    [repos, query, language, tech, topic, sort, tab],
  );
  const active = repos.find((r) => r.name === selected);
  const featured = profile.featured
    .map((n) => repos.find((r) => r.name === n))
    .filter(Boolean);
  const choices = (label, options, value, change) => (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => change(e.target.value)}
    >
      {label !== "Sort" && <option value="">All {label.toLowerCase()}</option>}
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
  return (
    <div ref={scroll} className="catalogue">
      {(failed || data?.stale || data?.partial) && (
        <div className="warning" role="status">
          {data
            ? "Showing saved projects. Some updates are unavailable."
            : "GitHub is unavailable."}
          <button onClick={() => retry((n) => n + 1)}>Retry</button>
          <Link href={profile.github}>GitHub</Link>
        </div>
      )}
      {!data && !failed ? (
        <div className="skeleton" aria-label="Loading projects" />
      ) : selected && !active ? (
        <section role="status">
          <p>
            {checked || failed || data.stale
              ? "Project unavailable in the saved collection."
              : "Looking for this project…"}
          </p>
          <button className="return" onClick={close}>
            Back to projects
          </button>
        </section>
      ) : active ? (
        <section className="projectSheet">
          <button className="return" onClick={close}>
            <ChevronLeft size={16} /> Back to projects
          </button>
          <div>
            <Screen key={active.id} project={active} detail />
            <div>
              <small>
                {active.language} · Updated {date(active.updated)}
              </small>
              <h2>{active.name}</h2>
              <p>{active.description}</p>
              {active.name === "TEJAS-CV" && (
                <p>
                  The React interface calls FastAPI to inspect PyTorch and ONNX
                  models and record integrity checks in a signed audit log.
                </p>
              )}
              {active.name === "EarVan" && (
                <p>
                  Real-time audio processing separates speech enhancement from
                  environmental sound analysis so listeners can still identify
                  sounds around them.
                </p>
              )}
              <p className="metrics">
                <Star size={15} />
                {active.stars}
                <GitFork size={15} />
                {active.forks}
              </p>
              <p className="tags">
                {active.tech.length > 0 && (
                  <>
                    <b>Technologies</b>
                    {active.tech.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </>
                )}
              </p>
              <p className="tags">
                {active.topics.length > 0 && (
                  <>
                    <b>Subjects</b>
                    {active.topics.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </>
                )}
              </p>
            </div>
          </div>
          {active.readme && (
            <>
              <h3>README overview</h3>
              <p>{active.readme}</p>
            </>
          )}
          {active.release && (
            <p>
              Latest release · {active.release.name} ·{" "}
              {date(active.release.date)}
            </p>
          )}
          <nav aria-label="Project actions" className="links">
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(location.href);
                  copy("Copied!");
                } catch {
                  copy(location.href);
                }
              }}
            >
              Copy project link
            </button>
            <span aria-live="polite">{copied}</span>
            <button onClick={() => openPanel(4)}>Contact</button>
            <Link href={active.url}>View Source Code</Link>
            <Link href={active.demo}>Live Demo</Link>
            <Link href={active.release?.url}>View Release</Link>
            {active.readme && (
              <Link href={active.url + "#readme"}>Read More</Link>
            )}
          </nav>
        </section>
      ) : (
        <>
          {!simple &&
            !query &&
            !topic &&
            !tech &&
            !language &&
            tab === "All projects" &&
            featured.length >= 3 && (
              <Showcase projects={featured} open={show} />
            )}
          <div className="toolbar">
            {["All projects", "Featured", "Latest releases"].map((n) => (
              <button
                key={n}
                aria-pressed={tab === n}
                onClick={() => switchTab(n)}
              >
                {n}
              </button>
            ))}
            <span role="status" aria-live="polite">
              {projects.length} of {repos.length}
            </span>
          </div>
          <div className="filters">
            <label>
              <Search size={16} />
              <input
                value={query}
                onChange={(e) => search(e.target.value)}
                placeholder="Search projects"
                aria-label="Search projects"
              />
              {query && (
                <button aria-label="Clear search" onClick={() => search("")}>
                  <X size={15} />
                </button>
              )}
            </label>
            {choices(
              "Languages",
              [...new Set(repos.map((r) => r.language).filter(Boolean))].sort(),
              language,
              lang,
            )}
            {[
              ["Technologies", "tech", tech, filter],
              ["Subjects", "topics", topic, subject],
            ].map(([title, field, value, change]) => (
              <label key={field}>
                <input
                  type="search"
                  aria-label={title}
                  placeholder={title}
                  list={field}
                  value={value}
                  onChange={(e) => change(e.target.value)}
                />
                <datalist id={field}>
                  {[...new Set(repos.flatMap((r) => r[field]))]
                    .sort()
                    .map((t) => (
                      <option key={t} value={t} />
                    ))}
                </datalist>
              </label>
            ))}
            {tab !== "Latest releases" &&
              choices(
                "Sort",
                ["Recent activity", "Oldest first", "Most stars", "Name"],
                sort,
                order,
              )}
          </div>
          <div className="activeFilters">
            {[
              query,
              language,
              tech,
              topic,
              tab === "All projects" ? "" : tab,
            ].map((v, i) => v && <span key={i}>{v}</span>)}
            <button
              onClick={() => {
                lang("");
                filter("");
                subject("");
                search("");
                switchTab("All projects");
              }}
            >
              Clear filters
            </button>
          </div>
          {!projects.length && <p>No matching projects.</p>}
          <div className="repoGrid">
            {projects.map((p) => (
              <section className="repo" key={p.id}>
                <button data-project={p.name} onClick={() => show(p)}>
                  <Screen project={p} />
                  <b>{p.name}</b>
                </button>
                <small>
                  {p.language || "Repository"} · {date(p.updated)}
                </small>
                <p>{p.description || p.readme?.slice(0, 150)}</p>
                <div className="metrics">
                  <Star size={14} />
                  {p.stars}
                  <GitFork size={14} />
                  {p.forks}
                  {p.release && <span>{p.release.name}</span>}
                  <button onClick={() => show(p)}>View Project</button>
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
