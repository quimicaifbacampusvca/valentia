import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {loadCatalog} from '../src/catalog-library.js';
import {MODELS,compatibleNode,modelSlotOrders} from '../src/domain/formation-matcher.js';
import {expandedStock,clueKey} from './baralho-156.mjs';
import {TYPES,shuffle,start,begin,give,place,reveal,move,canMove,destinations,returnPending,classifyFormation,formationChoices,availableClaims,confirmClaim,deferClaim,canDeferClaim} from '../src/domain/mesa-teste.js';
const profiles=['iniciante','quimico','ofensivo','defensivo','construtor','adaptativo'];
const [nRaw='6',blocksRaw='100',offsetRaw='0']=process.argv.slice(2),n=Number(nRaw),blocks=Number(blocksRaw),offset=Number(offsetRaw),composition='expanded';
const relocationMode=process.argv[5]??'with';
assert.ok(['with','without'].includes(relocationMode),'Modo de realocação inválido');
const relocationEnabled=relocationMode==='with';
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
const points=p=>TYPES.filter(t=>p.wins[t]).length;
function zoneValue(profile,p,t,cards){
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
function allocation(profile,p,t,c){return zoneValue(profile,p,t,[...p.zones[t],c])-zoneValue(profile,p,t,p.zones[t]);}
function options(p,c){return c.abordagens.filter(t=>p.zones[t].length<5||(t==='metalica'&&p.zones[t].length===5));}
function targetValue(s,actor,c,roles,i){
 const p=s.players[i],role=roles[actor],opts=options(p,c);
 if(!opts.length)return -180;
 const values=opts.map(t=>allocation(roles[i],p,t,c));
 const utility=roles[i]==='iniciante'?values.reduce((a,b)=>a+b,0)/values.length:Math.max(...values);
 const threat=points(p),own=points(s.players[actor]);
 const style=role==='adaptativo'?(own===2?'defensivo':threat===2&&i!==actor?'ofensivo':'quimico'):role;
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
function bestMove(s,owner,role){
 if(role==='iniciante'||!canMove(s,owner))return null;
 const p=s.players[owner];let best=null,delta=.01;
 function consider(change,args){if(change>delta){delta=change;best=args;}}
 for(const from of TYPES){
  const a=p.zones[from],oldA=zoneValue(role,p,from,a);
  for(let i=0;i<a.length;i++){
   const c=a[i];
   if(from!=='metalica')for(let j=i+1;j<a.length;j++){const next=[...a];[next[i],next[j]]=[next[j],next[i]];consider(zoneValue(role,p,from,next)-oldA,[from,c.uid,from,null,j]);}
   for(const to of c.abordagens){
    if(to===from)continue;
    const b=p.zones[to],old=oldA+zoneValue(role,p,to,b),base=a.filter(x=>x.uid!==c.uid);
    if(b.length<5)for(let j=0;j<=b.length;j++){
     const next=[...b];next.splice(j,0,c);
     consider(zoneValue(role,p,from,base)+zoneValue(role,p,to,next)-old,[from,c.uid,to,null,j]);
    }
    for(let j=0;j<b.length;j++)if(b[j].abordagens.includes(from)){
     const nextA=[...a],nextB=[...b];nextA[i]=b[j];nextB[j]=c;
     consider(zoneValue(role,p,from,nextA)+zoneValue(role,p,to,nextB)-old,[from,c.uid,to,b[j].uid,j]);
    }
   }
  }
 }
 return best;
}
function counters(){return {turns:0,selfGifts:0,rivalGifts:0,received:0,confirmations:0,deferrals:0,duplicates:0,saturations:0,electronicExcess:0,metallicExcess:0,moves:0,returns:0};}
function play(seed,roles,rotation,block,lineup){
 const random=rng(seed),decisions=roles.map((_,i)=>rng((seed^Math.imul(i+1,0x9e3779b9))>>>0));
 const s=start(official,n,()=>.5,{manualClaims:true});s.deck=shuffle(stock.map(c=>({...c})),random);s.open=s.deck.pop();
 assert.equal(s.manualClaims,true);
 const initial=new Set([...s.deck,s.open].map(c=>c.uid));assert.equal(initial.size,cardCount);
 const stats=roles.map(counters),formations={};let seen=0,turns=0,steps=0;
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
    if(['move','swap','reorder'].includes(e.kind)){assert.ok(relocationEnabled,'Realocação proibida no ensaio sem realocação');stats[owner].moves++;}
   }
  }
  seen=s.motionSeq;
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
   const best=role==='iniciante'?choices[0]:[...choices].sort((a,b)=>Number(!!p.wins[a.type])-Number(!!p.wins[b.type])||b.length-a.length)[0];
   const duplicate=!!p.wins[best.type];
   // Defesa mantém o ponto quando pode; químico pode reservar uma
   // montagem maior. Ofensivo confirma pontos novos rapidamente.
   const extending=best.type!=='metalica'&&feature(best.type,p.zones[best.type]).potential>0;
   const probability=role==='iniciante'?0:duplicate?(role==='defensivo'||(role==='adaptativo'&&points(p)>=2)?1:role==='ofensivo'?.55:.8):points(p)===2?0:extending?(role==='construtor'?.85:role==='quimico'?.45:role==='defensivo'?.2:role==='adaptativo'?.25:.05):0;
   if(canDeferClaim(s,owner)&&r()<probability){deferClaim(s,owner);stats[owner].deferrals++;check();continue;}
   const label=best.formed?.label;confirmClaim(s,owner,best.type,best.uids);stats[owner].confirmations++;if(!duplicate&&label){const k=best.type+':'+label;formations[k]=(formations[k]??0)+1;}check();
  }
 }
 function improve(owner){
  if(!relocationEnabled)return;
  if(owner===null||owner===undefined)return;
  for(let k=0;k<(['defensivo','construtor'].includes(roles[owner])?4:3)&&canMove(s,owner);k++){
   const args=bestMove(s,owner,roles[owner]);if(!args)break;
   move(s,owner,...args);check();resolveClaims();if(s.phase==='finished')break;
  }
 }
 while(s.phase!=='finished'&&turns<300){
  assert.equal(s.phase,'handoff');begin(s,random);check();if(s.phase==='finished')break;
  turns++;stats[s.active].turns++;
  for(const kind of ['hidden','open']){
   if(s.phase==='finished')break;
   if(s.phase!==kind)continue;
   if(kind==='open'){improve(s.closedRecipient);if(s.phase==='finished')break;}
   const actor=s.active,hidden=kind==='hidden',top=hidden?s.deck.at(-1):s.open;
   if(!top){give(s,actor,random);check();continue;}
   const view=hidden?{classe:top.classe,familias_possiveis:[...top.familias_possiveis]}:top;
   const target=bestTarget(s,actor,view,roles,decisions[actor],hidden);
   stats[actor][target===actor?'selfGifts':'rivalGifts']++;stats[target].received++;
   give(s,target,random);check();resolveClaims();
   if(s.phase==='recipient'){
    if(kind==='open'){improve(s.closedRecipient);if(s.phase==='finished')break;improve(target);}
    if(s.phase==='finished')break;
    assert.equal(s.phase,'recipient');const opts=destinations(s);
    if(!opts.length){returnPending(s);stats[target].returns++;}
    else{
     const p=s.players[target],role=roles[target],r=decisions[target],c=s.pending.card;
     const t=role==='iniciante'?choose(opts,r):[...opts].sort((a,b)=>allocation(role,p,b,c)-allocation(role,p,a,c))[0];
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
 return {seed,block,lineup,rotation,roles,winner,winnerProfile:winner===null?null:roles[winner],reason:winner!==null?'vitoria':s.phase==='finished'?'esgotamento':'limite',turns,stats,formations,recycles:s.recycles,finalPoints:s.players.map(points),winningForms:winner===null?null:Object.fromEntries(TYPES.map(t=>[t,s.players[winner].wins[t].label]))};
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
if(!relocationEnabled)assert.ok(summary.every(x=>x.totals.moves===0),'Realocações diferentes de zero');
const report={players:n,composition,relocationMode,cards:cardCount,blocks,offset,lineups,backCounts,hiddenPolicy:'somente verso, amostra de até oito cartas plausíveis',manualClaims:true,fr:'permissão de ensaio; arte/catálogo oficial ainda não atualizados',matches:results.length,wins:winners.length,limits:results.filter(r=>r.reason==='limite').length,exhausted:results.filter(r=>r.reason==='esgotamento').length,turnsP50:quantile(winners.map(r=>r.turns),.5),turnsP90:quantile(winners.map(r=>r.turns),.9),turnsAllP50:quantile(results.map(r=>r.turns),.5),summary,results};
await fs.mkdir('mixed-sim-results',{recursive:true});await fs.writeFile('mixed-sim-results/'+n+'-'+composition+'-'+offset+'.json',JSON.stringify(report));
console.log(JSON.stringify({...report,results:undefined},null,2));
