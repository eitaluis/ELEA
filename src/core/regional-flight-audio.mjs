// Dragon foley and wind. Regional music is not included in this pilot.
const TAU=2*Math.PI,clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const fract=n=>n-Math.floor(n);
const sr=16000;
function seeded(seed){return()=>{seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/2147483648-1;};}
function normalization(data,peak){let max=0;for(const x of data)max=Math.max(max,Math.abs(x));if(max>0)for(let i=0;i<data.length;i++)data[i]*=peak/max;return data;}
export function buildDragonFoley(kind){
 const isWing=kind==="wingbeat",landing=kind==="land",dur=isWing?.58:landing?.64:.78;
 const out=new Float32Array(Math.round(sr*dur)),random=seeded(isWing?9832:landing?930:12027);
 let slow=0,mid=0,p=0,p2=0;
 for(let i=0;i<out.length;i++){
   const t=i/sr,v=random();slow+=.031*(v-slow);mid+=.148*(v-mid);
   const thumpEnv=Math.min(1,t/.046)*Math.exp(-t*(isWing?10.6:landing?9.0:7.1));
   const clothEnv=Math.min(1,t/(isWing?.103:.177))*Math.exp(-t*(isWing?5.2:landing?6.1:3.1));
   const br=Math.exp(-(((t-(landing?.095:.18))/ .073)**2));
   p+=TAU*((landing?86:isWing?79:68)-48*Math.min(1,t/.45))/sr;
   p2+=TAU*(130-65*Math.min(1,t/.42))/sr;
   out[i]=(Math.sin(p)*.245+Math.sin(p2)*.09+slow*.78)*thumpEnv
    +(mid-slow)*1.20*clothEnv+(v-mid)*br*(landing?.185:.075);
   out[i]*=Math.min(1,(dur-t)/.065);
 }
 return{rate:sr,samples:normalization(out,.68)};
}

export function wingCrossing(previous,next,threshold){
 if(!Number.isFinite(previous)||!Number.isFinite(next))return false;
 const progress=fract(next-previous);
 return progress>.00001&&progress<=.59&&fract(threshold-previous)>.00001&&fract(threshold-previous)<=progress;
}

function makeBuffer(c,data){const b=c.createBuffer(1,data.samples.length,data.rate);b.getChannelData(0).set(data.samples);return b;}
const stop=(obj,when)=>{try{obj?.source.stop(when);}catch{}};
const target=(param,value,c,tau)=>{param.cancelScheduledValues?.(c.currentTime);param.setTargetAtTime(value,c.currentTime,tau);};

export class RegionalFlightAudio{
 constructor(){this.playing=false;this.foleyCache=new Map();this.wind=null;this.voices=new Set();this.totals={wingbeat:0,takeoff:0,land:0};this.lastEffect="none";this.airGain=0;this.prior=null;}
 motionReset(){this.prior=null;}
 setPlaying(value,c){this.playing=!!value;if(this.playing)return;this.motionReset();if(c&&this.wind)target(this.wind.gain.gain,0,c,.12);this.airGain=0;}
 _wind(c,bus,noise,panner){
  const source=c.createBufferSource(),lo=c.createBiquadFilter(),hi=c.createBiquadFilter(),gain=c.createGain();
  source.buffer=noise;source.loop=true;lo.type="lowpass";lo.frequency.value=720;hi.type="highpass";hi.frequency.value=105;
  gain.gain.value=0;source.connect(lo);lo.connect(hi);hi.connect(gain);gain.connect(panner||bus);if(panner)panner.connect(bus);source.start();
  source.onended=()=>{source.disconnect();lo.disconnect();hi.disconnect();gain.disconnect();panner?.disconnect();};
  return {source,lo,hi,gain,panner};
 }
 _cue(c,bus,kind,intensity,pannerFactory){
  if(this.voices.size>=4)return;
  let b=this.foleyCache.get(kind);if(!b){b=makeBuffer(c,buildDragonFoley(kind));this.foleyCache.set(kind,b);}
  const source=c.createBufferSource(),gain=c.createGain(),panner=pannerFactory?.();
  source.buffer=b;source.playbackRate.value=kind==="wingbeat"?.94+.11*intensity:1;
  gain.gain.value=(kind==="wingbeat"?.27:kind==="land"?.25:.2)*(.67+.33*intensity);
  source.connect(gain);gain.connect(panner||bus);if(panner)panner.connect(bus);
  const t={source,gain,panner};this.voices.add(t);
  source.onended=()=>{this.voices.delete(t);source.disconnect();gain.disconnect();panner?.disconnect();};
  source.start();this.totals[kind]++;this.lastEffect=kind;
 }
 updateDragon(c,bus,noise,dragon,{speed=0,positionNode,pannerFactory,recorded=false,muted=false}={}){
  const active=!!dragon&&this.playing&&!muted&&!!bus;const air=active&&dragon.airborne===true;
  const flight=air&&["airborne","braking"].includes(dragon.phase)&&["fly","hover"].includes(dragon.animation);
  const intensity=clamp((speed-3)/58);
  if(air&&!recorded&&noise&&this.wind&&!!this.wind.panner===!!dragon.mounted){stop(this.wind,c.currentTime);this.wind=null;}
  if(air&&!recorded&&noise&&!this.wind)this.wind=this._wind(c,bus,noise,dragon.mounted?null:pannerFactory?.(dragon.position,100));
  this.airGain=air&&!recorded?(.013+.12*intensity)*(dragon.animation==="hover"?.68:dragon.animation==="glide"?.72:1):0;
  if(this.wind){if(active&&dragon.position&&this.wind.panner)positionNode?.(this.wind.panner,dragon.position);
   this.wind.gain.gain.setTargetAtTime(this.airGain,c.currentTime,.23);
   this.wind.lo.frequency.setTargetAtTime(620+780*intensity,c.currentTime,.27);
  }
  const prior=this.prior;
  if(active&&prior&&prior.id===dragon.actorId){
   const create=dragon.mounted?null:()=>pannerFactory?.(dragon.position,100);
   if(dragon.phase==="takeoff"&&prior.phase==="grounded")this._cue(c,bus,"takeoff",intensity,create);
   if(dragon.phase==="grounded"&&prior.phase==="landing")this._cue(c,bus,"land",intensity,create);
   if(flight&&prior.flight&&prior.animation===dragon.animation&&wingCrossing(prior.cycle,dragon.cycle,dragon.downstroke??.38))
    this._cue(c,bus,"wingbeat",clamp(intensity*.75+(dragon.animation==="hover"?.12:.30)),create);
  }
  this.prior=active?{id:dragon.actorId,flight,animation:dragon.animation,phase:dragon.phase,cycle:dragon.cycle}:null;
 }
 snapshot(){return {flightWind:this.airGain,movementCues:{...this.totals},lastMovementCue:this.lastEffect};}
 dispose(c){
  stop(this.wind,c?.currentTime);
  for(const voice of this.voices)stop(voice,c?.currentTime);
  this.wind?.source.disconnect();this.wind?.lo.disconnect();this.wind?.hi.disconnect();this.wind?.gain.disconnect();this.wind?.panner?.disconnect();this.wind=null;
  this.foleyCache.clear();this.prior=null;this.voices.clear();
 }
}
