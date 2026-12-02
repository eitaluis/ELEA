import {heightAt,UPPER_SITES} from "./topography-ristvak-v1.js";
export function upperDestinations(){
 return [{key:7,id:"igualda-crest",label:"Igualda · crista (teste)",...UPPER_SITES.crest,yaw:Math.PI},{key:8,id:"upper-glen",label:"Espinha · clareira superior (teste)",...UPPER_SITES.clearing,yaw:0}].map(p=>({...p,position:[p.x,heightAt(p.x,p.z),p.z]}));
}
export function upperFlightRoute(){
 const end=UPPER_SITES.clearing,start=[40,-425],route=[[40,-425],[40,-580],[32,-760],[38,-920],[75,-1110],[end.x,end.z]];
 let ceiling=0;for(let z=-1420;z<=-380;z+=10)for(let x=-95;x<=175;x+=10)ceiling=Math.max(ceiling,heightAt(x,z));
 const cruise=ceiling+85,points=route.map(([x,z],i)=>[x,i===0?heightAt(x,z)+3:i===route.length-1?heightAt(x,z)+3:cruise,z]);
 points.splice(1,0,[start[0],cruise,start[1]]);points.splice(points.length-1,0,[end.x,cruise,end.z]);
 return {id:"upper-igualda",label:"Voo técnico · Igualda",points,landing:[end.x,heightAt(end.x,end.z),end.z],startRadius:80,technical:true};
}
