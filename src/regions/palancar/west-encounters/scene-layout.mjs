import {buildWestEncounterLayout,verifyWestEncounterLayout} from "./layout.mjs?v=west-behavior-v2";
import {heightAt,slopeAt,riverX,riverHalfWidth} from "../elea/modules/topography.js";
import {forestSpots} from "../elea/modules/forest-layout.js";
import {forestBiome} from "../elea/modules/forest-biome.js";
import {faunaWalkable} from "../elea/fauna-population.js";

// Called only by opt-in preparation/QA, not on public scene boot.
export function prepareWestEncounterLayout({terrainHeight=heightAt,colliders=[],candidate=null}={}){
 const trees=forestSpots().filter(t=>t.x>=-500&&t.x<=-150&&t.z>=-320&&t.z<=320);
 const localTrees=(x,z,range)=>trees.filter(t=>Math.abs(t.x-x)<range&&Math.abs(t.z-z)<range&&Math.hypot(t.x-x,t.z-z)<range);
 const woodland=(x,z)=>forestBiome(x,z,terrainHeight(x,z),slopeAt(x,z),riverX(z),riverHalfWidth(z)).density>.35&&x<riverX(z)-riverHalfWidth(z)-100&&localTrees(x,z,30).length>=10;
 const walkable=(x,z,r)=>{
  const y=terrainHeight(x,z),actualSlope=Math.hypot((terrainHeight(x+1,z)-terrainHeight(x-1,z))*.5,(terrainHeight(x,z+1)-terrainHeight(x,z-1))*.5);
  if(!Number.isFinite(y)||actualSlope>.62||!faunaWalkable(x,z,r)||localTrees(x,z,1.2+r).length)return false;
  return !colliders.some(b=>b?.active!==false&&[b?.minX,b?.maxX,b?.minZ,b?.maxZ].every(Number.isFinite)&&x>b.minX-r&&x<b.maxX+r&&z>b.minZ-r&&z<b.maxZ+r);
 };
 const options={heightAt:terrainHeight,walkable,woodland};
 return candidate?verifyWestEncounterLayout(candidate,options):buildWestEncounterLayout(options);
}
