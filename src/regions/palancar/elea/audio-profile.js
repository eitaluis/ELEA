import {bridgeSpan} from "./modules/south-palancar.js";
import {roadX,riverX,riverHalfWidth,surfaceWeights} from "./modules/topography.js";

// Local acoustic metadata only. ELEA owns audio rendering, gesture-unlock and actor cues.
// Production interpretation: classification is derived from the current terrain layout.
export const CARVAHALL_AUDIO_PROFILE={
  version:"technical-soundscape-1",
  surfaceAt(x,z,room=null){
    if(room){
      const kind=String(room.kind||"");
      if(kind.includes("forge")||kind.includes("tavern")||kind.includes("butcher")||kind.includes("house")||kind.includes("residential"))return "wood";
      return "wood";
    }
    if(Math.abs(x-roadX(z))<3.4)return bridgeSpan(z)?"wood":"gravel";
    const distance=Math.abs(x-riverX(z));
    if(distance<riverHalfWidth(z)+6)return "gravel";
    const [soil,forest,bank,cliff]=surfaceWeights(x,z);
    if(cliff>.58)return "stone";
    if(bank>.62)return "gravel";
    if(forest>.50)return "grass";
    return soil>.60?"dirt":"grass";
  },
  waterAt(x,z,y){
    const nearZ=z<-655&&z>-850;
    const sourceX=riverX(z);
    if(Math.abs(x-sourceX)>125)return null;
    // Sources are the Anora corridor; waterfall roar increases near Igualda.
    return {x:sourceX,y,z,waterfall:nearZ};
  }
};
