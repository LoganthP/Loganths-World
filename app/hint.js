import { useEffect, useRef, useState } from "react";
const lines = [
  "Ready to explore?",
  "See where I’ve worked.",
  "Take a look at my milestones.",
  "Want to see my other interests?",
  "Let’s get in touch.",
  "Try sweeping the spheres!",
  "Want to see what I’ve built?",
];
export default function Hint({ state, near }) {
  const ref = useRef(),
    [hint, show] = useState("");
  const id = near?.building >= 0 ? near.building : state.current.intro ? 0 : -1;
  useEffect(() => {
    const s = state.current;
    let frame,
      until = 0;
    function update(now) {
      const h = s.head;
      if (
        id >= 0 &&
        id !== 3 &&
        s.hintReady &&
        h &&
        h.y > 165 &&
        h.y < innerHeight - 100 &&
        h.x > 0 &&
        h.x < innerWidth
      ) {
        if (!until && now > (s.nextHint || 0) && s.lastHint !== id) {
          until = now + 5600;
          s.nextHint = now + 17000;
          s.lastHint = id;
          show(lines[id]);
        }
        if (ref.current) {
          ref.current.style.left =
            Math.max(120, Math.min(innerWidth - 120, h.x)) + "px";
          ref.current.style.top = h.y - 20 + "px";
        }
      } else if (until) until = 1;
      if (until && now > until) {
        show("");
        return;
      }
      frame = requestAnimationFrame(update);
    }
    frame = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(frame);
      show("");
    };
  }, [id, state]);
  return hint ? (
    <button
      ref={ref}
      className="hint"
      aria-label={"Dismiss hint. " + hint}
      onClick={() => show("")}
    >
      {hint} ×
    </button>
  ) : null;
}
