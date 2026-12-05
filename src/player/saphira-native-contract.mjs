import {LOCAL_BLACK_DRAGON_V6_QA,LOCAL_BLACK_DRAGON_V7_QA} from "./saphira-wing-qa.mjs?v=black-dragon-v7-local-qa-v1";
// Shared V18 contract; no model bytes or credentials in this repository.
export const V18_NATIVE=Object.freeze({version:"V18",file:"Saphira_V18_rig_QA.glb",size:8936984,sha256:"ba8b1efa70512e99f377787929f6e0b1cca2390660eb87c2aacb34071f3af226",joints:25,idle:"V17_Ground_Idle",radius:38});
export function nativeVariant(value){if(value===undefined||value===""||value==="H12")return "H12";return ["V18","V24","BlackDragonV6","BlackDragonV7"].includes(value)?value:null;}

// Exact authorized private V24 visual; the explicit solo QA entry retains experimental actions.
export const V24_NATIVE=Object.freeze({version:"V24",file:"Saphira_V24_neck_mount_QA.glb",size:12407212,sha256:"34b950263faf2256f90b6beeeb96b311f745ca53119500a3dc1c5a91857e2894",joints:41,idle:"V17_Ground_Idle",walk:"V22_Walk_4Beat_QA",left:"V24_Chest_Neck_Assist_Left_QA",right:"V24_Chest_Neck_Assist_Right_QA",radius:38});

// Exact private opt-in; server additionally requires a separately pinned source revision.
export const BLACK_DRAGON_V6_NATIVE=Object.freeze({...LOCAL_BLACK_DRAGON_V6_QA,file:"Saphira_BlackDragon_V6_QA.glb",size:LOCAL_BLACK_DRAGON_V6_QA.bytes});

export const BLACK_DRAGON_V7_NATIVE=Object.freeze({...LOCAL_BLACK_DRAGON_V7_QA,file:"Saphira_V7_BGE_Movimentos_QA.glb",size:LOCAL_BLACK_DRAGON_V7_QA.bytes});
export const isBlackDragonFamily=version=>version==="BlackDragonV6"||version==="BlackDragonV7";
