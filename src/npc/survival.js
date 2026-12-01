// Shared fauna perception and survival. No Three.js dependency: testable independently.
export const FAUNA_PROFILES=Object.freeze({
 horse:{health:140,alert:12,panic:6,dragon:24,nutrition:38},
 deer:{health:80,alert:28,panic:17,dragon:45,nutrition:24},
 cow:{health:160,alert:10,panic:5,dragon:23,nutrition:42},
 sheep:{health:65,alert:13,panic:7,dragon:24,nutrition:16},
 goat:{health:70,alert:15,panic:8,dragon:26,nutrition:17},
 donkey:{health:110,alert:12,panic:6,dragon:24,nutrition:27},
 hen:{health:18,alert:8,panic:4,dragon:22,nutrition:4},
 rooster:{health:22,alert:9,panic:4,dragon:22,nutrition:5},
 songbird:{health:5,alert:18,panic:9,dragon:40,nutrition:1},
 eagle:{health:35,alert:25,panic:12,dragon:50,nutrition:6},
 owl:{health:24,alert:20,panic:10,dragon:42,nutrition:4}
});
export function makeLife(definition){
 const max=FAUNA_PROFILES[definition.species]?.health||100;
 return {health:max,maxHealth:max,dead:false,consumed:false,fear:0,calmTime:0,threat:null,deathSource:null};
}
export function harm(life,amount,source=null){
 if(!life||life.dead||!Number.isFinite(amount)||amount<=0)return 0;
 const dealt=Math.min(life.health,amount);life.health-=dealt;
 life.fear=1;life.calmTime=0;
 if(life.health<=0){life.health=0;life.dead=true;life.deathSource=source;}
 return dealt;
}
export function consume(life){
 if(!life?.dead||life.consumed)return false;
 life.consumed=true;return true;
}
export function injurySpeed(life){return life.dead?0:life.health/life.maxHealth<.35?.48:life.health/life.maxHealth<.7?.77:1;}
export function assessFear(life,dt,stimulus=0,herdFear=0){
 if(life.dead)return "dead";
 const pressure=Math.max(0,Math.min(1,stimulus),Math.min(.82,herdFear*.85));
 if(pressure>.12){life.fear=Math.min(1,life.fear+pressure*dt*2.2);life.calmTime=0;}
 else {life.calmTime+=dt;if(life.calmTime>4)life.fear=Math.max(0,life.fear-dt*.16);}
 if(life.fear>=.58)return "flee";
 if(life.fear>=.15||pressure>.12)return "alert";
 return "calm";
}
