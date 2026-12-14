import { coastalRoute } from "./route";
import * as T from "three";
import {
  R,
  path,
  plazas,
  onPlaza,
  beltX,
  beltHalf,
  surface,
  roadDist,
  nearBuilding,
  wet,
  onJetty,
} from "./land";
// Ground texture laid out in belt coordinates: across (x) by round (z).
const SPAN = 17,
  C = 2 * Math.PI * R;
function groundMap() {
  const c = document.createElement("canvas"),
    k = window.innerWidth < 800 ? 18 : 25;
  c.width = Math.round(SPAN * 2 * k);
  c.height = Math.round(C * k);
  const ctx = c.getContext("2d");
  ctx.scale(k, k);
  ctx.translate(SPAN, C / 2);
  ctx.fillStyle = "#9ac865";
  ctx.fillRect(-SPAN, -C / 2, SPAN * 2, C);
  let seed = 743;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  for (let i = 0; i < 3300; i++) {
    const x = random() * SPAN * 2 - SPAN,
      z = random() * C - C / 2,
      r = 0.4 + random() * 2.6,
      gradient = ctx.createRadialGradient(x, z, 0, x, z, r);
    gradient.addColorStop(0, i % 2 ? "#447f3333" : "#d3e56b55");
    gradient.addColorStop(1, "#a7d75800");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const [color, width] of [
    ["#acb55e", 1.94],
    ["#c7b675", 1.76],
    ["#ddbc85", 1.56],
    ["#e3c28d", 1.22],
  ]) {
    ctx.beginPath();
    path.forEach((p, i) => (i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z)));
    ctx.lineTo(path[0].x, C / 2 + 0.5);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  // Brick village squares.
  for (const p of plazas) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.z, p.r + 0.16, 0, 2 * Math.PI);
    ctx.fillStyle = "#f9e7c8";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x, p.z, p.r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = "#8a7262";
    ctx.fillRect(p.x - p.r, p.z - p.r, p.r * 2, p.r * 2);
    for (let row = -11; row < 12; row++)
      for (let col = -6; col < 7; col++) {
        const x = p.x + col * 0.49 + (row % 2) * 0.245,
          y = p.z + row * 0.265;
        ctx.fillStyle = [
          "#b7987d",
          "#cfb49a",
          "#ad8d71",
          "#bd9b82",
          "#d5b192",
          "#ba8f71",
          "#a69082",
        ][Math.floor(random() * 7)];
        ctx.beginPath();
        ctx.roundRect(x, y, 0.466, 0.246, 0.027);
        ctx.fill();
      }
    ctx.restore();
  }
  // Tile a small translucent grain layer. Avoid a synchronous full-map
  // readback and millions of individual channel writes at startup.
  const tile = document.createElement("canvas");
  tile.width = tile.height = 128;
  const ink = tile.getContext("2d"),
    pixels = ink.createImageData(128, 128);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const n = random() - 0.5;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = n > 0 ? 255 : 0;
    pixels.data[i + 3] = Math.abs(n) * 34;
  }
  ink.putImageData(pixels, 0, 0);
  ctx.resetTransform();
  ctx.fillStyle = ctx.createPattern(tile, "repeat");
  ctx.fillRect(0, 0, c.width, c.height);
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
export function terrain() {
  const g = new T.Group(),
    n = 720;
  // A strip running all the way round the planet between two across-positions.
  function band(from, to, depthA, depthB, color, rings = 1, map = null) {
    const pos = [],
      uv = [],
      idx = [];
    for (let j = 0; j <= rings; j++)
      for (let i = 0; i <= n; i++) {
        const z = -C / 2 + (i / n) * C,
          x = T.MathUtils.lerp(from(z), to(z), j / rings);
        pos.push(
          ...surface(
            x,
            z,
            T.MathUtils.lerp(depthA, depthB, j / rings),
          ).toArray(),
        );
        uv.push((x + SPAN) / (SPAN * 2), 1 - (z + C / 2) / C);
        if (i < n && j < rings) {
          const k = j * (n + 1) + i;
          idx.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
        }
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        color,
        map,
        roughness: 1,
        side: T.DoubleSide,
      }),
    );
    mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  }
  const left = (z) => beltX(z) - beltHalf(z),
    right = (z) => beltX(z) + beltHalf(z);
  // Both shores, each described by offsets outward from the belt edge.
  function shoreBand(a, b, depthA, depthB, color, rings = 1) {
    const meshes = [];
    for (const side of [-1, 1]) {
      const edge = side > 0 ? right : left;
      meshes.push(
        band(
          (z) => edge(z) + side * a,
          (z) => edge(z) + side * b,
          depthA,
          depthB,
          color,
          rings,
        ),
      );
    }
    return meshes;
  }
  band(
    (z) => left(z) + 2,
    (z) => right(z) - 2,
    0,
    0,
    "white",
    28,
    groundMap(),
  );
  shoreBand(-2, -1.68, 0, -0.036, "#b3ce6d");
  shoreBand(-1.68, -1.5, -0.036, -0.09, "#d7ce83");
  shoreBand(-1.5, 0.35, -0.09, -0.33, "#f5d59a", 6);
  shoreBand(0.35, 0.85, -0.33, -0.44, "#ffe4b4");
  shoreBand(0.85, 1.14, -0.44, -0.48, "#fff9dc");
  shoreBand(1.14, 1.7, -0.48, -0.53, "#95e6d7");
  shoreBand(1.7, 2.6, -0.53, -0.58, "#53c9c2");
  shoreBand(2.6, 4, -0.58, -0.65, "#29b7bd", 4);
  const ocean = new T.Mesh(
    new T.SphereGeometry(R - 0.65, 128, 96),
    new T.MeshStandardMaterial({ color: "#1998af", roughness: 0.53 }),
  );
  g.add(ocean, coastalRoute());
  const time = { value: 0 };
  g.userData.time = time;
  for (const surf of shoreBand(0.69, 1.56, -0.387, -0.48, "#fffbe5", 4))
    surf.material.onBeforeCompile = (shader) => {
      shader.uniforms.seaTime = time;
      shader.vertexShader =
        "uniform float seaTime;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
       float along = atan(position.z, position.y);
       float tide = 0.13 * sin(seaTime * 1.55 + 14.0 * along)
                  + 0.08 * sin(40.0 * along - seaTime);
       transformed -= normalize(position) * tide * .12;`,
        );
    };
  ocean.material.onBeforeCompile = (shader) => {
    shader.uniforms.seaTime = time;
    shader.fragmentShader =
      "uniform float seaTime;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
       vec2 sea = vViewPosition.xy;
       float ripple = sin(sea.y*15.0+seaTime*1.5+sin(sea.x*2.2+seaTime*.7))
                    + sin(sea.y*21.0-seaTime+sea.x*.45);
       diffuseColor.rgb += vec3(.14,.26,.24)*smoothstep(1.82,2.0,ripple);`,
      );
  };
  const grass = [],
    colors = [];
  let grassSeed = 768;
  const next = () =>
    (grassSeed = (grassSeed * 16807) % 2147483647) / 2147483647;
  const count = window.innerWidth < 800 ? 12000 : 32000;
  const palette = ["#82b94a", "#a9cf52", "#749f37", "#c4df69"].map(
    (hex) => new T.Color(hex),
  );
  for (let i = 0; i < count; i++) {
    const z = next() * C - C / 2,
      offset = (next() * 2 - 1) * beltHalf(z) * 0.9,
      x = beltX(z) + offset;
    if (
      onPlaza(x, z, 0.1) ||
      nearBuilding(x, z) ||
      wet(x, z) ||
      onJetty(x, z) ||
      (Math.abs(offset) < 1.5 && roadDist(x, z) < 0.99)
    )
      continue;
    const a = next() * 6.28,
      width = 0.012 + next() * 0.017,
      dx = width * Math.cos(a),
      dz = width * Math.sin(a),
      height = 0.06 + next() * 0.17;
    const c = palette[i % 4];
    grass.push(
      ...surface(x - dx, z - dz, -0.012).toArray(),
      ...surface(x + dx, z + dz, -0.012).toArray(),
      ...surface(x + 0.04, z + 0.012, height).toArray(),
    );
    for (let f of [0.73, 0.73, 1.14]) colors.push(c.r * f, c.g * f, c.b * f);
  }
  const blades = new T.BufferGeometry();
  blades.setAttribute("position", new T.Float32BufferAttribute(grass, 3));
  blades.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const grassMaterial = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  grassMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.grassTime = time;
    shader.vertexShader =
      "uniform float grassTime;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
       float tip = max(0.,length(position)-19.);
       transformed.x += tip*.18*sin(position.x*2.+position.z*.8+grassTime*2.);`,
      );
  };
  g.add(new T.Mesh(blades, grassMaterial));
  return g;
}
