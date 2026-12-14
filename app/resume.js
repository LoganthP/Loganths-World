"use client";
import {
  Printer,
  ArrowUpRight,
  Mail,
  MapPin,
  GraduationCap,
} from "lucide-react";
import { profile, portrait } from "../lib/profile";
import { technologies, categories } from "../lib/tech";
import snapshot from "../data/projects.json";
// A one-page profile for recruiters: everything that matters, readable in a
// minute, printable to PDF, with no 3D required.
const clean = (text = "") =>
  text
    .replace(/\p{Extended_Pictographic}|‍|️/gu, "")
    .replace(/\s+/g, " ")
    .trim();
const featured = profile.featured
  .map((name) => snapshot.repos.find((r) => r.name === name))
  .filter(Boolean)
  .map((r) => ({
    name: r.name,
    url: r.url || "https://github.com/" + r.full_name,
    live: r.demo || null,
    language: r.language,
    description:
      profile.summaries[r.name] || clean(r.description).split(/(?<=\.)\s/)[0],
  }));
export default function Resume({ open, openProject }) {
  return (
    <div className="resume">
      <div className="resumeHead">
        <span className="headshot">
          <img src={portrait} alt={profile.name} width="96" height="96" />
        </span>
        <div>
          <p className="eyebrow">One-page profile</p>
          <h2>{profile.fullName || profile.name}</h2>
          <p className="headline">{profile.headline}</p>
          <p className="facts">
            <span>
              <MapPin size={14} /> {profile.location}
            </span>
            <span>
              <GraduationCap size={15} /> {profile.education[2].split(" · ")[0]}
            </span>
          </p>
        </div>
        <button className="documents" onClick={() => open("resumes")}>
          Résumés
        </button>
      </div>
      <p className="availability">{profile.availability}</p>
      <nav className="resumeActions" aria-label="Profile links and documents">
        <a href={"mailto:" + profile.email}>
          <Mail size={16} /> {profile.email}
        </a>
        <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">
          LinkedIn <ArrowUpRight size={14} />
        </a>
        <a href={profile.github} target="_blank" rel="noopener noreferrer">
          GitHub <ArrowUpRight size={14} />
        </a>
        <a href={profile.leetcode} target="_blank" rel="noopener noreferrer">
          LeetCode <ArrowUpRight size={14} />
        </a>
        <button onClick={() => open(4)}>Contact</button>
        <button onClick={() => window.print()}>
          <Printer size={16} /> Save profile as PDF
        </button>
      </nav>
      <section>
        <h3>Featured projects</h3>
        <ul className="projects">
          {featured.map((p) => (
            <li key={p.name}>
              <div>
                <a
                  className="projectLink"
                  href={"#project/" + encodeURIComponent(p.name)}
                  onClick={(e) => {
                    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
                    e.preventDefault();
                    openProject(p.name);
                  }}
                >
                  <b>{p.name}</b>
                </a>
                {p.language && <small>{p.language}</small>}
              </div>
              <p>{p.description}</p>
              <span>
                <a href={p.url} target="_blank" rel="noopener noreferrer">
                  Code <ArrowUpRight size={13} />
                </a>
                {p.live && (
                  <a href={p.live} target="_blank" rel="noopener noreferrer">
                    Live demo <ArrowUpRight size={13} />
                  </a>
                )}
              </span>
            </li>
          ))}
        </ul>
        <button className="controlsLink" onClick={() => open(6)}>
          See all repositories in the Project Observatory
        </button>
      </section>
      <section>
        <h3>Experience</h3>
        {profile.experience.map(([date, title, where]) => (
          <div className="line" key={title}>
            <small>{date}</small>
            <p>
              <b>{title}</b>
              <br />
              {where}
            </p>
          </div>
        ))}
      </section>
      <section>
        <h3>Achievements</h3>
        {profile.achievements.map(([badge, what]) => (
          <div className="line" key={what}>
            <small>{badge}</small>
            <p>{what}</p>
          </div>
        ))}
      </section>
      <section>
        <h3>Skills</h3>
        {categories.map((c) => (
          <div className="line" key={c}>
            <small>{c}</small>
            <p>
              {technologies
                .filter((t) => t.category === c)
                .map((t) => t.name)
                .join(" · ")}
            </p>
          </div>
        ))}
      </section>
      <section>
        <h3>Education</h3>
        <div className="line">
          <small>{profile.education[2]}</small>
          <p>
            <b>{profile.education[0]}</b> · {profile.education[1]}
          </p>
        </div>
      </section>
    </div>
  );
}
