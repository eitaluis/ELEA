import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import fs from 'node:fs/promises';
const out='assets/animals/birds/';
const cat=JSON.parse(await fs.readFile(out+'catalog.json','utf8'));
await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
for(const m of cat.models){
 const doc=await io.read(out+m.file);
 await doc.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:.20,error:.04,lockBorder:false}));
 await io.write(out+m.lodFile,doc);
}
