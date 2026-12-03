// Shared technical registration: household candle targets never ignite from time alone.
export function createHouseholdCandles({place,remove,isLit,setLit}) {
  const rows=new Map();let disposed=false;
  function discard(model){if(model)remove(model);}
  function sync(r){
    if(disposed||r.pending||r.model||!r.surface)return;
    const surface=r.surface,revision=r.revision;
    r.state="loading";
    r.pending=Promise.resolve().then(()=>place({id:r.id,kind:"candle",position:surface.position,maxFootprint:surface.maxFootprint,roomId:r.roomId,lit:r.lit})).then(model=>{
      if(disposed||r.revision!==revision||!r.surface){discard(model);return;}
      if(!model){r.state="unavailable";return;}
      r.model=model;r.state="registered";
    }).catch(error=>{if(!disposed&&r.revision===revision){r.state="failed";r.reason=String(error?.message||error);}}).finally(()=>{
      r.pending=null;
      if(!disposed&&r.revision!==revision&&r.surface)sync(r);
    });
  }
  function attach(roomId,surface){
    if(disposed||!roomId||!surface||!Array.isArray(surface.position)||surface.position.length!==3||!surface.position.every(Number.isFinite)||!Number.isFinite(surface.maxFootprint)||surface.maxFootprint<.35)return false;
    let r=rows.get(roomId);
    if(!r){r={id:roomId+"-candles",roomId,revision:0,surface:null,model:null,pending:null,state:"waiting",lit:false};rows.set(roomId,r);}
    if(r.surface)return false;
    r.surface={position:[...surface.position],maxFootprint:Math.min(.48,surface.maxFootprint)};r.revision++;r.reason=null;sync(r);return true;
  }
  function detach(roomId){
    const r=rows.get(roomId);if(!r)return;
    r.revision++;r.surface=null;
    if(r.model){r.lit=isLit(r.id);discard(r.model);r.model=null;}
    r.state="unloaded";
  }
  function targets(){return [...rows.values()].filter(r=>r.model).map(r=>{const model=r.model;return {id:r.id,roomId:r.roomId,kind:"fire-target",object:model.root,anchor:model.contactAnchor||model.anchor,isLit:()=>r.model===model&&isLit(r.id),ignite:()=>{if(r.model!==model)return false;const ok=setLit(r.id,true);if(ok)r.lit=true;return ok;}};});}
  function snapshot(){return [...rows.values()].map(r=>({id:r.id,roomId:r.roomId,state:r.state,lit:r.model?isLit(r.id):r.lit,anchor:r.model?.anchor||null,reason:r.reason||null}));}
  function clear(){for(const key of rows.keys())detach(key);}
  function dispose(){clear();disposed=true;}
  return {attach,detach,clear,dispose,targets,snapshot};
}

// Position derived from the actually loaded table's world-space bounds.
// Keep enough clear tabletop width for the approved 0.35 m candle tray.
export function householdTableSurface(min,max){
 if(![min,max].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)))return null;
 const width=max[0]-min[0],depth=max[2]-min[2],height=max[1]-min[1];
 if(Math.min(width,depth)<.43||height<.3||height>1.2)return null;
 return {position:[(min[0]+max[0])*.5,max[1],(min[2]+max[2])*.5],maxFootprint:Math.min(.48,width-.08,depth-.08)};
}
