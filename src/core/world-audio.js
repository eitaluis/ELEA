// Shared spatial audio: approved CC0 Foley recordings with procedural fallback for missing categories.
const clamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));
const point=value=>Array.isArray(value)?{x:+value[0]||0,y:+value[1]||0,z:+value[2]||0}:value;
const AUDIO_PROTOTYPE="recorded-foley-with-procedural-fallback";
const bank={
  "footstep.human": ["footstep00","footstep01","footstep02","footstep03"].map(n=>"kenney/"+n),
  "footstep.human:stone": ["L1","L2","L3","R1","R2","R3"].map(n=>"fantozzi/Fantozzi-Stone"+n),
  "footstep.human:sand": ["L1","L2","L3","R1","R2","R3"].map(n=>"fantozzi/Fantozzi-Sand"+n),
  "interaction.door": ["doorOpen_1","doorOpen_2"].map(n=>"kenney/"+n),
  "interaction.furniture": ["creak1","creak2"].map(n=>"kenney/"+n),
  "movement.jump": ["cloth1","cloth2"].map(n=>"kenney/"+n)
};

export class WorldAudio {
  constructor(THREE,{mobile=false}={}){
    this.THREE=THREE;
    this.mobile=mobile;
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
    this.lastWaterPosition=null;
  }

  async unlock(){
    if(typeof window==="undefined")return false;
    if(!this.context){
      const AudioContext=window.AudioContext||window.webkitAudioContext;
      if(!AudioContext)return false;
      const context=new AudioContext({latencyHint:"interactive"});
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
      if(this.context.state==="running"&&!this.sampleLoad)this.sampleLoad=this._loadBank();
      return this.context.state==="running";
    }catch{return false;}
  }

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
    node.panningModel="HRTF";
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
  setPlaying(value){this.playing=!!value;this._applyMaster();}
  setMuted(value){this.muted=!!value;this._applyMaster();}
  setVolume(value){this.volume=clamp(Number(value)||0,0,1);this._applyMaster();}
  setProfile(profile){this.profile=profile||null;this.resetTracking();}
  resetTracking(){this.tracks.clear();this.animalClock.clear();}
  async _loadBank(){
    const ids=[...new Set(Object.values(bank).flat())];
    let cursor=0;
    await Promise.all(Array.from({length:4},async()=>{
      while(cursor<ids.length&&this.context){
        const id=ids[cursor++];
        try{await this.registerSample(id,new URL("../../assets/audio/"+id+".ogg",import.meta.url).href);}
        catch{this.sampleFailures.push(id);}
      }
    }));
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
    return true;
  }

  _source(bus,position,range){
    const c=this.context,gain=c.createGain(),panner=position?this._panner(position,range):null;
    if(panner){gain.connect(panner);panner.connect(this.buses[bus]);}
    else gain.connect(this.buses[bus]);
    return {gain,panner};
  }

  emit(type,{position=null,surface="dirt",species=null,volume=1}={}){
    const c=this.context;
    if(!this.playing||!c||c.state!=="running"||this.active.size>=this.maxVoices)return false;
    const isStep=type==="footstep.human"||type==="footstep.animal";
    const isCall=type==="animal.call";
    const isDragon=type.startsWith("dragon.");
    const bus=isCall||isDragon?"creatures":"foley";
    const range=isCall||isDragon?65:isStep?23:28;
    const {gain,panner}=this._source(bus,position,range);
    const now=c.currentTime,base=clamp(volume,0,1);
    const sample=this._selectSample(type,surface,species);
    const rate=.95+Math.random()*.10;
    const duration=sample?sample.duration/rate:isStep?.16:isCall?.78:isDragon?.48:type==="interaction.door"?.38:.24;
    const loudness=(isStep?.23:isCall?.29:isDragon?.33:.21)*base;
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
      // Let the full recording play; do not cut a door creak or footstep tail.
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
    const source=nodes[0];
    source.onended=()=>{
      for(const node of nodes)try{node.disconnect();}catch{}
      gain.disconnect();panner?.disconnect();
      this.active.delete(token);
    };
    this.events++;
    this.eventTypes[type]=(this.eventTypes[type]||0)+1;
    return true;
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

  _track(id,position,{moving=true,grounded=true,animal=false,species=null,surface="dirt",maxDistance=40,listener=null}={}){
    if(!position)return;
    const p=point(position),key=String(id),prior=this.tracks.get(key);
    if(!prior){this.tracks.set(key,{x:p.x,z:p.z,travel:0,grounded});return;}
    const delta=Math.hypot(p.x-prior.x,p.z-prior.z);
    if(prior.grounded&&!grounded&&key==="eragon")this.emit("movement.jump",{volume:.75});
    if(!prior.grounded&&grounded&&key==="eragon")this.emit("footstep.human",{surface,volume:.95});
    prior.x=p.x;prior.z=p.z;prior.grounded=grounded;
    if(!moving||!grounded||delta>3||delta<.001){if(delta>3||!moving)prior.travel=0;return;}
    if(listener&&Math.hypot(p.x-listener.x,p.z-listener.z)>maxDistance)return;
    prior.travel+=delta;
    const stride=animal?.88:.70;
    if(prior.travel<stride)return;
    prior.travel%=stride;
    this.emit(animal?"footstep.animal":"footstep.human",{position:key==="eragon"?null:p,surface:animal?"hoof":surface,volume:animal?.65:.82,species});
  }

  update(dt,{camera=null,player=null,npcs=null,interior=null,guidedFlight=false}={}){
    if(!this.playing||!this.context||this.context.state!=="running")return;
    this.elapsed+=clamp(dt,0,.05);
    this._listener(camera);
    if(!player?.root)return;
    const p=player.root.position;
    const sceneProfile=this.profile;
    const resolveSurface=(position,room)=>sceneProfile?.surfaceAt?.(position.x,position.z,room)||"dirt";
    const room=interior||null;
    const wind=this.beds.wind,water=this.beds.water,time=this.context.currentTime;
    wind?.gain.gain.setTargetAtTime(room?.id?.includes("house")?.008:room?.id?.includes("interior")?.008:room?.id?.018:.018,time,.5);
    let waterLevel=0;
    if(typeof sceneProfile?.waterAt==="function"){
      const source=sceneProfile.waterAt(p.x,p.z,p.y);
      if(source){
        const s=point(source),distance=Math.hypot(p.x-s.x,p.z-s.z);
        waterLevel=clamp((95-distance)/95,0,1)*.085*(room?.id?.startsWith("out")?1:room?.id?.includes("interior")?.2:room?.id?.includes("house")?.2:room?.id?.includes("tavern")?.2:room?.id?.includes("forge")?.24:room?.id?.includes("butcher")?.2:room?.id? .25:1);
        if(water?.panner)this._positionNode(water.panner,{x:s.x,y:p.y,z:s.z});
      }
    }
    water?.gain.gain.setTargetAtTime(waterLevel,time,.4);
    if(!guidedFlight)this._track("eragon",p,{grounded:player.grounded,moving:!player.interactionLocked,surface:resolveSurface(p,room)});
    else this.tracks.delete("eragon");
    for(const [index,actor] of (npcs?.actors||[]).entries()){
      if(!actor.group.visible||!actor.visual||actor.life?.dead||actor.life?.consumed)continue;
      const position=actor.group.getWorldPosition(this.temp),isAnimal=actor.animal;
      const distance=Math.hypot(position.x-p.x,position.z-p.z);
      if(distance>39)continue;
      const terrain=actor.route?.[actor.routeIndex]?.terrain;
      this._track(actor.definition.id,position,{moving:actor.moving,animal:isAnimal,species:actor.definition.species,surface:terrain===false?"wood":resolveSurface(position,null),listener:p,maxDistance:32});
      if(isAnimal&&distance<26){
        const id=actor.definition.id;
        const due=this.animalClock.get(id);
        if(due===undefined){this.animalClock.set(id,this.elapsed+14+(index%9)*5);continue;}
        if(this.elapsed>=due){
          this.emit("animal.call",{position,species:actor.definition.species,volume:.7});
          this.animalClock.set(id,this.elapsed+48+(index%11)*7);
        }
      }
    }
  }

  snapshot(){return {status:AUDIO_PROTOTYPE,unlocked:this.context?.state==="running",playing:this.playing,muted:this.muted,volume:this.volume,activeVoices:this.active.size,trackedActors:this.tracks.size,events:this.events,eventTypes:{...this.eventTypes},loadedSamples:this.samples.size,sampleEvents:this.sampleEvents,sampleFailures:[...this.sampleFailures],profile:!!this.profile};}

  dispose(){
    this.setPlaying(false);
    for(const bed of Object.values(this.beds)){try{bed.source.stop();}catch{}bed.source.disconnect();bed.gain.disconnect();bed.panner?.disconnect();}
    for(const voice of this.active){for(const node of voice.nodes)try{node.stop?.();node.disconnect();}catch{}voice.gain.disconnect();voice.panner?.disconnect();}
    this.active.clear();this.tracks.clear();this.samples.clear();this.lastSample.clear();
    this.master?.disconnect();
    if(this.context)void this.context.close();
    this.context=null;
  }
}
