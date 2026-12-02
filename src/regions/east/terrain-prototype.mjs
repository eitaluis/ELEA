// TECHNICAL TEST FIXTURE ONLY — not a scene, asset, canonical topography or production height provider.
// Coordinates and amplitudes are reversible synthetic parameters. Do not import into the live world before boundary, collider and visual approval QA.
export function sampleTerrainHeight(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z))throw new TypeError("Finite local coordinates required");
  const hills=3.2*Math.sin(x/32+z/53)+2.1*Math.cos(z/23-x/61);
  const hollows=0.85*Math.sin(x/9)*Math.cos(z/13);
  const micro=0.16*Math.sin(x/2.7+z/3.9)+0.11*Math.cos(x/4.1-z/2.3);
  return hills+hollows+micro;
}

export function sampleTerrainCell(cellX,cellZ,{size=128,segments=64}={}){
  if(!Number.isInteger(cellX)||!Number.isInteger(cellZ)||!Number.isFinite(size)||size<=0||!Number.isInteger(segments)||segments<1||segments>512)throw new RangeError("Invalid test cell");
  const heights=new Float64Array((segments+1)**2);
  for(let j=0;j<=segments;j++)for(let i=0;i<=segments;i++){
    heights[j*(segments+1)+i]=sampleTerrainHeight((cellX*segments+i)*size/segments,(cellZ*segments+j)*size/segments);
  }
  return heights;
}
