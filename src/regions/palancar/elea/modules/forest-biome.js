// Production interpretation: deterministic continuous woodland, not surveyed canonical geography.
const smooth=(a,b,v)=>{let t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
function hash(x,z){let n=Math.imul(x,374761393)^Math.imul(z,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function noise(x,z){const a=Math.floor(x),b=Math.floor(z),u=smooth(0,1,x-a),v=smooth(0,1,z-b);return (hash(a,b)*(1-u)+hash(a+1,b)*u)*(1-v)+(hash(a,b+1)*(1-u)+hash(a+1,b+1)*u)*v;}
export function forestBiome(x,z,y,s,riverCenter,riverWidth){
 const d=Math.abs(x-riverCenter)-riverWidth,ax=Math.abs(x);
 if(d<3.5||s>1.02||y>1180)return {zone:"open",density:0};
 const patch=.65*noise(x/93,z/93)+.35*noise(x/31+81,z/31-26),edge=82+23*(patch-.5);
 const alpine=1-smooth(900,1180,y),slope=1-smooth(.62,1.02,s);
 let zone="open",density=0;
 if(z<-870&&y>=790&&ax<430){zone="upper";density=(.66+.31*patch)*alpine*slope;}
 else if(z>-650&&z<-320&&d>24&&ax>65){zone="ravine";density=(.77+.20*patch)*(1-smooth(465,650,y))*slope;}
 else if(x<riverCenter&&d<32){zone="riparian";density=(.64+.30*patch)*slope;}
 else if(ax>edge&&y<900){zone=ax>170?"slope":"edge";density=(zone==="slope"?(.63+.34*patch):(.35+.48*patch)*smooth(edge,132,ax))*(1-smooth(570,900,y))*slope;}
 else if(ax>400&&z<-650){zone="outer";density=(.58+.36*patch)*alpine*slope;}
 return {zone,density:Math.max(0,Math.min(1,density*(.76+.24*smooth(.17,.44,patch))))};
}
// Land-use masks are shared by the terrain shading and tree placement.
// The farm's fixed surveyed-in-game anchor is the existing ten-mile interpretation.
export const FARM_FIELD_Z=16065.389976686884;
export function regionalFieldMask(x,z,road,river,w,farmZ=FARM_FIELD_Z){
 if(x>=-50&&x<=-15&&z>=farmZ+50&&z<=farmZ+200)return 1;
 if(z>=26000&&z<=26550){const k=Math.floor((z-26000)/130),xc=road+55+(k%2)*30;return Math.abs(x-xc)<26&&Math.abs(z-(26000+k*130+65))<44?1:0;}
 if(z<250||z>12500)return 0;
 const k=Math.floor((z-250)/380),center=250+k*380+130,side=k%3===0?-1:1,xc=side===1?65+20*Math.sin(k*2.1):-115-14*Math.sin(k);
 return Math.abs(x-xc)<29&&Math.abs(z-center)<64&&Math.abs(x-river)>w+8?1:0;
}
export function regionalForestBiome(x,z,y,s,river,w,road){
 const dw=Math.abs(x-river)-w,dr=Math.abs(x-road);
 if(dw<3.5||dr<12||s>1.02||y>1180||regionalFieldMask(x,z,road,river,w)||
 (x>-55&&x<10&&Math.abs(z-FARM_FIELD_Z)<245)||
 (z>=26745&&z<=27160&&x<river-12&&x>river-180))return {zone:"open",density:0};
 if(z<750)return forestBiome(x,z,y,s,river,w);
 const patch=.62*noise(x/105,z/105)+.38*noise(x/39+29,z/39-71);
 const slope=1-smooth(.62,1.02,s),alpine=1-smooth(760,1180,y);
 const flank=smooth(85+30*(patch-.5),230,Math.abs(x-road));
 const farm=1-smooth(300,1100,Math.abs(z-FARM_FIELD_Z)),southGrove=smooth(27160,27410,z)*(1-smooth(28200,29000,z));
 const southern=smooth(29000,31200,z),plain=smooth(34500,36000,z);
 const riverBelt=1-smooth(20+10*farm,42+26*farm,dw);
 const forestFlank=flank*(.55+.36*patch)*(1-.48*southern);
 const farmForest=farm*smooth(36,100,dr)*(.68+.25*patch);
 const villageGrove=southGrove*smooth(20,55,dr)*(.64+.26*patch);
 const riparian=riverBelt*(.73+.22*patch);
 const pass=southern*(1-plain)*smooth(22,95,dr)*(.20+.32*patch);
 const meadow=.11*smooth(.73,.94,patch)*smooth(18,65,dr)*(1-southern);
 let density=Math.max(forestFlank,farmForest,villageGrove,riparian,pass,meadow)*slope*alpine;
 density*=1-.78*plain;
 const n=forestBiome(x,z,y,s,river,w),blend=smooth(750,1350,z);
 density=n.density*(1-blend)+density*blend;
 let zone=riparian>=Math.max(forestFlank,farmForest,villageGrove,pass)&&riverBelt>.1?"riparian":farmForest>forestFlank&&farmForest>=villageGrove?"garrow-woods":villageGrove>forestFlank?"therinsford-woods":southern>.6?"utgard-pass":flank>.55?"slope":"edge";
 return {zone,density:Math.max(0,Math.min(1,density))};
}
