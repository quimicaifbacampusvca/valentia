// Instrumentação exclusiva do simulador. Não modifica estado, sementes ou decisões.
import assert from 'node:assert/strict';
import { TYPES, formationChoices } from '../../src/domain/mesa-teste.js';
import { MODELS, compatibleNode, modelSlotOrders, matchPositionedModels } from '../../src/domain/formation-matcher.js';
const ids=cards=>cards.map(c=>c.uid);
const byType=(p,fn)=>Object.fromEntries(TYPES.map(t=>[t,fn(t)]));
const loc=(kind,seat=null,type=null)=>({kind,seat,type});
function partition(s){
 const out=[];
 const put=(cards,where)=>cards.forEach(c=>out.push({card:c,...where}));
 put(s.deck,loc('monte'));put(s.discard,loc('descarte'));
 if(s.open)put([s.open],loc('aberta'));
 if(s.pending)put([s.pending.card],loc('pendente',s.pending.target));
 s.players.forEach((p,seat)=>{
  TYPES.forEach(t=>{put(p.zones[t],loc('montagem',seat,t));put(p.wins[t]?.cards??[],loc('conquista',seat,t));});
 });
 return out;
}
function snapshot(s){
 return {turn:s.turn,round:Math.floor((s.turn-1)/s.players.length)+1,active:s.active,phase:s.phase,recycles:s.recycles,
  deck:ids(s.deck),discard:ids(s.discard),open:s.open?.uid??null,pending:s.pending?{uid:s.pending.card.uid,target:s.pending.target}:null,
  players:s.players.map((p,seat)=>({seat,zones:byType(p,t=>ids(p.zones[t])),wins:byType(p,t=>p.wins[t]?{label:p.wins[t].label,modelId:p.wins[t].modelId??null,uids:ids(p.wins[t].cards)}:null)}))};
}
function counts(s){
 return {monte:s.deck.length,descarte:s.discard.length,aberta:Number(!!s.open),pendente:Number(!!s.pending),montagem:s.players.reduce((a,p)=>a+TYPES.reduce((b,t)=>b+p.zones[t].length,0),0),conquista:s.players.reduce((a,p)=>a+TYPES.reduce((b,t)=>b+(p.wins[t]?.cards.length??0),0),0)};
}
const modelsByType=Object.fromEntries(TYPES.map(t=>[t,MODELS.filter(m=>m.type===t).sort((a,b)=>a.nodes.length-b.nodes.length||a.id.localeCompare(b.id))]));
// Teste exato de existência de pelo menos uma receita a partir de um conjunto
// de cartas; não supõe que o agente possa rearranjar a bancada atual.
function recipe(type,cards){
 if(type==='metalica'){const c=cards.filter(c=>c.abordagens.includes(type));return c.length>=5?{label:'Rede metálica',uids:ids(c.slice(0,5))}:null;}
 for(const m of modelsByType[type]){
  const options=m.nodes.map((_,i)=>cards.filter(c=>compatibleNode(m,i,c)));
  if(options.some(a=>!a.length))continue;
  for(const order of modelSlotOrders(m)){
   const chosen=[],used=new Set();
   function search(i){
    if(i===order.length)return matchPositionedModels(type,chosen)?.modelId===m.id?{modelId:m.id,label:m.label,uids:ids(chosen)}:null;
    const tried=new Set();
    for(const c of options[order[i]]){
     if(used.has(c.uid)||tried.has(c.id))continue;
     tried.add(c.id);chosen.push(c);used.add(c.uid);
     const w=search(i+1);if(w)return w;
     used.delete(c.uid);chosen.pop();
    }
    return null;
   }
   const result=search(0);if(result)return result;
  }
 }
 return null;
}
function opportunities(s,all,returned){
 const available=all.filter(x=>['monte','aberta','pendente','descarte'].includes(x.kind));
 const recycled=new Set(returned);
 const unlocked=all.filter(x=>x.kind!=='conquista');
 const results=[];
 for(const [seat,p] of s.players.entries())for(const type of TYPES){
  if(p.wins[type])continue;
  const zone=p.zones[type],zoneIds=new Set(ids(zone)),claims=formationChoices(type,zone).map(c=>({label:c.formed.label,uids:c.uids}));
  const next=[];
  if(zone.length<5){
   const grouped=new Map();
   for(const x of all){
    if(zoneIds.has(x.card.uid)||!x.card.abordagens.includes(type))continue;
    if(!grouped.has(x.card.id))grouped.set(x.card.id,[]);grouped.get(x.card.id).push(x);
   }
   for(const entries of grouped.values()){
    const c=entries[0].card;
    const hits=formationChoices(type,[...zone,c]).filter(h=>h.uids.includes(c.uid));
    if(!hits.length)continue;
    next.push({variant:c.id,symbol:c.simbolo,labels:[...new Set(hits.map(h=>h.formed.label))],copies:entries.map(x=>({uid:x.card.uid,source:x.kind,seat:x.seat,type:x.type,recycled:recycled.has(x.card.uid)}))});
   }
  }
  // A carta pendente pode estar comprometida com outro destinatário; por isso
  // o conjunto de circulação livre inclui apenas monte, descarte e aberta.
  const free=available.filter(x=>x.kind!=='pendente').map(x=>x.card);
  const freeRecipe=recipe(type,[...zone,...free]);
  const unlockedRecipe=freeRecipe??recipe(type,unlocked.map(x=>x.card));
  const stockRecipe=unlockedRecipe??recipe(type,all.map(x=>x.card));
  results.push({seat,type,zone:ids(zone),claims,next,freeRecipe,unlockedRecipe,stockRecipe,classification:freeRecipe?'receita_em_circulacao':unlockedRecipe?'depende_de_retencao_ou_pendente':stockRecipe?'depende_de_conquista_bloqueada':'sem_receita_no_estoque'});
 }
 return results;
}
export function createCirculationAudit(s,roles,initialCount,seed){
 const initial=snapshot(s),initialUids=new Set(partition(s).map(x=>x.card.uid));
 assert.equal(initialUids.size,initialCount);
 const events=[],cycles=[],rounds=[];let eventSeq=0,completedTurns=0;
 const add=(kind,state,detail={})=>{const e={seq:++eventSeq,kind,turn:state.turn,round:Math.floor((state.turn-1)/roles.length)+1,active:state.active,phase:state.phase,cycle:state.recycles,...detail};events.push(e);return e;};
 function verify(state){
  const all=partition(state),uids=ids(all.map(x=>x.card));
  assert.equal(uids.length,initialCount,'Quantidade de cartas');assert.equal(new Set(uids).size,initialCount,'Carta duplicada');
  assert.ok(uids.every(uid=>initialUids.has(uid)),'Carta alheia ao estoque');return all;
 }
 function observer(kind,state,detail){
  if(kind==='before-refill'){
   verify(state);
   assert.equal(state.deck.length,0);
   const e=add(kind,state);
   cycles.push({cycle:state.recycles+1,beforeSeq:e.seq,before:snapshot(state),beforeCounts:counts(state),returned:ids(state.discard)});
  }else if(kind==='after-refill'){
   const all=verify(state),cycle=cycles.at(-1),e=add(kind,state);
   assert.equal(cycle.cycle,state.recycles);
   assert.deepEqual(ids(state.deck).sort(),[...cycle.returned].sort(),'Descarte não retornou integralmente');
   assert.equal(state.discard.length,0);
   const after=snapshot(state);
   for(const key of ['open','pending','players'])assert.deepEqual(after[key],cycle.before[key],'Reciclagem alterou cartas fora do descarte: '+key);
   Object.assign(cycle,{afterSeq:e.seq,after,afterCounts:counts(state),opportunities:opportunities(state,all,cycle.returned)});
  }else if(kind==='motion'){
   add(detail.kind,state,{motionSeq:detail.seq,legs:detail.legs.map(l=>({uid:l.uid,from:l.from,to:l.to}))});
  }else if(kind==='gain'||kind==='loss'){
   add(kind,state,detail);
  }
 }
 function onTurnComplete(state){
  completedTurns++;
  if(completedTurns%roles.length===0){
   verify(state);
   rounds.push({round:completedTurns/roles.length,throughSeq:eventSeq,inventory:snapshot(state),counts:counts(state)});
  }
 }
 function finish(state,startedTurns){
  const final=snapshot(state);verify(state);
  assert.equal(cycles.length,state.recycles);
  for(let i=0;i<cycles.length;i++){
   const c=cycles[i],next=cycles[i+1],endSeq=next?.beforeSeq??eventSeq;
   const endpoint=next?.before??final;
   const interval=events.filter(e=>e.seq>c.afterSeq&&e.seq<=endSeq);
   const tracked=new Map(c.returned.map(uid=>[uid,{uid,deliveries:[],placements:[],gains:[],discardedAgain:[]}]));
   for(const e of interval){
    if(e.kind==='gain')for(const uid of e.uids){const t=tracked.get(uid);if(t)t.gains.push({seq:e.seq,round:e.round,seat:e.owner,type:e.type,label:e.label});}
    for(const l of e.legs??[]){
     const t=tracked.get(l.uid);if(!t)continue;
     if(e.kind==='give')t.deliveries.push({seq:e.seq,round:e.round,source:l.from.kind,seat:l.to.owner});
     if(e.kind==='place'||e.kind==='move')t.placements.push({seq:e.seq,round:e.round,kind:e.kind,seat:l.to.owner,type:l.to.type});
     if(l.to.kind==='discard')t.discardedAgain.push({seq:e.seq,round:e.round,reason:e.kind,seat:l.from.owner,type:l.from.type});
    }
   }
   const finalLocations=new Map();
   const put=(uids,kind,seat=null,type=null)=>uids.forEach(uid=>finalLocations.set(uid,{kind,seat,type}));
   put(endpoint.deck,'monte');put(endpoint.discard,'descarte');
   if(endpoint.open)put([endpoint.open],'aberta');
   if(endpoint.pending)put([endpoint.pending.uid],'pendente',endpoint.pending.target);
   endpoint.players.forEach(p=>TYPES.forEach(t=>{put(p.zones[t],'montagem',p.seat,t);put(p.wins[t]?.uids??[],'conquista',p.seat,t);}));
   for(const t of tracked.values()){t.endpoint=finalLocations.get(t.uid);assert.ok(t.endpoint,t.uid);}
   const cards=[...tracked.values()];
   const totalGains=interval.filter(e=>e.kind==='gain');
   c.followup={endSeq,until:next?'proxima_reciclagem':'encerramento',roundsEquivalent:(endpoint.turn-c.after.turn)/roles.length,
    cards,counts:{returned:cards.length,redistributed:cards.filter(c=>c.deliveries.length).length,placed:cards.filter(c=>c.placements.length).length,usedInConquest:cards.filter(c=>c.gains.length).length,rediscarded:cards.filter(c=>c.discardedAgain.length).length,lockedAtEnd:cards.filter(c=>c.endpoint.kind==='conquista').length,allNewConquests:totalGains.length,newConquestsWithRecycled:totalGains.filter(e=>e.uids.some(uid=>tracked.has(uid))).length}};
  }
  return {seed,roles,initial,rounds,events,cycles,final,finalCounts:counts(state),startedTurns,completedTurns,completedRounds:Math.floor(completedTurns/roles.length),extraCompletedTurns:completedTurns%roles.length,roundsEquivalent:startedTurns/roles.length};
 }
 return {observer,onTurnComplete,finish};
}
