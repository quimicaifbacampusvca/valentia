import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {loadCatalog} from '../src/catalog-library.js';
import {MODELS,compatibleNode,modelSlotOrders} from '../src/domain/formation-matcher.js';
import {expandedStock,clueKey} from './baralho-156.mjs';
import {sizedStock,DECK_SIZE_BY_PLAYERS} from './baralho-por-jogadores.mjs';
import {cohesionOf} from '../src/domain/reciclagem-limite.js';
import {TYPES,shuffle,start,begin,give,place,reveal,move,canMove,destinations,returnPending,classifyFormation,formationChoices,availableClaims,confirmClaim,deferClaim,canDeferClaim} from '../src/domain/mesa-teste.js';
const profiles=['iniciante','quimico','ofensivo','defensivo','construtor','adaptativo','finalizador','planejador','metalurgico','conservador','arriscado','sabotador','recuperador','realocador'];
const historical=new Set(profiles.slice(0,6));
let n=2;
const duels=process.argv.includes('--duelos');
const triples=process.argv.includes('--trios');
const quads=process.argv.includes('--quartetos');
const quints=process.argv.includes('--quintetos');
const sexts=process.argv.includes('--sextetos');
assert.ok([duels,triples,quads,quints,sexts].filter(Boolean).length<=1,'Escolha uma bateria por execução');
const v2=process.argv.includes('--baralho-progressivo-v2');
const progressive=v2||process.argv.includes('--baralho-progressivo');
const composition=v2?'progressive-v2':progressive?'progressive':'expanded';
const relocationMode='limited';

const official=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(await fs.readFile(p,'utf8'))}));
const {catalog,stock,counts:backCounts}=expandedStock(official,JSON.parse(await fs.readFile('assets/cartas/variantes-aprovadas.json','utf8')));
const decksBySize=new Map([2,3,4,5,6].map(n=>[n,progressive?sizedStock(stock,n,v2?'v2':'v1'):stock]));
const cluesBySize=new Map([...decksBySize].map(([n,cards])=>{const clues=new Map();for(const c of cards){const k=clueKey(c);if(!clues.has(k))clues.set(k,[]);clues.get(k).push(c);}return [n,clues];}));
const stockByUid=new Map(stock.map(c=>[c.uid,c]));
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function shuffled(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function choose(xs,r){return xs[Math.floor(r()*xs.length)];}
function combinations(xs,k){if(!k)return [[]];return xs.flatMap((x,i)=>combinations(xs.slice(i+1),k-1).map(rest=>[x,...rest]));}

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
const points=p=>TYPES.filter(t=>p.wins[t]).length;
function legacyZoneValue(profile,p,t,cards){
 const f=feature(t,cards),won=!!p.wins[t];
 if(f.valid){
  if(!won)return 110+f.maxLength*(profile==='construtor'?9:3)+(profile==='quimico'?f.potential*.35:0);
  // Duplicidade é evitável enquanto a bancada tem espaço. Não tratar
  // uma sugestão como perda automática de ponto.
  return cards.length>=5?(profile==='defensivo'?-210:-155):(profile==='defensivo'?-30:-15)-cards.length*2;
 }
 if(f.kind!=='incomplete')return profile==='defensivo'?-32:-20;
 return f.potential*(profile==='construtor'&&t!=='metalica'?1.5:1)-(won?cards.length*(profile==='defensivo'?9:4):0);
}
function zoneValue(profile,p,t,cards){
 const base=legacyZoneValue(profile,p,t,cards);if(historical.has(profile))return base;
 const f=feature(t,cards),won=!!p.wins[t],score=points(p),risk=f.kind!=='incomplete'&&!f.valid;
 let value=base;
 if(profile==='finalizador')value+=f.valid&&!won?65:0;
 if(profile==='planejador')value+=!won&&t!=='metalica'?(f.valid?f.maxLength*12:Math.max(0,f.potential)*.8):0;
 if(profile==='metalurgico'&&!p.wins.metalica&&t==='metalica')value+=cards.length*13+(f.valid?70:0);
 if(profile==='conservador')value-=won?cards.length*12+(f.valid?80:0):risk?35:0;
 if(profile==='arriscado'&&!won)value+=cards.length*8+(f.valid?f.maxLength*8:0)+(risk?18:0);
 if(profile==='sabotador'&&!won&&f.valid)value+=20;
 if(profile==='recuperador'&&!won&&p.lostTypes?.includes(t))value+=f.valid?90:Math.max(0,f.potential)*1.5;
 if(profile==='realocador'&&!won)value+=cards.filter(c=>c.abordagens.length>1).length*4+(f.valid?15:0);
 if(score===2&&!won&&f.valid)value+=120;
 return value;
}
function allocation(profile,p,t,c){return zoneValue(profile,p,t,[...p.zones[t],c])-zoneValue(profile,p,t,p.zones[t]);}
function options(p,c){return c.abordagens.filter(t=>p.zones[t].length<5||(t==='metalica'&&p.zones[t].length===5));}
function targetValue(s,actor,c,roles,i){
 const p=s.players[i],role=roles[actor],opts=options(p,c);
 if(!opts.length)return -180;
 const values=opts.map(t=>allocation(roles[i],p,t,c));
 const utility=roles[i]==='iniciante'?values.reduce((a,b)=>a+b,0)/values.length:Math.max(...values);
 const threat=points(p),own=points(s.players[actor]);
 const style=role==='adaptativo'?(own===2?'defensivo':threat===2&&i!==actor?'ofensivo':'quimico'):role;
 if(role==='sabotador'&&i!==actor){const bad=opts.every(t=>{const f=feature(t,[...p.zones[t],c]);return f.kind!=='incomplete'&&!f.valid||!!p.wins[t]&&f.valid;});return -utility+(bad?125+threat*25:0)-(threat===2&&opts.some(t=>!p.wins[t]&&feature(t,[...p.zones[t],c]).valid)?250:0);}
 let value=i===actor?utility+(style==='ofensivo'?0:12):-utility;
 if(i!==actor){
  if(style==='ofensivo')value+=utility<0?threat*12+12:-threat*18-8;
  else if(style==='defensivo')value+=utility<0?threat*7:-threat*24-15;
  else value-=threat*6+8;
  if(threat===2&&opts.some(t=>!p.wins[t]&&feature(t,[...p.zones[t],c]).valid))value-=140;
 }else if(style==='defensivo'&&utility>=95)value+=25;
 return value;
}
// Carta fechada: somente classe e famílias possíveis.
function bestTarget(s,actor,view,roles,r,hidden){
 const role=roles[actor];if(role==='iniciante')return r()<.35?Math.floor(r()*n):actor;
 let candidates;
 if(hidden){
  const publicIds=new Set([...(s.open?[s.open.uid]:[]),...s.players.flatMap(p=>TYPES.flatMap(t=>[...p.zones[t],...(p.wins[t]?.cards??[])].map(c=>c.uid)))]);
  const plausible=(cluesBySize.get(n).get(clueKey(view))??[]).filter(c=>!publicIds.has(c.uid));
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
 const p=s.players[owner];let best=null,delta=role==='realocador'?-.001:.01;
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
function counters(){return {turns:0,selfGifts:0,rivalGifts:0,received:0,confirmations:0,deferrals:0,duplicates:0,saturations:0,electronicExcess:0,metallicExcess:0,moves:0,openReceived:0,returns:0,pointsGained:0,pointsLost:0,recovered:0,discardedCards:0,moveGain:0,moveLoss:0,metalica:0,ionica:0,covalente:0,form2:0,form3:0,form4:0,form5:0};}
function play(seed,roles,rotation,block,lineup){
 const random=rng(seed),decisions=roles.map((_,i)=>rng((seed^Math.imul(i+1,0x9e3779b9))>>>0));
 const deck=decksBySize.get(n),cardCount=deck.length;
 const s=start(stock,n,()=>.5,{manualClaims:true,endAfterTwoRecycles:true});assert.equal(s.rulesVersion,'limited-v1');s.deck=shuffle(deck.map(c=>({...c})),random);s.open=s.deck.pop();
 assert.equal(s.manualClaims,true);
 const initial=new Set([...s.deck,s.open].map(c=>c.uid));assert.equal(initial.size,cardCount);
 const stats=roles.map(counters),formations={},trace=[],contexts={},lost=roles.map(()=>new Set()),history=roles.map(()=>[]),previous=s.players.map(p=>TYPES.map(t=>!!p.wins[t]));let seen=0,turns=0,steps=0,permit=null,lastMoveTurn=-1;
 function record(action,owner,detail={}){const p=s.players[owner],key=roles[owner]+':'+points(p)+':'+action;contexts[key]=(contexts[key]??0)+1;trace.push({turn:s.turn,phase:s.phase,owner,profile:roles[owner],points:points(p),action,...detail});}
 function publicView(){return {active:s.active,turn:s.turn,open:s.open,players:s.players.map((p,i)=>({zones:p.zones,wins:p.wins,lostTypes:[...lost[i]]}))};}
 function check(){
  const cards=[...s.deck,...s.discard,...(s.open?[s.open]:[]),...(s.pending?[s.pending.card]:[]),...s.players.flatMap(p=>TYPES.flatMap(t=>[...p.zones[t],...(p.wins[t]?.cards??[])]))];
  assert.equal(cards.length,cardCount);assert.equal(new Set(cards.map(c=>c.uid)).size,cardCount);assert.ok(cards.every(c=>initial.has(c.uid)&&stockByUid.get(c.uid).id===c.id&&clueKey(stockByUid.get(c.uid))===clueKey(c)));
  for(const e of s.motions.filter(e=>e.seq>seen)){
   const owner=e.legs[0]?.from?.owner;
   if(Number.isInteger(owner)){
    if(e.legs.some(l=>l.to.kind==='discard')){const count=e.legs.filter(l=>l.to.kind==='discard').length;stats[owner].discardedCards+=count;record('descarte',owner,{reason:e.kind,count,types:[...new Set(e.legs.map(l=>l.from.type).filter(Boolean))]});}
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
  seen=s.motionSeq;
  s.players.forEach((p,i)=>{TYPES.forEach((t,j)=>{const now=!!p.wins[t];if(now!==previous[i][j]){if(now){stats[i].pointsGained++;stats[i][t]++;const len=p.wins[t].cards.length;stats[i]['form'+len]++;if(lost[i].has(t)){stats[i].recovered++;lost[i].delete(t);}history[i].push({turn:s.turn,type:t,action:'gain',label:p.wins[t].label,length:len});}else{stats[i].pointsLost++;lost[i].add(t);history[i].push({turn:s.turn,type:t,action:'loss'});}previous[i][j]=now;}});p.lostTypes=[...lost[i]];});
  for(const p of s.players)for(const t of TYPES)if(p.wins[t])assert.ok(formationChoices(t,p.wins[t].cards).some(c=>c.length===p.wins[t].cards.length),'Conquista inválida');
  assert.ok(s.recycles<=2,'Reciclagem além do limite');
  if(s.phase==='finished'&&s.recyclingResult){
   assert.equal(s.recycles,2);assert.equal(s.winner,s.recyclingResult.winner);
   if(s.finishReason==='vitoria-reciclagem'){
    assert.ok(Number.isInteger(s.winner));assert.ok(s.players.every(p=>points(p)<3));
    assert.ok(s.recyclingResult.rows.every(r=>r.seat===s.winner||r.score<s.recyclingResult.rows[s.winner].score));
   }else if(s.finishReason==='empate-reciclagem'){assert.equal(s.winner,null);assert.ok(s.recyclingResult.leaders.length>1);}
   else assert.equal(points(s.players[s.winner]),3);
  }else if(s.phase==='finished'&&Number.isInteger(s.winner))assert.equal(points(s.players[s.winner]),3);
 }
 function resolveClaims(){
  let guard=0;
  while(s.phase==='claim'){
   assert.ok(++guard<=15,'Ciclo de confirmação');
   const owner=s.claimReview.owner,p=s.players[owner],role=roles[owner],r=decisions[owner];
   const choices=availableClaims(s,owner);
   if(!choices.length){assert.ok(canDeferClaim(s,owner));deferClaim(s,owner);stats[owner].deferrals++;check();continue;}
   const best=role==='iniciante'?choices[0]:[...choices].sort((a,b)=>Number(!!p.wins[a.type])-Number(!!p.wins[b.type])||(role==='metalurgico'?Number(b.type==='metalica')-Number(a.type==='metalica'):role==='recuperador'?Number(lost[owner].has(b.type))-Number(lost[owner].has(a.type)):0)||(role==='finalizador'?a.length-b.length:b.length-a.length))[0];
   const duplicate=!!p.wins[best.type];
   // Defesa mantém o ponto quando pode; químico pode reservar uma
   // montagem maior. Ofensivo confirma pontos novos rapidamente.
   const extending=best.type!=='metalica'&&feature(best.type,p.zones[best.type]).potential>0;
   let probability=role==='iniciante'?0:duplicate?(role==='defensivo'||(role==='adaptativo'&&points(p)>=2)?1:role==='ofensivo'?.55:.8):points(p)===2?0:extending?(role==='construtor'?.85:role==='quimico'?.45:role==='defensivo'?.2:role==='adaptativo'?.25:.05):0;
   if(!historical.has(role)){if(duplicate)probability=role==='arriscado'?.65:role==='conservador'||role==='recuperador'?1:.95;else if(points(p)===2)probability=0;else probability=role==='planejador'&&extending?.95:role==='arriscado'&&extending?.75:role==='metalurgico'&&best.type!=='metalica'&&!p.wins.metalica&&extending?.55:0;}
   if(canDeferClaim(s,owner)&&r()<probability){record('adiar',owner,{type:best.type,length:best.length,duplicate,alternatives:choices.length});deferClaim(s,owner);stats[owner].deferrals++;check();continue;}
   record('confirmar',owner,{type:best.type,label:best.formed?.label,length:best.length,duplicate,alternatives:choices.length});
   const label=best.formed?.label;confirmClaim(s,owner,best.type,best.uids);stats[owner].confirmations++;if(!duplicate&&label){const k=best.type+':'+label;formations[k]=(formations[k]??0)+1;}check();
  }
 }
 function improve(owner){
  assert.ok(s.phase==='recipient'&&s.pending?.next==='reveal'&&s.pending.target===owner,'Somente destinatário da aberta');
  assert.ok(lastMoveTurn!==s.turn&&!permit,'Limite de uma transferência por entrega');
  const args=bestMove(s,owner,roles[owner]);if(!args){record('sem-realocacao',owner);return;}
  const [from,uid,to,swap,pos]=args;
  assert.ok(from!==to&&swap===null&&pos===s.players[owner].zones[to].length);
  assert.ok(s.players[owner].zones[from].some(c=>c.uid===uid&&c.abordagens.includes(to)));
  assert.ok(s.players[owner].zones[to].length<5);
  permit={turn:s.turn,owner,from,uid,to};
  const before=points(s.players[owner]);record('realocar',owner,{from,to,card:stockByUid.get(uid).id});move(s,owner,...args);check();assert.equal(permit,null,'Evento de transferência não registrado');resolveClaims();const delta=points(s.players[owner])-before;if(delta>0)stats[owner].moveGain+=delta;if(delta<0)stats[owner].moveLoss-=delta;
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
   const target=bestTarget(publicView(),actor,view,roles,decisions[actor],hidden);
   record('distribuir-'+kind,actor,{target,targetProfile:roles[target],targetPoints:points(s.players[target]),view:hidden?view:top.id});
   stats[actor][target===actor?'selfGifts':'rivalGifts']++;stats[target].received++;
   give(s,target,random);check();resolveClaims();
   if(s.phase==='recipient'){
    if(kind==='open'){stats[target].openReceived++;improve(target);}
    if(s.phase==='finished')break;
    assert.equal(s.phase,'recipient');const opts=destinations(s);
    if(!opts.length){record('devolver',target,{card:s.pending.card.id});returnPending(s);stats[target].returns++;}
    else{
     const p=s.players[target],role=roles[target],r=decisions[target],c=s.pending.card;
     const t=role==='iniciante'?choose(opts,r):[...opts].sort((a,b)=>allocation(role,p,b,c)-allocation(role,p,a,c))[0];
     record('incorporar',target,{card:c.id,type:t,options:opts});place(s,t);
    }
    check();resolveClaims();
   }
   assert.ok(++steps<=600);
  }
  if(s.phase==='reveal'){const prev=s.active;reveal(s,random);assert.equal(s.active,(prev+1)%n);check();}
  assert.ok(['finished','handoff'].includes(s.phase),'Fase não resolvida: '+s.phase);
 }
 const winner=s.phase==='finished'&&Number.isInteger(s.winner)?s.winner:null;
 return {seed,block,lineup,rotation,roles,cardCount,winner,winnerProfile:winner===null?null:roles[winner],reason:s.finishReason??(winner!==null?'vitoria':s.phase==='finished'?'esgotamento':'limite'),recyclingResult:s.recyclingResult??null,turns,stats,formations,trace,contexts,history,recycles:s.recycles,finalPoints:s.players.map(points),winningForms:winner===null?null:Object.fromEntries(TYPES.map(t=>[t,s.players[winner].wins[t]?.label??null]))};
}

const results=[],schedule=[],entries=Object.fromEntries(profiles.map(p=>[p,0])),seatCounts={};
const order=shuffled(profiles,rng(20261214));let cursor=0;
if(duels){
 n=2;const perSeat=Array.from({length:2},()=>Object.fromEntries(profiles.map(p=>[p,0])));seatCounts[n]=perSeat;
 // Orientação de torneio quase regular: 6 ou 7 inícios para cada perfil.
 // Para 14 vértices, distâncias cíclicas 1–6 e os 7 pares opostos.
 const pairs=[];for(let i=0;i<14;i++)for(let d=1;d<=6;d++)pairs.push([i,(i+d)%14]);for(let i=0;i<7;i++)pairs.push([i,i+7]);
 for(const [i,j] of pairs){const roles=[order[i],order[j]],seed=(20261214+Math.imul(Math.min(i,j)+1,65537)+Math.imul(Math.max(i,j)+1,1009))>>>0;roles.forEach((p,seat)=>{entries[p]++;perSeat[seat][p]++;});schedule.push({n,seed,roles});results.push(play(seed,roles,0,0,results.length));}
 assert.equal(results.length,91);assert.equal(new Set(results.map(x=>[...x.roles].sort().join(':'))).size,91);assert.ok(Object.values(entries).every(x=>x===13));assert.ok(profiles.every(p=>Math.abs(perSeat[0][p]-perSeat[1][p])===1));
}else if(triples){
 n=3;const perSeat=Array.from({length:n},()=>Object.fromEntries(profiles.map(p=>[p,0])));seatCounts[n]=perSeat;
 // Órbitas cíclicas sobre os 14 perfis: gcd(14,3)=1, logo cada órbita
 // contém 14 trios distintos. Cada perfil ocupa cada assento uma vez por órbita.
 const done=new Set();const key=xs=>[...xs].sort((a,b)=>a-b).join(':');
 let orbit=0;
 for(const trio of combinations(Array.from({length:14},(_,i)=>i),3)){
  if(done.has(key(trio)))continue;
  const base=shuffled(trio,rng((20261214+Math.imul(orbit+1,65537))>>>0));
  for(let shift=0;shift<14;shift++){
   const indices=base.map(i=>(i+shift)%14),k=key(indices);
   assert.ok(!done.has(k),'Trio duplicado');done.add(k);
   const roles=indices.map(i=>order[i]),seed=(20261214+Math.imul(orbit+1,65537)+Math.imul(shift+1,1009)+3*7919)>>>0;
   roles.forEach((p,seat)=>{entries[p]++;perSeat[seat][p]++;});schedule.push({n,seed,roles});
   results.push(play(seed,roles,shift,orbit,results.length));
  }orbit++;
 }
 assert.equal(orbit,26);assert.equal(results.length,364);assert.equal(done.size,364);
 assert.ok(Object.values(entries).every(x=>x===78));assert.ok(perSeat.every(row=>Object.values(row).every(x=>x===26)));
}else if(quads){
 n=4;const perSeat=Array.from({length:n},()=>Object.fromEntries(profiles.map(p=>[p,0])));seatCounts[n]=perSeat;
 // Órbitas completas de 14 e órbitas antipodais de 7. As últimas
 // invertem os pares baixo/alto alternadamente para equilibrar os assentos.
 const done=new Set(),key=xs=>[...xs].sort((a,b)=>a-b).join(':');
 let orbit=0,short=0,full=0;
 for(const quartet of combinations(Array.from({length:14},(_,i)=>i),4)){
  if(done.has(key(quartet)))continue;
  const antipodal=key(quartet)===key(quartet.map(i=>(i+7)%14));
  const base=shuffled(quartet,rng((20261214+Math.imul(orbit+1,65537))>>>0));
  const low=quartet.filter(i=>i<7);
  for(let shift=0;shift<(antipodal?7:14);shift++){
   let indices;
   if(antipodal){
    const [x,y]=low.map(i=>(i+shift)%7);
    indices=short%2?[x+7,x,y+7,y]:[x,x+7,y,y+7];
   }else indices=base.map(i=>(i+shift)%14);
   const k=key(indices);assert.ok(!done.has(k),'Quarteto duplicado');done.add(k);
   const roles=indices.map(i=>order[i]),seed=(20261214+Math.imul(orbit+1,65537)+Math.imul(shift+1,1009)+4*7919)>>>0;
   roles.forEach((p,seat)=>{entries[p]++;perSeat[seat][p]++;});schedule.push({n,seed,roles});
   results.push(play(seed,roles,shift,orbit,results.length));
  }
  if(antipodal)short++;else full++;orbit++;
 }
 assert.equal(full,70);assert.equal(short,3);assert.equal(results.length,1001);assert.equal(done.size,1001);
 assert.ok(Object.values(entries).every(x=>x===286));
 assert.ok(perSeat.every(row=>Object.values(row).every(x=>x===71||x===72)));
}else if(quints){
 n=5;const perSeat=Array.from({length:n},()=>Object.fromEntries(profiles.map(p=>[p,0])));seatCounts[n]=perSeat;
 // gcd(14,5)=1: 143 órbitas completas de 14 combinações.
 const done=new Set(),key=xs=>[...xs].sort((a,b)=>a-b).join(':');
 let orbit=0;
 for(const quintet of combinations(Array.from({length:14},(_,i)=>i),5)){
  if(done.has(key(quintet)))continue;
  const base=shuffled(quintet,rng((20261214+Math.imul(orbit+1,65537))>>>0));
  for(let shift=0;shift<14;shift++){
   const indices=base.map(i=>(i+shift)%14),k=key(indices);
   assert.ok(!done.has(k),'Quinteto duplicado');done.add(k);
   const roles=indices.map(i=>order[i]),seed=(20261214+Math.imul(orbit+1,65537)+Math.imul(shift+1,1009)+5*7919)>>>0;
   roles.forEach((p,seat)=>{entries[p]++;perSeat[seat][p]++;});schedule.push({n,seed,roles});
   results.push(play(seed,roles,shift,orbit,results.length));
  }orbit++;
 }
 assert.equal(orbit,143);assert.equal(results.length,2002);assert.equal(done.size,2002);
 assert.ok(Object.values(entries).every(x=>x===715));assert.ok(perSeat.every(row=>Object.values(row).every(x=>x===143)));
 }else if(sexts){
 n=6;const perSeat=Array.from({length:n},()=>Object.fromEntries(profiles.map(p=>[p,0])));seatCounts[n]=perSeat;
 // 212 órbitas completas de 14 e 5 antipodais de 7. Alternar
 // os pares baixo/alto nas curtas dá 214 ou 215 exposições por assento.
 const done=new Set(),key=xs=>[...xs].sort((a,b)=>a-b).join(':');
 let orbit=0,short=0,full=0;
 for(const sextet of combinations(Array.from({length:14},(_,i)=>i),6)){
  if(done.has(key(sextet)))continue;
  const antipodal=key(sextet)===key(sextet.map(i=>(i+7)%14));
  const base=shuffled(sextet,rng((20261214+Math.imul(orbit+1,65537))>>>0));
  const low=sextet.filter(i=>i<7);
  for(let shift=0;shift<(antipodal?7:14);shift++){
   let indices;
   if(antipodal){indices=low.map(i=>(i+shift)%7).flatMap(x=>short%2?[x+7,x]:[x,x+7]);}
   else indices=base.map(i=>(i+shift)%14);
   const k=key(indices);assert.ok(!done.has(k),'Sexteto duplicado');done.add(k);
   const roles=indices.map(i=>order[i]),seed=(20261214+Math.imul(orbit+1,65537)+Math.imul(shift+1,1009)+6*7919)>>>0;
   roles.forEach((p,seat)=>{entries[p]++;perSeat[seat][p]++;});schedule.push({n,seed,roles});
   results.push(play(seed,roles,shift,orbit,results.length));
  }
  if(antipodal)short++;else full++;orbit++;
 }
 assert.equal(full,212);assert.equal(short,5);assert.equal(results.length,3003);assert.equal(done.size,3003);
 assert.ok(Object.values(entries).every(x=>x===1287));assert.ok(perSeat.every(row=>Object.values(row).every(x=>x===214||x===215)));
 assert.equal(new Set(schedule.map(x=>x.seed)).size,3003);
}else for(n=2;n<=6;n++){
 const perSeat=Array.from({length:n},()=>Object.fromEntries(profiles.map(p=>[p,0])));seatCounts[n]=perSeat;
 for(let m=0;m<20;m++){
  const pool=Array.from({length:n},()=>order[cursor++%order.length]),seed=(20261214+Math.imul(n,65537)+Math.imul(m+1,1009))>>>0,r=rng(seed^0xabcdef);
  const roles=[];
  for(let seat=0;seat<n;seat++){const ranked=pool.map(p=>({p,c:perSeat[seat][p],tie:r()})).sort((a,b)=>a.c-b.c||a.tie-b.tie);const p=ranked[0].p;pool.splice(pool.indexOf(p),1);roles.push(p);perSeat[seat][p]++;entries[p]++;}
  assert.equal(new Set(roles).size,n);schedule.push({n,seed,roles});
  results.push(play(seed,roles,0,m,results.length));
 }
}
if(!duels&&!triples&&!quads&&!quints&&!sexts){assert.equal(results.length,100);assert.equal(Object.values(entries).reduce((a,b)=>a+b,0),400);assert.ok(Math.max(...Object.values(entries))-Math.min(...Object.values(entries))<=1);}
const summary=profiles.map(profile=>{
 const exposure=results.flatMap(r=>r.roles.flatMap((role,seat)=>role===profile?[{r,seat,stats:r.stats[seat]}]:[])),wins=exposure.filter(x=>x.r.winner===x.seat),totals=counters(),contexts={};
 for(const x of exposure){for(const k of Object.keys(totals))totals[k]+=x.stats[k];for(const [key,v] of Object.entries(x.r.contexts))if(key.startsWith(profile+':'))contexts[key.slice(profile.length+1)]=(contexts[key.slice(profile.length+1)]??0)+v;}
 return {profile,entries:exposure.length,wins:wins.length,winPct:100*wins.length/exposure.length,expectedWins:exposure.reduce((s,x)=>s+1/x.r.roles.length,0),totals,contexts};
});
const quantile=(xs,q)=>{const a=[...xs].sort((a,b)=>a-b);return a[Math.floor((a.length-1)*q)];};
const bySize=(duels?[2]:triples?[3]:quads?[4]:quints?[5]:sexts?[6]:[2,3,4,5,6]).map(n=>{const rows=results.filter(r=>r.roles.length===n);return {n,cardCount:decksBySize.get(n).length,matches:rows.length,winners:rows.filter(r=>r.winner!==null).length,p50:quantile(rows.map(r=>r.turns),.5),p90:quantile(rows.map(r=>r.turns),.9),min:Math.min(...rows.map(r=>r.turns)),max:Math.max(...rows.map(r=>r.turns)),recycles:rows.reduce((a,r)=>a+r.recycles,0),recycledMatches:rows.filter(r=>r.recycles>0).length,recyclingPct:100*rows.filter(r=>r.recycles>0).length/rows.length,secondRecycles:rows.filter(r=>r.recycles===2).length,alternativeWins:rows.filter(r=>r.reason==='vitoria-reciclagem').length,alternativeTies:rows.filter(r=>r.reason==='empate-reciclagem').length};});
// Baseline dos logs concluídos no commit 36337a0 (mesmas sementes e agentes).
const baseline={
 2:{matches:91,recycles:0,p50:17,p90:25,turns:1661,received:3287,wins:[0,6,6,9,8,5,9,4,7,10,7,5,8,7]},
 3:{matches:364,recycles:1,p50:24,p90:35,turns:9266,received:18396,wins:[0,29,11,29,30,27,31,27,33,36,29,20,34,28]},
 4:{matches:1001,recycles:1,p50:30,p90:41,turns:30589,received:60773,wins:[1,86,31,65,73,65,95,106,85,102,70,65,82,75]},
 5:{matches:2002,recycles:2,p50:35,p90:47,turns:72337,received:143894,wins:[1,160,47,135,166,143,164,177,171,213,150,120,190,165]},
 6:{matches:3003,recycles:4,p50:41,p90:54,turns:125129,received:249098,wins:[2,232,59,203,261,182,270,260,278,356,254,139,247,260]}
};
const comparison=bySize.length===1?bySize.map(row=>{
 const b=baseline[row.n];
 assert.equal(row.matches,b.matches);
 return {n:row.n,baseline:b,delta:{winners:row.winners-b.matches,recycles:row.recycles-b.recycles,p50:row.p50-b.p50,p90:row.p90-b.p90,turns:summary.reduce((a,x)=>a+x.totals.turns,0)-b.turns,received:summary.reduce((a,x)=>a+x.totals.received,0)-b.received,winsByProfile:Object.fromEntries(summary.map((x,i)=>[x.profile,x.wins-b.wins[i]]))}};
}):[];
// Resultados efetivos do workflow 49441433913 (progressivo V1).
const baselineV1={
 2:{matches:91,winners:91,recycles:0,recycledMatches:0,secondRecycles:0,alternativeWins:0,alternativeTies:0,p50:18,p90:29,turns:1756,received:3475,metalica:151,ionica:147,covalente:120,london:31,dipolo:76,hidrogenio:13,wins:[0,6,5,8,6,7,7,8,11,8,8,4,6,7]},
 3:{matches:364,winners:363,recycles:11,recycledMatches:10,secondRecycles:1,alternativeWins:0,alternativeTies:1,p50:24,p90:37,turns:9510,received:18874,metalica:852,ionica:808,covalente:562,london:126,dipolo:364,hidrogenio:72,wins:[1,32,15,28,31,24,32,26,31,30,26,26,30,31]},
 4:{matches:1001,winners:999,recycles:40,recycledMatches:35,secondRecycles:5,alternativeWins:3,alternativeTies:2,p50:30,p90:45,turns:32227,received:64066,metalica:2751,ionica:2616,covalente:2031,london:477,dipolo:1222,hidrogenio:332,wins:[2,70,36,70,92,73,82,82,95,99,69,57,89,83]},
 5:{matches:2002,winners:2001,recycles:26,recycledMatches:25,secondRecycles:1,alternativeWins:0,alternativeTies:1,p50:34,p90:45,turns:69739,received:138698,metalica:5384,ionica:6373,covalente:5387,london:1283,dipolo:3462,hidrogenio:642,wins:[4,151,57,140,179,134,148,183,179,226,143,124,163,170]}
};
const sameAggregate=comparison.length===1?comparison.every(({delta})=>Object.entries(delta).every(([k,v])=>k==='winsByProfile'?Object.values(v).every(x=>x===0):v===0)):null;
const formationsTotal={};for(const r of results)for(const [key,count] of Object.entries(r.formations))formationsTotal[key]=(formationsTotal[key]??0)+count;
const molecularClasses={london:0,dipolo:0,hidrogenio:0};for(const m of MODELS.filter(m=>m.type==='covalente')){const kind=cohesionOf('covalente',{modelId:m.id,label:m.label}).kind;molecularClasses[kind]+=formationsTotal['covalente:'+m.label]??0;}
const specialResults=results.filter(r=>r.recyclingResult).map(r=>({seed:r.seed,roles:r.roles,reason:r.reason,winner:r.winnerProfile,turns:r.turns,rows:r.recyclingResult.rows}));
const comparisonV1=v2&&bySize.length===1&&baselineV1[bySize[0].n]?bySize.map(row=>{
 const b=baselineV1[row.n];
 const totals=Object.fromEntries(['turns','received','metalica','ionica','covalente'].map(k=>[k,summary.reduce((s,x)=>s+x.totals[k],0)]));
 const now={...row,...totals,...molecularClasses};
 const delta=Object.fromEntries(Object.keys(b).filter(k=>k!=='wins').map(k=>[k,now[k]-b[k]]));
 delta.winsByProfile=Object.fromEntries(summary.map((x,i)=>[x.profile,x.wins-b.wins[i]]));
 const shares=o=>Object.fromEntries(['metalica','ionica','covalente'].map(k=>[k,100*o[k]/(o.metalica+o.ionica+o.covalente)]));
 return {n:row.n,baseline:b,delta,shareBefore:shares(b),shareAfter:shares(now)};
}):[];
const report={comparisonV1,deckComposition:composition,deckSizes:Object.fromEntries([...decksBySize].map(([n,d])=>[n,d.length])),molecularClasses,formationsTotal,specialResults,rulesVersion:'limited-v1',experimentalRule:'two-recycles-cohesion-v2-3-2-1',sameAggregate,comparison,alternativeWins:results.filter(r=>r.reason==='vitoria-reciclagem').length,alternativeTies:results.filter(r=>r.reason==='empate-reciclagem').length,matches:results.length,mode:duels?'duelos-unicos':triples?'trios-unicos':quads?'quartetos-unicos':quints?'quintetos-unicos':sexts?'sextetos-unicos':'piloto-misto',profiles,entries,schedule,seatCounts,bySize,winners:results.filter(r=>r.winner!==null).length,limits:results.filter(r=>r.reason==='limite').length,exhausted:results.filter(r=>r.reason==='esgotamento').length,summary,results};
const output=(v2?'progressivo-v2-':progressive?'progressivo-':'')+(duels?'duelos-14-resultados':triples?'trios-14-resultados':quads?'quartetos-14-resultados':quints?'quintetos-14-resultados':sexts?'sextetos-14-resultados':'piloto-14-resultados');
await fs.mkdir(output,{recursive:true});await fs.writeFile(output+'/relatorio.json',JSON.stringify(report));
await fs.writeFile(output+'/encerramentos.csv',['seed,motivo,reciclagens,vencedor,pontos_por_assento,coesao_por_assento',...results.map(r=>[r.seed,r.reason,r.recycles,r.winnerProfile??'',r.finalPoints.join('|'),r.recyclingResult?.rows.map(x=>x.score).join('|')??''].join(','))].join('\n'));
if(duels){await fs.writeFile(output+'/confrontos.csv',['perfil_a,perfil_b,primeiro_jogador,seed,vencedor,turnos,pontos_a,pontos_b',...results.map(r=>[...r.roles,r.roles[0],r.seed,r.winnerProfile??r.reason,r.turns,...r.finalPoints].join(','))].join('\n'));}
if(triples){await fs.writeFile(output+'/confrontos.csv',['perfil_a,perfil_b,perfil_c,primeiro_jogador,seed,vencedor,turnos,pontos_a,pontos_b,pontos_c',...results.map(r=>[...r.roles,r.roles[0],r.seed,r.winnerProfile??r.reason,r.turns,...r.finalPoints].join(','))].join('\n'));}
if(quads){await fs.writeFile(output+'/confrontos.csv',['perfil_a,perfil_b,perfil_c,perfil_d,primeiro_jogador,seed,vencedor,turnos,pontos_a,pontos_b,pontos_c,pontos_d',...results.map(r=>[...r.roles,r.roles[0],r.seed,r.winnerProfile??r.reason,r.turns,...r.finalPoints].join(','))].join('\n'));}
if(quints){await fs.writeFile(output+'/confrontos.csv',['perfil_a,perfil_b,perfil_c,perfil_d,perfil_e,primeiro_jogador,seed,vencedor,turnos,reciclagens,pontos_a,pontos_b,pontos_c,pontos_d,pontos_e',...results.map(r=>[...r.roles,r.roles[0],r.seed,r.winnerProfile??r.reason,r.turns,r.recycles,...r.finalPoints].join(','))].join('\n'));}
if(sexts){await fs.writeFile(output+'/confrontos.csv',['perfil_a,perfil_b,perfil_c,perfil_d,perfil_e,perfil_f,primeiro_jogador,seed,vencedor,turnos,reciclagens,pontos_a,pontos_b,pontos_c,pontos_d,pontos_e,pontos_f',...results.map(r=>[...r.roles,r.roles[0],r.seed,r.winnerProfile??r.reason,r.turns,r.recycles,...r.finalPoints].join(','))].join('\n'));}
await fs.writeFile(output+'/perfis.csv',['perfil,exposicoes,vitorias,vitorias_pct,vitorias_esperadas,'+Object.keys(counters()).join(','),...summary.map(x=>[x.profile,x.entries,x.wins,x.winPct.toFixed(2),x.expectedWins.toFixed(2),...Object.values(x.totals)].join(','))].join('\n'));
console.log(JSON.stringify({...report,results:undefined,schedule:undefined,seatCounts:undefined},null,2));
