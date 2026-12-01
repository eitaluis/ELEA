"""Inspect actual meshes, rigs, materials and rest-pose geometry. Never modify production assets."""
import bpy, json, sys, math
from pathlib import Path
from mathutils import Vector

root = Path.cwd()
out = root / "wardrobe-review"
out.mkdir(exist_ok=True)
src = root / "wardrobe-source"

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def meshes():
    return [o for o in bpy.context.scene.objects if o.type == "MESH"]

def bounds(obj):
    pts = [obj.matrix_world @ Vector(p) for p in obj.bound_box]
    return [[round(min(p[i] for p in pts), 5) for i in range(3)],
            [round(max(p[i] for p in pts), 5) for i in range(3)]]

def inventory():
    bpy.context.view_layer.update()
    result = {"blender": bpy.app.version_string, "meshes": [], "armatures": [], "actions": []}
    for o in meshes():
        o.data.calc_loop_triangles()
        result["meshes"].append({"name": o.name, "bounds_m": bounds(o),
            "vertices": len(o.data.vertices), "triangles": len(o.data.loop_triangles),
            "materials": [s.material.name if s.material else None for s in o.material_slots],
            "uv_layers": [u.name for u in o.data.uv_layers],
            "vertex_groups": [g.name for g in o.vertex_groups],
            "modifiers": [{"type": m.type, "armature": m.object.name if m.type == "ARMATURE" and m.object else None} for m in o.modifiers]})
    for o in bpy.context.scene.objects:
        if o.type == "ARMATURE":
            result["armatures"].append({"name": o.name, "bones": [{"name": b.name, "parent": b.parent.name if b.parent else None,
              "head_world": list(o.matrix_world @ b.head_local), "tail_world": list(o.matrix_world @ b.tail_local)} for b in o.data.bones]})
    for a in bpy.data.actions:
        result["actions"].append({"name": a.name, "frame_range": list(a.frame_range)})
    return result

def material(piece):
    mat = bpy.data.materials.new("Red_Ilya_" + piece)
    mat.use_nodes = True
    ns = mat.node_tree.nodes
    links = mat.node_tree.links
    bs = ns.get("Principled BSDF")
    def image(file, linear=False):
        n = ns.new("ShaderNodeTexImage")
        n.image = bpy.data.images.load(str(src / piece / file), check_existing=True)
        if linear: n.image.colorspace_settings.name = "Non-Color"
        return n
    base = image("base.jpg")
    normal = image("normal.png", True)
    orm = image("orm.png", True)
    nm = ns.new("ShaderNodeNormalMap")
    sep = ns.new("ShaderNodeSeparateColor")
    links.new(base.outputs["Color"], bs.inputs["Base Color"])
    links.new(normal.outputs["Color"], nm.inputs["Color"])
    links.new(nm.outputs["Normal"], bs.inputs["Normal"])
    links.new(orm.outputs["Color"], sep.inputs["Color"])
    links.new(sep.outputs["Green"], bs.inputs["Roughness"])
    links.new(sep.outputs["Blue"], bs.inputs["Metallic"])
    return mat

def preview(name):
    bpy.context.view_layer.update()
    # Exclude the unskinned, material-less custom bone display helper from framing.
    subjects = []
    for o in meshes():
        if o.name.startswith('Icosphere') and not o.vertex_groups and not o.material_slots:
            o.hide_render = True
        elif not o.hide_render:
            subjects.append(o)
    bb = [bounds(o) for o in subjects]
    if not bb: raise RuntimeError("No meshes imported")
    lo = Vector([min(b[0][i] for b in bb) for i in range(3)])
    hi = Vector([max(b[1][i] for b in bb) for i in range(3)])
    center = (lo + hi) / 2
    size = max(hi-lo)
    if not 0 < size < 100: raise RuntimeError("Unexpected bounds; check FBX units: " + str(size))
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = 32
    # Ubuntu's Blender package was built without OpenImageDenoiser.
    s.cycles.use_denoising = False
    for layer in s.view_layers:
        if hasattr(layer.cycles, 'use_denoising'):
            layer.cycles.use_denoising = False
    s.render.resolution_x = 768
    s.render.resolution_y = 768
    s.render.resolution_percentage = 100
    s.render.image_settings.file_format = "PNG"
    s.world = bpy.data.worlds.new("Studio")
    s.world.use_nodes = True
    s.world.node_tree.nodes["Background"].inputs[0].default_value = (.25,.25,.25,1)
    s.world.node_tree.nodes["Background"].inputs[1].default_value = .6
    for pos, power in [((2,-3,3), 600),((-3,-1,2),300),((0,3,2),400)]:
        l = bpy.data.lights.new("Area","AREA")
        l.energy = power * size * size / 4
        l.shape = "DISK"
        l.size = size * 1.5
        ob = bpy.data.objects.new("Area", l)
        s.collection.objects.link(ob)
        ob.location = center + Vector(pos)*size
        ob.rotation_euler = (center-ob.location).to_track_quat("-Z","Y").to_euler()
    cam = bpy.data.cameras.new("Review")
    cam.type = "ORTHO"
    cam.ortho_scale = size*1.22
    cam.clip_end = max(100, size*10)
    ob = bpy.data.objects.new("Review",cam)
    s.collection.objects.link(ob)
    s.camera = ob
    for label, direction in [("minusY",(0,-1,0)),("plusY",(0,1,0)),("side",(1,0,0)),("threequarter",(1,-2,.25))]:
        ob.location = center + Vector(direction).normalized()*size*3
        ob.rotation_euler = (center-ob.location).to_track_quat("-Z","Y").to_euler()
        s.render.filepath = str(out / (name+"-"+label+".png"))
        bpy.ops.render.render(write_still=True)
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(out / (name+".blend")))

report = {}
for name in ("eragon","npc-worker-male"):
    reset()
    bpy.ops.import_scene.gltf(filepath=str(root/"assets"/"actors"/(name+".glb")))
    for o in bpy.context.scene.objects:
        if o.type == "ARMATURE": o.data.pose_position = "REST"
    report[name] = inventory()
    (out/"inventory.json").write_text(json.dumps(report,indent=2))
    print('ACTOR_INVENTORY', name, json.dumps(report[name]), flush=True)
    preview(name)
reset()
bpy.ops.import_scene.fbx(filepath=str(src/"All.fbx"), use_image_search=False)
report['outfit_raw'] = inventory()
(out/'inventory.json').write_text(json.dumps(report,indent=2))
print('OUTFIT_INVENTORY', json.dumps(report['outfit_raw']), flush=True)
imported_materials = list(bpy.data.materials)
imported_images = list(bpy.data.images)
pieces = ("Boots","Shoulders","Pants","Tunic")
for o in meshes():
    hits = [p for p in pieces if p.lower() in o.name.lower()]
    if len(hits)!=1:
        raise RuntimeError("Unresolved garment name: "+o.name+"; inspect FBX before assigning materials")
    o.data.materials.clear()
    o.data.materials.append(material(hits[0]))
# The FBX keeps references to the original, unshipped texture paths even
# after its materials are replaced. Discard only superseded unused datablocks.
for mat in imported_materials:
    mat.use_fake_user = False
    if mat.users == 0:
        bpy.data.materials.remove(mat)
for img in imported_images:
    img.use_fake_user = False
    if img.users == 0:
        bpy.data.images.remove(img)
# Fail explicitly if a remaining file image is missing rather than silently
# producing a broken .blend. Prepared images must stay referenced and packed.
for img in bpy.data.images:
    if img.source == 'FILE' and not img.packed_file:
        if not Path(bpy.path.abspath(img.filepath)).is_file():
            raise RuntimeError('Missing referenced texture: ' + img.filepath)
report["outfit"] = inventory()
(out/"inventory.json").write_text(json.dumps(report,indent=2))
preview("red-ilya-male")
print("Inspection complete. No rigging, fitting or runtime replacement performed.")
