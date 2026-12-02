// Temporary technical site plan; not canonical measurements or final architecture.
const smooth=(a,b,v)=>{let q=Math.max(0,Math.min(1,(v-a)/(b-a)));return q*q*(3-2*q);};
export function therinsfordGrade(x,z,y,road,river,halfWidth,grade){
 if(z<26760||z>27160)return y;
 const off=road-x;
 const mask=smooth(26760,26800,z)*(1-smooth(27110,27160,z))*smooth(8,16,off)*(1-smooth(128,150,off))*smooth(halfWidth+7,halfWidth+15,Math.abs(x-river));
 return y+(grade(z)+.20+.006*off+.20*Math.sin(z*.025)-y)*mask;
}
export function therinsfordPlan(roadX){
 const at=(offset,z)=>[roadX(z)-offset,z];
 const lots=[
 ["mill","Moinho de Dempton",32,26830,13,12],
 ["home-01","Residência",46,26856,9,8],["home-02","Residência",87,26825,10,8],["home-03","Residência",28,26876,9,7],
 ["home-04","Residência",88,26864,11,8],["home-05","Residência",43,26895,8,8],["home-06","Residência",83,26894,9,7],
 ["home-07","Residência",34,26946,10,8],["home-08","Residência",86,26945,9,8],["home-09","Residência",42,26982,9,7],
 ["home-10","Residência",91,26980,11,8],["home-11","Residência",33,27023,9,7],["home-12","Residência",80,27020,10,9],
 ["home-13","Residência",42,27049,10,8],["home-14","Residência",88,27050,8,7],
 ["stable","Celeiro/estábulo de Haberth",86,27098,18,24],
 ["smith","Forja de Therinsford",40,27098,11,9]
 ].map(([id,label,offset,z,w,depth],i)=>({id:"therinsford-"+id,label,position:at(offset,z),w,depth,offset,yaw:(i%3-1)*.075}));
 const paths=[
 {id:"inner-lane",points:Array.from({length:151},(_,i)=>at(60,26805+i*2)),width:2.2},
 {id:"outer-lane",points:Array.from({length:151},(_,i)=>at(116,26805+i*2)),width:1.9},
 ...[26915,27075].map(z=>({id:"cross-"+z,points:Array.from({length:59},(_,i)=>at(i*2,z)),width:2.0}))
 ];
 return {lots,paths,square:at(60,26915),status:"technical-site-plan"};
}
