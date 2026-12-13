import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {loadCatalog} from '../src/catalog-library.js';
import {MODELS,compatibleNode,solveModel,modelSlotOrders,matchPositionedModels} from '../src/domain/formation-matcher.js';
import {TYPES,RECIPES,start,begin,give,place,reveal,move,canMove,destinations,returnPending,match,makeDeck,classifyFormation,availableClaims,confirmClaim,deferClaim,canDeferClaim} from '../src/domain/mesa-teste.js';
const [nRaw='4',composition='single',casesRaw='1000']=process.argv.slice(2),n=Number(nRaw),cases=Number(casesRaw);
assert.ok(Number.isInteger(n)&&n>=2&&n<=6&&Number.isInteger(cases)&&cases>0);
assert.ok(['single','reinforced','double'].includes(composition));
const official=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(await fs.readFile(p,'utf8'))}));
// Fr já autorizado: aplicar somente aos dados do ensaio enquanto a arte não for
// corrigida no repositório. Não alterar catálogos públicos nem o servidor.
const catalog=official.map(c=>c.id==='087-01'?{...c,abordagens:['ionica','metalica']}:c);
const cardCount={single:98,reinforced:101,double:196}[composition];
assert.equal(makeDeck(catalog,n,()=>.5,{deckSize:composition}).length,cardCount);
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const recipes=MODELS.flatMap(m=>modelSlotOrders(m).map(order=>({type:m.type,label:m.label,slots:order.map(i=>catalog.filter(c=>compatibleNode(m,i,c)).map(c=>c.id))})));
const byType=Object.fromEntries(TYPES.map(t=>[t,recipes.filter(r=>r.type===t&&r.slots.every(s=>s.length))]));
const cache=new Map();
function fit(ids,slots){return ids.every((id,i)=>slots[i]?.includes(id));}
function potential(t,cards){
 if(!cards.length)return 0;
 if(t==='metalica')return cards.length*8;
 const ids=cards.map(c=>c.id),key=t+':'+ids.join('|');if(cache.has(key))return cache.get(key);
 let best=-cards.length*4;
 for(const r of byType[t])if(r.slots.length>cards.length&&fit(ids,r.slots))best=Math.max(best,18+cards.length*7-(r.slots.length-cards.length)*5);
 if(cache.size<150000)cache.set(key,best);return best;
}
function zoneValue(p,t,cards){
 const result=classifyFormation(t,cards);
 if(result.kind==='conquest')return p.wins[t]?-150:130;
 if(result.kind!=='incomplete')return -18;
 return potential(t,cards)-(p.wins[t]?cards.length*4:0);
}
function allocateValue(p,t,c){return zoneValue(p,t,[...p.zones[t],c])-zoneValue(p,t,p.zones[t]);}
function ownValue(p){return TYPES.reduce((sum,t)=>sum+zoneValue(p,t,p.zones[t])+(p.wins[t]?120:0),0);}
function improve(s,owner){
 if(!canMove(s,owner)||s.phase==='finished')return 0;
 let count=0;for(let step=0;step<3;step++){
  if(!canMove(s,owner)||s.phase==='finished')break;
  const p=s.players[owner];let best=null,delta=0;
  for(const from of TYPES)for(const c of p.zones[from])for(const to of c.abordagens){
   if(from===to||!TYPES.includes(to))continue;
   const old=zoneValue(p,from,p.zones[from])+zoneValue(p,to,p.zones[to]);
   const base=p.zones[from].filter(x=>x.uid!==c.uid);
   if(p.zones[to].length<5){
    const change=zoneValue(p,from,base)+zoneValue(p,to,[...p.zones[to],c])-old;
    if(change>delta){delta=change;best=[from,c.uid,to,null];}
   }
   for(const d of p.zones[to])if(d.abordagens.includes(from)){
    const change=zoneValue(p,from,[...base,d])+zoneValue(p,to,p.zones[to].map(x=>x.uid===d.uid?c:x))-old;
    if(change>delta){delta=change;best=[from,c.uid,to,d.uid];}
   }
  }
  // Reordenar no próprio banco durante a janela real de realocação.
  for(const t of TYPES.filter(t=>t!=='metalica')){
   const group=p.zones[t],old=zoneValue(p,t,group);
   for(let i=0;i<group.length;i++)for(let j=i+1;j<group.length;j++){
    const next=[...group];[next[i],next[j]]=[next[j],next[i]];
    const change=zoneValue(p,t,next)-old;
    if(change>delta){delta=change;best=[t,group[i].uid,t,null,j];}
   }
  }
  if(!best)break;move(s,owner,...best);count++;
 }
 return count;
}
const results=[],formationCounts={};
for(let seed=1;seed<=cases;seed++){
 const policy=seed%2?'estrategica':'referencia',tactical=policy==='estrategica';
 const random=rng(seed*1009+n),decision=rng(seed*5039+n),s=start(catalog,n,random,{deckSize:composition,manualClaims:true});
 assert.equal(s.manualClaims,true,'A partida precisa usar confirmação voluntária');
 const original=new Set([...s.deck,s.open].map(c=>c.uid));let returns=0,bursts=0,saturations=0,excessElectronic=0,excessMetallic=0,voluntaryBursts=0,allocations=0,turns=0,moves=0,deliveries=0,reciclagens=0,seen=0,peak=0;
 const achieved=new Set();
 const check=()=>{
  const cards=[...s.deck,...s.discard,...(s.open?[s.open]:[]),...(s.pending?[s.pending.card]:[]),...s.players.flatMap(p=>TYPES.flatMap(t=>[...p.zones[t],...(p.wins[t]?.cards??[])]))];
  assert.equal(cards.length,original.size);assert.equal(new Set(cards.map(c=>c.uid)).size,original.size);assert.ok(cards.every(c=>original.has(c.uid)));
  for(const e of s.motions)if(e.seq>seen){if(e.kind==='burst')bursts++;if(e.kind==='saturation')saturations++;if(e.kind==='excess-electronic')excessElectronic++;if(e.kind==='excess-metallic')excessMetallic++;if(e.kind==='place')allocations++;if(e.kind==='give')deliveries++;if(e.kind==='return')returns++;if(e.kind==='move'||e.kind==='swap'||e.kind==='reorder')moves++;}
  seen=s.motionSeq;for(let i=0;i<n;i++)for(const t of TYPES){const w=s.players[i].wins[t];if(w){const k=i+':'+t+':'+w.cards.map(c=>c.uid).sort().join(',');if(!achieved.has(k)){achieved.add(k);formationCounts[t+':'+w.label]=(formationCounts[t+':'+w.label]??0)+1;}}}
  peak=Math.max(peak,...s.players.map(p=>TYPES.filter(t=>p.wins[t]).length));
 };
 let confirmed=0,deferred=0;
 function resolveClaims(){
  while(s.phase==='claim'){
   const owner=s.claimReview.owner,p=s.players[owner],choices=availableClaims(s,owner);
   if(!choices.length){deferClaim(s,owner);deferred++;break;}
   // Estratégia de referência confirma o maior trecho. Estratégica pode
   // reservar montagem ou evitar perder um ponto, sem acessar o monte.
   const best=choices.find(c=>!p.wins[c.type])??choices[0];
   if(canDeferClaim(s,owner)&&tactical&&(p.wins[best.type]&&decision()<.8||!p.wins[best.type]&&decision()<.10)){deferClaim(s,owner);deferred++;break;}
   const prior=!!p.wins[best.type];
   confirmClaim(s,owner,best.type,best.uids);confirmed++;
   if(prior&&owner===s.active)voluntaryBursts++;
  }
 }
 let reason='limite';
 while(s.phase!=='finished'&&turns<300){
  if(!s.deck.length&&!s.discard.length&&!s.open){reason='esgotamento';break;}
  begin(s,random);turns++;if(s.phase==='finished'){reason='esgotamento';break;}
  for(const kind of ['hidden','open']){
   if(s.phase==='finished')break;
   if(s.phase!==kind)continue;
   if(tactical&&kind==='open'&&s.closedRecipient!==null){improve(s,s.closedRecipient);resolveClaims();check();if(s.phase==='finished')break;}
   const actor=s.active,c=kind==='hidden'?s.deck.at(-1):s.open;
   let target=actor;
   if(tactical&&c){
    let best=-Infinity;
    for(let i=0;i<n;i++){
     const p=s.players[i],opts=c.abordagens.filter(t=>p.zones[t].length<5);if(!opts.length)continue;
     const utility=Math.max(...opts.map(t=>allocateValue(p,t,c)));
     // Rival escolhe o melhor destino para si. Preferir atacar uma formação
     // duplicada ou saturar, não presumir que ele escolherá destino ruim.
     const v=i===actor?utility+5:-utility-(TYPES.filter(t=>p.wins[t]).length*3);
     if(v>best){best=v;target=i;}
    }
   }else if(!tactical&&decision()<.35)target=Math.floor(decision()*n);
   const before=s.deck.length,discard=s.discard.length;give(s,target,random);resolveClaims();if(kind==='hidden'&&!before&&discard)reciclagens++;
   check();
   if(s.phase==='recipient'){
    if(tactical){if(kind==='open'&&s.closedRecipient!==null){improve(s,s.closedRecipient);resolveClaims();check();}if(s.phase==='recipient'){improve(s,target);resolveClaims();check();}}
    if(s.phase==='finished')break;
    const opts=destinations(s);
    if(!opts.length)returnPending(s);
    else{
     const p=s.players[target],pending=s.pending.card;
     if(tactical)opts.sort((a,b)=>allocateValue(p,b,pending)-allocateValue(p,a,pending));
     let choice=tactical?opts[0]:opts[Math.floor(decision()*opts.length)];
     // Exercitar estouro voluntário sem criar ação de descarte livre. Em
     // parte dos cenários estratégicos, aceitar a duplicidade para reciclar.
     const selfBurst=opts.find(t=>p.wins[t]&&classifyFormation(t,[...p.zones[t],pending]).kind==='conquest');
     if(tactical&&target===actor&&selfBurst&&decision()<.20){choice=selfBurst;}
     place(s,choice);resolveClaims();
    }
    check();
   }
  }
  if(s.phase==='reveal'){const prev=s.active,before=s.deck.length,discard=s.discard.length;reveal(s,random);if(!before&&discard)reciclagens++;assert.equal(s.active,(prev+1)%n);check();}
 }
 if(s.phase==='finished')reason=Number.isInteger(s.winner)?'vitoria':'esgotamento';
 const winningForms=reason==='vitoria'?Object.fromEntries(TYPES.map(t=>[t,{label:s.players[s.winner].wins[t].label,ids:s.players[s.winner].wins[t].cards.map(c=>c.id)}])):null;
 results.push({seed,policy,turns,rounds:Math.ceil(turns/n),winner:s.winner,reason,returns,bursts,saturations,excessElectronic,excessMetallic,voluntaryBursts,allocations,moves,deliveries,reciclagens:s.recycles??reciclagens,peak,confirmed,deferred,winningForms});
 if(seed%100===0)console.log(n,composition,seed,'/',cases);
}
// Viabilidade estrutural por estoque: não confundir fórmula possível com
// duas cópias de uma mesma variante disponíveis num baralho único.
const stock=makeDeck(catalog,n,()=>.5,{deckSize:composition}),viability=[];
for(const m of MODELS){
 const candidates=m.nodes.map((_,i)=>stock.filter(c=>compatibleNode(m,i,c)));
 // UID distintos e busca de montagem espacial. Limite não é necessário: <=5
 // posições e só variantes dos elementos específicos.
 let witness=null;const picked=[],used=new Set();
 function visit(i){
  if(i===candidates.length){const r=solveModel(m,picked);if(r)for(const order of modelSlotOrders(m)){const arranged=order.map(i=>r.cards[i]);const actual=matchPositionedModels(m.type,arranged);if(actual?.modelId===m.id){witness=arranged.map(c=>c.id);return true;}}return false;}
  const tried=new Set();for(const c of candidates[i]){if(used.has(c.uid)||tried.has(c.id))continue;tried.add(c.id);used.add(c.uid);picked.push(c);if(visit(i+1))return true;picked.pop();used.delete(c.uid);}return false;
 }
 visit(0);viability.push({id:m.id,type:m.type,label:m.label,possible:!!witness,witness});
}
const pct=(a,b)=>b?100*a/b:0,quantile=(xs,p)=>{const a=[...xs].sort((x,y)=>x-y);return a.length?a[Math.min(a.length-1,Math.floor((a.length-1)*p))]:null;};
assert.ok(results.some(r=>r.confirmed>0),'Nenhuma confirmação: ensaio inválido');
 if(cases>=100)assert.ok(results.some(r=>r.deferred>0),'Nenhum adiamento: ensaio inválido');
const summary=['referencia','estrategica','total'].map(policy=>{const rows=results.filter(r=>policy==='total'||r.policy===policy),wins=rows.filter(r=>r.reason==='vitoria'),t=wins.map(r=>r.turns);
 const sum=k=>rows.reduce((s,r)=>s+r[k],0);return {policy,n:rows.length,wins:wins.length,winPct:pct(wins.length,rows.length),limits:rows.filter(r=>r.reason==='limite').length,exhausted:rows.filter(r=>r.reason==='esgotamento').length,turnsP50:quantile(t,.5),turnsP90:quantile(t,.9),turnsAllP50:quantile(rows.map(r=>r.turns),.5),seatWins:Array.from({length:n},(_,i)=>wins.filter(r=>r.winner===i).length),saturations:sum('saturations'),bursts:sum('bursts'),excessElectronic:sum('excessElectronic'),excessMetallic:sum('excessMetallic'),voluntaryBursts:sum('voluntaryBursts'),confirmed:sum('confirmed'),deferred:sum('deferred'),distinctWinningPairs:new Set(wins.map(r=>r.winningForms.ionica.label+'|'+r.winningForms.covalente.label)).size,moves:sum('moves'),returns:sum('returns'),reciclagens:sum('reciclagens'),deliveries:sum('deliveries'),meanPeak:rows.reduce((a,r)=>a+r.peak,0)/rows.length};});
const report={players:n,composition,cards:cardCount,fr:'permissão autorizada aplicada somente no ensaio',model:'validador implementado no PR; validação explícita pelo proprietário, ordem dos espaços e sugestões, excesso comprovável e duplicidade nas três categorias',manualClaims:true,cap:300,summary,formationCounts,viability,results};
const dir='deck-sim-results';await fs.mkdir(dir,{recursive:true});await fs.writeFile(dir+'/'+n+'-'+composition+'.json',JSON.stringify(report));
console.log(JSON.stringify({players:n,cards:cardCount,summary,possible:viability.filter(r=>r.possible).length},null,2));
