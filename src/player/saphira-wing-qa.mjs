// Exact browser-local candidates. No private-server authorization is granted here.
export const LOCAL_WING_QA=Object.freeze([
 Object.freeze({version:"V17",bytes:6025888,joints:13,idle:"V17_Ground_Idle",flex:"V17_Wing_Check",radius:38,sha256:"1f473144413a45e519a72de8c7612c0a95e2cbf7f34bedaa819b30aa090f4991"}),
 Object.freeze({version:"V18",bytes:8936984,joints:25,idle:"V17_Ground_Idle",flex:"V18_Finger_Flex_QA",radius:38,sha256:"ba8b1efa70512e99f377787929f6e0b1cca2390660eb87c2aacb34071f3af226"})
]);
export function selectLocalWingQA(description,bytes,allow){
 if(!allow||description.skins?.length!==1)return null;
 return LOCAL_WING_QA.find(c=>bytes===c.bytes&&description.skins[0].joints?.length===c.joints&&[c.idle,c.flex].every(n=>description.animations?.some(a=>a.name===n)))||null;
}
export function localWingQAChecksum(candidate,hex){return !!candidate&&candidate.sha256===hex;}
