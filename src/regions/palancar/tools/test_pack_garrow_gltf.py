import json,pathlib,struct,tempfile,unittest
from pack_garrow_gltf import pack_gltf
class PackTests(unittest.TestCase):
    def test_preserves_geometry_material_and_bytes(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=pathlib.Path(tmp);data=struct.pack("<9f",0,0,0,1,0,0,0,1,0);image=b"\x89PNG\r\n\x1a\n"+b"fixture"
            (p/"mesh.bin").write_bytes(data);(p/"tex.png").write_bytes(image)
            d={"asset":{"version":"2.0"},"buffers":[{"byteLength":len(data),"uri":"mesh.bin"}],"bufferViews":[{"buffer":0,"byteLength":len(data)}],"accessors":[{"bufferView":0,"componentType":5126,"count":3,"type":"VEC3"}],"meshes":[{"primitives":[{"attributes":{"POSITION":0},"material":0}]}],"materials":[{"name":"fixture"}],"images":[{"uri":"tex.png"}]}
            (p/"source.gltf").write_text(json.dumps(d));pack_gltf(p/"source.gltf",p/"out.glb");b=(p/"out.glb").read_bytes()
            self.assertEqual(struct.unpack_from("<4sII",b),(b"glTF",2,len(b)));n,kind=struct.unpack_from("<I4s",b,12);self.assertEqual(kind,b"JSON");out=json.loads(b[20:20+n]);offset=28+n
            self.assertEqual(out["meshes"],d["meshes"]);self.assertEqual(out["materials"],d["materials"]);self.assertEqual(b[offset:offset+len(data)],data);v=out["bufferViews"][out["images"][0]["bufferView"]];self.assertEqual(b[offset+v["byteOffset"]:offset+v["byteOffset"]+v["byteLength"]],image);self.assertNotIn("uri",out["images"][0])
    def test_rejects_escape(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=pathlib.Path(tmp);(p/"source.gltf").write_text(json.dumps({"asset":{"version":"2.0"},"buffers":[{"byteLength":1,"uri":"../escape"}]}))
            with self.assertRaises(ValueError):pack_gltf(p/"source.gltf",p/"out.glb")
if __name__=="__main__":unittest.main()
