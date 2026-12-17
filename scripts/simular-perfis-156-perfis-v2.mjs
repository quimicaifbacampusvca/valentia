import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {loadCatalog} from '../src/catalog-library.js';
import {MODELS,compatibleNode,modelSlotOrders,matchPositionedModels} from '../src/domain/formation-matcher.js';
import {expandedStock,clueKey} from './baralho-156.mjs';
import {TYPES,shuffle,start,begin,give,place,reveal,move,canMove,destinations,returnPending,classifyFormation,formationChoices,availableClaims,confirmClaim,deferClaim,canDeferClaim} from '../src/domain/mesa-teste.js';
const profiles=['iniciante','quimico','ofensivo','defensivo','construtor','adaptativo'];
const [nRaw='6',blocksRaw='100',offsetRaw='0']=process.argv.slice(2),n=Number(nRaw),blocks=Number(blocksRaw),offset=Number(offsetRaw),composition='expanded';
const relocationMode='limited',profileVersion='v2';
assert.ok(process.argv[5]===undefined||process.argv[5]==='limited','Modo inválido');
assert.ok(Number.isInteger(offset)&&offset>=0);
assert.ok(Number.isInteger(n)&&n>=2&&n<=6&&Number.isInteger(blocks)&&blocks>0);
const official=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(await fs.readFile(p,'utf8'))}));
const {catalog,stock,counts:backCounts}=expandedStock(official,JSON.parse(await fs.readFile('assets/cartas/variantes-aprovadas.json','utf8')));
const cardCount=156;
const clues=new Map();
for(const c of stock){const k=clueKey(c);if(!clues.has(k))clues.set(k,[]);clues.get(k).push(c);}
const stockByUid=new Map(stock.map(c=>[c.uid,c]));
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function shuffled(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function choose(xs,r){return xs[Math.floor(r()*xs.length)];}
function combinations(xs,k){if(!k)return [[]];return xs.flatMap((x,i)=>combinations(xs.slice(i+1),k-1).map(rest=>[x,...rest]));}
const lineups=combinations(profiles,n);
const recipeSlots=Object.fromEntries(TYPES.map(t=>[t,MODELS.filter(m=>m.type===t).flatMap(m=>modelSlotOrders(m).map(order=>order.map(i=>new Set(catalog.filter(c=>compatibleNode(m,i,c)).map(c=>c.id)))))]));
const cache=new Map();
function feature(type,cards){
 const key=type+':'+cards.map(c=>c.id).join('|');if(cache.has(key))return cache.get(key);
 const choices=formationChoices(type,cards);
 const kind=choices.length?'conquest':classifyFormation(type,cards).kind;
 let potential=type==='metalica'?cards.length*8:0;
 if(type!=='metalica'&&cards.length){
  potential=-cards.length*4;
  for(const slots of recipeSlots[type]){
   if(slots.length<=cards.length)continue;
   if(cards.every((c,i)=>slots[i]?.has(c.id)))potential=Math.max(potential,18+cards.length*7-(slots.length-cards.length)*5);
  }
 }
 const v={kind,valid:choices.length>0,potential,maxLength:Math.max(0,...choices.map(c=>c.length)),length:cards.length};
 if(cache.size<180000)cache.set(key,v);return v;
}
// Exact legal witnesses: never use identities of the actual hidden stock.
// Enumerate catalog variants, multiplicities and legal positions once.
const inventory=new Map();for(const c of stock)inventory.set(c.id,(inventory.get(c.id)??0)+1);
const prefixKey=(t,cs)=>t+':'+cs.map(c=>typeof c==='string'?c:c.id).join('|');
const longPrefixes=new Map(),seenWitnesses=new Set();
for(const model of MODELS.filter(m=>m.nodes.length>=3)){
 for(const order of modelSlotOrders(model)){
  const slots=order.map(i=>catalog.filter(c=>compatibleNode(model,i,c)));
  function visit(seq,counts){
   if(seq.length===slots.length){
    const ids=seq.map(c=>c.id),key=model.type+':'+ids.join('|');
    if(seenWitnesses.has(key))return;seenWitnesses.add(key);
    const result=matchPositionedModels(model.type,seq.map((c,i)=>({...c,uid:c.id+'#'+i})));
    if(!result||result.label!==model.label)return;
    for(let i=1;i<=ids.length;i++){
     const k=prefixKey(model.type,ids.slice(0,i)),missing=ids.slice(i);
     const entry={label:model.label,id:model.id,length:ids.length,missing};
     const xs=longPrefixes.get(k)??[];xs.push(entry);longPrefixes.set(k,xs);
    }
    return;
   }
   for(const c of slots[seq.length]){
    const count=counts[c.id]??0;if(count>=(inventory.get(c.id)??0))continue;
    visit([...seq,c],{...counts,[c.id]:count+1});
   }
  }
  visit([],{});
 }
}
assert.ok(longPrefixes.size>0&&[...longPrefixes.values()].some(xs=>xs.some(x=>x.length===5)),'Sem testemunhas complexas');
const points=p=>TYPES.filter(t=>p.wins[t]).length;
const minds=new WeakMap();
const getMind=p=>minds.get(p);
const longOptions=(t,cards)=>longPrefixes.get(prefixKey(t,cards))??[];
const prefixProgress=(p,t,cards)=>{
 const options=longOptions(t,cards),plan=getMind(p)?.goals[t];
 if(!cards.length||!options.length)return null;
 const same=plan&&options.find(x=>x.id===plan.id);
 return same??options.reduce((best,x)=>!best||x.length>best.length?x:best,null);
};
function styleFor(s,i,role){
 if(role!=='adaptativo')return role;
 const p=s.players[i],own=points(p);
 if(own===2)return 'defensivo';
 if(s.players.some((q,j)=>j!==i&&points(q)===2))return 'ofensivo';
 if(TYPES.some(t=>t!=='metalica'&&!p.wins[t]&&p.zones[t].length>0&&longOptions(t,p.zones[t]).some(x=>x.length>=4)))return 'construtor';
 return 'quimico';
}
function constructionValue(p,t,cards,f){
 if(t==='metalica')return f.valid?140:cards.length*13;
 if(!cards.length)return 0;
 const progress=prefixProgress(p,t,cards),goal=getMind(p)?.goals[t];
 if(progress){
  // The desired full recipe beats a short ready subset; a viable prefix
  // keeps value instead of being dominated by any two-card claim.
  const continuation=progress.missing.length>0;
  return (continuation?30:95)+cards.length*17+progress.length*12+(goal?.id===progress.id?22:0);
 }
 if(f.valid)return 58+f.maxLength*12;
 return f.kind==='incomplete'?-18-cards.length*5:-65;
}
function chooseGoal(p,t,cards,available){
 const options=longOptions(t,cards).filter(x=>x.missing.length>0);
 let best=null,score=-Infinity;
 for(const x of options){
  const need={};for(const id of x.missing)need[id]=(need[id]??0)+1;
  if(Object.entries(need).some(([id,n])=>(available.get(id)??0)<n))continue;
  const abundance=Object.entries(need).reduce((a,[id,n])=>a+Math.log1p((available.get(id)??0)/n),0);
  // Prefer four/five cards, but account for public remaining availability.
  const v=18*x.length-5*x.missing.length+4*abundance;
  if(v>score){score=v;best=x;}
 }
 return best;
}
function zoneValue(profile,p,t,cards){
 const f=feature(t,cards),won=!!p.wins[t];
 if(won){
  if(f.valid)return cards.length>=5?-260:profile==='defensivo'?-70:-42;
  return f.kind==='incomplete'?-cards.length*(profile==='defensivo'?15:6):-85;
 }
 if(profile==='construtor')return constructionValue(p,t,cards,f);
 if(profile==='iniciante')return f.valid?80+f.maxLength:cards.length&&t==='metalica'?cards.length*7:0;
 if(f.valid)return 115+f.maxLength*3;
 if(f.kind!=='incomplete')return profile==='defensivo'?-95:-48;
 if(profile==='defensivo')return f.potential>0?f.potential*.9:-cards.length*9;
 if(profile==='ofensivo')return f.potential*.85;
 return f.potential*1.15;
}
function allocation(profile,p,t,c){return zoneValue(profile,p,t,[...p.zones[t],c])-zoneValue(profile,p,t,p.zones[t]);}
function options(p,c){return c.abordagens.filter(t=>p.zones[t].length<5||(t==='metalica'&&p.zones[t].length===5));}
function targetValue(s,actor,c,roles,i){
 const p=s.players[i],style=styleFor(s,actor,roles[actor]),receiver=styleFor(s,i,roles[i]),opts=options(p,c);
 if(!opts.length)return i===actor?-200:5;
 const values=opts.map(t=>allocation(receiver,p,t,c));
 const utility=receiver==='iniciante'?values.reduce((a,b)=>a+b,0)/values.length:Math.max(...values);
 const threat=points(p),own=points(s.players[actor]);
 if(i===actor){
  const victory=own===2&&opts.some(t=>!p.wins[t]&&feature(t,[...p.zones[t],c]).valid);
  return utility+(style==='ofensivo'?5:18)+(victory?180:0);
 }
 const outcomes=opts.map(t=>{
  const cards=[...p.zones[t],c],f=feature(t,cards);
  return {t,f,won:!!p.wins[t],len:cards.length};
 });
 const danger=outcomes.some(x=>!x.won&&x.f.valid);
 if(threat===2&&danger)return -500;
 const forcedBurst=outcomes.every(x=>(x.won&&x.f.valid&&x.len>=5)||['saturation','excess-electronic','excess-metallic'].includes(x.f.kind));
 const forcedRisk=outcomes.every(x=>x.won||x.f.potential<0||x.f.kind!=='incomplete');
 if(style==='ofensivo')return -utility+ (forcedBurst?95+threat*25:forcedRisk?26+threat*8:-threat*12-12);
 if(style==='defensivo')return -utility-(danger?80:0)-threat*18-18+(forcedBurst?18:0);
 return -utility-threat*8-12;
}
// Carta fechada: somente classe e famílias possíveis.
function bestTarget(s,actor,view,roles,r,hidden){
 const role=roles[actor];if(role==='iniciante')return r()<.35?Math.floor(r()*n):actor;
 let candidates;
 if(hidden){
  const publicIds=new Set([...(s.open?[s.open.uid]:[]),...s.players.flatMap(p=>TYPES.flatMap(t=>[...p.zones[t],...(p.wins[t]?.cards??[])].map(c=>c.uid)))]);
  const plausible=(clues.get(clueKey(view))??[]).filter(c=>!publicIds.has(c.uid));
  if(!plausible.length)throw Error('Pista sem candidato no estoque conhecido');
  candidates=plausible.length<=8?plausible:shuffled(plausible,r).slice(0,8);
 }else candidates=[view];
 let best=actor,score=-Infinity;
 for(let i=0;i<n;i++){
  const v=candidates.reduce((sum,c)=>sum+targetValue(s,actor,c,roles,i),0)/candidates.length+r()*.001;
  if(v>score){best=i;score=v;}
 }
 return best;
}
// Same zone scoring, but restrict to moving ONE existing card between
// compatible unfinished categories, appended at the end of the destination.
function bestMove(s,owner,role){
 if(role==='iniciante'||!canMove(s,owner))return null;
 const p=s.players[owner];let best=null,delta=.01;
 for(const from of TYPES){
  const a=p.zones[from],oldA=zoneValue(role,p,from,a);
  for(const c of a)for(const to of c.abordagens){
   if(to===from)continue;
   const b=p.zones[to];if(b.length>=5)continue;
   const value=zoneValue(role,p,from,a.filter(x=>x.uid!==c.uid))+zoneValue(role,p,to,[...b,c])-oldA-zoneValue(role,p,to,b);
   if(value>delta){delta=value;best=[from,c.uid,to,null,b.length];}
  }
 }
 return best;
}
function counters(){return {turns:0,selfGifts:0,rivalGifts:0,received:0,confirmations:0,deferrals:0,duplicates:0,saturations:0,electronicExcess:0,metallicExcess:0,moves:0,openReceived:0,returns:0};}
function play(seed,roles,rotation,block,lineup){
 const random=rng(seed),decisions=roles.map((_,i)=>rng((seed^Math.imul(i+1,0x9e3779b9))>>>0));
 const s=start(official,n,()=>.5,{manualClaims:true});s.deck=shuffle(stock.map(c=>({...c})),random);s.open=s.deck.pop();
 assert.equal(s.manualClaims,true);
 const initial=new Set([...s.deck,s.open].map(c=>c.uid));assert.equal(initial.size,cardCount);
 const stats=roles.map(counters),formations={},history=roles.map(()=>[]),goalHistory=roles.map(()=>[]);let seen=0,turns=0,steps=0,permit=null,lastMoveTurn=-1;
 for(let i=0;i<n;i++)minds.set(s.players[i],{goals:{},blocked:{}});
 function refreshPlans(){
  const available=new Map(inventory);
  for(const p of s.players)for(const t of TYPES)for(const c of [...p.zones[t],...(p.wins[t]?.cards??[])])available.set(c.id,(available.get(c.id)??0)-1);
  for(let i=0;i<n;i++){
   if(!['construtor','adaptativo'].includes(roles[i]))continue;
   const p=s.players[i],mind=getMind(p),style=styleFor(s,i,roles[i]);
   for(const t of ['ionica','covalente']){
    const cards=p.zones[t],key=prefixKey(t,cards),old=mind.goals[t];
    const options=longOptions(t,cards);
    if(old){
     const compatible=options.filter(x=>x.id===old.id);
     const feasible=compatible.some(x=>{
      const need={};for(const id of x.missing)need[id]=(need[id]??0)+1;
      return Object.entries(need).every(([id,count])=>(available.get(id)??0)>=count);
     });
     if(cards.length>old.progress){old.progress=cards.length;old.lastReceived=stats[i].received;}
     if(p.wins[t]||!cards.length||!feasible||stats[i].received-old.lastReceived>=8){
      goalHistory[i].push({event:'abandoned',type:t,label:old.label,length:old.length,turn:turns,reason:p.wins[t]?'other-claim':!cards.length?'empty':!feasible?'incompatible-or-unavailable':'stalled'});
      delete mind.goals[t];mind.blocked[t]=key;
     }
    }
    if(!mind.goals[t]&&style==='construtor'&&!p.wins[t]&&cards.length&&mind.blocked[t]!==key){
     const next=chooseGoal(p,t,cards,available);
     if(next){mind.goals[t]={...next,progress:cards.length,lastReceived:stats[i].received};goalHistory[i].push({event:'planned',type:t,label:next.label,length:next.length,turn:turns});}
    }
   }
  }
 }

 function check(){
  const cards=[...s.deck,...s.discard,...(s.open?[s.open]:[]),...(s.pending?[s.pending.card]:[]),...s.players.flatMap(p=>TYPES.flatMap(t=>[...p.zones[t],...(p.wins[t]?.cards??[])]))];
  assert.equal(cards.length,cardCount);assert.equal(new Set(cards.map(c=>c.uid)).size,cardCount);assert.ok(cards.every(c=>initial.has(c.uid)&&stockByUid.get(c.uid).id===c.id&&clueKey(stockByUid.get(c.uid))===clueKey(c)));
  for(const e of s.motions.filter(e=>e.seq>seen)){
   const owner=e.legs[0]?.from?.owner;
   if(Number.isInteger(owner)){
    if(e.kind==='burst')stats[owner].duplicates++;
    if(e.kind==='saturation')stats[owner].saturations++;
    if(e.kind==='excess-electronic')stats[owner].electronicExcess++;
    if(e.kind==='excess-metallic')stats[owner].metallicExcess++;
    if(['move','swap','reorder'].includes(e.kind)){
     assert.equal(e.kind,'move','Troca/reordenação proibida');
     assert.ok(permit&&e.turn===permit.turn&&lastMoveTurn!==e.turn,'Movimento fora da janela ou repetido');
     assert.equal(owner,permit.owner);assert.equal(e.legs.length,1);
     const leg=e.legs[0];assert.equal(leg.uid,permit.uid);
     assert.equal(leg.from.kind,'group');assert.equal(leg.to.kind,'group');
     assert.equal(leg.to.owner,owner);assert.equal(leg.from.type,permit.from);assert.equal(leg.to.type,permit.to);
     assert.ok(leg.from.type!==leg.to.type);
     lastMoveTurn=e.turn;permit=null;stats[owner].moves++;
    }
   }
  }
  seen=s.motionSeq;refreshPlans();
  for(const p of s.players)for(const t of TYPES)if(p.wins[t])assert.ok(formationChoices(t,p.wins[t].cards).some(c=>c.length===p.wins[t].cards.length),'Conquista inválida');
  if(s.phase==='finished'&&Number.isInteger(s.winner))assert.equal(points(s.players[s.winner]),3);
 }
 function resolveClaims(){
  let guard=0;
  while(s.phase==='claim'){
   assert.ok(++guard<=15,'Ciclo de confirmação');
   const owner=s.claimReview.owner,p=s.players[owner],role=roles[owner],r=decisions[owner];
   const choices=availableClaims(s,owner);
   if(!choices.length){assert.ok(canDeferClaim(s,owner));deferClaim(s,owner);stats[owner].deferrals++;check();continue;}
   const style=styleFor(s,owner,role),mind=getMind(p),canWait=canDeferClaim(s,owner);
   function shouldWait(choice){
    if(!canWait)return false;
    if(p.wins[choice.type])return style==='defensivo'||style==='construtor'||style==='adaptativo';
    const goal=mind.goals[choice.type];
    return style==='construtor'&&goal&&choice.formed?.label!==goal.label&&longOptions(choice.type,p.zones[choice.type]).some(x=>x.id===goal.id&&x.missing.length>0);
   }
   const ordered=[...choices].sort((a,b)=>Number(!!p.wins[a.type])-Number(!!p.wins[b.type])||Number(mind.goals[b.type]?.label===b.formed?.label)-Number(mind.goals[a.type]?.label===a.formed?.label)||b.length-a.length);
   let best=role==='iniciante'?choices[0]:ordered.find(x=>!shouldWait(x))??ordered[0];
   const duplicate=!!p.wins[best.type],goal=mind.goals[best.type];
   const extending=best.type!=='metalica'&&feature(best.type,p.zones[best.type]).potential>0;
   const probability=role==='iniciante'?0:shouldWait(best)?1:duplicate?(style==='defensivo'||style==='construtor'?1:style==='ofensivo'?.65:.85):points(p)===2?0:style==='construtor'&&extending?.75:style==='quimico'&&extending?.10:0;
   if(canWait&&r()<probability){deferClaim(s,owner);stats[owner].deferrals++;check();continue;}
   const label=best.formed?.label;
   if(!duplicate&&goal){
    goalHistory[owner].push({event:label===goal.label?'completed':'abandoned',type:best.type,label:goal.label,length:goal.length,turn:turns,reason:label===goal.label?'goal-claim':'fallback-claim'});
    delete mind.goals[best.type];mind.blocked[best.type]=prefixKey(best.type,p.zones[best.type]);
   }
   confirmClaim(s,owner,best.type,best.uids);stats[owner].confirmations++;
   history[owner].push({type:best.type,label,length:best.length,duplicate,turn:turns,style});
   if(!duplicate&&label){const k=best.type+':'+label;formations[k]=(formations[k]??0)+1;}check();
  }
 }
 function improve(owner){
  assert.ok(s.phase==='recipient'&&s.pending?.next==='reveal'&&s.pending.target===owner,'Somente destinatário da aberta');
  assert.ok(lastMoveTurn!==s.turn&&!permit,'Limite de uma transferência por entrega');
  const args=bestMove(s,owner,styleFor(s,owner,roles[owner]));if(!args)return;
  const [from,uid,to,swap,pos]=args;
  assert.ok(from!==to&&swap===null&&pos===s.players[owner].zones[to].length);
  assert.ok(s.players[owner].zones[from].some(c=>c.uid===uid&&c.abordagens.includes(to)));
  assert.ok(s.players[owner].zones[to].length<5);
  permit={turn:s.turn,owner,from,uid,to};
  move(s,owner,...args);check();assert.equal(permit,null,'Evento de transferência não registrado');resolveClaims();
 }
 while(s.phase!=='finished'&&turns<300){
  assert.equal(s.phase,'handoff');begin(s,random);check();if(s.phase==='finished')break;
  turns++;stats[s.active].turns++;
  for(const kind of ['hidden','open']){
   if(s.phase==='finished')break;
   if(s.phase!==kind)continue;
   const actor=s.active,hidden=kind==='hidden',top=hidden?s.deck.at(-1):s.open;
   if(!top){give(s,actor,random);check();continue;}
   const view=hidden?{classe:top.classe,familias_possiveis:[...top.familias_possiveis]}:top;
   const target=bestTarget(s,actor,view,roles,decisions[actor],hidden);
   stats[actor][target===actor?'selfGifts':'rivalGifts']++;stats[target].received++;
   give(s,target,random);check();resolveClaims();
   if(s.phase==='recipient'){
    if(kind==='open'){stats[target].openReceived++;improve(target);}
    if(s.phase==='finished')break;
    assert.equal(s.phase,'recipient');const opts=destinations(s);
    if(!opts.length){returnPending(s);stats[target].returns++;}
    else{
     const p=s.players[target],role=roles[target],style=styleFor(s,target,role),r=decisions[target],c=s.pending.card;
     const ranked=[...opts].sort((a,b)=>allocation(style,p,b,c)-allocation(style,p,a,c));
     const t=role==='iniciante'?(r()<.7&&ranked.some(t=>feature(t,[...p.zones[t],c]).valid&&!p.wins[t])?ranked[0]:choose(opts,r)):ranked[0];
     place(s,t);
    }
    check();resolveClaims();
   }
   assert.ok(++steps<=600);
  }
  if(s.phase==='reveal'){const prev=s.active;reveal(s,random);assert.equal(s.active,(prev+1)%n);check();}
  assert.ok(['finished','handoff'].includes(s.phase),'Fase não resolvida: '+s.phase);
 }
 const winner=s.phase==='finished'&&Number.isInteger(s.winner)?s.winner:null;
 for(let i=0;i<n;i++){
  const active=[];
  for(const e of history[i]){
   if(e.duplicate){const at=active.indexOf(e.type);assert.ok(at>=0);active.splice(at,1);}
   else{assert.ok(!active.includes(e.type));active.push(e.type);}
  }
  assert.equal(active.length,points(s.players[i]));
  for(const t of TYPES)if(s.players[i].wins[t])assert.ok(active.includes(t));
  for(const [type,goal] of Object.entries(getMind(s.players[i]).goals))goalHistory[i].push({event:'unfinished',type,label:goal.label,length:goal.length,turn:turns});
 }
 return {seed,block,lineup,rotation,roles,winner,winnerProfile:winner===null?null:roles[winner],reason:winner!==null?'vitoria':s.phase==='finished'?'esgotamento':'limite',turns,stats,history,goalHistory,formations,recycles:s.recycles,finalPoints:s.players.map(points),winningForms:winner===null?null:Object.fromEntries(TYPES.map(t=>[t,s.players[winner].wins[t].label]))};
}
const results=[];
for(let block=offset;block<offset+blocks;block++)for(let l=0;l<lineups.length;l++){
 // Mesmo sorteio inicial em cada rotação; cada perfil ocupa cada assento
 // igualmente. A ordem base muda entre blocos, sem alterar o baralho.
 const seed=(Math.imul(block+1,1009)+Math.imul(l+1,65537)+n*7919)>>>0;
 const base=shuffled(lineups[l],rng(seed^0xabcdef));
 for(let rotation=0;rotation<n;rotation++){
  const roles=base.map((_,i)=>base[(i+rotation)%n]);
  results.push(play(seed,roles,rotation,block,l));
 }
 if(results.length%120===0)console.log(n,composition,results.length);
}
const quantile=(xs,q)=>{const a=[...xs].sort((a,b)=>a-b);return a.length?a[Math.floor((a.length-1)*q)]:null;};
const winners=results.filter(r=>r.winner!==null);
const summary=profiles.map(profile=>{
 const exposure=results.flatMap(r=>r.roles.flatMap((role,seat)=>role===profile?[{r,seat,stats:r.stats[seat]}]:[]));
 const wins=exposure.filter(x=>x.r.winner===x.seat),perSeat=Array.from({length:n},(_,seat)=>{const rows=exposure.filter(x=>x.seat===seat);return {seat,entries:rows.length,wins:rows.filter(x=>x.r.winner===seat).length};});
 assert.ok(perSeat.every(x=>x.entries===perSeat[0].entries),'Exposição desequilibrada por assento');
 const totals=counters();for(const x of exposure)for(const k of Object.keys(totals))totals[k]+=x.stats[k];
 return {profile,entries:exposure.length,wins:wins.length,winPct:100*wins.length/exposure.length,relativeToUniform:n*wins.length/exposure.length,seat:perSeat,averageFinalPoints:exposure.reduce((a,x)=>a+x.r.finalPoints[x.seat],0)/exposure.length,totals};
});
assert.ok(summary.every(x=>x.entries===summary[0].entries),'Exposição desigual entre perfis');
assert.equal(summary.reduce((a,x)=>a+x.wins,0),winners.length);
assert.ok(summary.some(x=>x.totals.confirmations>0));if(blocks>=10)assert.ok(summary.some(x=>x.totals.deferrals>0));
assert.ok(summary.every(x=>x.totals.moves<=x.totals.openReceived),'Excesso de transferências');
assert.ok(results.every(r=>r.stats.every(x=>x.moves<=x.openReceived)));
const report={players:n,composition,relocationMode,profileVersion,relocationPolicy:'uma transferência entre categorias por entrega de carta aberta, antes da incorporação, incluindo destinatário próprio; sem troca/reordenação; no fim da categoria',cards:cardCount,blocks,offset,lineups,backCounts,hiddenPolicy:'somente verso, amostra de até oito cartas plausíveis',manualClaims:true,fr:'permissão de ensaio; arte/catálogo oficial ainda não atualizados',matches:results.length,wins:winners.length,limits:results.filter(r=>r.reason==='limite').length,exhausted:results.filter(r=>r.reason==='esgotamento').length,turnsP50:quantile(winners.map(r=>r.turns),.5),turnsP90:quantile(winners.map(r=>r.turns),.9),turnsAllP50:quantile(results.map(r=>r.turns),.5),summary,results};
await fs.mkdir('mixed-sim-results',{recursive:true});await fs.writeFile('mixed-sim-results/'+n+'-'+composition+'-'+offset+'.json',JSON.stringify(report));
console.log(JSON.stringify({...report,results:undefined},null,2));
