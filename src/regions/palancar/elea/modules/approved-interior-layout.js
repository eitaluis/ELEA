// Approved source assets only; positioning is a production interpretation.
export const TAVERN_STORAGE=[
 {key:"barrel",x:-5.65,z:-4.10,y:0,limits:[.70,.90,.71],yaw:0,solid:true},
 {key:"barrel",x:-4.65,z:-4.10,y:0,limits:[.70,.90,.71],yaw:.08,solid:true},
 {key:"barrel",x:-5.75,z:-.85,y:0,limits:[.70,.90,.71],yaw:.32,solid:true}
];
export const FORGE_TOOLS=[{key:"hammer",x:-1.65,z:-.55,y:.84,limits:[.32,.16,.32],yaw:.6}];
export const BARN_STORAGE=[
 {key:"barrel",x:3.75,z:-2.90,y:0,limits:[.70,.90,.71],yaw:0,solid:true},
 {key:"sack",x:2.75,z:-2.90,y:0,limits:[.46,.63,.46],yaw:.12,solid:true},
 {key:"sack",x:1.95,z:-2.90,y:0,limits:[.46,.63,.46],yaw:.36,solid:true},
 {key:"basket",x:.95,z:-2.90,y:0,limits:[.46,.45,.46],yaw:0,solid:true}
];
export function homeStorage(id,w,d){
 const chestX=-w*.30,chestZ=d*.19;
 const basket={key:"basket",x:chestX,z:chestZ,y:.74,limits:[.43,.38,.43],yaw:0};
 const sack={key:"sack",x:-w/2+.65,z:d/2-.72,y:0,limits:[.46,.63,.46],yaw:.22,solid:true};
 switch(id){
 case "carvahall-home-west":return [basket];
 case "carvahall-home-east":return [{key:"hammer",x:chestX,z:chestZ,y:.74,limits:[.32,.16,.32],yaw:1.1}];
 case "carvahall-home-south":return [sack,{...basket,yaw:.25}];
 case "carvahall-home-northwest":return [{...basket,yaw:Math.PI/2}];
 case "carvahall-home-southeast":return [{...sack,yaw:-.3}];
 default:return [];
 }
}
export function footprint(p){const [w,,d]=p.limits,c=Math.abs(Math.cos(p.yaw||0)),s=Math.abs(Math.sin(p.yaw||0));return [w*c+d*s,w*s+d*c];}
