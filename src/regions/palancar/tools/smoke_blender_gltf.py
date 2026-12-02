import addon_utils,bpy,pathlib,tempfile
bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable("io_scene_gltf2",default_set=False)
with tempfile.TemporaryDirectory() as tmp:
    path=str(pathlib.Path(tmp)/"fixture.glb")
    bpy.ops.mesh.primitive_cube_add()
    assert "FINISHED" in bpy.ops.export_scene.gltf(filepath=path,export_format="GLB")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    addon_utils.enable("io_scene_gltf2",default_set=False)
    assert "FINISHED" in bpy.ops.import_scene.gltf(filepath=path)
    assert any(o.type=="MESH" for o in bpy.context.scene.objects)
print("Blender glTF round-trip OK",bpy.app.version_string)
