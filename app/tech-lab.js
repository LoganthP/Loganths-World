"use client";
import { useRef, useState, useEffect, useMemo } from "react";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import * as T from "three";
import { List, Orbit, RotateCcw, X, ArrowUpRight } from "lucide-react";
import { categories, technologies, usage } from "../lib/tech";
import { arrange, simulate, sweep } from "../lib/orbs";
import { icon, profile } from "../lib/profile";
import { Boundary } from "./boundary";
const textures = new Map();
function sphereMap(item) {
  if (textures.has(item.id)) return textures.get(item.id);
  const c = document.createElement("canvas");
  c.width = c.height = 384;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fffdf5";
  ctx.fillRect(0, 0, 384, 384);
  const tex = new T.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = T.SRGBColorSpace;
  ctx.fillStyle = "#263f53";
  ctx.font = "bold 31px Arial";
  ctx.textAlign = "center";
  ctx.fillText(item.id.toUpperCase(), 192, 201);
  const img = new Image();
  img.onload = () => {
    ctx.fillStyle = "#fffdf5";
    ctx.fillRect(0, 0, 384, 384);
    ctx.drawImage(img, 91, 91, 202, 202);
    tex.needsUpdate = true;
  };
  img.src = icon(item.id);
  textures.set(item.id, tex);
  return tex;
}
function Pool({ items, select, focus, reset, hover, setList }) {
  const { size, gl, camera } = useThree(),
    objects = useRef(new Map()),
    pointer = useRef({ x: 0, y: 0 }),
    prior = useRef([]);
  const balls = useMemo(
    () => arrange(items, size.width, size.height),
    [items, size.width, size.height, reset],
  );
  const shape = useMemo(() => {
    const geo = new T.SphereGeometry(1, 40, 28);
    const { position, uv } = geo.attributes;
    for (let i = 0; i < position.count; i++)
      uv.setXY(i, position.getX(i) * 0.5 + 0.5, position.getY(i) * 0.5 + 0.5);
    return geo;
  }, []);
  useEffect(() => () => shape.dispose(), [shape]);
  useEffect(() => {
    const el = gl.domElement,
      p = pointer.current;
    Object.assign(p, { active: false, speed: 0, held: null, hover: null });
    const old = prior.current;
    prior.current = balls;
    if (old.length !== balls.length)
      for (const b of balls) {
        const from = old.find((a) => a.item === b.item);
        if (from) {
          b.x = from.x;
          b.y = from.y;
        }
      }
    const ray = new T.Raycaster(),
      cursor = new T.Vector2();
    const plane = new T.Plane(new T.Vector3(0, 0, 1), 0),
      point = new T.Vector3();
    const move = (e) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      cursor.set(
        (2 * (e.clientX - rect.left)) / rect.width - 1,
        1 - (2 * (e.clientY - rect.top)) / rect.height,
      );
      ray.setFromCamera(cursor, camera);
      if (!ray.ray.intersectPlane(plane, point)) return;
      const { x, y } = point;
      const dt = Math.max(8, e.timeStamp - (p.last || 0));
      p.speed = p.active
        ? Math.min(1500, (1000 * Math.hypot(x - p.x, y - p.y)) / dt)
        : 0;
      if (p.active && !p.held) sweep(balls, p, x, y, focus?.id);
      if (p.held) {
        p.held.vx = T.MathUtils.clamp(((x - p.x) * 1000) / dt, -1250, 1250);
        p.held.vy = T.MathUtils.clamp(((y - p.y) * 1000) / dt, -1250, 1250);
        p.distance += Math.hypot(x - p.x, y - p.y);
      }
      Object.assign(p, { x, y, last: e.timeStamp, active: true });
      p.hover = balls.find((b) => Math.hypot(b.x - x, b.y - y) < b.r * b.scale);
      el.style.cursor = p.held ? "grabbing" : p.hover ? "grab" : "crosshair";
      hover(p.hover?.item);
    };
    function down(e) {
      move(e);
      el.setPointerCapture(e.pointerId);
      p.held = p.hover;
      p.distance = 0;
    }
    function end(e) {
      if (p.held && p.distance < 7 && e.type === "pointerup")
        select(p.held.item);
      p.held = null;
      p.active = false;
      p.speed = 0;
      p.hover = null;
      hover(null);
    }
    const events = {
      webglcontextlost: () => setList(true),
      pointerdown: down,
      pointermove: move,
      pointerup: end,
      pointercancel: end,
      pointerleave: end,
    };
    for (const [k, f] of Object.entries(events)) el.addEventListener(k, f);
    return () => {
      for (const [k, f] of Object.entries(events)) el.removeEventListener(k, f);
      p.held = p.hover = null;
      p.active = false;
      p.speed = 0;
    };
  }, [balls, gl, camera, select, hover, focus]);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    pointer.current.speed *= Math.exp(-dt * 14);
    simulate(balls, size.width, size.height, pointer.current, dt, t, focus?.id);
    camera.zoom = T.MathUtils.damp(camera.zoom, focus ? 1.025 : 1, 5, dt);
    camera.updateProjectionMatrix();
    balls.forEach((b, i) => {
      const obj = objects.current.get(b.item.id);
      if (!obj) return;
      obj.position.set(
        b.x,
        b.y,
        focus === b.item ? 110 : Math.sin(t * 0.8 + i) * 8,
      );
      obj.scale.setScalar(b.r * b.scale);
      obj.children[0].rotation.set(
        0.11 * Math.sin(t + i),
        0.23 * Math.sin(t * 0.74 + i * 3),
        0.093 * Math.cos(i + t * 0.88),
      );
    });
  });
  return (
    <>
      <hemisphereLight args={["#fffffc", "#afcbd6", 1.6]} />
      <directionalLight
        position={[-3, 6, 7]}
        intensity={1.82}
        color="#fff3dd"
      />
      <directionalLight position={[3, 1, -2]} intensity={2} color="#99f3ed" />
      {balls.map(({ item }) => (
        <group
          key={item.id}
          ref={(o) => {
            if (o) objects.current.set(item.id, o);
            else objects.current.delete(item.id);
          }}
        >
          <mesh geometry={shape}>
            <meshPhysicalMaterial
              map={sphereMap(item)}
              roughness={0.32}
              clearcoat={0.55}
              clearcoatRoughness={0.28}
              specularIntensity={0.24}
            />
          </mesh>
          <mesh position={[0.06, -0.2, -0.92]}>
            <planeGeometry args={[2.58, 2.58]} />
            <shaderMaterial
              transparent
              depthWrite={false}
              vertexShader={
                "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }"
              }
              fragmentShader={
                "varying vec2 v;void main(){gl_FragColor=vec4(.12,.29,.4,(1.-smoothstep(.17,.5,distance(v,vec2(.5))))*.24);}"
              }
            />
          </mesh>
        </group>
      ))}
    </>
  );
}
export default function Lab({ simple, detail, state }) {
  const [category, setCategory] = useState("All"),
    [list, setList] = useState(simple),
    [selected, select] = useState(null),
    [reset, setReset] = useState(0),
    [hovered, hover] = useState(null);
  const items = useMemo(
    () =>
      technologies.filter((t) => category === "All" || category === t.category),
    [category],
  );
  useEffect(() => {
    state.current.change(selected ? "VIEWING_DETAILS" : "EXPLORING_TECH_STACK");
    detail.current = selected ? () => select(null) : null;
    return () => {
      detail.current = null;
    };
  }, [selected, detail]);
  useEffect(
    () => () => {
      textures.forEach((tex) => tex.dispose());
      textures.clear();
    },
    [],
  );
  const fallback = (
    <button onClick={() => setList(true)}>Open technology list</button>
  );
  return (
    <div className="lab">
      <div className="toolbar">
        {["All", ...categories].map((v) => (
          <button
            key={v}
            aria-pressed={category === v}
            onClick={() => {
              setCategory(v);
              select(null);
              hover(null);
            }}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="labTools">
        <span>{items.length} technologies</span>
        {!simple && (
          <button onClick={() => setList(!list)}>
            {list ? <Orbit size={16} /> : <List size={16} />}
            {list ? "3D view" : "List view"}
          </button>
        )}
        {!list && (
          <button
            onClick={() => {
              select(null);
              setReset((r) => r + 1);
            }}
          >
            <RotateCcw size={15} /> Reset
          </button>
        )}
      </div>
      <div className={"arena " + (selected ? "withInfo" : "")}>
        {list ? (
          <div className="techList">
            {items.map((t) => (
              <button key={t.id} onClick={() => select(t)}>
                <img alt="" src={icon(t.id)} />
                {t.name}
              </button>
            ))}
          </div>
        ) : (
          <div className="pool">
            <Boundary fallback={fallback}>
              <Canvas
                orthographic
                dpr={[1, 1.5]}
                camera={{ position: [0, 0, 600], far: 1400, zoom: 1 }}
                fallback={fallback}
              >
                <Pool
                  {...{ items, select, focus: selected, reset, hover, setList }}
                />
              </Canvas>
            </Boundary>
            <div className="poolHint">
              {hovered?.name ||
                "Drag and release a sphere · Select one to learn more"}
            </div>
          </div>
        )}
        {selected && (
          <section className="info">
            <button
              className="iconbutton"
              aria-label="Close technology"
              onClick={() => select(null)}
            >
              <X size={17} />
            </button>
            <img width="58" height="58" src={icon(selected.id)} alt="" />
            <small>{selected.category}</small>
            <h3>{selected.name}</h3>
            <p>{selected.description}</p>
            {usage[selected.id] && <p>{usage[selected.id]}</p>}
            {selected.projects.map((name) => (
              <a
                key={name}
                href={profile.github + "/" + name}
                target="_blank"
                rel="noopener noreferrer"
              >
                {name}
                <ArrowUpRight size={14} />
              </a>
            ))}
            <button className="return" onClick={() => select(null)}>
              Back to exhibition
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
