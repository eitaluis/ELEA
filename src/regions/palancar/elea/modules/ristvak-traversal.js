// Local geometry declarations only; movement and collision are global.
export function createRistvakTraversal(survey,geometry){
 if(!survey||!geometry?.supports)return {surfaces:[],colliders:[],zones:[]};
 const {x,z,deck}=survey,bounds=[x-4.6,z-4.6,x+4.6,z+4.6],world=t=>t.map(([a,b,c])=>[x+a,deck+b,z+c]);
 const surfaces=[{id:"ristvak-floors",type:"stacked",bounds,ceilingThickness:.22,triangles:geometry.supports.floors.map(world)},{id:"ristvak-stair",type:"stacked",bounds,triangles:geometry.supports.stairs.map(world)}],colliders=[];
 const angle=i=>-Math.PI/8+i*Math.PI/4;
 for(let i=0;i<8;i++){const a=[Math.cos(angle(i)),Math.sin(angle(i))],b=[Math.cos(angle(i+1)),Math.sin(angle(i+1))];for(let j=0;j<16;j++){const t=(j+.5)/16,xx=x+4.02*(a[0]*(1-t)+b[0]*t),zz=z+4.02*(a[1]*(1-t)+b[1]*t),door=i===3&&t>.25&&t<.75;colliders.push({id:`ristvak-wall-${i}-${j}`,minX:xx-.38,maxX:xx+.38,minZ:zz-.38,maxZ:zz+.38,minY:deck+(door?3:0),maxY:deck+11.2,active:true});}}
 const contains=(xx,zz)=>{const dx=xx-x,dz=zz-z;for(let i=0;i<8;i++)if(dx*Math.cos(i*Math.PI/4)+dz*Math.sin(i*Math.PI/4)>3.63)return false;return true;};
 return {surfaces,colliders,zones:[{id:"ristvak-baen-interior",kind:"ruin",profile:"ristvak-baen",bounds,floorY:deck+.08,ceilingY:deck+11.2,contains,cameraMode:"eye",previewPoint:[x,deck+.08,z],previewLevels:[{id:"ground",position:[x,deck+.08,z]},{id:"upper",position:[x-1.5/Math.SQRT2,deck+5.6,z-1.5/Math.SQRT2]}],detailStatus:"technical-multi-level-preview-not-public-access"}]};
}
