const spell=(id,name,label,detail,cost,items,kind,color,wind,reach=10)=>Object.freeze({id,name,label,detail,cost,items,kind,color,wind,reach});
export const SPELLS=Object.freeze([
 spell("brisingr","Brisingr","Fogo","Acenda o braseiro.",12,["brazier"],"thrust",0xff9945,.32),
 spell("garjzla","Garjzla","Luz","Invoque uma luz azul que acompanha Eragon.",7,[],"raise",0x95caff,.25),
 spell("garjzla-letta","Garjzla, letta","Refratar luz","Dobre o feixe no prisma para revelar a inscrição.",9,["prism"],"ward",0xe5d4ff,.30),
 spell("waise-heill","Waíse heill","Cura","Recupere 26 pontos de vida. Só gasta magia se houver ferimento.",23,[],"heart",0x7fefac,.55),
 spell("stenr-reisa","Stenr reisa","Erguer pedra","Faça a pedra suspensa flutuar; Letta volta a assentá-la.",13,["stone"],"raise",0xbfb1f9,.46),
 spell("adurna-risa","Adurna rïsa","Erguer água","Erga água da bacia; Letta faz a corrente parar.",11,["basin"],"raise",0x61dbfc,.44),
 spell("letta","Letta","Parar","Interrompa a roda, a corrente da bacia ou a pedra suspensa.",6,["wheel","basin","stone"],"ward",0xffefbc,.26),
 spell("jierda","Jierda","Quebrar","Rompa a placa quebradiça.",14,["plaque"],"thrust",0xff8759,.31),
 spell("thrysta","Thrysta","Pressionar","Empurre o contrapeso no trilho. Repita para chegar à marca.",10,["weight"],"thrust",0xf7bf76,.29),
 spell("skolir","Skölir","Proteção","Erga uma guarda de 5 segundos. Amortece um impacto.",16,[],"ward",0xffdc8c,.30)
]);
export const SPELL_BY_ID=Object.freeze(Object.fromEntries(SPELLS.map(s=>[s.id,s])));
export const STATION_KINDS=Object.freeze(["brazier","prism","stone","basin","wheel","plaque","weight"]);
export const makeStations=()=>Object.fromEntries(STATION_KINDS.map(id=>[id,{active:false,time:0,hits:0}]));
export const CAST_RECOVERY=.26;
export function spellProblem(spell,station,life){
 if(!spell)return "Feitiço indisponível.";
 if(spell.items.length&&!spell.items.includes(station?.id))return spell.detail;
 const data=station?.data;
 if(spell.id==="waise-heill"&&life?.ratio>=1)return "Eragon já está com a vida cheia.";
 if(spell.id==="letta"&&!data?.active&&station?.id!=="wheel")return "Não há movimento para interromper.";
 if(spell.id==="letta"&&station?.id==="wheel"&&data?.active)return "A roda já está parada.";
 if(["brisingr","garjzla-letta","stenr-reisa","adurna-risa","jierda"].includes(spell.id)&&data?.active)return "O efeito já está ativo.";
 if(spell.id==="thrysta"&&data?.hits>=3)return "O contrapeso já alcançou a marca.";
 return null;
}
export function applyStationSpell(id,station){
 const data=station?.data;if(!data)return false;
 switch(id){
 case "brisingr":data.active=true;data.time=45;break;
 case "garjzla-letta":data.active=true;data.time=12;break;
 case "stenr-reisa":data.active=true;data.time=22;break;
 case "adurna-risa":data.active=true;data.time=24;break;
 case "letta":data.active=station.id==="wheel";data.time=data.active?12:0;break;
 case "jierda":data.active=true;data.time=22;break;
 case "thrysta":data.hits=Math.min(3,data.hits+1);data.active=true;data.time=26;break;
 default:return false;
 }return true;
}
export function tickStations(stations,dt){
 for(const [key,s] of Object.entries(stations)){
  if(s.time<=0)continue;
  s.time=Math.max(0,s.time-dt);if(s.time===0){s.active=false;s.hits=0;}
 }
}
// Caller chooses target through range, view-facing and collision checks. Impact
// revalidates the same target so a dash or wall during wind-up cannot spend magic.
export function createCastEngine({resources,choose,eligible,present,resolve,notify=()=>{}}){
 let current=null,light=0,ward=0,castCount=0,latest=null;
 function cancel(reason="Interrompido."){if(!current)return false;current=null;present(null);if(reason)notify(reason);return true;}
 function begin(id){
  if(current||!eligible())return false;
  const s=SPELL_BY_ID[id],target=s?.items.length?choose(s):null,life=resources.snapshot();
  let reason=spellProblem(s,target,life.eragonHealth);
  if(!reason&&id==="garjzla"&&light>0)reason="A luz já acompanha Eragon.";
  if(!reason&&id==="skolir"&&ward>0)reason="A guarda ainda está ativa.";
  if(!reason&&life.eragonMagic.current+1e-6<s.cost)reason="Magia insuficiente.";
  if(reason){notify(reason);return false;}
  current={spell:s,target,elapsed:0,hit:false,health:life.eragonHealth.current};present(current);return true;
 }
 function step(seconds){
  const dt=Math.min(.1,Math.max(0,Number(seconds)||0));light=Math.max(0,light-dt);ward=Math.max(0,ward-dt);
  if(!current)return;
  const c=current,life=resources.snapshot();
  if(!eligible()||life.eragonHealth.current<c.health-.001){cancel("Conjuração interrompida.");return;}
  c.health=life.eragonHealth.current;c.elapsed+=dt;
  if(c.elapsed>=c.spell.wind&&!c.hit){
   const {spell:s,target}=c;
   if(s.items.length&&choose(s,target)!==target){cancel("O alvo saiu do alcance.");return;}
   const error=spellProblem(s,target,life.eragonHealth);if(error){cancel(error);return;}
   if(!resources.spendMagic(s.cost,s.id)){cancel("Magia insuficiente.");return;}
   c.hit=true;latest=s.id;castCount++;
   if(s.id==="garjzla")light=75;
   else if(s.id==="skolir")ward=5;
   else if(s.id==="waise-heill")resources.heal("eragon",26,s.id);
   else applyStationSpell(s.id,target);
   resolve(c);
  }
  if(c.elapsed>=c.spell.wind+CAST_RECOVERY){cancel("");return;}
  present(c);
 }
 function absorb(entity,amount,onWard=()=>{}){if((entity==="eragon"||entity==="eragonHealth")&&ward>0&&amount>0){ward=0;onWard();return amount*.22;}return amount;}
 return {begin,cancel,step,absorb,casting:()=>!!current,snapshot:()=>({castCount,latest,light,ward,casting:current?.spell.id||null,castPhase:!current?null:current.hit?"release":"focus"})};
}
