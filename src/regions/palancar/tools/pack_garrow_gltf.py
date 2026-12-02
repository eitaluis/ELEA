"""Lossless packaging of approved, already budget-compliant glTF assets."""
import json,struct,pathlib,urllib.parse
def pack_gltf(source,target):
    source=pathlib.Path(source)
    d=json.loads(source.read_text())
    if d.get("asset",{}).get("version")!="2.0" or len(d.get("buffers",[]))!=1 or d.get("extensionsRequired"):
        raise ValueError("unsupported glTF layout")
    def read(uri):
        rel=pathlib.PurePosixPath(urllib.parse.unquote(uri))
        if rel.is_absolute() or ".." in rel.parts or ":" in str(rel):raise ValueError("unsupported URI")
        return (source.parent/pathlib.Path(*rel.parts)).read_bytes()
    old=d["buffers"][0]
    blob=bytearray(read(old["uri"]))
    if len(blob)!=old["byteLength"]:raise ValueError("buffer size mismatch")
    def align():blob.extend(b"\0"*((-len(blob))%4))
    for view in d.get("bufferViews",[]):
        if view.get("buffer",0)!=0 or view.get("byteOffset",0)+view["byteLength"]>len(blob):raise ValueError("bufferView bounds")
    views=d.setdefault("bufferViews",[])
    for image in d.get("images",[]):
        if "uri" not in image:continue
        raw=read(image["uri"])
        mime="image/png" if raw.startswith(b"\x89PNG\r\n\x1a\n") else "image/jpeg" if raw.startswith(b"\xff\xd8\xff") else None
        if not mime:raise ValueError("unsupported image format")
        align();idx=len(views);views.append({"buffer":0,"byteOffset":len(blob),"byteLength":len(raw)});blob.extend(raw)
        image.pop("uri");image["mimeType"]=mime;image["bufferView"]=idx
    align();d["buffers"]=[{"byteLength":len(blob)}]
    raw=json.dumps(d,ensure_ascii=True,separators=(",",":")).encode()
    raw+=b" "*((-len(raw))%4)
    total=12+8+len(raw)+8+len(blob)
    pathlib.Path(target).write_bytes(struct.pack("<4sII",b"glTF",2,total)+struct.pack("<I4s",len(raw),b"JSON")+raw+struct.pack("<I4s",len(blob),b"BIN\0")+blob)
