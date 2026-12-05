// Explicit solo QA only. Regions declare level positions; the shared runtime validates them.
export function inspectionLevels({enabled,zones=[],points=[],validate=()=>false}={}){
 if(!enabled)return [];
 return zones.flatMap(room=>{
  if(!Array.isArray(room.previewLevels)||!room.previewPoint)return [];
  const name=room.previewLabel||points.find(p=>p.id===room.profile)?.name?.split(" · ")[0]||room.profile||room.id;
  return room.previewLevels.filter(level=>Array.isArray(level.position)&&level.position.length===3&&level.position.every(Number.isFinite)&&validate(room,level)).map(level=>({roomId:room.id,levelId:level.id,label:name+" · "+({ground:"Térreo",upper:"Andar superior"}[level.id]||level.label||level.id)}));
 });
}
