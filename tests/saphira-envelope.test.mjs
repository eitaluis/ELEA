import assert from "node:assert/strict";
import {summarizePoseBounds} from "../src/player/saphira-envelope.js";
const a=summarizePoseBounds([{min:[-3,-1,-4],max:[3,2,4]}]);assert.equal(a.sampledRadius,5);assert.equal(a.safetyRadius,36);
const b=summarizePoseBounds([{min:[-40,0,-30],max:[1,5,1]},{min:[-1,-2,-1],max:[2,6,2]}]);assert.equal(b.safetyRadius,52);assert.equal(b.height,8);assert.equal(summarizePoseBounds([]),null);assert.equal(summarizePoseBounds([{min:[1,0,0],max:[0,1,1]}]),null);assert.equal(summarizePoseBounds([{min:[0,NaN,0],max:[1,1,1]}]),null);console.log("Sampled envelope conservatively preserves minimum clearance.");
