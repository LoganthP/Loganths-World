import { useState, useEffect, useRef } from "react";
import { keyboardTarget, moving, switching } from "../lib/interaction";
const sections = [
  "about",
  "experience",
  "achievements",
  "interests",
  "contact",
  "lab",
  "projects",
];
function address(panel, project) {
  if (project) return "#project/" + encodeURIComponent(project);
  if (panel === "resume") return "#profile";
  return panel === null ? "" : "#" + (sections[panel] || panel);
}
export function useController() {
  const state = useRef({
    mode: "LOADING",
    walk: false,
    modal: null,
    start: 0,
    keys: {},
  });
  const [mode, phase] = useState("LOADING"),
    [walk, walking] = useState(false),
    [modal, show] = useState(null),
    [project, selectProject] = useState(null),
    [near, setNear] = useState(null),
    [version, bump] = useState(0),
    [status, statusTo] = useState("loading"),
    [simple, simplify] = useState(false);
  const c = state.current;
  function change(m) {
    if (c.mode !== m) {
      c.mode = m;
      phase(m);
    }
  }
  function clear() {
    c.keys = {};
    c.engine?.(0, 0);
  }
  function menu(m, name = null) {
    if (!c.restoring) {
      const hash = address(m, name);
      if (location.hash !== hash) {
        const url = location.pathname + location.search + hash;
        if (m === null) history.replaceState(null, "", url);
        else history.pushState({ fromPanel: location.hash }, "", url);
      }
    }
    selectProject(name);
    c.modal = m;
    show(m);
    clear();
  }
  // Panels open from any state. Riding or a half-finished transition simply pauses
  // underneath and resumes when the panel closes.
  function open(m, entered = false, name = null) {
    if (c.modal === null) {
      c.trigger = document.activeElement;
      c.returnTo = entered ? "ON_FOOT" : c.mode;
      if (c.mode === "RIDING") c.halt?.();
    }
    menu(m, name);
    change(
      m === 5
        ? "EXPLORING_TECH_STACK"
        : m === 6
          ? "EXPLORING_PROJECTS"
          : typeof m === "number"
            ? "INSIDE_BUILDING"
            : "PAUSED",
    );
  }
  function openProject(name) {
    open(6, false, name);
  }
  function close() {
    menu(null);
    if (c.walk && c.leave?.()) {
      c.focusDoor = true;
      return;
    }
    const trigger = c.trigger;
    requestAnimationFrame(() => {
      if (c.modal === null)
        (trigger?.isConnected && trigger !== document.body
          ? trigger
          : document.querySelector(c.walk ? ".profileButton" : ".viewProfile")
        )?.focus({ preventScroll: true });
    });
    change(c.walk ? c.returnTo : "INTRO");
  }
  useEffect(() => {
    if (c.focusDoor && mode === "ON_FOOT" && modal === null) {
      c.focusDoor = false;
      document.querySelector(".actions button")?.focus({ preventScroll: true });
    }
  }, [mode, modal]);
  function overview() {
    if (switching(c.mode)) return;
    menu(null);
    c.walk = false;
    walking(false);
    change("INTRO");
  }
  function visit(id, intro = false) {
    if (status !== "ready" || simple) return open(id);
    menu(null);
    c.walk = true;
    c.destination = id;

    c.start++;
    c.intro = intro;
    walking(true);
    change("ON_FOOT");
  }
  function lost() {
    clear();
    c.hidden = true;
    c.lostContext = true;
    statusTo("lost");
  }
  function retry() {
    clear();
    c.hidden = false;
    c.walk = false;
    walking(false);
    menu(null);
    change("LOADING");
    statusTo("loading");
    bump((n) => n + 1);
  }
  function loaded() {
    c.lostContext = false;
    c.hidden = false;
    statusTo("ready");
    if (c.mode === "LOADING") change("INTRO");
  }
  Object.assign(c, { setNear, change, open, lost, retry, loaded });
  useEffect(() => {
    function restore() {
      if (location.hash.toLowerCase() === "#earvan")
        history.replaceState(history.state, "", "#interests");
      const hash = location.hash.slice(1);
      c.restoring = true;
      try {
        if (hash.startsWith("project/")) {
          const name = hash.slice(8);
          try {
            openProject(decodeURIComponent(name));
          } catch {
            open(6);
          }
        } else if (hash === "profile") open("resume");
        else if (sections.includes(hash)) open(sections.indexOf(hash));
        else if (["map", "controls", "resumes"].includes(hash)) open(hash);
        else if (c.modal !== null) close();
      } finally {
        c.restoring = false;
      }
    }
    restore();
    window.addEventListener("hashchange", restore);
    const pref = matchMedia("(prefers-reduced-motion: reduce)");
    simplify(pref.matches);
    const listener = () => {
      if (pref.matches && c.modal === null) {
        menu(null);
        c.walk = false;
        walking(false);
        change("INTRO");
      }
      simplify(pref.matches);
    };
    pref.addEventListener("change", listener);
    function down(e) {
      if (
        c.modal !== null ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        keyboardTarget(e.target) ||
        !c.walk ||
        !moving(c.mode)
      )
        return;
      if (e.code === "Escape") {
        overview();
        return;
      }
      if (
        e.code === "Space" &&
        e.target.closest?.("button,a") &&
        c.mode !== "RIDING"
      )
        return;
      if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
      c.keys[e.code] = true;
      if (!e.repeat && ["KeyE", "KeyF", "KeyR"].includes(e.code))
        c.action?.(e.code);
    }
    const up = (e) => delete c.keys[e.code];
    const blur = () => {
      clear();
      c.hidden = true;
    };
    const focus = () => {
      c.hidden = false;
    };
    const visibility = () => (document.hidden ? blur() : focus());
    const events = { keydown: down, keyup: up, blur, focus };
    for (const [k, f] of Object.entries(events)) window.addEventListener(k, f);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      for (const [k, f] of Object.entries(events))
        window.removeEventListener(k, f);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("hashchange", restore);
      pref.removeEventListener("change", listener);
    };
  }, []);
  useEffect(() => {
    if (status === "loading" && modal === null && !simple) {
      const id = setTimeout(lost, 16000);
      return () => clearTimeout(id);
    }
  }, [version, status, modal, simple]);
  return {
    state,
    mode,
    walk,
    modal,
    project,
    openProject,
    near,
    version,
    status,
    simple,
    simplify,
    open,
    close,
    overview,
    visit,
    lost,
    retry,
  };
}
