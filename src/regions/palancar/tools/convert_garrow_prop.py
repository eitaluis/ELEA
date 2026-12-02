import bpy,bmesh,sys,addon_utils
from mathutils import Vector
source,target,limit,key=sys.argv[sys.argv.index("--")+1:]
limit=int(limit)
bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable('io_scene_gltf2', default_set=False)
result=bpy.ops.import_scene.gltf(filepath=source)
if 'FINISHED' not in result:raise RuntimeError('glTF import failed: '+str(result))
meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
if not meshes:raise RuntimeError("no meshes")
if key=="shell":
    # Isolate a small fragment of the approved scan; preserve source UVs.
    for o in meshes:
        bm=bmesh.new();bm.from_mesh(o.data)
        if bm.verts:
            coords=[v.co.x for v in bm.verts]
            cut=min(coords)+.38*(max(coords)-min(coords))
            bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=0.00001,plane_co=(cut,0,0),plane_no=(1,0,0),clear_outer=True,clear_inner=False)
            if not bm.faces:raise RuntimeError("shell fragment empty")
            bm.normal_update();bm.to_mesh(o.data)
        bm.free()
def triangles():
    total=0
    for o in meshes:
        o.data.calc_loop_triangles();total+=len(o.data.loop_triangles)
    return total
n=triangles()
if n<=0:raise RuntimeError("empty model")
ratio=min(1,limit*.92/n)
if ratio<1:
    for o in meshes:
        bpy.context.view_layer.objects.active=o
        mod=o.modifiers.new("ELEA approved prop optimization","DECIMATE")
        mod.ratio=ratio;mod.use_collapse_triangulate=True
        bpy.ops.object.modifier_apply(modifier=mod.name)
if triangles()>limit:raise RuntimeError("triangle limit")
# Source 1K textures stay 1K; export a self-contained GLB.
result=bpy.ops.export_scene.gltf(filepath=target,export_format='GLB')
if 'FINISHED' not in result:raise RuntimeError('glTF export failed: '+str(result))
