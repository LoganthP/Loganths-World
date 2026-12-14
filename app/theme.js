import { useEffect, useState } from "react";
import { phase } from "../lib/moon";
export function useTheme() {
  const [value, set] = useState("System"),
    [night, os] = useState(false);
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const sync = () => os(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    try {
      const v = localStorage.getItem("islandTheme");
      if (["Light", "Dark"].includes(v)) set(v);
    } catch {}
    return () => mq.removeEventListener("change", sync);
  }, []);
  return {
    value,
    dark: value === "System" ? night : value === "Dark",
    change(v) {
      set(v);
      try {
        localStorage.setItem("islandTheme", v);
      } catch {}
    },
  };
}
export function ThemePicker({ value, change, label }) {
  return (
    <select
      className="theme"
      aria-label={label}
      value={value}
      onChange={(e) => change(e.target.value)}
    >
      <option>System</option>
      <option>Light</option>
      <option>Dark</option>
    </select>
  );
}
export function NightSky() {
  const [angle, set] = useState(() => phase(Date.now()));
  useEffect(() => {
    const id = setInterval(() => set(phase(Date.now())), 300000);
    return () => clearInterval(id);
  }, []);
  const c = Math.cos((angle * Math.PI) / 180),
    wax = angle < 180;
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => (
        <i
          className="star"
          key={i}
          style={{
            left: 0,
            top: 0,
            animationDelay: -i * 0.713 + "s",
            animationDuration: 4 + i + "s",
            boxShadow: Array.from({ length: 14 }, (_, j) => {
              const k = j * 6 + i + 1;
              return (
                ((k * 61.803) % 100) +
                "vw " +
                ((k * k * 13.53) % 100) +
                "vh white"
              );
            }).join(","),
          }}
        />
      ))}
      <svg className="moon" viewBox="-11 -11 22 22">
        <title>
          {(wax ? "Waxing" : "Waning") +
            " moon, " +
            Math.round(50 * (1 - c)) +
            "% illuminated"}
        </title>
        <circle r="10" fill="#293e60" />
        <path
          fill="#fff6d6"
          d={
            "M0 -10 A10 10 0 0 " +
            +wax +
            " 0 10 A" +
            Math.abs(10 * c) +
            " 10 0 0 " +
            +(wax !== c > 0) +
            " 0 -10"
          }
        />
      </svg>
    </>
  );
}
