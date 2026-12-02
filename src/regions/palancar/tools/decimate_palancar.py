import bpy, sys
source, target = sys.argv[sys.argv.index("--")+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
def triangles():
    total=0
    for o in meshes:
        o.data.calc_loop_triangles()
        total+=len(o.data.loop_triangles)
    return total
n=triangles()
if not n: raise RuntimeError("No mesh in Mountainside")
ratio=min(1,58000/n)
for o in meshes:
    if ratio>=1: break
    bpy.context.view_layer.objects.active=o
    mod=o.modifiers.new("ELEA LOD","DECIMATE")
    mod.ratio=ratio
    mod.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier=mod.name)
if triangles()>65000: raise RuntimeError("Triangle budget exceeded")
bpy.ops.export_scene.gltf(filepath=target,export_format="GLB")
