"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Map,
  Compass,
  X,
  Keyboard,
  Mail,
  ChevronRight,
  MoveUp,
  MoveDown,
  MoveLeft,
  MoveRight,
  BookOpen,
  MapPin,
} from "lucide-react";
import SoundButton from "./sound";
import { stops, tour, numberOf } from "../lib/land";
const World = dynamic(() => import("./world"), { ssr: false });
import { useController } from "./controller";
import { Boundary } from "./boundary";
import { onFoot } from "../lib/interaction";
import { profile, portrait, icon } from "../lib/profile";
import IslandMap from "./islandmap";
import Documents from "./documents";
import { ThemePicker, NightSky, useTheme } from "./theme";
import Hint from "./hint";
import Resume from "./resume";
const loading = () => <progress aria-label="Loading exhibition" />;
const Interests = dynamic(() => import("./interests"), { loading });
const Lab = dynamic(() => import("./tech-lab"), { ssr: false, loading });
const Observatory = dynamic(() => import("./observatory"), {
  ssr: false,
  loading,
});
function Social() {
  return (
    <nav aria-label="Social profiles" className="links">
      {["GitHub", "LeetCode", "LinkedIn"].map((name) => (
        <a
          key={name}
          href={profile[name.toLowerCase()]}
          title={name}
          aria-label={name}
          target="_blank"
          rel="noopener noreferrer"
        >
          <img alt="" width="22" height="22" src={icon(name.toLowerCase())} />
          {name}
        </a>
      ))}
    </nav>
  );
}
function Links() {
  const [message, notify] = useState("Copy email");
  async function copy() {
    try {
      await navigator.clipboard.writeText(profile.email);
      notify("Copied!");
    } catch {
      const r = document.createRange();
      r.selectNodeContents(document.querySelector(".email a"));
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(r);
      notify("Selected for copying");
    }
  }
  return (
    <>
      <div className="email">
        <a href={"mailto:" + profile.email}>
          <Mail size={16} />
          {profile.email}
        </a>
        <button title="Copy email" aria-live="polite" onClick={copy}>
          {message}
        </button>
      </div>
      <Social />
    </>
  );
}
function Letter({
  modal,
  project,
  openProject,
  theme,
  close: exit,
  open,
  visit,
  simple,
  canVisit,
  state,
}) {
  function close() {
    if (modal === "resumes") {
      if (history.state?.fromPanel === "#profile") history.back();
      else open("resume");
    } else exit();
  }
  const last = useRef(null),
    previousProject = useRef(null);
  useEffect(() => {
    if (last.current === "resumes" && modal === "resume")
      ref.current.querySelector(".documents")?.focus();
    else if (modal === "resume" && previousProject.current)
      ref.current
        .querySelector(
          'a[href="#project/' +
            encodeURIComponent(previousProject.current) +
            '"]',
        )
        ?.focus();
    else if (last.current !== null && last.current !== modal)
      ref.current.querySelector(".exit")?.focus();
    last.current = modal;
    previousProject.current = project;
  }, [modal, project]);
  const detail = useRef(null),
    photo = <img src={portrait} alt={profile.name} />;
  const [projectQuery, setProjectQuery] = useState("");
  const ref = useRef(null),
    s = stops[modal];
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useEffect(() => {
    if (modal !== 6) setProjectQuery("");
    if (!ref.current.querySelector(".projectLink:focus"))
      ref.current.scrollTop = 0;
  }, [modal]);
  return (
    <dialog
      ref={ref}
      className={
        modal === 5 || modal === 6
          ? "exhibit"
          : modal === "resume"
            ? "printable"
            : ""
      }
      onCancel={(e) => {
        e.preventDefault();
        if (detail.current) detail.current();
        else close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-label={
        s?.name ||
        {
          map: "World guide",
          controls: "Controls",
          resumes: "Résumés",
          resume: "One-page profile",
        }[modal]
      }
    >
      <article>
        <div className="dialogbar">
          <button
            className="crumb"
            onClick={() => (modal === "map" ? close() : open("map"))}
          >
            {modal === "map" ? <Compass size={17} /> : <Map size={16} />}{" "}
            {modal === "map" ? profile.name + "’s World" : "World guide"}
          </button>
          {(modal === 5 || modal === 6) && <strong>{s.name}</strong>}
          <ThemePicker {...theme} label="Panel theme" />
          <button
            className="iconbutton exit"
            aria-label="Close"
            title="Esc - Return to world"
            onClick={close}
          >
            <kbd>Esc</kbd>
            <X size={18} />
          </button>
        </div>
        {modal === 5 || modal === 6 ? (
          <Boundary
            key={modal}
            fallback={
              <button onClick={() => open("map")}>Return to guide</button>
            }
          >
            {modal === 5 ? (
              <Lab {...{ simple, detail, state }} />
            ) : (
              <Observatory
                selected={project}
                openProject={openProject}
                openPanel={open}
                {...{ simple, detail, state }}
                initialQuery={projectQuery}
              />
            )}
          </Boundary>
        ) : modal === "resume" ? (
          <Resume open={open} openProject={openProject} />
        ) : modal === "resumes" ? (
          <Documents />
        ) : modal === "map" ? (
          <>
            <h2>World guide</h2>
            {simple && (
              <p>Want to see what I’ve built? Choose Project Observatory.</p>
            )}
            <button className="controlsLink" onClick={() => open("resume")}>
              View profile
            </button>
            <IslandMap
              label="Island map. Choose a number to travel there."
              onPick={(i) => (canVisit ? visit(i) : open(i))}
            />
            {tour
              .map((i) => [stops[i], i])
              .map(([v, i]) => (
                <div className="entry" key={i}>
                  <button onClick={() => open(i)}>
                    <i style={{ background: v.color }}>{numberOf(i)}</i>
                    <span>
                      {i === 0 ? "About me" : v.label}
                      <small>{v.kind}</small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                  {canVisit && (
                    <button
                      className="visit"
                      onClick={() => visit(i)}
                      aria-label={"Visit " + v.label}
                    >
                      <MapPin size={15} /> Visit
                    </button>
                  )}
                </div>
              ))}
            <button className="controlsLink" onClick={() => open("controls")}>
              <Keyboard size={18} /> How to explore
            </button>
          </>
        ) : modal === "controls" ? (
          <>
            <h2>Getting around</h2>
            <p>
              Drag in any direction to spin and tilt the globe, or to look
              around while exploring. Arrow keys turn the globe from the opening
              view. Pinch or scroll to zoom. The round map in the corner shows
              where you are; tap a number to travel there.
            </p>
            <dl>
              {[
                ["W / S", "Accelerate / brake, then hold to paddle backward"],
                ["A / D", "Turn left or right"],
                ["Shift", "Hold to run"],
                ["E", "Enter a building or read a sign"],
                ["F", "Ride bike"],
                ["F", "Dismount"],
                ["Space", "Handbrake"],
                ["R", "Recover at the studio"],
                ["Scroll", "Zoom camera"],
                ["Esc", "Close this window"],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <p>
              Arrow keys also move and turn. On a phone, hold the direction
              buttons to move. The world guide lets you travel directly to any
              stop.
            </p>
          </>
        ) : (
          <>
            {modal === 0 ? (
              <div className="profile">
                {photo}
                <div>
                  <small>ABOUT ME</small>
                  <h2>{profile.name}</h2>
                  <span>Mysuru, India</span>
                </div>
              </div>
            ) : (
              <>
                <small>{s.kind}</small>
                <h2>{s.name}</h2>
              </>
            )}
            <p>{s.text}</p>
            {modal === 0 ? (
              <>
                <nav aria-label="Interests" className="interests">
                  {[
                    "Cybersecurity",
                    "AI",
                    "Software engineering",
                    "DevOps",
                  ].map((label, i) => (
                    <button
                      key={label}
                      onClick={() => {
                        setProjectQuery(["TEJAS-CV", "NexMind", "", ""][i]);
                        open(i === 3 ? 5 : 6);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </nav>
                <nav aria-label="Explore related stops" className="cta">
                  <button onClick={() => open(6)}>Explore Projects</button>
                  <button onClick={() => open(5)}>View Tech Stack</button>
                </nav>
                <nav aria-label="Career highlights" className="cta secondary">
                  <button onClick={() => open(1)}>Experience</button>
                  <button onClick={() => open(2)}>Achievements</button>
                </nav>
                <Links />
              </>
            ) : modal === 1 ? (
              <>
                {profile.experience.map(([date, title, description]) => (
                  <section key={title} className="role">
                    <small>{date}</small>
                    <b>{title}</b>
                    <p>{description}</p>
                  </section>
                ))}
                <section className="role">
                  <small>Education</small>
                  <b>{profile.education[0]}</b>
                  <p>
                    {profile.education[1]}
                    <br />
                    {profile.education[2]}
                  </p>
                </section>
                <nav aria-label="Explore related stops" className="cta">
                  <button onClick={() => open(2)}>See achievements</button>
                  <button onClick={() => open(6)}>Explore Projects</button>
                </nav>
              </>
            ) : modal === 2 ? (
              <>
                <ul className="awards">
                  {profile.achievements.map(([badge, what]) => (
                    <li key={what}>
                      <b>{badge}</b>
                      <span>{what}</span>
                    </li>
                  ))}
                </ul>
                <nav aria-label="Explore related stops" className="cta">
                  <button onClick={() => open(1)}>See experience</button>
                  <button onClick={() => open(4)}>Get in touch</button>
                </nav>
              </>
            ) : modal === 4 ? (
              <Links />
            ) : (
              <Interests />
            )}
            {canVisit && (
              <button className="visitPlace" onClick={() => visit(modal)}>
                <MapPin size={16} /> Visit{" "}
                {modal === 0
                  ? "the studio"
                  : modal === 4
                    ? "the tea stall"
                    : s.label}
              </button>
            )}
          </>
        )}
      </article>
    </dialog>
  );
}
export default function Page() {
  const ctrl = useController();
  const {
    walk,
    modal,
    mode,
    state,
    near,
    open,
    visit,
    status,
    overview,
    simple,
    simplify,
    version,
    retry,
    lost,
  } = ctrl;
  const ride = mode === "RIDING",
    ready = status === "ready",
    failed = status === "lost",
    canVisit = ready && !simple;
  const act = (code) => state.current.action?.(code);
  const theme = useTheme();
  // A direct profile or document link does not need to start WebGL.
  const [startScene, start] = useState(false);

  useEffect(() => {
    if (modal === null && !simple && status === "loading") {
      if (state.current.modal === null) start(true);
    }
  }, [modal, simple, status]);
  return (
    <main
      data-theme={theme.dark ? "dark" : "light"}
      data-status={status}
      data-mode={mode}
      className={walk && !failed ? "walking" : ""}
    >
      <div className="sky" aria-hidden="true">
        {theme.dark ? (
          <NightSky />
        ) : (
          [0, 1, 2, 3, 4, 5].map((i) => (
            <div className={"cloud c" + i} key={i} />
          ))
        )}
      </div>
      {startScene && !simple && (
        <Boundary key={version} onFailure={lost} fallback={null}>
          <World
            dark={theme.dark}
            state={state}
            paused={modal !== null || failed}
          />
        </Boundary>
      )}
      <header>
        {walk && !failed && (
          <button
            className="profileButton"
            aria-label="Open Loganth’s profile"
            onClick={() => open("resume")}
          >
            <img src={portrait} alt="" />
          </button>
        )}
        <nav aria-label="World controls">
          <ThemePicker {...theme} label="World theme" />
          <button className="guide" onClick={() => open("map")}>
            <Map size={18} />
            World guide
          </button>
          <SoundButton state={state} />
        </nav>
      </header>
      {!walk || failed ? (
        <section className="intro">
          <h1>{profile.name}’s World</h1>
          <p>{profile.headline}.</p>
          <div className="heroActions">
            <button
              className="explore"
              onClick={() => (canVisit ? visit(0, true) : open("map"))}
            >
              Explore the island <ArrowRight size={18} />
            </button>
            <button className="viewProfile" onClick={() => open("resume")}>
              View profile
            </button>
          </div>
          {failed && !simple && (
            <button className="retry" onClick={retry}>
              Retry 3D world
            </button>
          )}
          {simple && (
            <button
              className="retry"
              onClick={() => {
                simplify(false);
                retry();
              }}
            >
              Enable 3D
            </button>
          )}
          {!ready && !failed && !simple && (
            <progress aria-label="Building world" />
          )}
        </section>
      ) : (
        <>
          <button className="back" onClick={overview}>
            <Compass size={18} />
            Overview
          </button>
          <div className="hud">
            <IslandMap
              compact
              state={state}
              label="Where you are. Choose a number to travel there."
              onPick={(i) => visit(i)}
            />
          </div>
          {onFoot(mode) && modal === null && <Hint state={state} near={near} />}
          <div className="actions">
            {onFoot(mode) && near?.building >= 0 && (
              <button className="action" onClick={() => act("KeyE")}>
                <kbd aria-hidden="true">E</kbd>
                {"Enter " + stops[near.building].label}
              </button>
            )}
            {(ride || (onFoot(mode) && near?.vehicle)) && (
              <button
                className="action"
                onClick={() => act("KeyF")}
                aria-label={ride ? "Dismount" : "Ride bike"}
                disabled={ride && !near?.canExit}
              >
                <kbd>F</kbd>
                {ride ? "Dismount" : "Ride bike"}
              </button>
            )}
            {ride && (
              <button
                className="action brake"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  state.current.keys.Space = true;
                }}
                onLostPointerCapture={() => (state.current.keys.Space = false)}
              >
                <kbd>Space</kbd> Brake
              </button>
            )}
            {onFoot(mode) && !(near?.building >= 0) && !near?.vehicle && (
              <button className="action" onClick={() => open("map")}>
                <BookOpen size={16} /> Portfolio
              </button>
            )}
          </div>
          <div className="touch">
            {[
              ["KeyA", MoveLeft],
              ["KeyW", MoveUp],
              ["KeyS", MoveDown],
              ["KeyD", MoveRight],
              ride ? ["Space", null] : ["ShiftLeft", null],
            ].map(([code, Icon]) => (
              <button
                key={code}
                aria-label={
                  {
                    KeyA: "Turn left",
                    KeyW: "Forward",
                    KeyS: "Brake or reverse",
                    KeyD: "Turn right",
                    Space: "Handbrake",
                    ShiftLeft: "Run",
                  }[code]
                }
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  state.current.keys[code] = true;
                }}
                onLostPointerCapture={() => (state.current.keys[code] = false)}
              >
                {Icon ? <Icon size={20} /> : ride ? "Brake" : "Run"}
              </button>
            ))}
            <button
              title="Recover"
              aria-label="Recover"
              onClick={() => act("KeyR")}
            >
              R
            </button>
          </div>
        </>
      )}
      <footer>
        <button onClick={() => open("controls")}>
          <Keyboard size={18} /> Controls
        </button>

        <button onClick={() => open(4)}>
          <Mail size={17} /> Get in touch
        </button>
      </footer>
      {modal !== null && (
        <Letter
          theme={theme}
          {...ctrl}
          canVisit={canVisit}
          simple={simple || failed}
        />
      )}
    </main>
  );
}
