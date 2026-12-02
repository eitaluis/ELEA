import assert from "node:assert/strict";
import {surveyUtgard,utgardReviewDestinations,buildUtgardReview,UTGARD_REVIEW} from "../src/regions/palancar/elea/modules/utgard-review.js";
const bounds=[-3600,-3600,3600,36000],a=UTGARD_REVIEW;
const flat=(x,z)=>Math.abs(x-a.x)<=1.5&&Math.abs(z-a.z)<=1.5?2400:0;
const survey=surveyUtgard(flat,bounds);assert(survey);assert(survey.base<2400&&survey.deck>2400);
assert.equal(surveyUtgard(()=>NaN,bounds),null);assert.equal(surveyUtgard((x,z)=>2400+(x-a.x)*10,bounds),null);
assert.deepEqual(utgardReviewDestinations(flat,bounds,survey).map(x=>x.key),[22,23]);assert.deepEqual(utgardReviewDestinations(flat,bounds,null).map(x=>x.key),[23]);
class Group{constructor(){this.children=[];this.position={set(){}};}add(v){this.children.push(v);}remove(v){this.children=this.children.filter(x=>x!==v);}clear(){this.children=[];}}
class Resource{constructor(...v){this.args=v;}dispose(){this.disposed=true;}}
class Mesh extends Group{constructor(g,m){super();this.geometry=g;this.material=m;}}
const T={Group,Mesh,MeshStandardMaterial:Resource,BoxGeometry:Resource,ConeGeometry:Resource},root=new Group(),v=buildUtgardReview(T,root,flat,bounds);
assert.equal(v.colliders.length,1);v.update({camera:{position:{x:0,z:29400}}});assert(root.children[0].visible);v.update({camera:{position:{x:0,z:0}}});assert(!root.children[0].visible);const resources=root.children[0].children.map(m=>m.geometry);v.dispose();assert(root.children.length===0&&resources.every(g=>g.disposed));
