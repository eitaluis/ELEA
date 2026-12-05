// Exact browser-local candidates. No private-server authorization is granted here.
export const LOCAL_WING_QA=Object.freeze([
 Object.freeze({version:"V17",bytes:6025888,joints:13,idle:"V17_Ground_Idle",flex:"V17_Wing_Check",radius:38,sha256:"1f473144413a45e519a72de8c7612c0a95e2cbf7f34bedaa819b30aa090f4991"}),
 Object.freeze({version:"V18",bytes:8936984,joints:25,idle:"V17_Ground_Idle",flex:"V18_Finger_Flex_QA",radius:38,sha256:"ba8b1efa70512e99f377787929f6e0b1cca2390660eb87c2aacb34071f3af226"})
]);
export const LOCAL_V24_QA=Object.freeze({version:"V24",bytes:12407212,joints:41,idle:"V17_Ground_Idle",flex:"V18_Finger_Flex_QA",radius:38,sha256:"34b950263faf2256f90b6beeeb96b311f745ca53119500a3dc1c5a91857e2894",clips:Object.freeze({idle:"V17_Ground_Idle",walk:"V22_Walk_4Beat_QA","mount-left":"V24_Chest_Neck_Assist_Left_QA","mount-right":"V24_Chest_Neck_Assist_Right_QA",wings:"V18_Finger_Flex_QA"})});
// Exact user-approved Black Dragon candidate: browser-only, no server authorization.
export const LOCAL_BLACK_DRAGON_V6_QA=Object.freeze({"version":"BlackDragonV6","bytes":19446040,"joints":167,"idle":"Idle","radius":36,"sha256":"597e85936ba432434939311dcc4a7747655c45624b1ec8fb511698fab12107d8",clips:Object.freeze({"idle":"Idle","fly":"Fly","glide":"Glide","hover":"Hover","assist":"Mount_Assist"})});
// V7 preserves V6 byte regions and appends BGE motion studies. Explicit local opt-in only.
export const LOCAL_BLACK_DRAGON_V7_QA=Object.freeze({...{"version":"BlackDragonV7","bytes":24941344,"joints":167,"idle":"Idle","radius":36,"sha256":"975632da0389aa90d8647cd40875fce153b00f59e6acca843128c3b487faf9dc"},clips:Object.freeze({"idle":"Idle","fly":"Fly","glide":"Glide","hover":"Hover","assist":"Mount_Assist","wings":"BGE_Wing_Flex_QA","fold":"BGE_Wing_Fold_QA","walk":"BGE_Walk_IK_QA","run":"BGE_Run_IK_QA","fire":"BGE_Fire_Pose_QA","jaw":"BGE_Jaw_QA","neck":"BGE_Neck_QA","tail":"BGE_Tail_QA","claw":"BGE_Claw_QA","foot":"BGE_Foot_QA","brow":"BGE_Brow_QA","tongue":"BGE_Tongue_QA","muzzle":"BGE_Muzzle_QA","digit":"BGE_Digit_QA","knee":"BGE_Knee_QA","body":"BGE_Body_QA"})});
export function selectLocalWingQA(description,bytes,allow,allowV24=false,allowBlackDragonV6=false,allowBlackDragonV7=false){
 if(!allow||description.skins?.length!==1)return null;
 if(allowBlackDragonV7&&bytes===LOCAL_BLACK_DRAGON_V7_QA.bytes&&description.skins[0].joints?.length===LOCAL_BLACK_DRAGON_V7_QA.joints&&description.animations?.length===Object.keys(LOCAL_BLACK_DRAGON_V7_QA.clips).length&&Object.values(LOCAL_BLACK_DRAGON_V7_QA.clips).every(n=>description.animations.some(a=>a.name===n)))return LOCAL_BLACK_DRAGON_V7_QA;
 if(allowBlackDragonV6&&bytes===LOCAL_BLACK_DRAGON_V6_QA.bytes&&description.skins[0].joints?.length===LOCAL_BLACK_DRAGON_V6_QA.joints&&Object.values(LOCAL_BLACK_DRAGON_V6_QA.clips).every(n=>description.animations?.some(a=>a.name===n)))return LOCAL_BLACK_DRAGON_V6_QA;
 if(allowV24&&bytes===LOCAL_V24_QA.bytes&&description.skins[0].joints?.length===LOCAL_V24_QA.joints&&Object.values(LOCAL_V24_QA.clips).every(n=>description.animations?.some(a=>a.name===n)))return LOCAL_V24_QA;
 return LOCAL_WING_QA.find(c=>bytes===c.bytes&&description.skins[0].joints?.length===c.joints&&[c.idle,c.flex].every(n=>description.animations?.some(a=>a.name===n)))||null;
}
export function localWingQAChecksum(candidate,hex){return !!candidate&&candidate.sha256===hex;}
