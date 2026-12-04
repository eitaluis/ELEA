// Shared telepathic recall; provisional proxy movement, no final dragon rig or animation.
export class CompanionRecall {
  constructor({root,playerRoot,heightAt=()=>0,colliders=[],bounds=null,occupied=()=>false,groundSafe=()=>true,canMove=()=>true,notify=()=>{},radius=5.8,cruiseHeight=20,nearDistance=10,rings=[7,10,14,19,25,32,40],walkLimit=16,headingOffset=0,replanDistance=5,temporaryProxy=true,groundOnly=false,walkSpeed=4.4}){
    Object.assign(this,{root,playerRoot,heightAt,colliders,bounds,occupied,groundSafe,canMove,notify,radius,cruiseHeight,nearDistance,rings,walkLimit,headingOffset,replanDistance,temporaryProxy,groundOnly,walkSpeed});
    this.state="idle";this.destination=null;this.replan=0;this.elapsed=0;this.lastRequest=-Infinity;this.groundMotion={speed:0,turning:false};this.resetFlightVelocity();
  }
  configure(config){if(this.inProgress())return false;Object.assign(this,{groundOnly:false,walkSpeed:4.4},config);this.reset();return true;}
  ground(x,z){const y=this.heightAt(x,z);return Number.isFinite(y)?y:0;}
  dist(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
  clear(x,z,occupancy=true,radius=this.radius){
    if(!Number.isFinite(radius)||radius<=0||!Number.isFinite(this.heightAt(x,z))||!this.groundSafe(x,z,radius))return false;
    const r=radius,b=this.bounds;
    if(b&&(x-r<b[0]||z-r<b[1]||x+r>b[2]||z+r>b[3]))return false;
    for(const c of this.colliders){
      if(!c||c.active===false)continue;
      const dx=Math.max(c.minX-x,0,x-c.maxX),dz=Math.max(c.minZ-z,0,z-c.maxZ);
      if(dx*dx+dz*dz<r*r)return false;
    }
    if(occupancy&&this.occupied(x,z,r))return false;
    const y=this.ground(x,z);
    for(const [dx,dz] of [[r,0],[-r,0],[0,r],[0,-r]])if(!Number.isFinite(this.heightAt(x+dx,z+dz))||Math.abs(this.ground(x+dx,z+dz)-y)>2)return false;
    if(this.groundOnly)for(let i=0;i<8;i++){const a=i*Math.PI/4;const h=this.heightAt(x+Math.cos(a)*r*.45,z+Math.sin(a)*r*.45);if(!Number.isFinite(h)||Math.abs(h-y)>.35)return false;}
    return true;
  }
  choose(){
    const p=this.playerRoot.position,from=this.root.position;
    let best=null,score=Infinity;
    for(const d of this.rings){
      for(let i=0;i<24;i++){
        const angle=i*Math.PI/12;
        const x=p.x+Math.cos(angle)*d,z=p.z+Math.sin(angle)*d;
        const distance=this.dist(from,{x,z});
        if(this.groundOnly&&distance>this.walkLimit)continue;
        if(!this.clear(x,z))continue;
        const cost=d+distance*.12;
        if(cost<score){if(this.groundOnly&&!this.lineClear(from,{x,z}))continue;score=cost;best={x,z,y:this.ground(x,z)};}
      }
      if(best&&d>score)break;
    }
    this.playerAtPlan={x:p.x,z:p.z};
    return best;
  }
  // Initial public marker only: choose a safe nearby position before the player enters.
  // Never teleport an active companion or a native model.
  placeInitialProxy(){
    if(!this.temporaryProxy||this.state!=="idle")return false;
    const p=this.choose();this.reset();
    if(!p)return false;
    Object.assign(this.root.position,p);
    return true;
  }
  lineClear(a,b){
    const n=Math.max(1,Math.ceil(this.dist(a,b)/.8));
    for(let i=0;i<=n;i++){const t=i/n;if(!this.clear(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,this.groundOnly))return false;}
    return true;
  }
  request(){
    if(!this.canMove()||this.elapsed-this.lastRequest<.7)return false;
    this.lastRequest=this.elapsed;
    if(this.state!=="idle"&&this.state!=="arrived"&&this.state!=="blocked"){this.replan=0;return true;}
    const p=this.root.position,t=this.playerRoot.position;
    if(this.dist(p,t)<=this.nearDistance&&this.clear(p.x,p.z)&&Math.abs(p.y-this.ground(p.x,p.z))<.2){this.state="arrived";this.notify("Saphira já está próxima.");return true;}
    this.destination=this.choose();
    if(!this.destination){this.state="blocked";this.notify(this.groundOnly?"Saphira não encontrou um trajeto terrestre livre.":"Saphira não encontrou espaço seguro para pousar.");return false;}
    if(!this.clear(p.x,p.z,false)&&Math.abs(p.y-this.ground(p.x,p.z))<1){this.state="blocked";this.destination=null;this.notify(this.groundOnly?"Saphira não tem espaço livre para caminhar.":"Saphira não tem espaço livre para decolar.");return false;}
    this.replan=.4;
    this.resetFlightVelocity();
    this.state=Math.abs(p.y-this.ground(p.x,p.z))<.2&&this.dist(p,this.destination)<=this.walkLimit&&this.lineClear(p,this.destination)?"walk":"takeoff";
    if(this.groundOnly&&this.state!=="walk"){this.state="blocked";this.destination=null;this.notify("Saphira aguarda um caminho terrestre livre.");return false;}
    this.notify("Saphira ouviu seu chamado.");
    return true;
  }
  resetFlightVelocity(){this.flightVelocity={horizontal:0,vertical:0};}
  // Native recall only: accelerate and brake against remaining distance; preserve proxy and safety envelope.
  flightStep(delta,maxSpeed,acceleration,dt,axis){
    if(!delta||dt<=0){if(!delta)this.flightVelocity[axis]=0;return 0;}
    const sign=Math.sign(delta),distance=Math.abs(delta);
    const speed=Math.max(0,this.flightVelocity[axis]*sign);
    const target=Math.min(maxSpeed,Math.sqrt(2*acceleration*distance));
    const next=speed+Math.max(-acceleration*dt,Math.min(acceleration*dt,target-speed));
    const step=Math.min(distance,next*dt);
    this.flightVelocity[axis]=step>=distance?0:sign*next;
    return sign*step;
  }
  turn(dx,dz,dt){
    if(Math.hypot(dx,dz)<.01)return;
    // ELEA actor convention -Z. Proxy visual facing is handled by its adapter.
    const yaw=Math.atan2(-dx,-dz)+this.headingOffset;
    let delta=yaw-this.root.rotation.y;
    delta=Math.atan2(Math.sin(delta),Math.cos(delta));
    this.root.rotation.y+=this.temporaryProxy?delta*Math.min(1,dt*5):Math.max(-1.1*dt,Math.min(1.1*dt,delta*(1-Math.exp(-dt*3))));
  }
  move(target,speed,dt){
    const p=this.root.position,dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);
    if(d<.04)return true;
    this.turn(dx,dz,dt);
    if(this.groundOnly){const yaw=Math.atan2(-dx,-dz)+this.headingOffset,delta=Math.atan2(Math.sin(yaw-this.root.rotation.y),Math.cos(yaw-this.root.rotation.y));if(Math.abs(delta)>.25){this.flightVelocity.horizontal=0;this.groundMotion.turning=true;return false;}}
    const step=this.temporaryProxy?Math.min(d,speed*dt):this.flightStep(d,speed,this.groundOnly?1.8:5,dt,"horizontal");p.x+=dx/d*step;p.z+=dz/d*step;
    if(this.groundOnly&&dt>0)this.groundMotion.speed=step/dt;
    return d-step<.04;
  }
  cruiseFor(a,b){
    // Sample the entire ground route; climb before moving instead of crossing a rising ridge at low altitude.
    const n=Math.max(1,Math.ceil(this.dist(a,b)/3));let y=-Infinity;
    for(let i=0;i<=n;i++){const t=i/n;y=Math.max(y,this.ground(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t));}
    return y+this.cruiseHeight;
  }
  altitude(y,speed,dt){const p=this.root.position,delta=y-p.y;p.y+=this.temporaryProxy?Math.sign(delta)*Math.min(Math.abs(delta),speed*dt):this.flightStep(delta,speed,3,dt,"vertical");if(Math.abs(y-p.y)<.05){if(!this.temporaryProxy){p.y=y;this.flightVelocity.vertical=0;}return true;}return false;}
  reset(){this.state="idle";this.destination=null;this.playerAtPlan=null;this.replan=0;this.lastRequest=-Infinity;this.groundMotion={speed:0,turning:false};this.resetFlightVelocity();}
  inProgress(){return !["idle","arrived","blocked"].includes(this.state);}
  update(dt){
    dt=Math.max(0,Math.min(.05,Number(dt)||0));
    this.groundMotion={speed:0,turning:false};
    if(!this.canMove()){if(this.groundOnly)this.resetFlightVelocity();return;}this.elapsed+=dt;
    if(["idle","arrived","blocked"].includes(this.state))return;
    const p=this.root.position;this.replan-=dt;
    if(this.replan<=0){
      this.replan=.5;
      const t=this.playerRoot.position;
      if(!this.destination||!this.clear(this.destination.x,this.destination.z)||!this.playerAtPlan||this.dist(t,this.playerAtPlan)>this.replanDistance){
        const next=this.choose();
        if(next){const changed=!this.destination||this.dist(this.destination,next)>.5;this.destination=changed?next:this.destination;if(changed&&this.state==="land")this.state="takeoff";}
        else if(this.state==="walk"){this.state="blocked";this.destination=null;this.resetFlightVelocity();this.notify("Saphira aguarda um local livre.");return;}
        else {this.destination=null;this.state="hold";}
      }
    }
    if(this.groundOnly&&(!this.destination||this.state!=="walk")){this.state="blocked";this.destination=null;this.resetFlightVelocity();return;}
    if(!this.destination){this.flightVelocity.horizontal=0;const safeHeight=this.ground(p.x,p.z)+this.cruiseHeight;this.altitude(this.temporaryProxy?safeHeight:Math.max(p.y,safeHeight),6,dt);return;}
    const t=this.destination;
    if(this.state==="hold")this.state="takeoff";
    if(this.state==="walk"){
      if(!this.lineClear(p,t)){this.state=this.groundOnly?"blocked":"takeoff";if(this.groundOnly){this.destination=null;this.resetFlightVelocity();this.notify("Saphira aguarda passagem livre.");}return;}
      const arrived=this.move(t,this.walkSpeed,dt);p.y=this.ground(p.x,p.z);
      if(arrived)this.arrive();return;
    }
    if(this.state==="takeoff"){
      const cruise=this.cruiseFor(p,t);
      if(!this.temporaryProxy)this.turn(t.x-p.x,t.z-p.z,dt);
      if(this.altitude(cruise,6,dt))this.state="fly";return;
    }
    if(this.state==="fly"){
      const cruise=this.cruiseFor(p,t);
      if(p.y<cruise-.1){this.flightVelocity.horizontal=0;this.altitude(cruise,8,dt);return;}
      this.altitude(cruise,8,dt);
      if(this.move(t,15,dt)){this.flightVelocity.horizontal=0;this.state="land";}return;
    }
    if(this.state==="land"){
      if(!this.clear(t.x,t.z)){this.state="hold";this.destination=null;this.replan=0;return;}
      if(this.altitude(t.y,4.5,dt))this.arrive();
    }
  }
  arrive(){this.resetFlightVelocity();this.groundMotion={speed:0,turning:false};this.state="arrived";this.notify("Saphira chegou.");}
  groundSnapshot(){return {...this.groundMotion};}
  snapshot(){return {state:this.state,destination:this.destination?{...this.destination}:null,distanceToEragon:this.dist(this.root.position,this.playerRoot.position),temporaryProxy:this.temporaryProxy,radius:this.radius,nearDistance:this.nearDistance};}
}
