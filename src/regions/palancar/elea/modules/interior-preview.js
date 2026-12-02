// Optional technical review. No final design approval implied.
export const INTERIOR_PREVIEW=typeof location!=="undefined"&&new URLSearchParams(location.search).get("interiorPreview")==="1";
const plans={
 west:{table:[-.16,.05,1.65,.88],chair:[.13,.20,0],bed:[-.28,-.25],chest:[.28,.30],purpose:"familiar"},
 east:{table:[-.27,.12,1.55,.72],chair:[-.06,.12,Math.PI/2],bed:[-.25,-.27],chest:[.29,.27],purpose:"artesanal"},
 south:{table:[.14,.02,1.45,.90],chair:[-.08,.18,Math.PI/2],bed:[-.28,-.26],chest:[-.29,.20],purpose:"agricola"},
 northwest:{table:[-.03,-.03,1.20,.85],chair:[.21,.18,Math.PI],bed:[-.29,-.27],chest:[.31,.30],purpose:"domestica"},
 southeast:{table:[.20,.12,1.35,.75],chair:[-.08,.10,-Math.PI/2],bed:[-.26,-.28],chest:[-.29,.18],purpose:"rural"}
};
export function homePreview(id,w,d){const key=id.replace("carvahall-home-",""),v=plans[key];if(!v)return null;const local=p=>[p[0]*w,p[1]*d,...p.slice(2)];return {...Object.fromEntries(["table","chair","bed","chest"].map(k=>[k,local(v[k])])),hearth:[w*.29,-d*.21],purpose:v.purpose};}
export function splitWall(lo,hi,holes){const out=[];let cursor=lo;for(const [a,b] of holes.map(([a,b])=>[Math.max(lo,a),Math.min(hi,b)]).filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0])){if(a>cursor)out.push([cursor,a]);cursor=Math.max(cursor,b);}if(cursor<hi)out.push([cursor,hi]);return out;}
// Review-only fill approximates daylight through an aperture; it is not a baked GI solution.
export function previewLightSources(kind,cx,cz,w,d,floor,hearth=null){
 const point=(dx,dz,y,color,intensity,range)=>({position:[cx+dx,floor+y,cz+dz],color,intensity,range});
 const daylight=point(-w*.22,d*.29,1.78,0xdbeaff,3.2,4.0);
 if(kind==="tavern")return [point(-w*.22,d*.29,1.78,0xdbeaff,1.3,3.4),point(4.15,-2.45,1.0,0xffa14e,5.0,4.3)];
 if(kind==="workshop")return [daylight,point(-2.65,-1.85,.96,0xff9b43,7,4.0)];
 if(kind==="shop")return [daylight,point(-2.65,1.12,.96,0xffb875,3,3.4)];
 if(kind==="farmhouse")return [point(-w/2+.65,-2.1,1.6,0xdbeaff,3.2,3.4),point(-w/2+.65,2.1,1.6,0xdbeaff,3.2,3.4)];
 if(kind==="enclosed-porch"||kind==="barn")return [];
 const [hx,hz]=hearth||[w*.29,-d*.21];return [daylight,point(hx,hz+.55,.86,0xffbd81,3.8,3.2)];
}
