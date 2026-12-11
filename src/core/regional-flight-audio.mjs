// Original synthesis and shared audio scheduling; no recordings or borrowed scores.
const TAU=2*Math.PI,clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const fract=n=>n-Math.floor(n);
const sr=16000;
const score={
 palancar:{bar:3.7,chords:[[45,52,57,60],[41,48,53,57],[43,50,55,59],[45,52,57,60],[48,55,60,64],[43,50,55,59],[41,48,53,57],[45,52,57,60]],
 notes:[[0,69],[1.05,64],[2.34,67],[3.13,64],[4.42,60],[5.34,57],[6.33,60],[7.05,64],[8.17,67],[9.14,71],[10.08,69],[11.75,64],[12.62,62],[13.88,60],[15.05,57],[16.45,60],[17.35,64],[18.60,67],[19.67,64],[21.33,62],[22.42,60],[23.85,57],[25.02,60],[26.50,64],[27.78,62],[28.76,57]]},
 forest:{bar:4.3,chords:[[50,57,62,64],[48,55,60,62],[47,54,59,62],[45,52,57,62],[50,57,62,66],[48,55,60,64],[47,54,59,62],[50,57,62,64]],
 notes:[[.5,74],[2.4,81],[5.75,76],[8.26,74],[9.6,71],[12.1,76],[15.28,74],[17.35,69],[18.97,74],[20.6,78],[23.98,76],[26.35,79],[29.2,74],[31.78,69],[33.77,64]]}
};
export function regionalMusicZone(id,sector){
 if(sector==="unavailable")return null;
 if(sector==="forest")return "forest";
 if(sector==="palancar")return "palancar";
 if(sector==="corridor")return null;
 if(id==="du-weldenvarden-west"||id==="du-weldenvarden")return "forest";
 if(id==="palancar"||id==="carvahall"||id==="vale-palancar")return "palancar";
 return null;
}
function seeded(seed){return()=>{seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/2147483648-1;};}
function normalization(data,peak){let max=0;for(const x of data)max=Math.max(max,Math.abs(x));if(max>0)for(let i=0;i<data.length;i++)data[i]*=peak/max;return data;}
const freq=midi=>440*2**((midi-69)/12);
export function buildRegionalMusic(zone){
 const s=score[zone];if(!s)return null;
 const forest=zone==="forest",n=Math.round(sr*s.bar*s.chords.length),samples=new Float32Array(n);
 // The notes and their tails wrap across the seam, rather than restart on a cut.
 function put(scoreTime,note,kind,amplitude){
   const f=freq(note),isPad=kind===0,isPic=kind===1,total=isPad?s.bar+2.4:forest?2.7:1.39;
   const at=(Math.round(scoreTime*sr)+n)%n,a=Math.floor(total*sr),theta=TAU*f/sr;
   for(let i=0;i<a;i++){
    const t=i/sr,ang=theta*i;
    const slope=isPad?Math.min(1,t/.86)*Math.min(1,(total-t)/1.3):Math.min(1,t/(forest?.12:isPic?.012:.03))*Math.exp(-t*(forest?1.37:3.4))*Math.min(1,(total-t)/.16);
    const signal=isPad
     ?Math.sin(ang)+.11*Math.sin(2*ang+.29*Math.sin(t*4.2))+.15*Math.sin(ang*1.0025+t*.4)
     :Math.sin(ang+.14*Math.sin(t*9))+.31*Math.exp(-t*4)*Math.sin(2*ang)+.10*Math.exp(-t*7)*Math.sin(3*ang);
    samples[(at+i)%n]+=amplitude*signal*slope;
   }
 }
 for(const [i,chord] of s.chords.entries()){
   for(const [j,note] of chord.entries()){
    put(i*s.bar-.38,note,0,(forest?.025:.017)*(j===0?.83:1));
    if(!forest&&j<3)put(i*s.bar+j*.36,note+12,2,.018);
   }
 }
 for(const [t,note] of s.notes)put(t,note,1,forest?.039:.050);
 const dry=samples.slice();
 const echo=[Math.round(sr*(forest?.38:.19)),Math.round(sr*(forest?.73:.41))];
 for(let i=0;i<n;i++)samples[i]+=.22*dry[(i+n-echo[0])%n]+.075*dry[(i+n-echo[1])%n];
 return {rate:sr,samples:normalization(samples,forest?.63:.65)};
}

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
 constructor({fetchTrack=globalThis.fetch}={}){this.fetchTrack=fetchTrack;this.pending=new Map();this.failed=new Set();this.disposed=false;this.zone=null;this.playing=false;this.music=null;this.outgoing=null;this.musicCache=new Map();this.foleyCache=new Map();this.wind=null;this.voices=new Set();this.totals={wingbeat:0,takeoff:0,land:0};this.lastEffect="none";this.airGain=0;this.prior=null;}
 motionReset(){this.prior=null;}
 setPlaying(value,c){this.playing=!!value;if(this.playing)return;this.motionReset(); if(!c)return;if(this.music){target(this.music.gain.gain,0,c,.12);this.music.level=undefined;}if(this.outgoing)target(this.outgoing.gain.gain,0,c,.12);if(this.wind)target(this.wind.gain.gain,0,c,.12);this.airGain=0;}
 _loadMusic(c,zone){
  if(this.pending.has(zone)||this.failed.has(zone))return;
  const url=new URL("../../assets/audio/score/regional-"+zone+".mp3",import.meta.url);
  this.pending.set(zone,(async()=>{
   try{
    const load=this.fetchTrack,response=await load(url);
    if(!response.ok)throw new Error("audio "+response.status);
    const bytes=await response.arrayBuffer();if(this.disposed)return;
    const track=await c.decodeAudioData(bytes);if(!this.disposed)this.musicCache.set(zone,track);
   }catch{if(!this.disposed)this.failed.add(zone);}
   finally{this.pending.delete(zone);}
  })());
 }
 _newMusic(c,bus,zone,b){
  const source=c.createBufferSource(),gain=c.createGain();source.buffer=b;source.loop=true;gain.gain.value=0;
  // Chromium decodes the LAME gapless metadata; some WebKit decoders retain these PCM padding frames.
  const nominal=score[zone].bar*score[zone].chords.length, lead=b.duration-nominal>.02?1105/32000:0;
  source.loopStart=lead;source.loopEnd=Math.min(b.duration,lead+nominal);
  source.connect(gain);gain.connect(bus);
  const record={source,gain,zone};
  source.onended=()=>{source.disconnect();gain.disconnect();if(this.outgoing===record)this.outgoing=null;};
  source.start(0,lead);return record;
 }
 updateMusic(c,bus,zone,{indoors=false,airborne=false,muted=false}={}){
  if(!this.playing||!bus)return;
  zone=Object.hasOwn(score,zone)?zone:null;
  if(zone!==this.zone){
   stop(this.outgoing,c.currentTime);this.outgoing=this.music;this.music=null;this.zone=zone;
   if(this.outgoing){target(this.outgoing.gain.gain,0,c,.55);stop(this.outgoing,c.currentTime+2.2);}
  }
  if(!this.music&&zone&&!muted){const ready=this.musicCache.get(zone);if(ready)this.music=this._newMusic(c,bus,zone,ready);else this._loadMusic(c,zone);}
  const level=(indoors?.046:airborne?.064:.092)*(zone==="forest"?.88:1);
  if(this.music&&(level!==this.music.level||muted!==this.music.muted)){
   target(this.music.gain.gain,muted?0:level,c,.55);this.music.level=level;this.music.muted=muted;
  }
 }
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
 snapshot(){return {zone:this.zone,musicVoices:Number(!!this.music)+Number(!!this.outgoing),musicLoaded:[...this.musicCache.keys()],musicFailed:[...this.failed],flightWind:this.airGain,movementCues:{...this.totals},lastMovementCue:this.lastEffect};}
 dispose(c){
  this.disposed=true;
  stop(this.music,c?.currentTime);stop(this.outgoing,c?.currentTime);stop(this.wind,c?.currentTime);
  for(const voice of this.voices)stop(voice,c?.currentTime);
  this.wind?.source.disconnect();this.wind?.lo.disconnect();this.wind?.hi.disconnect();this.wind?.gain.disconnect();this.wind?.panner?.disconnect();this.wind=null;this.music=null;this.outgoing=null;
  this.musicCache.clear();this.foleyCache.clear();this.prior=null;this.voices.clear();
 }
}
