// Shared spatial audio: approved CC0 Foley recordings with procedural fallback for missing categories.
import {RegionalFlightAudio} from "./regional-flight-audio.mjs?v=regional-flight-audio-qa1";
const clamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));
const point=value=>Array.isArray(value)?{x:+value[0]||0,y:+value[1]||0,z:+value[2]||0}:value;
const AUDIO_PROTOTYPE="recorded-biome-and-spatial-fauna";
const weatherBank={"weather.rain.open":"rain-open","weather.rain.leaves":"rain-leaves","weather.rain.shelter":"rain-shelter"};
const weatherBeds=Object.keys(weatherBank);
const thunderBank={"weather.thunder.distant":"thunder-distant","weather.thunder.rolling":"thunder-rolling"};
const dragonCues=new Set(["dragon.wingbeat","dragon.takeoff","dragon.land","dragon.step","dragon.breath","dragon.growl","dragon.roar","dragon.bite","dragon.fire"]);
const natureBank={"ambience.river":"river","ambience.waterfall":"waterfall","ambience.flock":"flock","ambience.wind":"wind","ambience.leaves":"leaves","ambience.forestBirds":"forest-birds"};
// Local actor vocalizations use conservative, distinct acoustic profiles.
const animalProfiles=Object.freeze({
  goat:{range:26,interval:[35,85],volume:.58},
  songbird:{range:39,interval:[35,85],volume:.49,diurnal:true,rainLimit:.65},
  hen:{range:18,interval:[24,60],volume:.36,diurnal:true,rainLimit:.85},
  rooster:{range:50,interval:[90,180],volume:.65,diurnal:true,rainLimit:.85},
  cow:{range:42,interval:[65,150],volume:.55},
  horse:{range:42,interval:[80,160],volume:.50},
  donkey:{range:48,interval:[90,180],volume:.48},
  deer:{range:30,interval:[120,240],volume:.32},
  owl:{range:80,interval:[50,120],volume:.42,nocturnal:true,rainLimit:.7},
  eagle:{range:95,interval:[100,210],volume:.40,diurnal:true,rainLimit:.65}
});
const bank={
  "footstep.human": ["footstep00","footstep01","footstep02","footstep03"].map(n=>"kenney/"+n),
  "footstep.human:stone": ["L1","L2","L3","R1","R2","R3"].map(n=>"fantozzi/Fantozzi-Stone"+n),
  "footstep.human:sand": ["L1","L2","L3","R1","R2","R3"].map(n=>"fantozzi/Fantozzi-Sand"+n),
  "interaction.door": ["doorOpen_1","doorOpen_2"].map(n=>"kenney/"+n),
  "interaction.furniture": ["creak1","creak2"].map(n=>"kenney/"+n),
  "movement.jump": ["cloth1","cloth2"].map(n=>"kenney/"+n),
  "animal.call:goat": Array.from({length:8},(_,i)=>"nature/goat-"+String(i+1).padStart(2,"0")),
  "animal.call:songbird": Array.from({length:8},(_,i)=>"nature/songbird-"+String(i+1).padStart(2,"0")),
  "animal.call:hen":["nature/hen-01","nature/hen-02","nature/hen-03","nature/hen-04","nature/hen-05"],
  "animal.call:rooster":["nature/rooster-01"],
  "animal.call:horse":["nature/horse-01"],
  "animal.call:cow":["nature/cow-01"],
  "animal.call:owl":["nature/owl-01","nature/owl-02"],
  "work.bellows": Array.from({length:8},(_,i)=>"work/bellows-"+String(i+1).padStart(2,"0")),
  "work.hammer.light":["work/hammer-light"],
  "work.hammer.heavy":["work/hammer-heavy"],
  "ambience.fire":["work/fire"]
};

export class WorldAudio {
  constructor(THREE,{mobile=false,regionalStudy=false}={}){
    this.THREE=THREE;
    this.mobile=mobile;
    this.regionalFlightAudio=regionalStudy?new RegionalFlightAudio():null;
    this.context=null;
    this.master=null;
    this.buses={};
    this.noise=null;
    this.beds={};
    this.profile=null;
    this.playing=false;
    this.muted=false;
    this.volume=.75;
    this.active=new Set();
    this.maxVoices=mobile?12:20;
    this.tracks=new Map();
    this.samples=new Map();
    this.sampleLoad=null;
    this.sampleFailures=[];
    this.lastSample=new Map();
    this.sampleEvents=0;
    this.temp=new THREE.Vector3();
    this.forward=new THREE.Vector3();
    this.elapsed=0;
    this.events=0;
    this.eventTypes={};
    this.animalClock=new Map();
    this.nextAnimalCall=0;
    this.callVoice=null;
    this.lastWaterPosition=null;
    this.stepVoices=new Map();
    this.workPhases=new Map();
    this.workCues={};
    this.dragonSerials=new Map();
    this.dragonPrior=null;
    this.dragonAudio={airborne:false,speed:0,airflow:0};
    this.workPosition=new THREE.Vector3();
    this.fireSource=null;
    this.recordedBeds=new Map();
    this.listenerRoom=null;
    this.acousticState={canopy:0,exposure:0,zone:"open"};
    this.nextAcousticSample=0;
    this.ambientLevels={wind:0,leaves:0,forestBirds:0,daylight:1};
    this.weatherLevels={rain:0,open:0,leaves:0,shelter:0};
    this.weatherLoad=null;
    this.thunderLoad=null;
    this.thunderVoice=null;
    this.lastThunderEvent=0;
    this.thunderEvents=0;
  }

  async unlock({deferSamples=false}={}){
    if(typeof window==="undefined")return false;
    if(!this.context){
      const AudioContext=window.AudioContext||window.webkitAudioContext;
      if(!AudioContext)return false;
      let context;
      try{context=new AudioContext({latencyHint:"interactive",...(this.mobile?{sampleRate:24000}:{})});}catch{context=new AudioContext({latencyHint:"interactive"});}
      this.context=context;
      this.master=context.createGain();
      this.master.gain.value=0;
      this.master.connect(context.destination);
      for(const [name,level] of Object.entries({ambience:.45,foley:.9,creatures:.55})){
        const bus=context.createGain();
        bus.gain.value=level;
        bus.connect(this.master);
        this.buses[name]=bus;
      }
      this.noise=context.createBuffer(1,context.sampleRate*2,context.sampleRate);
      let seed=7919;
      const data=this.noise.getChannelData(0);
      for(let i=0;i<data.length;i++){
        seed=(1664525*seed+1013904223)>>>0;
        data[i]=seed/2147483648-1;
      }
      this._createBed("wind",520,80);
      this._createBed("water",1850,220,true);
    }
    try{
      await this.context.resume();
      this._applyMaster();
      if(this.context.state==="running"&&!deferSamples)void this.startSamples();
      return this.context.state==="running";
    }catch{return false;}
  }

  startSamples(){
    if(!this.context)return Promise.resolve();
    if(!this.sampleLoad){
      this.sampleBankReady=false;
      this.sampleLoad=(this.mobile?this._loadBank().then(()=>this._loadNatureBank()):Promise.all([this._loadBank(),this._loadNatureBank()])).finally(()=>{this.sampleBankReady=true;});
    }
    return this.sampleLoad;
  }
  samplesReady(){return !this.context||this.sampleBankReady===true;}
  async _sampleYield(){if(this.mobile)await new Promise(resolve=>setTimeout(resolve,120));}
  _createBed(name,frequency,highpass,spatial=false){
    const c=this.context,source=c.createBufferSource(),lo=c.createBiquadFilter(),hi=c.createBiquadFilter(),gain=c.createGain();
    source.buffer=this.noise;
    source.loop=true;
    lo.type="lowpass";lo.frequency.value=frequency;
    hi.type="highpass";hi.frequency.value=highpass;
    gain.gain.value=0;
    source.connect(hi);hi.connect(lo);lo.connect(gain);
    let panner=null;
    if(spatial){
      panner=this._panner({x:0,y:0,z:0},90);
      gain.connect(panner);panner.connect(this.buses.ambience);
    }else gain.connect(this.buses.ambience);
    source.start();
    this.beds[name]={source,lo,hi,gain,panner};
  }

  _panner(position,range=24){
    const c=this.context,node=c.createPanner(),p=point(position);
    node.panningModel=this.mobile?"equalpower":"HRTF";
    node.distanceModel="inverse";
    node.refDistance=3;
    node.maxDistance=range;
    node.rolloffFactor=1.25;
    this._positionNode(node,p);
    return node;
  }

  _positionNode(node,p){
    if(node.positionX){
      node.positionX.value=p.x;node.positionY.value=p.y;node.positionZ.value=p.z;
    }else node.setPosition(p.x,p.y,p.z);
  }

  _applyMaster(){
    if(!this.context)return;
    const target=this.playing&&!this.muted?this.volume:0;
    this.master.gain.setTargetAtTime(target,this.context.currentTime,.075);
  }
  setPlaying(value){if(this.playing!==!!value)this.dragonPrior=null;this.playing=!!value;this.regionalFlightAudio?.setPlaying(this.playing,this.context);this._applyMaster();}
  setMuted(value){this.muted=!!value;this._applyMaster();}
  setVolume(value){this.volume=clamp(Number(value)||0,0,1);this._applyMaster();}
  setProfile(profile){this.profile=profile||null;this.resetTracking();}
  resetTracking(){this.dragonPrior=null;this.regionalFlightAudio?.motionReset();this.tracks.clear();this.animalClock.clear();this.workPhases.clear();this.nextAcousticSample=0;this.acousticState={canopy:0,exposure:0,zone:"open"};}
  async _loadBank(){
    const ids=[...new Set(Object.values(bank).flat())];
    let cursor=0;
    await Promise.all(Array.from({length:this.mobile?1:4},async()=>{
      while(cursor<ids.length&&this.context){
        const id=ids[cursor++];
        try{await this.registerSample(id,new URL("../../assets/audio/"+id+".ogg",import.meta.url).href);}
        catch{this.sampleFailures.push(id);}
        await this._sampleYield();
      }
    }));
  }
  async _loadNatureBank(){
    for(const [id,name] of Object.entries(natureBank)){
      if(!this.context)return;
      try{await this.registerSample(id,new URL("../../assets/audio/nature/"+name+".ogg",import.meta.url).href);}catch{this.sampleFailures.push(id);}
      await this._sampleYield();
    }
  }
  _hasCall(species){
    if(!species)return false;
    const key="animal.call:"+species;
    return this.samples.has(key)||(bank[key]||[]).some(id=>this.samples.has(id));
  }
  _selectSample(type,surface,species){
    // Sand and stone are distinct recordings; dirt/gravel are temporary material analogues.
    const material=surface==="dirt"?"sand":surface==="gravel"?"stone":surface;
    const keys=[species&&type+":"+species, type+":"+material,type].filter(Boolean);
    for(const key of keys){
      const candidates=(bank[key]||[]).filter(id=>this.samples.has(id));
      if(candidates.length){
        const available=candidates.filter(id=>id!==this.lastSample.get(key));
        const list=available.length?available:candidates;
        const id=list[Math.floor(Math.random()*list.length)];
        this.lastSample.set(key,id);
        return this.samples.get(id);
      }
      if(this.samples.has(key))return this.samples.get(key);
    }
    return null;
  }
  async registerSample(id,url){
    if(!this.context||typeof id!=="string"||!/^https?:|^\//.test(url))return false;
    const context=this.context;
    const response=await fetch(url,{mode:"cors"});
    if(!response.ok)throw new Error("Falha ao carregar sample "+id);
    const buffer=await context.decodeAudioData(await response.arrayBuffer());
    if(this.context!==context)return false;
    this.samples.set(id,buffer);
    if(id==="work/fire")this._installRecordedBed("ambience.fire",buffer);
    if(Object.hasOwn(natureBank,id)||weatherBeds.includes(id)||id==="dragon.airflow")this._installRecordedBed(id,buffer);
    return true;
  }

  _installRecordedBed(id,buffer){
    const c=this.context;
    if(!c||!buffer||buffer.duration<.5)return;
    const old=this.recordedBeds.get(id);
    if(old){try{old.source.stop();}catch{}old.source.disconnect();old.gain.disconnect();old.panner?.disconnect();old.filter?.disconnect();}
    const flock=id==="ambience.flock";
    const fire=id==="ambience.fire";
    const airflow=id==="dragon.airflow";
    const extra=fire||airflow||weatherBeds.includes(id)||id==="ambience.leaves"||id==="ambience.forestBirds";
    const bed=extra||flock?null:this.beds[id==="ambience.wind"?"wind":"water"];
    if(!bed&&!flock&&!extra)return;
    const source=c.createBufferSource(),gain=c.createGain();
    source.buffer=buffer;source.loop=true;gain.gain.value=0;
    const panner=flock||fire||airflow?this._panner({x:0,y:0,z:0},fire?18:airflow?100:65):null;
    const filter=id==="ambience.wind"||id==="weather.rain.open"?c.createBiquadFilter():null;
    if(filter){filter.type="lowpass";filter.frequency.value=2600;source.connect(filter);filter.connect(gain);}else source.connect(gain);
    gain.connect(panner||bed?.panner||this.buses.ambience);
    if(panner)panner.connect(this.buses.ambience);
    source.start();this.recordedBeds.set(id,{source,gain,buffer,panner,filter});
  }
  _mixBed(name,id,level,time){
    const fallback=this.beds[name];
    const recording=this.recordedBeds.get(id);
    fallback?.gain.gain.setTargetAtTime(recording?0:level,time,.4);
    for(const [key,bed] of this.recordedBeds){
      if(name==="wind"?key!=="ambience.wind":!["ambience.river","ambience.waterfall"].includes(key))continue;
      bed.gain.gain.setTargetAtTime(key===id?level:0,time,.4);
    }
  }

  _source(bus,position,range){
    const c=this.context,gain=c.createGain(),panner=position?this._panner(position,range):null;
    if(panner){gain.connect(panner);panner.connect(this.buses[bus]);}
    else gain.connect(this.buses[bus]);
    return {gain,panner};
  }

  emit(type,{position=null,surface="dirt",species=null,volume=1,actorId=null}={}){
    const c=this.context;
    if(!this.playing||!c||c.state!=="running"||this.active.size>=this.maxVoices)return false;
    const isStep=type==="footstep.human"||type==="footstep.animal";
    if(isStep&&actorId&&this.stepVoices.has(actorId))return false;
    const isCall=type==="animal.call";
    const isWork=type.startsWith("work.");
    // Work cues require a verified recording; never synthesize a tool strike.
    if(isWork&&!this.samples.has(type)&&!(bank[type]||[]).some(id=>this.samples.has(id)))return false;
    // Do not manufacture a vocalization for an animal without a species recording.
    if(isCall&&(!this._hasCall(species)||this.callVoice||this.elapsed<this.nextAnimalCall))return false;
    const isDragon=type.startsWith("dragon.");
    if(isDragon&&(!dragonCues.has(type)||!this.samples.has(type)&&!(bank[type]||[]).some(id=>this.samples.has(id))))return false;
    const bus=isCall||isDragon?"creatures":"foley";
    const range=isDragon?100:isCall?(animalProfiles[species]?.range||65):isStep?23:isWork?32:28;
    const {gain,panner}=this._source(bus,position,range);
    const now=c.currentTime,base=clamp(volume,0,1);
    const sample=this._selectSample(type,surface,species);
    const rate=isStep?.92+Math.random()*.04:isCall?.98+Math.random()*.04:.95+Math.random()*.10;
    const duration=sample?(isStep?Math.min(.28,sample.duration/rate):sample.duration/rate):isStep?.13:isCall?.78:isDragon?.48:type==="interaction.door"?.38:.24;
    const loudness=Math.max(.00001,(isStep?.075:isCall?.18:isDragon?.33:.21)*base);
    gain.gain.setValueAtTime(.00001,now);
    gain.gain.linearRampToValueAtTime(loudness,now+.014);
    if(sample)gain.gain.setValueAtTime(loudness,now+Math.max(.015,duration-.035));
    gain.gain.exponentialRampToValueAtTime(.00001,now+Math.max(.025,duration));
    const nodes=[];
    if(sample){
      const source=c.createBufferSource();
      source.buffer=sample;
      source.playbackRate.value=rate;
      this.sampleEvents++;
      source.connect(gain);
      source.start(now);
      if(isStep)source.stop(now+duration); // short impact, never a long overlapping footstep tail
      nodes.push(source);
    }else{
      const noise=c.createBufferSource(),filter=c.createBiquadFilter();
      const frequencies={grass:720,gravel:2600,dirt:1250,wood:580,stone:1650,hoof:440,mud:390,snow:390};
      filter.type="bandpass";
      filter.frequency.value=isStep?(frequencies[surface]||1200):type==="interaction.door"?430:isDragon?620:isCall?360:1050;
      filter.Q.value=isStep?.65:.9;
      noise.buffer=this.noise;
      noise.connect(filter);filter.connect(gain);
      noise.start(now,Math.random()*1.1);
      noise.stop(now+duration);
      nodes.push(noise,filter);
      if(isStep||isCall||type==="interaction.door"){
        const tone=c.createOscillator(),toneGain=c.createGain();
        tone.type=isCall?"sawtooth":"triangle";
        const speciesBase={cow:105,sheep:290,goat:325,horse:380,donkey:155,deer:225};
        const start=isCall?(speciesBase[species]||200):isStep?(surface==="wood"?112:83):155;
        tone.frequency.setValueAtTime(start,now);
        tone.frequency.exponentialRampToValueAtTime(Math.max(60,start*(isCall?1.4:.67)),now+duration*.86);
        toneGain.gain.setValueAtTime(isCall?.26:isStep?.16:.11,now);
        toneGain.gain.exponentialRampToValueAtTime(.0001,now+duration);
        tone.connect(toneGain);toneGain.connect(gain);
        tone.start(now);tone.stop(now+duration);
        nodes.push(tone,toneGain);
      }
    }
    const token={gain,panner,nodes};
    this.active.add(token);
    if(isCall){this.callVoice=token;this.nextAnimalCall=this.elapsed+6+Math.random()*5;}
    if(isStep&&actorId)this.stepVoices.set(actorId,token);
    const source=nodes[0];
    source.onended=()=>{
      for(const node of nodes)try{node.disconnect();}catch{}
      gain.disconnect();panner?.disconnect();
      this.active.delete(token);
      if(this.callVoice===token)this.callVoice=null;
      if(actorId&&this.stepVoices.get(actorId)===token)this.stepVoices.delete(actorId);
    };
    this.events++;
    this.eventTypes[type]=(this.eventTypes[type]||0)+1;
    return true;
  }

  _trackWork(actor,listener,indoors){
    const id=actor.definition.id,node=actor.route?.[actor.routeIndex],s=actor.stationWork,cue=node?.audioCue;
    if(actor.animal||actor.moving||actor.life?.dead||actor.life?.consumed||actor.stationDiagnostic?.reason!=="working"||!s||!cue||s.record?.id!==node.station||!Number.isFinite(s.time)||!Number.isFinite(cue.period)||cue.period<=0||!Number.isFinite(cue.offset)||typeof cue.type!=="string"||!cue.type.startsWith("work.")){this.workPhases.delete(id);return false;}
    const current=Math.floor((s.time-cue.offset)/cue.period);
    const prev=this.workPhases.get(id);this.workPhases.set(id,{session:s,cycle:current});
    if(!prev||prev.session!==s||current<0||current<=prev.cycle)return false;
    const position=s.record.object?.getWorldPosition?.(this.workPosition);
    if(!position||Math.hypot(position.x-listener.x,position.y-listener.y,position.z-listener.z)>32)return false;
    this.workCues[cue.type]=(this.workCues[cue.type]||0)+1;
    return this.emit(cue.type,{position,volume:indoors?.50:.36,actorId:id});
  }

  _updateFire(sources,listener,room){
    const bed=this.recordedBeds.get("ambience.fire");
    if(!bed)return;
    let nearest=null,best=18;
    for(const source of sources||[]){
      if(!source.lit||source.visible===false||source.audioProfile!=="wood-fire"||!Array.isArray(source.position)||source.position.length!==3||!source.position.every(Number.isFinite))continue;
      const q=point(source.position),distance=Math.hypot(q.x-listener.x,q.y-listener.y,q.z-listener.z);
      if(distance<best){nearest=source;best=distance;}
    }
    this.fireSource=nearest?.id||null;
    if(nearest)this._positionNode(bed.panner,point(nearest.position));
    const sameRoom=nearest?.roomId&&nearest.roomId===room?.id;
    const separated=nearest?.roomId? !sameRoom:!!room;
    const target=nearest? .10*clamp(1-best/18,0,1)*(separated?.25:1):0;
    bed.gain.gain.setTargetAtTime(target,this.context.currentTime,.35);
  }

  _ensureWeatherBank(){
    // Avoid extending mobile startup decode or loading rain for clear-only sessions.
    if(!this.context||!this.sampleBankReady||this.weatherLoad)return;
    const context=this.context;
    this.weatherLoad=(async()=>{
      for(const [id,name] of Object.entries(weatherBank)){
        if(this.context!==context)return;
        if(!this.recordedBeds.has(id)){
          try{await this.registerSample(id,new URL("../../assets/audio/weather/"+name+".ogg",import.meta.url).href);}
          catch{if(this.context===context)this.sampleFailures.push(id);}
          await this._sampleYield();
        }
      }
    })();
  }

  _ensureThunderBank(){
    if(!this.context||!this.sampleBankReady||this.thunderLoad)return;
    const context=this.context;
    this.thunderLoad=(async()=>{
      if(this.weatherLoad)await this.weatherLoad;
      for(const [id,name] of Object.entries(thunderBank)){
        if(this.context!==context)return;
        if(!this.samples.has(id)){
          try{await this.registerSample(id,new URL("../../assets/audio/weather/"+name+".ogg",import.meta.url).href);}
          catch{if(this.context===context)this.sampleFailures.push(id);}
          await this._sampleYield();
        }
      }
    })();
  }
  _updateThunder(weather,indoors,time){
    if(weather?.storm>.4)this._ensureThunderBank();
    if(this.thunderVoice){
      const voice=this.thunderVoice;
      voice.filter.frequency.setTargetAtTime(indoors?720:3400,time,.30);
      voice.gain.gain.setTargetAtTime(voice.level*(indoors?.46:1),time,.30);
    }
    if(!weather?.thunderDue||!Number.isInteger(weather.stormEvent)||weather.stormEvent<=this.lastThunderEvent)return false;
    this.lastThunderEvent=weather.stormEvent;
    const c=this.context;
    if(!this.playing||this.muted||!c||c.state!=="running"||this.thunderVoice||this.active.size>=this.maxVoices)return false;
    const delay=clamp(Number.isFinite(weather.thunderDelay)?weather.thunderDelay:6,3.2,8.4);
    const preferred=delay<5.6?"weather.thunder.rolling":"weather.thunder.distant";
    const sample=this.samples.get(preferred)||this.samples.get(preferred==="weather.thunder.rolling"?"weather.thunder.distant":"weather.thunder.rolling");
    if(!sample)return false;
    const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();
    const level=.60-(delay-3.2)*.045;
    source.buffer=sample;source.loop=false;filter.type="lowpass";filter.frequency.value=indoors?720:3400;gain.gain.value=level*(indoors?.46:1);
    source.connect(filter);filter.connect(gain);gain.connect(this.buses.ambience);
    const voice={nodes:[source,filter],gain,filter,panner:null,level};
    this.active.add(voice);this.thunderVoice=voice;
    source.onended=()=>{for(const node of voice.nodes)try{node.disconnect();}catch{}try{gain.disconnect();}catch{}this.active.delete(voice);if(this.thunderVoice===voice)this.thunderVoice=null;};
    try{source.start(time);}catch{source.onended();return false;}
    this.thunderEvents++;this.sampleEvents++;this.events++;this.eventTypes["weather.thunder"]=(this.eventTypes["weather.thunder"]||0)+1;
    return true;
  }

  _updateWeather(weather,canopy,indoors,time){
    const rain=clamp(Number.isFinite(weather?.rain)?weather.rain:0,0,1);
    if(rain>.001)this._ensureWeatherBank();
    this._updateThunder(weather,indoors,time);
    const strength=rain**.8;
    const hasShelter=this.recordedBeds.has("weather.rain.shelter");
    const hasLeaves=this.recordedBeds.has("weather.rain.leaves");
    const open=strength*(indoors?(hasShelter?.012:.035):.09*(1-(hasLeaves?.55:0)*canopy));
    const leaves=indoors?0:strength*.065*canopy;
    const shelter=indoors?strength*.07:0;
    this.weatherLevels={rain,open,leaves,shelter};
    for(const [id,level] of [["weather.rain.open",open],["weather.rain.leaves",leaves],["weather.rain.shelter",shelter]]){
      const bed=this.recordedBeds.get(id);
      bed?.gain.gain.setTargetAtTime(level,time,1.2);
      if(id==="weather.rain.open")bed?.filter?.frequency.setTargetAtTime(indoors?650:10000,time,.8);
    }
    return rain;
  }

  // Producers call this only after validated animation/contact events, not per frame.
  dragonCue(type,{actorId,eventId,position,volume=1}={}){
    if(!dragonCues.has(type)||typeof actorId!=="string"||!actorId||typeof eventId!=="string"||!eventId||!position)return false;
    const q=point(position);
    if(![q.x,q.y,q.z].every(Number.isFinite))return false;
    const key=JSON.stringify([actorId,type,eventId]);
    if(this.dragonSerials.has(key))return false;
    this.dragonSerials.set(key,true);
    if(this.dragonSerials.size>256)this.dragonSerials.delete(this.dragonSerials.keys().next().value);
    return this.emit(type,{position:q,volume,actorId});
  }

  _updateDragonAirflow(dt,dragon,listener,time){
    const bed=this.recordedBeds.get("dragon.airflow");
    const q=dragon?.position;
    const active=dragon?.native===true&&dragon?.airborne===true&&q&&[q.x,q.y,q.z].every(Number.isFinite);
    const previous=this.dragonPrior;
    let speed=0,level=0;
    if(active){
      const step=previous?.actorId===dragon.actorId?Math.hypot(q.x-previous.x,q.y-previous.y,q.z-previous.z):0;
      // Ignore teleports and first frame after entering/recalling a scene.
      const measuredDt=this.regionalFlightAudio&&dragon.mounted?clamp(dragon.frameSeconds||dt,dt,.20):dt;
      if(previous?.actorId===dragon.actorId&&measuredDt>0&&step<=Math.max(.4,measuredDt*(this.regionalFlightAudio&&dragon.mounted?190:90))){
        speed=step/measuredDt;
        if(this.regionalFlightAudio&&dragon.mounted&&Number.isFinite(dragon.speed))speed=Math.max(speed,clamp(dragon.speed,0,165));
      }
      this.dragonPrior={actorId:dragon.actorId,x:q.x,y:q.y,z:q.z};
      const distance=Math.hypot(q.x-listener.x,q.y-listener.y,q.z-listener.z);
      level=.13*clamp((speed-2)/28,0,1)*clamp(1-distance/100,0,1);
      if(bed)this._positionNode(bed.panner,q);
    }else this.dragonPrior=null;
    this.dragonAudio={airborne:!!active,speed,airflow:level};
    bed?.gain.gain.setTargetAtTime(level,time,.25);
  }

  _trackAnimalCall(actor,position,listener,indoors,day,rain){
    const id=actor.definition.id,species=actor.definition.species;
    const profile=animalProfiles[species];
    if(!profile||!this._hasCall(species))return false;
    if((profile.diurnal&&day<=.25)||(profile.nocturnal&&day>.10)||rain>=(profile.rainLimit??2))return false;
    const distance=Math.hypot(position.x-listener.x,position.y-listener.y,position.z-listener.z);
    if(distance>=profile.range)return false;
    const due=this.animalClock.get(id);
    if(due===undefined){this.animalClock.set(id,this.elapsed+6+Math.random()*14);return false;}
    if(this.elapsed<due)return false;
    const climate=profile.diurnal?day*(1-.7*rain):profile.nocturnal?(1-day)*(1-.7*rain):1;
    const played=this.emit("animal.call",{position,species,volume:profile.volume*(indoors?.38:1)*climate,actorId:id});
    const [lo,hi]=profile.interval;
    this.animalClock.set(id,this.elapsed+(played?lo+Math.random()*(hi-lo):4+Math.random()*7));
    return played;
  }

  _listener(camera){
    if(!camera||!this.context)return;
    const listener=this.context.listener,cameraPosition=camera.getWorldPosition(this.temp);
    camera.getWorldDirection(this.forward);
    if(listener.positionX){
      for(const [key,v] of [["positionX",cameraPosition.x],["positionY",cameraPosition.y],["positionZ",cameraPosition.z],["forwardX",this.forward.x],["forwardY",this.forward.y],["forwardZ",this.forward.z],["upX",0],["upY",1],["upZ",0]]){
        if(listener[key])listener[key].value=v;
      }
    }else{
      listener.setPosition(cameraPosition.x,cameraPosition.y,cameraPosition.z);
      listener.setOrientation(this.forward.x,this.forward.y,this.forward.z,0,1,0);
    }
  }

  _track(id,position,{moving=true,grounded=true,animal=false,species=null,surface="dirt",maxDistance=40,listener=null,action=null}={}){
    if(!position)return;
    const p=point(position),key=String(id),prior=this.tracks.get(key);
    if(!prior){this.tracks.set(key,{x:p.x,z:p.z,travel:0,grounded,action,phase:action?.time,lastStep:-Infinity});return;}
    const delta=Math.hypot(p.x-prior.x,p.z-prior.z);
    if(prior.grounded&&!grounded&&key==="eragon")this.emit("movement.jump",{volume:.75});
    const landed=!prior.grounded&&grounded;
    if(landed&&key==="eragon"){this.emit("footstep.human",{surface,volume:.65,actorId:key});prior.lastStep=this.elapsed;prior.travel=0;}
    prior.x=p.x;prior.z=p.z;prior.grounded=grounded;
    const clip=action?.getClip?.(), phase=action?.time, duration=clip?.duration;
    const gait=/^(walk|run)$/i.test(clip?.name||"")&&Number.isFinite(phase)&&duration>0;
    const same=prior.action===action, previous=prior.phase;
    prior.action=action;prior.phase=phase;
    if(landed||!moving||!grounded||delta>3||delta<.001){prior.travel=0;return;}
    if(listener&&Math.hypot(p.x-listener.x,p.z-listener.z)>maxDistance)return;
    let due=false;
    const running=/run/i.test(clip?.name||"");
    if(gait&&!animal){
      // Two nominal contacts per cycle; exact foot-contact offsets require rig calibration.
      if(same&&Number.isFinite(previous)){
        const advance=(phase-previous+duration)%duration;
        due=[.18,.68].some(t=>{const offset=(t*duration-previous+duration)%duration;return offset>0&&offset<=advance;});
      }
    }else{
      prior.travel+=delta;
      const stride=animal?1.15:.90;
      due=prior.travel>=stride;
      if(due)prior.travel%=stride;
    }
    if(!due||this.elapsed-prior.lastStep<(animal?.46:running?.32:.48))return;
    const v=key==="eragon"?.70:animal?.35:.40;
    if(this.emit(animal?"footstep.animal":"footstep.human",{position:key==="eragon"?null:p,surface:animal?"hoof":surface,volume:v,species,actorId:key}))prior.lastStep=this.elapsed;
  }

  update(dt,{camera=null,player=null,npcs=null,interior=null,guidedFlight=false,daylight=1,fireSources=[],weather=null,dragon=null,musicZone=null}={}){
    if(!this.playing||!this.context||this.context.state!=="running")return;
    this.elapsed+=clamp(dt,0,.05);
    this._listener(camera);
    if(!player?.root)return;
    const p=player.root.position;
    const sceneProfile=this.profile;
    const resolveSurface=(position,room)=>sceneProfile?.surfaceAt?.(position.x,position.z,room)||"dirt";
    const room=interior||null;
    const wind=this.beds.wind,water=this.beds.water,time=this.context.currentTime;
    // Regional acoustic metadata is sampled at low frequency, not once per frame.
    if(this.elapsed>=this.nextAcousticSample){
      const local=sceneProfile?.acousticAt?.(p.x,p.z,p.y)||{};
      this.acousticState={canopy:clamp(Number(local.canopy)||0,0,1),exposure:clamp(Number(local.exposure)||0,0,1),zone:local.zone||"open"};
      this.nextAcousticSample=this.elapsed+.5;
    }
    const {canopy,exposure}=this.acousticState;
    const indoors=!!room&&!String(room.id||"").startsWith("out");
    const rain=this._updateWeather(weather,canopy,indoors,time);
    const windFactor=clamp(Number.isFinite(weather?.wind)?weather.wind:1,1,1.65);
    const gust=(.75+.25*Math.sin(this.elapsed*.37)+.12*Math.sin(this.elapsed*1.1))*windFactor;
    const windCutoff=indoors?260:520+240*exposure-210*canopy+95*gust;
    const windLevel=(indoors?.004:Math.max(.008,.022+.012*exposure-.012*canopy))*gust;
    if(wind)wind.lo.frequency.setTargetAtTime(windCutoff,time,.8);
    const day=clamp(Number.isFinite(daylight)?daylight:1,0,1);
    const recordedWind=this.recordedBeds.get("ambience.wind");
    recordedWind?.filter?.frequency.setTargetAtTime(indoors?380:2200+1400*exposure-900*canopy,time,.8);
    this._mixBed("wind","ambience.wind",windLevel,time);
    const leavesLevel=canopy*canopy*.042*gust*(indoors?.10:1);
    const birdsLevel=Math.max(0,(canopy-.15)/.85)*.040*day*(1-.8*rain)*(indoors?.12:1);
    this.ambientLevels={wind:windLevel,leaves:leavesLevel,forestBirds:birdsLevel,daylight:day};
    this.recordedBeds.get("ambience.leaves")?.gain.gain.setTargetAtTime(leavesLevel,time,.8);
    this.recordedBeds.get("ambience.forestBirds")?.gain.gain.setTargetAtTime(birdsLevel,time,1.5);
    let waterLevel=0,waterKind="ambience.river";
    if(typeof sceneProfile?.waterAt==="function"){
      const source=sceneProfile.waterAt(p.x,p.z,p.y);
      if(source){
        const s=point(source),distance=Math.hypot(p.x-s.x,p.z-s.z);
        waterKind=source.waterfall?"ambience.waterfall":"ambience.river";
        if(water)water.lo.frequency.setTargetAtTime(source.waterfall?2800:1450,time,.5);
        waterLevel=clamp((95-distance)/95,0,1)*(source.waterfall?.13:.085)*(room?.id?.startsWith("out")?1:room?.id?.includes("interior")?.2:room?.id?.includes("house")?.2:room?.id?.includes("tavern")?.2:room?.id?.includes("forge")?.24:room?.id?.includes("butcher")?.2:room?.id? .25:1);
        if(water?.panner)this._positionNode(water.panner,{x:s.x,y:p.y,z:s.z});
      }
    }
    this._mixBed("water",waterKind,waterLevel,time);
    this._updateFire(fireSources,p,indoors?room:null);
    this._updateDragonAirflow(clamp(dt,0,.05),dragon,p,time);
    const authored=this.regionalFlightAudio;
    authored?.updateMusic(this.context,this.master,musicZone,{indoors,airborne:dragon?.airborne===true,muted:this.muted});
    authored?.updateDragon(this.context,this.buses.creatures,this.noise,dragon?.native===true?dragon:null,{speed:this.dragonAudio.speed,positionNode:(node,q)=>this._positionNode(node,q),pannerFactory:(q,range)=>this._panner(q,range),recorded:this.recordedBeds.has("dragon.airflow"),muted:this.muted});
    if(!guidedFlight)this._track("eragon",p,{grounded:player.grounded,moving:!player.interactionLocked,action:player.activeAction,surface:resolveSurface(p,room)});
    else this.tracks.delete("eragon");
    let sheepCount=0,sx=0,sy=0,sz=0;
    for(const [index,actor] of (npcs?.actors||[]).entries()){
      if(actor.encounter)continue; // No human/animal Foley on private creatures; authored calls pending.
      if(!actor.group.visible||!actor.visual||actor.life?.dead||actor.life?.consumed){this.workPhases.delete(actor.definition.id);continue;}
      const position=actor.group.getWorldPosition(this.temp),isAnimal=actor.animal;
      const distance=Math.hypot(position.x-p.x,position.z-p.z);
      if(isAnimal&&actor.definition.species==="sheep"&&distance<45){sheepCount++;sx+=position.x;sy+=position.y;sz+=position.z;}
      if(distance<=39){
        this._trackWork(actor,p,indoors);
        const terrain=actor.route?.[actor.routeIndex]?.terrain;
        if(!actor.definition.bird)this._track(actor.definition.id,position,{moving:actor.moving,action:actor.activeAction,animal:isAnimal,species:actor.definition.species,surface:terrain===false?"wood":resolveSurface(position,null),listener:p,maxDistance:32});
      }else this.workPhases.delete(actor.definition.id);
      if(isAnimal)this._trackAnimalCall(actor,position,p,indoors,day,rain);
    }
    const flock=this.recordedBeds.get("ambience.flock");
    if(flock){
      let level=0;
      if(sheepCount>=2){const center={x:sx/sheepCount,y:sy/sheepCount,z:sz/sheepCount};this._positionNode(flock.panner,center);level=.045*clamp(1-Math.hypot(center.x-p.x,center.z-p.z)/45,0,1)*(room?.id?.25:1);}
      flock.gain.gain.setTargetAtTime(level,time,.8);
    }
  }

  snapshot(){return {status:AUDIO_PROTOTYPE,unlocked:this.context?.state==="running",playing:this.playing,muted:this.muted,volume:this.volume,activeVoices:this.active.size,trackedActors:this.tracks.size,events:this.events,eventTypes:{...this.eventTypes},loadedSamples:this.samples.size,sampleBankReady:this.samplesReady(),sampleRate:this.context?.sampleRate??null,decodedSampleBytes:[...this.samples.values()].reduce((n,v)=>n+v.length*v.numberOfChannels*4,0),animalCallVariants:Object.fromEntries(Object.keys(animalProfiles).map(species=>{const key="animal.call:"+species;return [species,(bank[key]||[]).filter(id=>this.samples.has(id)).length+Number(this.samples.has(key))];})),recordedAmbience:[...this.recordedBeds.keys()],acousticZone:{...this.acousticState},ambientLevels:{...this.ambientLevels},weatherLevels:{...this.weatherLevels},weatherRecordings:weatherBeds.filter(id=>this.recordedBeds.has(id)),thunder:{recordings:Object.keys(thunderBank).filter(id=>this.samples.has(id)),lastEvent:this.lastThunderEvent,played:this.thunderEvents,active:!!this.thunderVoice},workCues:{...this.workCues},workVariants:Object.fromEntries(Object.entries(bank).filter(([key])=>key.startsWith("work.")).map(([key,ids])=>[key,ids.filter(id=>this.samples.has(id)).length])),fireSource:this.fireSource,regionalFlightAudio:this.regionalFlightAudio?.snapshot()??null,dragonAudio:{...this.dragonAudio,airflowLoaded:this.recordedBeds.has("dragon.airflow"),cueSamples:[...dragonCues].filter(key=>this.samples.has(key)||(bank[key]||[]).some(id=>this.samples.has(id)))},sampleEvents:this.sampleEvents,sampleFailures:[...this.sampleFailures],profile:!!this.profile};}

  dispose(){
    this.setPlaying(false);
    this.regionalFlightAudio?.dispose(this.context);
    for(const bed of Object.values(this.beds)){try{bed.source.stop();}catch{}bed.source.disconnect();bed.gain.disconnect();bed.panner?.disconnect();}
    for(const voice of this.active){for(const node of voice.nodes)try{node.stop?.();node.disconnect();}catch{}voice.gain.disconnect();voice.panner?.disconnect();}
    for(const bed of this.recordedBeds.values()){try{bed.source.stop();}catch{}bed.source.disconnect();bed.gain.disconnect();bed.panner?.disconnect();bed.filter?.disconnect();}
    this.recordedBeds.clear();
    this.active.clear();this.thunderVoice=null;this.dragonSerials.clear();this.dragonPrior=null;this.callVoice=null;this.stepVoices.clear();this.workPhases.clear();this.tracks.clear();this.samples.clear();this.lastSample.clear();
    this.master?.disconnect();
    if(this.context)void this.context.close();
    this.context=null;
  }
}
