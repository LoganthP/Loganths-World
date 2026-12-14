"""Run with Blender: blender -b -P scripts/prepare-model.py -- nexmind path/to/model.glb"""
import bpy
import sys
import json
from mathutils import Vector
from pathlib import Path

name, source = sys.argv[sys.argv.index("--") + 1:]
allowed = {"studio", "nexmind", "tejas", "earvan", "chai", "palm", "forest"}
if name not in allowed:
    raise ValueError("Choose a static island asset: " + ", ".join(sorted(allowed)))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(Path(source).resolve()))
objects = [o for o in bpy.context.scene.objects if o.type == "MESH"]
if not objects:
    raise ValueError("Asset contains no meshes")
folder = Path("public/models")
folder.mkdir(parents=True, exist_ok=True)
groups = {name: objects}
if name == "forest":
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.separate(type="LOOSE")
    bpy.ops.object.mode_set(mode="OBJECT")
    objects = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    def extent(o):
        xs = [(o.matrix_world @ Vector(p)).x for p in o.bound_box]
        return min(xs), max(xs)
    ordered = sorted(objects, key=lambda o: extent(o)[0])
    gaps, right = [], extent(ordered[0])[1]
    for i, obj in enumerate(ordered[1:], 1):
        left, end = extent(obj)
        gaps.append((left - right, i))
        right = max(right, end)
    cuts = sorted(i for d, i in sorted(gaps, reverse=True)[:2] if d > 0)
    if len(cuts) != 2:
        raise ValueError("Three separated tree silhouettes along the X axis are required")
    a, b = cuts
    groups = dict(zip(("rain-tree", "mango-tree", "oval-tree"), (ordered[:a], ordered[a:b], ordered[b:])))
for key, meshes in groups.items():
    bpy.ops.object.select_all(action="DESELECT")
    count = sum(sum(len(p.vertices)-2 for p in obj.data.polygons) for obj in meshes)
    limit = 1800 if name in ("palm", "forest") else 18000
    for obj in meshes:
        obj.select_set(True)
        if count > limit:
            mod = obj.modifiers.new("Web triangle budget", "DECIMATE")
            mod.ratio = limit / count
    bpy.ops.export_scene.gltf(filepath=str((folder / (key + ".glb")).resolve()), use_selection=True, export_apply=True, export_image_format="WEBP", export_image_quality=78, export_animations=False)
index = folder / "index.json"
assets = json.loads(index.read_text()) if index.exists() else {}
assets.update({key: "/models/" + key + ".glb" for key in groups})
index.write_text(json.dumps(assets, indent=2))

