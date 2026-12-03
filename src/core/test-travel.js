// Global test-only regional travel. Does not alter world scale, time, quests or state.
export function safeTestPoint(city,collisionWorld,point,radius=.34){
 if(!Array.isArray(point)||point.length<3||!point.every(Number.isFinite)||!city?.heightAt)return null;
 const bounds=city.regionBounds;if(!Array.isArray(bounds)||bounds.length!==4)return null;
 const [minX,minZ,maxX,maxZ]=bounds,[x,,z]=point;
 if(x<minX+1||x>maxX-1||z<minZ+1||z>maxZ-1)return null;
 const candidate={x,y:city.heightAt(x,z),z};if(!Number.isFinite(candidate.y))return null;
 collisionWorld.resolve(candidate,radius);if(Math.hypot(candidate.x-x,candidate.z-z)>.01)return null;
 for(const dx of [-1,1])for(const dz of [-1,1]){const y=city.heightAt(x+dx,z+dz);if(!Number.isFinite(y)||Math.abs(y-candidate.y)>1.5)return null;}
 return candidate;
}
export function testKey(event){
 if(event.repeat||event.ctrlKey||event.metaKey||event.altKey)return null;
 if(event.target?.matches?.("input,select,textarea,[contenteditable=true]"))return null;
 const m=/^(?:Digit|Numpad)([1-9])$/.exec(event.code);return m?Number(m[1])+(event.shiftKey?9:0):null;
}

export function shortcutLabel(key){return key>=1&&key<=9?String(key):key>=10&&key<=18?"Shift+"+(key-9):"Nº "+key;}

// Optional elevated sightline for a test destination, using the existing low orbit.
export function elevatedTestView(origin,target,{distance,actorHeight,minPitch,minOrbitPitch}){
 if(!Array.isArray(origin)||!Array.isArray(target)||origin.length!==3||target.length!==3||![...origin,...target,distance,actorHeight,minPitch,minOrbitPitch].every(Number.isFinite)||distance<=0||minPitch>=minOrbitPitch)return null;
 const dx=target[0]-origin[0],dz=target[2]-origin[2],range=Math.hypot(dx,dz);if(range<.01)return null;
 const horizontal=distance*Math.cos(minOrbitPitch),vertical=.58+distance*Math.sin(minOrbitPitch),base=Math.atan2(-vertical,horizontal);
 const elevation=Math.atan2(target[1]-origin[1]-actorHeight*.64-vertical,range+horizontal),max=Math.PI/2-.035;
 if(elevation<base)return null;
 const t=Math.min(1,Math.max(0,(elevation-base)/(max-base)));
 return {yaw:Math.atan2(-dx,-dz),pitch:minOrbitPitch-t*(minOrbitPitch-minPitch),elevation:base+(max-base)*t};
}
