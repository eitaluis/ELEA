"""First fitting candidate, not a production asset. Operates only on review outputs."""
import bpy, json, math, struct
from pathlib import Path
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

root=Path.cwd()
review=root/"wardrobe-review"
out=root/"wardrobe-fit"
out.mkdir(exist_ok=True)
pieces=("Boots","Pants","Tunic","Shoulders")
old_names={"Shoes","Trousers","Tunic","Tunic.001","Belt","Buckle","Boot shafts"}
def mat_name(o,p):
    return o.material_slots[p.material_index].material.name if o.material_slots[p.material_index].material else ""
def range_of(points):
    if not points: raise RuntimeError("Empty landmark region")
    return (Vector(tuple(min(v[i] for v in points) for i in range(3))),
            Vector(tuple(max(v[i] for v in points) for i in range(3))))
def lerp(a,b,t): return a+(b-a)*t
def fit_axis(x,lo,hi,a,b):
    if hi-lo<1e-6: raise RuntimeError("Degenerate bounds")
    return lerp(a,b,(x-lo)/(hi-lo))
def glb_json(p):
    d=p.read_bytes()
    magic,v,total,n,typ=struct.unpack_from("<4sIIII",d)
    if magic!=b"glTF" or v!=2 or total!=len(d) or typ!=0x4e4f534a: raise RuntimeError("Invalid GLB")
    return json.loads(d[20:20+n])
def bary(p,a,b,c):
    u=b-a; v=c-a; w=p-a
    d00=u.dot(u); d01=u.dot(v); d11=v.dot(v); d20=w.dot(u); d21=w.dot(v)
    den=d00*d11-d01*d01
    if abs(den)<1e-12: return (1.,0.,0.)
    y=(d11*d20-d01*d21)/den; z=(d00*d21-d01*d20)/den
    x=max(0.,1-y-z); y=max(0.,y); z=max(0.,z)
    q=x+y+z
    return (x/q,y/q,z/q) if q>0 else (1.,0.,0.)

def fit(actor):
    bpy.ops.wm.open_mainfile(filepath=str(review/(actor+".blend")))
    scene=bpy.context.scene
    arm=next(o for o in scene.objects if o.type=="ARMATURE")
    body=next(o for o in scene.objects if o.type=="MESH" and any(m.type=="ARMATURE" and m.object==arm for m in o.modifiers))
    arm.data.pose_position="REST"
    bpy.context.view_layer.update()
    verts=[body.matrix_world @ v.co for v in body.data.vertices]
    body.data.calc_loop_triangles()
    triangles=[tuple(t.vertices) for t in body.data.loop_triangles]
    names=[mat_name(body,body.data.polygons[t.polygon_index]) for t in body.data.loop_triangles]
    vg_names={g.index:g.name for g in body.vertex_groups}
    bone_names={b.name for b in arm.data.bones if b.use_deform}
    weights=[{vg_names[g.group]:g.weight for g in v.groups if vg_names[g.group] in bone_names and g.weight>0} for v in body.data.vertices]
    def pts(mats):
        ids={i for tri,n in zip(triangles,names) if n in mats for i in tri}
        return [verts[i] for i in ids]
    def surface(mats):
        ts=[tri for tri,n in zip(triangles,names) if n in mats and any(weights[i] for i in tri)]
        if not ts: raise RuntimeError("Missing weight transfer surface: "+str(mats))
        return (BVHTree.FromPolygons(verts,ts,all_triangles=True),ts)
    skin_names={n for n in names if n.lower().startswith("skin")}
    skin_tree,_=surface(skin_names)
    refs={
      "Tunic":surface(skin_names|{"Tunic","Tunic.001","Trousers"}),
      "Shoulders":surface(skin_names|{"Tunic","Tunic.001"}),
      "Pants":surface({"Trousers","Boot shafts"}),
      "Boots":surface({"Shoes","Boot shafts","Trousers"}),
    }
    def bone(n):return arm.matrix_world @ arm.data.bones[n].head_local
    hips=bone("Hips"); neck=bone("Neck")
    top_lo,top_hi=range_of(pts({"Tunic","Tunic.001"}))
    pants_lo,pants_hi=range_of(pts({"Trousers"}))
    shoe_pts=pts({"Shoes","Boot shafts"})
    if not shoe_pts: raise RuntimeError("Missing shoe landmarks")
    shoe_lo,shoe_hi=range_of(shoe_pts)
    # Source outfit is in the measured A pose, front -Y, Z up.
    # It has a separate cropped trouser and ankle boot with a physical gap.
    # Stretch lower trousers to overlap the boot cuff; preserve the boot profile.
    boot_top=max(0.23,shoe_hi.z+0.045)
    top_z0=top_lo.z-0.035
    top_z1=neck.z-0.025
    # Shared tunic/shoulder affine frame preserves their relative fit.
    shoulder_width=(abs(bone("LeftArm").x)+abs(bone("RightArm").x))/2
    xscale=max(.68,min(.88,shoulder_width/.25))
    torso_y_center=(top_lo.y+top_hi.y)/2
    torso_y_span=max(.25,(top_hi.y-top_lo.y)*1.28)
    # Align shoulder height to the measured actual arm joint, not garment bounds.
    shoulder_z=(bone('LeftArm').z+bone('RightArm').z)*.5
    def torso_z(z):
        if z<=2.05:return fit_axis(z,1.16306,2.05,top_z0,shoulder_z+.025)
        return fit_axis(z,2.05,2.29354,shoulder_z+.025,neck.z+.018)
    def smoothstep(a,b,x):
        t=max(0.,min(1.,(x-a)/(b-a)));return t*t*(3-2*t)
    arm_skin={}
    for side in ('Left','Right'):
        a=bone(side+'Arm'); e=bone(side+'ForeArm'); axis=(e-a).normalized(); length=(e-a).length
        samples=[]
        for v,w in zip(verts,weights):
            if w.get(side+'Arm',0)+w.get(side+'ForeArm',0)<.65:continue
            t=(v-a).dot(axis)/length
            if -.04<=t<=1.2:samples.append((t,(v-a-axis*((v-a).dot(axis))).length))
        if not samples:raise RuntimeError('Missing actual arm surface samples '+side)
        arm_skin[side]=samples
    def sleeve_point(p):
        side='Left' if p.x>=0 else 'Right'; sign=1 if p.x>=0 else -1
        # The source front render shows short rolled sleeves in a steep A-pose.
        # Transform their longitudinal axis into the actual shoulder-elbow axis.
        s0=Vector((.345,2.025));s1=Vector((.46,1.735))
        sa=(s1-s0).normalized();sn=Vector((-sa.y,sa.x))
        a=bone(side+'Arm');e=bone(side+'ForeArm')
        t0=Vector((abs(a.x),a.z));t1=Vector((abs(e.x),e.z));ta=(t1-t0).normalized();tn=Vector((-ta.y,ta.x))
        d=Vector((abs(p.x),p.z))-s0
        along=d.dot(sa);across=d.dot(sn)
        q2=t0+ta*(along*(t1-t0).length/(s1-s0).length)+tn*(across*.68)
        frac=max(0.,min(1.,along/(s1-s0).length))
        q=Vector((sign*q2.x,lerp(a.y,e.y,frac)+(p.y-.04)*.78,q2.y))
        axis=(e-a).normalized(); length=(e-a).length
        u=(q-a).dot(axis)/length
        radial=q-(a+axis*(u*length))
        # Constrain the actual sleeve shell around the measured arm surface.
        if .12<u<1.17:
            radii=[r for t,r in arm_skin[side] if abs(t-u)<.13]
            if radii and radial.length>1e-5:
                floor=min(.095,max(radii)+.012)
                if radial.length<floor:q=a+axis*(u*length)+radial.normalized()*floor
        return q
    bpy.context.view_layer.update()
    before=set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=str(root/"wardrobe-source"/"All.fbx"),use_image_search=False)
    imports=[o for o in bpy.data.objects if o not in before]
    garments={p:next(o for o in imports if o.type=="MESH" and o.name.split(".")[0]==p) for p in pieces}
    source_coords={p:[o.matrix_world @ v.co for v in o.data.vertices] for p,o in garments.items()}
    # Append verified, prepared PBR materials from successful source inspection.
    with bpy.data.libraries.load(str(review/"red-ilya-male.blend"),link=False) as (a,b):
        b.materials=["Red_Ilya_"+p for p in pieces]
    mats=dict(zip(pieces,b.materials))
    if any(m is None for m in mats.values()):raise RuntimeError("Prepared PBR material unavailable")
    data=[]
    for piece,o in garments.items():
        sv=source_coords[piece]
        slo,shi=range_of(sv)
        o.parent=None
        o.matrix_world=Matrix.Identity(4)
        o.data.materials.clear()
        o.data.materials.append(mats[piece])
        for p in o.data.polygons:p.material_index=0
        o.name="Wardrobe_"+piece
        for g in list(o.vertex_groups):o.vertex_groups.remove(g)
        for mod in list(o.modifiers):o.modifiers.remove(mod)
        groups={n:o.vertex_groups.new(name=n) for n in sorted(bone_names)}
        bvh,ts=refs[piece]
        distances=[]; pushes=0; unweighted=0
        for v,src in zip(o.data.vertices,sv):
            if piece in ("Tunic","Shoulders"):
                q=Vector((src.x*xscale, torso_y_center+src.y*(torso_y_span/.518),torso_z(src.z)))
                if piece=='Tunic':
                    blend=smoothstep(.19,.30,abs(src.x))*smoothstep(1.48,1.67,src.z)
                    q=q.lerp(sleeve_point(src),blend)
                    # Loosen the skirt of the tunic over the upper trousers.
                    hem=1-smoothstep(1.16306,1.60,src.z)
                    q.x*=1+.14*hem; q.y=torso_y_center+(q.y-torso_y_center)*(1+.22*hem)
                else:
                    # Keep shoulder mantle above sleeve roots, with extra clearance.
                    wing=smoothstep(.15,.38,abs(src.x))
                    q.x*=1-.12*wing; q.z+=.006-.028*wing
            elif piece=="Pants":
                z=fit_axis(src.z,slo.z,shi.z,boot_top-.045,hips.z+.035)
                t=(src.z-slo.z)/(shi.z-slo.z)
                # Match the leg separation at the ankle while retaining crotch and folds.
                side="Left" if src.x>=0 else "Right"
                ankle=bone(side+"Foot")
                x=src.x*max(.60,min(.95,(pants_hi.x-pants_lo.x)/(shi.x-slo.x)*1.09))
                x+=math.copysign(max(0,abs(ankle.x)-.125)*max(0,1-t*2),src.x)
                y=fit_axis(src.y,slo.y,shi.y,pants_lo.y-.005,pants_hi.y+.005)
                waist=smoothstep(.65,1.,t);x*=1-.12*waist;y*=1-.10*waist
                q=Vector((x,y,z))
            else:
                sign=1 if src.x>=0 else -1
                sside=[p for p in sv if p.x*sign>=0]
                tside=[p for p in shoe_pts if p.x*sign>=0]
                aa,bb=range_of(sside); cc,dd=range_of(tside)
                q=Vector((fit_axis(src.x,aa.x,bb.x,cc.x-.009,dd.x+.009),
                    fit_axis(src.y,aa.y,bb.y,cc.y-.009,dd.y+.009),
                    fit_axis(src.z,slo.z,shi.z,shoe_lo.z,boot_top)))
            # Correct small penetrations against surviving actual skin only.
            hit,normal,_,dist=skin_tree.find_nearest(q)
            if piece not in ('Shoulders','Tunic') and hit is not None and dist<.035 and (q-hit).dot(normal)<.002:
                delta=hit+normal*.008-q
                if delta.length<.065:q+=delta; pushes+=1
            hit,normal,idx,dist=bvh.find_nearest(q)
            if idx is None:raise RuntimeError("No weight reference")
            distances.append(dist)
            tri=ts[idx]; coeff=bary(hit,*(verts[i] for i in tri))
            w={}
            for i,k in zip(tri,coeff):
                for name,val in weights[i].items():w[name]=w.get(name,0)+k*val
            selected=sorted(((n,x) for n,x in w.items() if x>1e-5),key=lambda x:-x[1])[:4]
            total=sum(x for n,x in selected)
            if total<=0:unweighted+=1;continue
            v.co=q
            for n,x in selected:groups[n].add([v.index],x/total,"REPLACE")
        if unweighted:raise RuntimeError(piece+" unweighted: "+str(unweighted))
        o.data.update()
        o.parent=arm
        o.matrix_parent_inverse=arm.matrix_world.inverted()
        o.matrix_basis=Matrix.Identity(4)
        mod=o.modifiers.new("Ara skin","ARMATURE");mod.object=arm;mod.use_vertex_groups=True
        data.append({"piece":piece,"vertices":len(sv),"max_transfer_distance_m":max(distances),
                     "mean_transfer_distance_m":sum(distances)/len(distances),"skin_pushes":pushes})
    for o in imports:
        if o not in garments.values():bpy.data.objects.remove(o,do_unlink=True)
    # Remove only old garment faces. Keep the skin, hair, face, rig and props.
    remove_ids={i for i,m in enumerate(body.material_slots) if m.material and m.material.name in old_names}
    if not remove_ids:raise RuntimeError("No old garments identified")
    old_face_count=sum(p.material_index in remove_ids for p in body.data.polygons)
    bpy.ops.object.select_all(action="DESELECT");body.select_set(True);bpy.context.view_layer.objects.active=body
    bpy.ops.object.mode_set(mode="EDIT");bpy.ops.mesh.select_all(action="DESELECT");bpy.ops.object.mode_set(mode="OBJECT")
    scene.tool_settings.mesh_select_mode=(False,False,True)
    for p in body.data.polygons:p.select=p.material_index in remove_ids
    bpy.ops.object.mode_set(mode="EDIT");bpy.ops.mesh.delete(type="FACE");bpy.ops.object.mode_set(mode="OBJECT")
    if any(p.material_index in remove_ids for p in body.data.polygons):raise RuntimeError("Old garment faces remain")
    # Remove unused original clothing material slots before export.
    bpy.context.view_layer.objects.active=body
    bpy.ops.object.material_slot_remove_unused()
    # Remove unused original FBX material/image references, not active PBR textures.
    for m in list(bpy.data.materials):
        if m.users==0:bpy.data.materials.remove(m)
    for img in list(bpy.data.images):
        if img.users==0:bpy.data.images.remove(img)
    bpy.context.view_layer.update()
    for o in garments.values():
        if not any(m.type=="ARMATURE" and m.object==arm for m in o.modifiers):raise RuntimeError("Missing armature")
    report={"actor":actor,"state":"experimental-fitting-not-visually-approved","old_faces_removed":old_face_count,"pieces":data,
            "target_landmarks":{"tunic":[list(top_lo),list(top_hi)],"pants":[list(pants_lo),list(pants_hi)],"shoes":[list(shoe_lo),list(shoe_hi)],"hip":list(hips),"neck":list(neck)}}
    (out/(actor+"-fit.json")).write_text(json.dumps(report,indent=2))
    print("FIT_REPORT",json.dumps(report),flush=True)
    # Save a review scene with the rig, retaining original actions and NLA.
    for img in bpy.data.images:
        if img.source=="FILE" and not img.packed_file and not Path(bpy.path.abspath(img.filepath)).is_file():
            if img.users:raise RuntimeError("Missing referenced image "+img.filepath)
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(actor+"-fitted.blend")))
    cam=scene.camera
    center=Vector((0,-.03,neck.z*.56))
    cam.data.ortho_scale=neck.z*1.36
    for view,d in [("front",(0,-1,0)),("back",(0,1,0)),("side",(1,0,0)),("threequarter",(1,-2,.15))]:
        cam.location=center+Vector(d).normalized()*4
        cam.rotation_euler=(center-cam.location).to_track_quat("-Z","Y").to_euler()
        scene.render.filepath=str(out/(actor+"-rest-"+view+".png"))
        bpy.ops.render.render(write_still=True)
    # Test poses with source rig actions, never substitute procedural animation.
    ad=arm.animation_data
    if not ad:raise RuntimeError("Missing actor animation data")
    prior_action=ad.action
    mute=[(t,t.mute) for t in ad.nla_tracks]
    for t,_ in mute:t.mute=True
    arm.data.pose_position="POSE"
    for clip in ("Idle","Walk","Run"):
        actions=[a for a in bpy.data.actions if a.name.lower().startswith(clip.lower()+"_") and "armature" in a.name.lower()]
        if len(actions)!=1:raise RuntimeError("Expected single armature action: "+clip)
        ad.action=actions[0]
        start,end=ad.action.frame_range
        for index,fraction in enumerate((.20,.65)):
            scene.frame_set(round(lerp(start,end,fraction)))
            bpy.context.view_layer.update()
            cam.location=center+Vector((1,-2,.12)).normalized()*4
            cam.rotation_euler=(center-cam.location).to_track_quat("-Z","Y").to_euler()
            scene.render.filepath=str(out/(actor+"-"+clip+"-"+str(index)+".png"))
            bpy.ops.render.render(write_still=True)
    ad.action=prior_action
    for t,m in mute:t.mute=m
    scene.frame_set(0)
    arm.data.pose_position="POSE"
    # Export isolated candidate; preserve source clips or fail validation.
    bpy.ops.object.select_all(action="DESELECT")
    for o in [arm,body,*garments.values()]:o.select_set(True)
    bpy.context.view_layer.objects.active=arm
    dest=out/(actor+"-fitted.glb")
    kwargs={"filepath":str(dest),"export_format":"GLB","use_selection":True,"export_animations":True,
        "export_skins":True,"export_all_influences":False,"export_yup":True}
    props=bpy.ops.export_scene.gltf.get_rna_type().properties
    if "export_animation_mode" in props:
        opts={x.identifier for x in props["export_animation_mode"].enum_items}
        if "NLA_TRACKS" in opts:kwargs["export_animation_mode"]="NLA_TRACKS"
    bpy.ops.export_scene.gltf(**kwargs)
    j=glb_json(dest); a=[x.get("name","") for x in j.get("animations",[])]
    report["export"]={"file":dest.name,"bytes":dest.stat().st_size,"animations":a,"skins":len(j.get("skins",[]))}
    (out/(actor+"-fit.json")).write_text(json.dumps(report,indent=2))
    if not j.get("skins") or not all(any(x.lower()==clip for x in a) for clip in ("idle","walk","run")):
        raise RuntimeError("Candidate GLB does not preserve exact runtime clip names: "+str(a))
    print("FIT_EXPORT",actor,json.dumps(report["export"]),flush=True)

# Review both approved male body types; no automatic production deployment.
fit("eragon")
fit("npc-worker-male")
