"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useRef, useState, useMemo, useEffect, useLayoutEffect } from "react";
import * as T from "three";
import { useModels, fitted } from "./models";
import { Boards, Birds } from "./details";
import { makeWorld, forest } from "../lib/scenery";
import { updatePlayer } from "./player";
import { person } from "../lib/avatar";
import { contact } from "../lib/mesh";
import { bullet } from "../lib/bullet";
import { ContextWatch, dispose } from "./reliability";
import { terrain } from "../lib/planet";
import {
  R,
  lamps,
  lake,
  doorOf,
  stops,
  signHit,
  local,
  place,
  surface,
  tilt,
  nearBuilding,
} from "../lib/land";
const vec = (...args) => new T.Vector3(...args);
// A single additive mesh follows the planet under all of the lamps.
function pools() {
  const coords = [],
    colors = [],
    indices = [];
  function pool(x, z, r, height = 0.061) {
    for (let j = 0; j <= 6; j++)
      for (let i = 0; i <= 24; i++) {
        const a = (i * Math.PI) / 12,
          d = (r * j) / 6,
          k = coords.length / 3;
        coords.push(
          ...surface(
            x + d * Math.cos(a),
            z + d * Math.sin(a),
            height,
          ).toArray(),
        );
        const falloff = (1 - j / 6) ** 2;
        colors.push(falloff, 0.56 * falloff, 0.16 * falloff);
        if (j < 6 && i < 24)
          indices.push(k, k + 25, k + 1, k + 1, k + 25, k + 26);
      }
  }
  for (const [x, z] of lamps) pool(x, z, 2.75);
  pool(0, stops[6].z, 2.6);
  stops.forEach((s, i) => {
    const p = doorOf(i);
    pool(p.x, p.z, 1.9, 0.087);
  });
  for (let k = 0; k < 3; k++) pool(lake.x + 1.5 * k, lake.z, 1, 0.084);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  return new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.61,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
  );
}
function Scene({ state, dark }) {
  const { camera, gl, setDpr } = useThree(),
    models = useModels();
  const motion = useMemo(
    () => window.matchMedia("(prefers-reduced-motion: reduce)"),
    [],
  );
  const earth = useMemo(terrain, []),
    buildings = useMemo(() => makeWorld(models, fitted), [models]),
    trees = useMemo(() => forest(models, fitted), [models]);
  const glow = useMemo(pools, []);
  useLayoutEffect(() => {
    glow.material.opacity = dark ? 0.68 : 0;
  }, [glow, dark]);
  useEffect(() => () => dispose(glow), [glow]);
  useLayoutEffect(() => {
    earth.children.at(-1).material.color.set(dark ? "#7b91b2" : "#ffffff");
    const restore = new Map();
    buildings.traverse((obj) => {
      const m = obj.material;
      if (!dark || !m?.emissive || restore.has(m)) return;
      const hex = m.color.getHexString();
      if (
        ![
          "468788",
          "386b71",
          "2b4b72",
          "874e61",
          "8dd1c6",
          "8fdbdf",
          "87badd",
          "fff4ce",
          "bce9ed",
        ].includes(hex)
      )
        return;
      restore.set(m, m.emissive.clone());
      m.emissive.set(
        hex === "fff4ce" || hex === "8dd1c6"
          ? "#ffdfa1"
          : ["bce9ed", "8fdbdf"].includes(hex)
            ? "#569eb5"
            : "#c9884e",
      );
    });
    return () => restore.forEach((color, m) => m.emissive.copy(color));
  }, [dark, buildings, earth]);
  const hero = useMemo(() => {
      const h = person();
      h.userData.shadow = contact(h, 0.89, 0.54, R);
      return h;
    }, []),
    bike = useMemo(() => {
      const b = bullet();
      contact(b, 0.82, 2.52, R);
      return b;
    }, []),
    dust = useRef(),
    highlight = useRef(),
    flock = useRef(),
    sun = useRef();
  const sim = useRef({
    x: 0,
    z: -0.2,
    yaw: 0,
    angle: 1.92,
    rest: 6,
    age: 0,
    action: null,
    ride: 0,
    steer: 0,
    lean: 0,
    velocity: 0,
    orbit: 0,
    pitch: 0,
    elev: 0.39,
    zoom: 1,
    bearing: 0.15,
    speed: 0,
    bx: 1.2,
    bz: -1.92,
    look: vec(),
    up: vec(0, 1, 0),
    samples: 0,
    total: 0,
    coast: 0,
  }).current;
  useEffect(() => {
    const el = gl.domElement;
    function wheel(e) {
      if (state.current.walk) {
        e.preventDefault();
        sim.zoom = T.MathUtils.clamp(
          sim.zoom * Math.exp(e.deltaY * 0.001),
          0.53,
          1.6,
        );
      }
    }
    el.addEventListener("wheel", wheel, { passive: false });
    let prev = null,
      prevY = null,
      gap = 0;
    const fingers = new Map();
    function down(e) {
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      prev = e.clientX;
      prevY = e.clientY;
      el.setPointerCapture(e.pointerId);
    }
    function move(e) {
      if (prev === null || !fingers.has(e.pointerId)) return;
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (fingers.size === 2 && state.current.walk) {
        const [a, b] = fingers.values(),
          length = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (gap && length)
          sim.zoom = T.MathUtils.clamp((sim.zoom * gap) / length, 0.53, 1.6);
        gap = length;
        return;
      }
      const dx = e.clientX - prev,
        dy = e.clientY - prevY;
      prev = e.clientX;
      prevY = e.clientY;
      // Drag sideways to spin, up and down to tilt: the globe turns on every axis.
      if (state.current.walk) {
        sim.orbit -= dx * 0.006;
        sim.pitch = T.MathUtils.clamp(sim.pitch + dy * 0.005, -0.28, 1.1);
        sim.manual = true;
      } else {
        sim.angle -= dx * 0.006;
        sim.elev = T.MathUtils.clamp(sim.elev + dy * 0.006, -1.35, 1.35);
        sim.rest = 3;
      }
    }
    function end(e) {
      gap = 0;
      fingers.delete(e.pointerId);
      prev = prevY = null;
    }
    // Arrow keys turn and tilt the overview globe for keyboard users.
    function key(e) {
      if (state.current.walk || state.current.modal !== null) return;
      if (e.target.closest?.("input,textarea,select,dialog")) return;
      const turn = { ArrowLeft: 0.18, ArrowRight: -0.18 }[e.code],
        tip = { ArrowUp: -0.12, ArrowDown: 0.12 }[e.code];
      if (turn === undefined && tip === undefined) return;
      e.preventDefault();
      if (turn) sim.angle += turn;
      if (tip) sim.elev = T.MathUtils.clamp(sim.elev + tip, -1.35, 1.35);
      sim.rest = 3;
    }
    window.addEventListener("keydown", key);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    return () => {
      el.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", key);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", end);
      el.removeEventListener("pointercancel", end);
    };
  }, [gl]);
  useEffect(
    () => () => {
      dispose(hero);
      dispose(bike);
      dispose(earth);
    },
    [hero, bike, earth],
  );
  useEffect(
    () => () => {
      dispose(trees);
      dispose(buildings);
    },
    [trees, buildings],
  );
  useFrame(({ clock, size }, delta) => {
    const t = clock.elapsedTime,
      dt = Math.min(delta, 0.08),
      s = state.current,
      seated = updatePlayer(
        sim,
        s,
        trees,
        bike,
        hero,
        dust.current,
        t,
        dt,
        motion.matches,
      );

    sim.samples++;
    sim.total += delta;
    if (sim.samples >= 60) {
      if (sim.total > 2.05 && gl.getPixelRatio() > 0.9)
        setDpr(Math.max(0.9, gl.getPixelRatio() - 0.19));
      sim.samples = sim.total = 0;
    }
    const aspect = size.width / size.height;
    camera.fov = T.MathUtils.lerp(
      camera.fov,
      s.walk ? 44 : 62,
      sim.ready && !motion.matches ? 1 - Math.exp(-dt * 5) : 1,
    );
    let eye, target, up, offset;
    if (!s.walk) {
      sim.rest = Math.max(0, (sim.rest || 0) - dt);
      if (!sim.rest && !motion.matches) sim.angle += dt * 0.03;
      const portrait = size.width <= 760 && size.height > 570;
      const half = Math.min(
          portrait ? 0.222 : size.height < 735 ? 0.244 : 0.271,
          aspect * 0.385,
        ),
        distance =
          R *
          Math.sqrt(
            1 + 1 / (2 * half * Math.tan((Math.PI * camera.fov) / 360)) ** 2,
          );
      // The belt of villages circles the planet; spinning follows it round, and
      // tilting looks across it towards either pole.
      if (sim.wasWalking) sim.angle = sim.z / R;
      sim.wasWalking = false;
      const spin = sim.angle,
        e = sim.elev;
      eye = vec(
        Math.sin(e),
        Math.cos(e) * Math.cos(spin),
        Math.cos(e) * Math.sin(spin),
      ).multiplyScalar(distance);
      target = vec();
      const toward = eye.clone().normalize();
      up = vec(-1, 0, 0)
        .applyAxisAngle(toward, 0.4)
        .addScaledVector(toward, toward.x)
        .normalize();
      offset = portrait ? 0.114 : 0.175;
    } else {
      sim.wasWalking = true;
      const q = tilt(sim.x, sim.z);
      up = vec(0, 1, 0).applyQuaternion(q);
      const close = sim.walking && !seated;
      if (!sim.manual) {
        const reversing = sim.ride > 0.9 && sim.velocity < -0.08;
        // Frame the Observatory from the path beside the cafe awning.
        const arrivalAngle = stops[s.destination]?.heading ?? 0;
        const desired = close
          ? sim.yaw + (reversing ? 0 : Math.PI)
          : arrivalAngle;
        sim.orbit +=
          Math.atan2(
            Math.sin(desired - sim.orbit),
            Math.cos(desired - sim.orbit),
          ) *
          (1 - Math.exp(-dt * 4));
      }
      let dist =
        sim.zoom * (close ? 5.15 + sim.ride : aspect < 0.8 ? 8.1 : 6.45);
      if (close || sim.manual) {
        const dx = Math.sin(sim.orbit),
          dz = Math.cos(sim.orbit);
        for (let step = 0.65; step < dist; step += 0.18) {
          const a = sim.x + dx * step,
            b = sim.z + dz * step;
          if (
            nearBuilding(a, b) ||
            trees.userData.trunks.some(
              (tree) =>
                (a - tree.x) ** 2 + (b - tree.z) ** 2 < tree.scale ** 2 * 1.2,
            ) ||
            signHit(a, b, 1.6, 0.25)
          ) {
            dist = Math.max(0.88, step - 0.4);
            break;
          }
        }
      }
      const arrival = !close && !sim.manual && s.destination > 0;
      if (!sim.manual) sim.pitch = T.MathUtils.damp(sim.pitch, 0, 3, dt);
      const lift = sim.pitch * dist,
        reach = Math.cos(Math.min(1, Math.abs(sim.pitch)) * 0.6);
      const local = vec(
        Math.sin(sim.orbit) * dist * reach,
        Math.max(0.45, (close ? 2.65 : arrival ? 2.96 : 1.33) + lift),
        Math.cos(sim.orbit) * dist * reach,
      );
      target = surface(sim.x, sim.z, close ? 1.07 : arrival ? 1.84 : 1.47);
      if (arrival && s.destination === 6 && aspect < 0.8)
        target.add(vec(-0.78, 0, 0).applyQuaternion(q));
      if (
        !close &&
        !sim.manual &&
        Math.hypot(sim.x - sim.bx, sim.z - sim.bz) < 2.9
      ) {
        const shift = vec(sim.bx - sim.x, 0, sim.bz - sim.z).multiplyScalar(
          aspect < 0.8 ? 0.54 : 0.31,
        );
        if (aspect < 0.8)
          local.multiplyScalar(Math.max(1, 5.12 / (aspect * dist)));
        local.add(shift);
        target.add(shift.applyQuaternion(q));
      }
      eye = surface(sim.x, sim.z).add(local.applyQuaternion(q));
      offset = 0;
    }
    const ease =
      sim.ready && !motion.matches
        ? 1 - Math.exp(-dt * (s.walk ? (sim.age < 1.5 ? 3.6 : 8) : 4))
        : 1;
    camera.position.lerp(eye, ease);
    // Jumping between opposite sides of the island should arc above the terrain.
    if (camera.position.length() < R + 1.1) camera.position.setLength(R + 1.1);
    sim.look.lerp(target, ease);
    if (!sim.ready) camera.up.copy(up);
    else camera.up.lerp(up, ease).normalize();
    camera.lookAt(sim.look);
    sim.shift = T.MathUtils.lerp(sim.shift ?? offset, offset, ease);
    camera.setViewOffset(
      size.width,
      size.height,
      0,
      -size.height * sim.shift,
      size.width,
      size.height,
    );
    if (s.walk) {
      camera.updateMatrixWorld();
      const head = hero.localToWorld(vec(0, 1.99, 0)).project(camera);
      s.head = {
        x: ((1 + head.x) * size.width) / 2,
        y: ((1 - head.y) * size.height) / 2,
      };
    }
    if (!sim.ready) {
      s.loaded();
      sim.ready = true;
    }
    const windTime = motion.matches ? 0 : t;
    earth.children.at(-1).visible = s.walk;
    hero.visible = bike.visible = s.walk || camera.position.length() < 38;
    hero.userData.shadow.visible = sim.ride < 0.03 && !seated;
    if (highlight.current) {
      const i = sim.door?.id ?? sim.closest;
      highlight.current.visible = s.walk && i >= 0 && sim.ride < 0.1;
      if (highlight.current.visible) {
        const b = stops[i],
          door = local(b, 0, b.door - 0.1);
        place(highlight.current, door.x, door.z, 0.028);
        highlight.current.rotateX(-Math.PI / 2);
        highlight.current.material.opacity =
          0.55 + 0.18 * Math.sin(windTime * 3);
      }
    }
    // Keep the sun over whichever side of the planet is in view.
    if (sun.current) {
      const view = camera.position.clone().normalize(),
        side = vec().crossVectors(view, camera.up).normalize();
      sun.current.position
        .copy(view)
        .multiplyScalar(0.72)
        .addScaledVector(camera.up, 0.55)
        .addScaledVector(side, -0.42)
        .normalize()
        .multiplyScalar(48);
    }
    flock.current.rotation.x = s.walk ? sim.z / R : sim.angle;
    trees.userData.breeze.value = windTime;
    earth.userData.time.value = windTime;
    flock.current.children.forEach((b, i) => {
      const a = t * 0.125 + i * 0.39;
      b.position.set(
        Math.sin(a) * 16,
        19 + Math.cos(a * 2) * 2 + i * 0.34,
        Math.cos(a) * 11,
      );
      b.rotation.y = -a;
      b.children.forEach(
        (w, j) =>
          (w.rotation.z = (j ? 1 : -1) * (0.21 + 0.47 * Math.sin(t * 4 + i))),
      );
    });
  });
  return (
    <>
      <primitive object={glow} />
      <hemisphereLight
        color={dark ? "#c5d6ff" : "#fffaf2"}
        groundColor={dark ? "#b0c7ed" : "#daeadf"}
        intensity={dark ? 1.12 : 1.82}
      />
      <directionalLight
        ref={sun}
        position={[-16, 36, 25]}
        intensity={dark ? 1.17 : 2.1}
        color={dark ? "#accbff" : "#fff2db"}
        castShadow
        shadow-mapSize={window.innerWidth < 820 ? [1024, 1024] : [1536, 1536]}
        shadow-camera-near={0.1}
        shadow-camera-far={96}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
        shadow-normalBias={0.025}
        shadow-bias={-0.00014}
      />
      <primitive object={earth} />
      <primitive object={buildings} />
      <primitive object={trees} />
      <Boards state={state} />
      <mesh ref={highlight}>
        <torusGeometry args={[0.59, 0.033, 6, 40]} />
        <meshBasicMaterial transparent color="#fff1a0" />
      </mesh>
      <primitive object={hero} />
      <primitive object={bike} />
      <group ref={dust}>
        {Array.from({ length: window.innerWidth < 760 ? 5 : 11 }, (_, i) => (
          <mesh key={i}>
            <icosahedronGeometry />
            <meshBasicMaterial transparent opacity={0.41} color="#ffe7b9" />
          </mesh>
        ))}
      </group>
      <Birds flock={flock} />
    </>
  );
}
export default function World({ state, paused, dark }) {
  const [capable, setCapable] = useState(false);
  useEffect(() => {
    const probe = document.createElement("canvas");
    const context = probe.getContext("webgl2");
    if (!context) {
      state.current.lost();
      return;
    }
    context.getExtension("WEBGL_lose_context")?.loseContext();
    setCapable(true);
  }, [state]);
  if (!capable) return null;
  return (
    <div className="world">
      <Canvas
        frameloop={paused ? "never" : "always"}
        shadows="percentage"
        camera={{ fov: 62, near: 0.055, far: 320, position: [0, 40, 50] }}
        dpr={[1, window.innerWidth < 760 ? 1.2 : 1.45]}
        gl={{ alpha: true, antialias: window.innerWidth > 760 }}
        fallback={
          <p className="fallback">
            Open the guide to browse the portfolio without WebGL.
          </p>
        }
      >
        <ContextWatch state={state} />
        <Scene state={state} dark={dark} />
      </Canvas>
    </div>
  );
}
