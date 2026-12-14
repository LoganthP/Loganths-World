import { useMemo, useEffect } from "react";
import * as T from "three";
import { stops, signs, surface, tilt, tour as order } from "../lib/land";
export const neighbours = (i) => {
  const k = order.indexOf(i),
    n = order.length;
  return [stops[order[(k + n - 1) % n]], stops[order[(k + 1) % n]]];
};
const W = 1024,
  H = 488,
  serif = '"Fraunces Variable", Georgia, serif',
  sans = '"DM Sans Variable", Arial, sans-serif';
function fit(ctx, text, weight, size, family, width, min = 18) {
  let px = size;
  do ctx.font = weight + " " + px + "px " + family;
  while (ctx.measureText(text).width > width && --px > min);
  return px;
}
function wrap(ctx, text, width) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? line + " " + word : word;
    if (ctx.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
// One layout for every sign: kind, title, pitch, tech line and a way-finding footer.
function plaque(ctx, s, i) {
  if (i === 3) {
    ctx.fillStyle = "#175d57";
    ctx.fillRect(0, 0, W, 140);
    ctx.fillStyle = "#fff4db";
    ctx.textAlign = "center";
    ctx.font = "bold 94px Georgia";
    ctx.fillText(s.label, W / 2, 101, W - 40);
    return;
  }
  const pad = 58,
    inner = W - pad * 2;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#fffaf0";
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 26);
  ctx.fill();
  ctx.fillStyle = s.color;
  ctx.fillRect(0, 0, W, 14);
  ctx.fillRect(0, H - 74, W, 74);
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = s.color;
  fit(ctx, s.kind.toUpperCase(), 700, 26, sans, inner);
  ctx.fillText(s.kind.toUpperCase(), pad, 66);
  ctx.fillStyle = "#1d2f3a";
  fit(ctx, s.label, 700, 80, serif, inner, 40);
  ctx.fillText(s.label, pad, 148);
  // Shrink the pitch until it fits in at most three lines.
  let size = 38,
    lines;
  do {
    ctx.font = "500 " + size + "px " + sans;
    lines = wrap(ctx, s.board, inner);
  } while (lines.length > 3 && --size > 24);
  ctx.fillStyle = "#34474f";
  lines
    .slice(0, 3)
    .forEach((l, k) => ctx.fillText(l, pad, 206 + k * size * 1.22));
  if (s.tech) {
    ctx.fillStyle = "#6d7a78";
    fit(ctx, s.tech, 600, 27, sans, inner);
    ctx.fillText(s.tech, pad, H - 98);
  }
  const [prev, next] = neighbours(i);
  ctx.fillStyle = "#fffaf0";
  fit(ctx, "", 700, 26, sans, inner);
  ctx.textAlign = "left";
  ctx.fillText("\u2190 " + prev.label, pad - 22, H - 27);
  ctx.textAlign = "right";
  ctx.fillText(next.label + " \u2192", W - pad + 22, H - 27);
  ctx.textAlign = "center";
  ctx.font = "600 24px " + sans;
  ctx.globalAlpha = 0.85;
  ctx.fillText("Press E or tap to enter", W / 2, H - 28);
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
}
function rotated(x, z, heading) {
  return tilt(x, z).multiply(
    new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), heading),
  );
}
export function Boards({ state }) {
  const boards = useMemo(
    () =>
      stops.map((s, i) => {
        const canvas = document.createElement("canvas");
        canvas.width = W;
        canvas.height = i === 3 ? 140 : H;
        plaque(canvas.getContext("2d"), s, i);
        const tex = new T.CanvasTexture(canvas);
        tex.colorSpace = T.SRGBColorSpace;
        tex.anisotropy = 8;
        return tex;
      }),
    [],
  );
  useEffect(() => {
    let live = true;
    // Redraw once the site fonts are ready so the signs match the interface.
    Promise.all([
      document.fonts.load('700 80px "Fraunces Variable"'),
      document.fonts.load('500 38px "DM Sans Variable"'),
      document.fonts.load('700 26px "DM Sans Variable"'),
    ])
      .catch(() => {})
      .then(() => {
        if (!live) return;
        boards.forEach((t, i) => {
          plaque(t.image.getContext("2d"), stops[i], i);
          t.needsUpdate = true;
        });
      });
    return () => {
      live = false;
      boards.forEach((t) => t.dispose());
      document.body.style.cursor = "";
    };
  }, [boards]);
  const poses = useMemo(
    () =>
      signs.map((sign, i) => {
        const { x, z } = i === 3 ? stops[i] : sign;
        return {
          position: surface(x, z),
          quaternion: rotated(x, z, stops[i].heading),
          door: i === 6 ? 2.85 : i === 4 ? 2.75 : 2.45,
        };
      }),
    [],
  );
  return (
    <>
      {poses.map(({ position, quaternion, door }, i) => (
        <group key={i} position={position} quaternion={quaternion}>
          <mesh
            position={i === 3 ? [0, 1, 2.12] : [door, 1, -0.4]}
            onClick={(e) => {
              if (e.delta < 6) {
                e.stopPropagation();
                state.current.enter?.(i);
              }
            }}
          >
            <boxGeometry args={[1.3, 2, 0.16]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh
            visible={i !== 6}
            position={
              i === 3 ? [0, 2.76, 2.54] : [0, i === 0 ? 1.08 : 1.72, 0.077]
            }
            onClick={(e) => {
              e.stopPropagation();
              if (e.delta < 6) state.current.enter?.(i);
            }}
            onPointerOver={() => (document.body.style.cursor = "pointer")}
            onPointerOut={() => (document.body.style.cursor = "")}
          >
            <planeGeometry args={i === 3 ? [4.16, 0.57] : [2.81, 1.34]} />
            <meshBasicMaterial map={boards[i]} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </>
  );
}
export function Birds({ flock }) {
  return (
    <group ref={flock}>
      {Array.from({ length: 9 }, (_, i) => (
        <group key={i}>
          {[-1, 1].map((j) => (
            <group key={j}>
              <mesh position-x={j * 0.22} scale={[0.29, 0.042, 0.092]}>
                <octahedronGeometry />
                <meshStandardMaterial color="#fff8df" />
              </mesh>
              <mesh
                position-x={j * 0.47}
                scale={[0.14, 0.026, 0.057]}
                rotation-z={-0.27 * j}
              >
                <octahedronGeometry />
                <meshStandardMaterial color="#485769" />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}
