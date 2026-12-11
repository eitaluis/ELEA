// Partition exact terrain triangles into bounded strips; no resampling.
export function terrainColumnIndices(input,columns,cutColumns){
 if(!Number.isInteger(columns)||columns<2||input.length%3)throw Error("Invalid terrain grid");
 const cut=Array.from(new Set(cutColumns.filter(v=>Number.isInteger(v)&&v>0&&v<columns-1))).sort((a,b)=>a-b);
 const stripByCol=new Uint16Array(columns);
 for(let i=0,strip=0;i<columns;i++){while(i>=cut[strip])strip++;stripByCol[i]=strip;}
 const sizes=new Uint32Array(cut.length+1);
 const band=(a,b,c)=>stripByCol[Math.min(a%columns,b%columns,c%columns)];
 for(let i=0;i<input.length;i+=3)sizes[band(input[i],input[i+1],input[i+2])]+=3;
 const targets=Array.from(sizes,n=>new input.constructor(n));sizes.fill(0);
 for(let i=0;i<input.length;i+=3){const a=input[i],b=input[i+1],c=input[i+2],strip=band(a,b,c),at=sizes[strip],out=targets[strip];out[at]=a;out[at+1]=b;out[at+2]=c;sizes[strip]+=3;}
 return targets.filter(a=>a.length);
}
export function makeTerrainColumnStrips(T,full,columns,cutColumns,material,name){
 const strips=terrainColumnIndices(full.index.array,columns,cutColumns);
 const group=new T.Group();group.name=name;const pos=full.attributes.position,v=new T.Vector3();
 for(let i=0;i<strips.length;i++){
  const indices=strips[i],g=new T.BufferGeometry(),bounds=new T.Box3();
  for(const [key,attr] of Object.entries(full.attributes))g.setAttribute(key,attr);
  for(const index of indices)bounds.expandByPoint(v.fromBufferAttribute(pos,index));
  g.boundingBox=bounds;g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
  g.setIndex(new T.BufferAttribute(indices,1));
  const m=new T.Mesh(g,material);m.name=name+" · faixa "+(i+1);m.receiveShadow=true;group.add(m);
 }
 // System attachment never renders full or uses its full index after normals are computed.
 return group;
}
export function disposeTerrainMesh(obj){if(obj.geometry)obj.geometry.dispose();else obj.traverse(n=>n.geometry?.dispose());}
