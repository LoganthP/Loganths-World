"use client";
import { useEffect, useState, useRef } from "react";
import {
  stops,
  tour,
  path,
  ponds,
  numberOf,
  beltX,
  beltHalf,
  circumference as C,
  wrapZ,
  plazas,
} from "../lib/land";
// The belt circles the planet, so the map is a ring: going round the ring is
// going round the globe, About Me at the top, numbers increasing clockwise.
// Distance from the centre shows how far across the belt a point is.
const BASE = 18.5,
  SCALE = 0.62;
export function toMap(x, z) {
  const a = (2 * Math.PI * z) / C - Math.PI / 2,
    r = BASE + x * SCALE;
  return [r * Math.cos(a), r * Math.sin(a)];
}
const fmt = ([u, v]) => u.toFixed(2) + "," + v.toFixed(2);
const N = 180,
  zs = Array.from({ length: N }, (_, i) => -C / 2 + (i * C) / N);
const outer = zs.map((z) => fmt(toMap(beltX(z) + beltHalf(z), z))).join(" "),
  inner = zs.map((z) => fmt(toMap(beltX(z) - beltHalf(z), z))).join(" ");
const road = path
  .filter((_, i) => i % 4 === 0)
  .map((p) => fmt(toMap(p.x, p.z)))
  .join(" ");
export function nearest(x, z) {
  let best = -1,
    d = Infinity;
  stops.forEach((s, i) => {
    const e = Math.hypot(s.x - x, wrapZ(s.z - z));
    if (e < d) {
      d = e;
      best = i;
    }
  });
  return { index: best, distance: d };
}
export default function IslandMap({ state, onPick, compact = false, label }) {
  const [name, reveal] = useState("");
  useEffect(() => {
    if (!name) return;
    const id = setTimeout(() => reveal(""), 2400);
    return () => clearTimeout(id);
  }, [name]);
  const marker = useRef(null),
    caption = useRef(null);
  const lake = toMap(ponds[0][0], ponds[0][1]);
  useEffect(() => {
    if (!state) return;
    let frame;
    const tick = () => {
      const w = state.current.where;
      if (w && marker.current) {
        const [u, v] = toMap(w.x, w.z),
          [u2, v2] = toMap(
            w.x + Math.sin(w.yaw) * 0.5,
            w.z + Math.cos(w.yaw) * 0.5,
          ),
          deg = (Math.atan2(u2 - u, -(v2 - v)) * 180) / Math.PI;
        marker.current.setAttribute(
          "transform",
          `translate(${u.toFixed(2)} ${v.toFixed(2)}) rotate(${deg.toFixed(1)})`,
        );
        marker.current.style.opacity = 1;
        if (caption.current) {
          const n = nearest(w.x, w.z),
            text =
              n.distance < 7.5
                ? "At " + stops[n.index].label
                : "Towards " + stops[n.index].label;
          if (caption.current.textContent !== text)
            caption.current.textContent = text;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [state]);
  const r = compact ? 3.1 : 2.7;
  return (
    <figure className={compact ? "islandMap compact" : "islandMap"}>
      <svg
        viewBox="-31 -31 62 62"
        role="group"
        aria-label={label || "Island map"}
      >
        <circle r="29.5" className="sea" />
        <path
          d={`M${outer} Z M${inner} Z`}
          className="beach"
          fillRule="evenodd"
          style={{
            stroke: "#f3d9a4",
            strokeWidth: 1.8,
            strokeLinejoin: "round",
          }}
        />
        <path
          d={`M${outer} Z M${inner} Z`}
          className="land"
          fillRule="evenodd"
        />
        <circle cx={lake[0]} cy={lake[1]} r="1.6" className="lake" />
        <polyline points={road} className="road" />
        {plazas.map((p, i) => {
          const [u, v] = toMap(p.x, p.z);
          return <circle key={i} cx={u} cy={v} r="1.5" className="plaza" />;
        })}
        {tour
          .map((i) => [stops[i], i])
          .map(([s, i]) => (
            <g
              key={i}
              transform={`translate(${toMap(s.x, s.z).join(" ")})`}
              className="stop"
              onFocus={() => reveal(s.label)}
              onBlur={() => reveal("")}
              onPointerEnter={() => reveal(s.label)}
              onPointerLeave={() => reveal("")}
              onPointerDown={() => reveal(s.label)}
              role="button"
              tabIndex={0}
              aria-label={(compact ? "Go to " : "Map ") + s.label}
              onClick={() => {
                reveal(s.label);
                onPick?.(i);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onPick?.(i);
                }
              }}
            >
              <title>{s.label}</title>
              <circle r={r} fill={s.color} />
              <text dy="0.36em">{numberOf(i)}</text>
              {!compact && (
                <text
                  className="name"
                  y={toMap(s.x, s.z)[1] > 0 ? r + 2.7 : -r - 1.2}
                >
                  {s.label}
                </text>
              )}
            </g>
          ))}
        {state && (
          <g ref={marker} className="you" style={{ opacity: 0 }}>
            <circle r="2.1" />
            <path d="M0 -2.9 L1.7 1.6 L0 0.7 L-1.7 1.6 Z" />
          </g>
        )}
      </svg>
      {name && <span className="mapTip">{name}</span>}
      {compact && <figcaption ref={caption} aria-live="polite" />}
    </figure>
  );
}
