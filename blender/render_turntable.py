"""
JPrestige Cannes — Pipeline Blender 360° Turntable (méthode studio pré-rendu)

Génère automatiquement une séquence fluide de 36 (ou 72) frames WebP à 360°
dans le studio bleu acier JPrestige, prête à être lue à 60 fps par hero360.js.

Utilisation :
  blender --background --python blender/render_turntable.py -- ^
    --model "chemin/vers/cayenne.glb" ^
    --out "assets/turntable/cayenne" ^
    --frames 36

Une fois les frames générées, ajoute simplement dans site.config.js :
  turntable: { count: 36, pattern: "assets/turntable/cayenne/{index}.webp" }
"""

import argparse
import math
import os
import sys
import bpy
from mathutils import Vector


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", required=True, help="Chemin du modele .glb / .gltf")
    parser.add_argument("--out", required=True, help="Dossier de sortie des frames")
    parser.add_argument("--frames", type=int, default=36, help="Nombre d'angles (36 ou 72)")
    parser.add_argument("--width", type=int, default=1344)
    parser.add_argument("--height", type=int, default=756)
    return parser.parse_args(argv)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_studio(width, height):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 82

    # Monde bleu acier studio (#1B3349)
    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.045, 0.088, 0.135, 1.0)
        bg.inputs[1].default_value = 0.75

    # Sol sombre brillant avec reflets doux
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
    floor = bpy.context.active_object
    mat = bpy.data.materials.new("StudioFloor")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.035, 0.055, 0.075, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.22
    bsdf.inputs["Metallic"].default_value = 0.15
    floor.data.materials.append(mat)

    # Softbox principale zénithale + rim-light latérale froide
    bpy.ops.object.light_add(type="AREA", location=(0, 0, 5.2))
    key = bpy.context.active_object
    key.data.shape = "RECTANGLE"
    key.data.size = 6.5
    key.data.size_y = 3.2
    key.data.energy = 850
    key.data.color = (0.94, 0.97, 1.0)

    bpy.ops.object.light_add(type="AREA", location=(-5.5, 4.0, 2.2))
    rim = bpy.context.active_object
    rim.rotation_euler = (math.radians(72), 0, math.radians(-130))
    rim.data.size = 4.0
    rim.data.energy = 320
    rim.data.color = (0.55, 0.76, 0.95)


def import_and_normalize_car(model_path):
    bpy.ops.import_scene.gltf(filepath=model_path)
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH" and o.name != "Plane"]
    if not meshes:
        raise RuntimeError("Aucun mesh trouve dans " + model_path)

    parent = bpy.data.objects.new("CarRoot", None)
    bpy.context.collection.objects.link(parent)
    for m in meshes:
        if m.parent is None:
            m.parent = parent

    bpy.context.view_layer.update()

    # Calcul bounding box globale
    coords = []
    for m in meshes:
        for v in m.bound_box:
            coords.append(m.matrix_world @ Vector(v))
    min_x = min(c.x for c in coords)
    max_x = max(c.x for c in coords)
    min_y = min(c.y for c in coords)
    max_y = max(c.y for c in coords)
    min_z = min(c.z for c in coords)

    length = max(max_x - min_x, max_y - min_y) or 1.0
    scale = 4.85 / length
    parent.scale = (scale, scale, scale)
    parent.location = (
        -((min_x + max_x) * 0.5) * scale,
        -((min_y + max_y) * 0.5) * scale,
        -min_z * scale,
    )
    bpy.context.view_layer.update()
    return parent


def render_orbit(out_dir, frame_count):
    os.makedirs(out_dir, exist_ok=True)
    scene = bpy.context.scene

    target = bpy.data.objects.new("CameraTarget", None)
    target.location = (0, 0, 0.78)
    bpy.context.collection.objects.link(target)

    bpy.ops.object.camera_add(location=(0, -6.2, 1.55))
    cam = bpy.context.active_object
    cam.data.lens = 45
    track = cam.constraints.new(type="TRACK_TO")
    track.target = target
    track.track_axis = "TRACK_NEGATIVE_Z"
    track.up_axis = "UP_Y"
    scene.camera = cam

    radius = 6.2
    start_angle = math.radians(-135)  # Trois-quarts avant gauche
    for i in range(frame_count):
        angle = start_angle + (2.0 * math.pi * i / frame_count)
        cam.location = (radius * math.cos(angle), radius * math.sin(angle), 1.52)
        scene.render.filepath = os.path.join(out_dir, f"{i + 1:03d}.webp")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    args = parse_args()
    reset_scene()
    setup_studio(args.width, args.height)
    import_and_normalize_car(args.model)
    render_orbit(args.out, args.frames)
    print(f"Termine : {args.frames} frames 360° rendues dans {args.out}")
