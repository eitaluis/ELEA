import {heightAt,slopeAt,riverX,riverHalfWidth,roadX,PADS,UPPER_SITES,upperClearingMask} from "./topography-ristvak-v1.js";
import {fieldMask,inFarmReserve} from "./rural-layout.js?v=palancar-topology-cache-v1-20261202";
import {forestBiome} from "./forest-biome.js";
export const FOREST_RANGE=1800;
export function forestExclusion(x,z){
 if(Math.abs(x-roadX(z))<12||Math.abs(x-riverX(z))<riverHalfWidth(z)+3.5||fieldMask(x,z)||inFarmReserve(x,z))return true;
 if(PADS.some(([a,b,hx,hz])=>Math.abs(x-a)<hx+8&&Math.abs(z-b)<hz+8))return true;
 if(upperClearingMask(x,z)>.02||Object.values(UPPER_SITES).some(p=>Math.hypot(x-p.x,z-p.z)<18))return true;
 if(Math.abs(x)<77&&Math.abs(z)<112&&!(x<riverX(z)&&Math.abs(x-riverX(z))<riverHalfWidth(z)+27))return true;
 return z>=-810&&z<=-645&&Math.abs(x-riverX(z))<riverHalfWidth(z)+28;
}
export function forestSpots(){
 let seed=481132;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const spots=[],buckets=new Map(),cell=5;
 function add(x,z){
  if(forestExclusion(x,z))return;
  const y=heightAt(x,z),s=slopeAt(x,z),{zone,density}=forestBiome(x,z,y,s,riverX(z),riverHalfWidth(z));
  if(rnd()>density)return;
  const young=rnd()<(zone==="edge"?.29:zone==="upper"?.24:.22),ix=Math.floor(x/cell),iz=Math.floor(z/cell);
  for(let a=ix-1;a<=ix+1;a++)for(let b=iz-1;b<=iz+1;b++)for(const p of buckets.get(a+":"+b)??[])if(Math.hypot(x-p.x,z-p.z)<(young||p.young?2.7:4.5))return;
  const p={x,z,y,scale:.72+rnd()*(young?.64:.67),yaw:rnd()*Math.PI*2,young,zone},key=ix+":"+iz;
  if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(p);spots.push(p);
 }
 for(let z=-640;z<750;z+=7.6)for(let x=-920;x<920;x+=7.6){const a=x+(rnd()-.5)*6.8,b=z+(rnd()-.5)*6.8;if(b<750)add(a,b);}
 for(let z=-1600;z<-870;z+=8.5)for(let x=-430;x<430;x+=8.5)add(x+(rnd()-.5)*7.5,z+(rnd()-.5)*7.5);
 for(let z=-1900;z<750;z+=15)for(let x=-1850;x<1850;x+=15){const a=x+(rnd()-.5)*13,b=z+(rnd()-.5)*13;if(b>=750||(b>=-643.4&&Math.abs(a)<925)||(b>=-1605&&b<-866&&Math.abs(a)<435))continue;add(a,b);}
 return spots;
}
export function forestStatistics(spots){const zones={};for(const p of spots){const k=zones[p.zone]??={total:0,young:0};k.total++;if(p.young)k.young++;}return {total:spots.length,young:spots.filter(p=>p.young).length,zones};}