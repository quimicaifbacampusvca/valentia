import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const file='src/domain/mesa-teste.js',pilot='scripts/comparativo-92-exec.mjs';
function sub(s,x,y){assert.ok(s.includes(x),'Marcador ausente: '+x);return s.replace(x,y);}
let e=await fs.readFile(file,'utf8');
e=sub(e,'export function give(s,target,random=Math.random){',`// Modo experimental: categoria da aberta fixada pelo remetente.
export function senderDestinations(p,c){
 return c.abordagens.filter(t=>p.zones[t].length<MAX||(t==='metalica'&&p.zones[t].length===MAX)||p.zones[t].some(x=>x.abordagens.some(to=>to!==t&&p.zones[to].length<MAX)));
}
export function give(s,target,random=Math.random,lockedType=null){`);
e=sub(e,"  const phase=s.phase;\n  const c=phase==='hidden'?take(s,random):s.open;",`  const phase=s.phase;
  if(s.senderCategoryExperiment&&phase==='open'&&s.open){
   const legal=senderDestinations(s.players[target],s.open);
   if(lockedType===null){if(s.players.some(p=>senderDestinations(p,s.open).length))throw Error('Categoria aberta obrigatória.');}
   else if(!legal.includes(lockedType))throw Error('Categoria definida pelo remetente indisponível.');
  }
  const c=phase==='hidden'?take(s,random):s.open;`);
e=sub(e,"s.pending={card:c,target,next:phase==='hidden'?'open':'reveal'};","s.pending={card:c,target,next:phase==='hidden'?'open':'reveal',...(s.senderCategoryExperiment&&phase==='open'?{lockedType}: {})};");
e=sub(e,"return card.abordagens.filter(t=>s.players[target].zones[t].length<MAX||(t==='metalica'&&s.players[target].zones[t].length===MAX));","return card.abordagens.filter(t=>(!s.senderCategoryExperiment||s.pending.next!=='reveal'||s.pending.lockedType===t)&&(s.players[target].zones[t].length<MAX||(t==='metalica'&&s.players[target].zones[t].length===MAX)));");
e=sub(e,"  if(isLimited(s)){\n    if(from===to||swapUid!==null","  if(s.senderCategoryExperiment&&s.pending?.next==='reveal'){\n    const locked=s.pending.lockedType;if(!locked||to===locked)throw Error('A categoria fixada não pode receber realocação.');\n    if(!destinations(s).length&&from!==locked)throw Error('É necessário liberar o destino fixado.');\n  }\n  if(isLimited(s)){\n    if(from===to||swapUid!==null");
e=sub(e,"if(s.phase!=='recipient'||destinations(s).length)throw Error('Há destino disponível.');","if(s.phase!=='recipient'||destinations(s).length||s.senderCategoryExperiment&&s.pending?.lockedType)throw Error('Há destino disponível ou categoria fixada.');");
await fs.writeFile(file,e);
let a=await fs.readFile(pilot,'utf8');
a=sub(a,'TYPES,shuffle,start,begin,give,place,reveal,move,canMove,destinations,','TYPES,shuffle,start,begin,give,place,reveal,move,canMove,destinations,senderDestinations,');
a=sub(a,"assert.equal(s.rulesVersion,'limited-v1');s.deck=","assert.equal(s.rulesVersion,'limited-v1');s.senderCategoryExperiment=true;s.deck=");
const helpers=`function projectedRisk(p,t,c,zones=p.zones){
 const cards=[...zones[t],c];if(cards.length>5&&t!=='metalica')return 'sem-espaco';
 const claims=formationChoices(t,cards);
 if(claims.length&&p.wins[t])return cards.length>=5?'duplicidade-obrigatoria':'duplicidade-possivel';
 if(claims.length)return 'conquista-possivel';
 return classifyFormation(t,cards).kind;
}
const harmful=r=>['duplicidade-obrigatoria','duplicidade-possivel','saturation','excess-electronic','excess-metallic','sem-espaco'].includes(r);
function bestOpenDelivery(s,actor,c,roles,r){
 const choices=s.players.flatMap((p,i)=>senderDestinations(p,c).map(t=>({target:i,type:t})));
 if(!choices.length)return {target:actor,type:null};
 if(roles[actor]==='iniciante'){const mine=choices.filter(x=>x.target===actor);return choose(mine.length&&r()>=.35?mine:choices,r);}
 let best=null,score=-Infinity;
 for(const x of choices){
  const p=s.players[x.target],own=x.target===actor,t=x.type,risk=projectedRisk(p,t,c);
  const utility=allocation(roles[x.target],p,t,c),threat=points(p);
  let v=own?utility+12:-utility-8-threat*6;
  if(!own&&harmful(risk))v+=roles[actor]==='sabotador'?125+threat*25:roles[actor]==='ofensivo'?70+threat*12:20;
  if(!own&&risk==='conquista-possivel'&&threat===2)v-=250;
  if(own&&risk==='sem-espaco')v-=80;
  v+=r()*.001;if(v>score){score=v;best=x;}
 }
 return best;
}
function bestLockedMove(s,owner,role){
 const p=s.players[owner],t=s.pending.lockedType,c=s.pending.card;
 if(!t||!canMove(s,owner))return null;
 const required=!destinations(s).length;
 if(role==='iniciante'&&!required)return null;
 const evaluateZones=zones=>TYPES.reduce((sum,k)=>sum+zoneValue(role,p,k,k===t?[...zones[k],c]:zones[k]),0);
 const initial=evaluateZones(p.zones),beforeRisk=projectedRisk(p,t,c);
 let best=null,delta=required?-Infinity:role==='realocador'?-.001:.01;
 for(const from of TYPES)for(const card of p.zones[from])for(const to of card.abordagens){
  if(from===to||to===t||p.zones[to].length>=5||required&&from!==t)continue;
  const z={...p.zones,[from]:p.zones[from].filter(x=>x.uid!==card.uid),[to]:[...p.zones[to],card]};
  if(z[t].length>=5&&t!=='metalica')continue;
  const after=projectedRisk(p,t,c,z);
  let value=evaluateZones(z)-initial;
  if(harmful(beforeRisk)&&!harmful(after))value+=role==='defensivo'||role==='conservador'?120:70;
  if(!harmful(beforeRisk)&&harmful(after))value-=80;
  if(value>delta){delta=value;best=[from,card.uid,to,null,p.zones[to].length];}
 }
 return best;
}
`;
a=sub(a,'function counters(){',helpers+'function counters(){');
a=sub(a,"const args=bestMove(s,owner,roles[owner]);","const args=bestLockedMove(s,owner,roles[owner]);");
a=sub(a,"const target=bestTarget(publicView(),actor,view,roles,decisions[actor],hidden);","const directed=hidden?null:bestOpenDelivery(publicView(),actor,view,roles,decisions[actor]);\n   const target=hidden?bestTarget(publicView(),actor,view,roles,decisions[actor],true):directed.target;");
a=sub(a,"view:hidden?view:top.id});","view:hidden?view:top.id,...(hidden?{}:{lockedType:directed.type,initialRisk:directed.type?projectedRisk(s.players[target],directed.type,top):'sem-destino',legalCategories:senderDestinations(s.players[target],top)})});");
a=sub(a,'give(s,target,random);check();resolveClaims();','give(s,target,random,directed?.type??null);check();resolveClaims();');
a=sub(a,"if(kind==='open'){stats[target].openReceived++;improve(target);}","if(kind==='open'){stats[target].openReceived++;if(directed.type){const before=projectedRisk(s.players[target],directed.type,s.pending.card),moves=stats[target].moves;improve(target);if(s.phase==='recipient')record('defesa-entrega',target,{lockedType:directed.type,beforeRisk:before,afterRisk:projectedRisk(s.players[target],directed.type,s.pending.card),moved:stats[target].moves>moves});else record('defesa-encerrou',target,{lockedType:directed.type,beforeRisk:before,moved:stats[target].moves>moves});}}");
a=sub(a,"const t=role==='iniciante'?choose(opts,r):[...opts].sort((a,b)=>allocation(role,p,b,c)-allocation(role,p,a,c))[0];","const t=kind==='open'?directed.type:role==='iniciante'?choose(opts,r):[...opts].sort((a,b)=>allocation(role,p,b,c)-allocation(role,p,a,c))[0];\n     if(kind==='open'){assert.deepEqual(opts,[directed.type]);assert.equal(t,s.pending.lockedType);}");
await fs.writeFile(pilot,a);
