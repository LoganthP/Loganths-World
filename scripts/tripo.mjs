import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { basename, extname } from "node:path";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const assets = {
  studio:
    "Ivory Art Deco studio with mint horizontal trim and a rounded glass stair tower",
  nexmind:
    "Mustard Art Deco software laboratory with teal trim and a giant connected graph sculpture on the roof",
  tejas: "Navy and ivory vision laboratory with a rooftop camera",
  earvan: "Rose Art Deco audio studio topped with large headphones",
  chai: "A wooden beach tea stall with a striped canopy and a stool",
  palm: "A single tropical palm tree",
  forest:
    "Three distinct full trees in a row, clear empty gaps between their crowns and bases: rain tree, mango tree and slender oval tree",
  character:
    "Full body character from image[1] in the outfit from image[2], relaxed A-pose, visible hands and shoes, neutral expression",
};
const [name = "nexmind", ...args] = process.argv.slice(2);
if (!Object.hasOwn(assets, name))
  throw Error("Choose " + Object.keys(assets).join(", "));
const style =
  "Stylized low-poly 1980s Miami beach city, chunky faceted shapes, pastel matte clay, warm sunset hues. Three-quarter front left view, full isolated subject on white, no shadow, writing or logos.";
const photos = args.filter((a) => !a.startsWith("--"));
const character = name === "character",
  building = ["studio", "nexmind", "tejas", "earvan", "chai"].includes(name);
if (photos.length && (!character || photos.length !== 2))
  throw Error(
    "Character generation takes two photo paths: headshot and full body.",
  );
const refs = await Promise.all(
  photos.map(async (path) => ({
    path,
    hash: createHash("sha256")
      .update(await fs.readFile(path))
      .digest("hex"),
  })),
);
const steps = [
  {
    key: "image",
    route: character ? "generation/image-to-image" : "generation/text-to-image",
    body: {
      model: "banana",
      prompt: assets[name] + ". " + style,
      output_format: "png",
    },
    cost: 5,
  },
  {
    key: "model",
    route: "generation/image-to-model",
    from: "image",
    body: {
      model: "v3.1-20260211",
      texture: true,
      pbr: true,
      texture_quality: "detailed",
      geometry_quality: building ? "detailed" : "standard",
      face_limit: 30000,
      compress: "geometry",
    },
    cost: building ? 70 : 50,
  },
];
if (character) {
  steps.push({
    key: "rig",
    route: "animations/rig",
    from: "model",
    body: { model: "v1.0-20240301", rig_type: "biped", out_format: "glb" },
    cost: 25,
  });
  for (const motion of ["idle", "walk", "run", "greet_01", "sit"])
    steps.push({
      key: motion,
      route: "animations/retarget",
      from: "rig",
      body: { animation: "preset:biped:" + motion, animate_in_place: true },
      cost: 10,
    });
}
const version = createHash("sha256")
  .update(JSON.stringify([steps, refs.map((r) => r.hash)]))
  .digest("hex")
  .slice(0, 14);
const dir = ".tripo/" + name + "-" + version;
async function read(key) {
  try {
    return JSON.parse(await fs.readFile(dir + "/" + key + ".json", "utf8"));
  } catch (e) {
    if (e.code === "ENOENT") return {};
    throw e;
  }
}
async function save(key, data) {
  let path = dir + "/" + key + ".json";
  await fs.writeFile(path + ".tmp", JSON.stringify(data, null, 2));
  await fs.rename(path + ".tmp", path);
}
console.log("DRY RUN — " + name + "\n" + steps[0].body.prompt);
let total = 0;
for (const step of steps) {
  let entry = await read(step.key);
  let cost = entry.id ? 0 : step.cost;
  total += cost;
  console.log(
    step.key,
    "·",
    step.route,
    "·",
    cost,
    "estimated credits",
    entry.id ? "(existing task)" : "",
  );
}
console.log(
  "Estimated new spend: " +
    total +
    " credits ($" +
    (total / 100).toFixed(2) +
    "). Review current pricing at https://developers.tripo3d.ai/en/pricing",
);
if (!args.includes("--run")) process.exit(0);
if (!process.env.TRIPO_API_KEY || !process.stdin.isTTY)
  throw Error("Interactive terminal and TRIPO_API_KEY in .env.local required.");
if (character && refs.length !== 2)
  throw Error("Supply both reference photo paths.");
await fs.mkdir(dir, { recursive: true });
const lock = await fs.open(dir + "/job.lock", "wx");
const rl = createInterface({ input: process.stdin, output: process.stdout });
async function api(route, body) {
  let upload = body instanceof FormData;
  let r = await fetch("https://openapi.tripo3d.ai/v3/" + route, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + process.env.TRIPO_API_KEY,
      ...(body && !upload ? { "Content-Type": "application/json" } : {}),
    },
    body: upload ? body : body ? JSON.stringify(body) : undefined,
  });
  let result = await r.json();
  if (!r.ok || result.code !== 0)
    throw Error("Tripo returned " + r.status + " / " + result.code);
  return result.data;
}
try {
  for (const step of steps) {
    let entry = await read(step.key),
      file = dir + "/" + step.key + (step.key === "image" ? ".png" : ".glb");
    if (entry.id && existsSync(file)) {
      console.log("Saved:", file);
      continue;
    }
    if (!entry.id) {
      if (entry.submitting)
        throw Error(
          "Submission outcome unknown. Reconcile the task ID in the Tripo dashboard before retrying.",
        );
      if (step.from === "image")
        console.log(
          "Review the reference image at " +
            dir +
            "/image.png before continuing.",
        );
      if (
        (await rl.question(
          "Submit " +
            step.key +
            " for approximately " +
            step.cost +
            " credits? Type YES: ",
        )) !== "YES"
      )
        break;
      const body = { ...step.body };
      if (step.from) body.input = (await read(step.from)).id;
      if (character && step.key === "image") {
        body.inputs = [];
        for (const { path } of refs) {
          const form = new FormData();
          form.append(
            "file",
            new Blob([await fs.readFile(path)], {
              type:
                extname(path).toLowerCase() === ".png"
                  ? "image/png"
                  : "image/jpeg",
            }),
            basename(path),
          );
          body.inputs.push((await api("files", form)).file_token);
        }
      }
      await save(step.key, { submitting: true });
      const response = await api(step.route, body);
      if (!response.task_id) throw Error("Missing task ID. Check dashboard.");
      entry = { id: response.task_id };
      await save(step.key, entry);
    }
    let result;
    for (let i = 0; i < 360; i++) {
      result = await api("tasks/" + encodeURIComponent(entry.id));
      if (result.status === "success") break;
      if (["failed", "cancelled", "banned", "expired"].includes(result.status))
        throw Error("Task " + entry.id + " is " + result.status);
      await new Promise((r) => setTimeout(r, 5000));
    }
    if (result.status !== "success")
      throw Error("Still processing. Re-run to resume polling the saved task.");
    const url =
      result.output?.[
        step.key === "image" ? "generated_image_url" : "model_url"
      ];
    if (!url) throw Error("Download unavailable. Check task " + entry.id);
    let res = await fetch(url);
    if (!res.ok) throw Error("Download failed. Re-run to resume.");
    await fs.writeFile(file + ".part", new Uint8Array(await res.arrayBuffer()));
    await fs.rename(file + ".part", file);
    await save(step.key, { id: entry.id, cost: result.credits_consumed, file });
    console.log("Saved:", file);
  }
} finally {
  rl.close();
  await lock.close();
  await fs.unlink(dir + "/job.lock");
}
