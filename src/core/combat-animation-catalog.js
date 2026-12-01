// Retargeted to the five current Ara GLB rigs. Source: Quaternius UAL1 Standard, CC0.
const clipURL=key=>new URL("../../assets/animations/combat/"+key+".json.gz?v=reactive-animations-20261201i",import.meta.url).href;
export const COMBAT_CLIP_URLS=Object.freeze({eragon:clipURL("eragon"),workerMale:clipURL("workerMale"),adultFemale:clipURL("adultFemale"),elderFemale:clipURL("elderFemale"),youngFemale:clipURL("youngFemale")});

// Separately validated action pack, not locomotion. Keep the original GLB movement.
const workURL=key=>new URL("../../assets/animations/work/"+key+".json.gz?v=work-actions-20261201a",import.meta.url).href;
export const WORK_CLIP_URLS=Object.freeze({eragon:workURL("eragon"),workerMale:workURL("workerMale"),adultFemale:workURL("adultFemale"),elderFemale:workURL("elderFemale"),youngFemale:workURL("youngFemale")});
