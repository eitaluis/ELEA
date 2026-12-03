import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {validateHostedRelease,verifyHostedReviewPack} from "../src/regions/palancar/west-encounters/hosted-format.mjs";
import {prepareWestEncounterLayout} from "../src/regions/palancar/west-encounters/scene-layout.mjs";
import {RoomError} from "./room.mjs";
export async function createHostedEncounters({directory=fileURLToPath(new URL("../data/west-encounters/",import.meta.url))}={}){
 const release=JSON.parse(await readFile(directory+"/release.json","utf8")),pack=validateHostedRelease(release);
 if(!pack)return null;
 const bytes=await readFile(directory+"/pack.bin");
 const parts=await verifyHostedReviewPack(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 const models=new Map(parts.map(p=>[p.species.id,Buffer.from(p.bytes)]));
 const layout=prepareWestEncounterLayout();if(!layout.validated)throw Error("Hosted encounter layout invalid");
 return {list:()=>({...pack,layout}),load(id){if(!models.has(id))throw new RoomError(404,"Modelo indisponível.");return models.get(id);}};
}
