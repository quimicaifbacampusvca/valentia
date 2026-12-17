import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root='pedagogico-input',out='pedagogico-summary';
const q=(xs,p)=>[...xs].sort((a,b)=>a-b)[Math.floor((xs.length-1)*p)]??null;
const rows=[],cycles=[],elements=[],profiles=[],matches=[],missing=[],formationCards=[];
const add=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const uidSymbol=(map,uid)=>{const c=map.get(uid);assert.ok(c,uid);return c.symbol;};
for(const d of (await fs.readdir(root,{withFileTypes:true})).filter(x=>x.isDirectory())){
 const base=path.join(root,d.name);
 const r=JSON.parse(await fs.readFile(path.join(base,'circulacao.json'),'utf8'));
 const report=JSON.parse(await fs.readFile(path.join(base,'relatorio.json'),'utf8'));
 const audit=JSON.parse(await fs.readFile(path.join(base,'auditoria.json'),'utf8'));
 const byUid=new Map(audit.deck.map(c=>[c.uid,c]));
 assert.equal(r.matches.length,report.matches);
 const elementMap=new Map(),profileMap=new Map(),diagnostics={};
 const getElement=uid=>{const c=byUid.get(uid);assert.ok(c,uid);const k=c.id;const o=elementMap.get(k)??{mode:r.mode,n:r.n,variant:k,symbol:c.symbol,stock:audit.deck.filter(x=>x.id===k).length,returned:0,redistributed:0,placed:0,usedInConquest:0,rediscarded:0,lockedAtEnd:0,finalBuilding:0,finalConquered:0,finalDeck:0,finalDiscard:0,finalOpenPending:0};elementMap.set(k,o);return o;};
 let totalCycles=0,totalReturned=0,totalRedistributed=0,totalPlaced=0,totalUsed=0,totalRediscarded=0,totalNewConquests=0,totalNewConquestsWithRecycled=0,firstCycleMatches=0,firstCycleProductive=0,firstCycleNormalWinners=0;
 for(const m of r.matches){
  const old=report.results[m.index-1];assert.equal(m.seed,old.seed);assert.deepEqual(m.roles,old.roles);assert.equal(m.cycles.length,old.recycles);assert.equal(m.reason,old.reason);assert.equal(m.winner,old.winner);
  const globalIndex=({2:0,3:182,4:476,5:868,6:1358}[r.n])+m.index;
  matches.push({mode:r.mode,n:r.n,match:globalIndex,seed:m.seed,block:m.block,rotation:m.rotation,roles:m.roles.join('|'),winner:m.winner===null?'':m.roles[m.winner],reason:m.reason,completedRounds:m.completedRounds,extraCompletedTurns:m.extraCompletedTurns,roundsEquivalent:m.roundsEquivalent,recycles:m.cycles.length,...Object.fromEntries(Object.entries(m.finalCounts).map(([k,v])=>['final_'+k,v]))});
  for(const uid of m.final.deck)getElement(uid).finalDeck++;
  for(const uid of m.final.discard)getElement(uid).finalDiscard++;
  for(const uid of [m.final.open,m.final.pending?.uid].filter(Boolean))getElement(uid).finalOpenPending++;
  for(const p of m.final.players){
   for(const uids of Object.values(p.zones))for(const uid of uids)getElement(uid).finalBuilding++;
   for(const w of Object.values(p.wins))for(const uid of w?.uids??[])getElement(uid).finalConquered++;
  }
  if(m.cycles.length){
   firstCycleMatches++;if(m.reason==='vitoria')firstCycleNormalWinners++;
   if(m.cycles[0].followup.counts.newConquestsWithRecycled>0)firstCycleProductive++;
  }
  for(const c of m.cycles){
   const f=c.followup.counts;totalCycles++;totalReturned+=f.returned;totalRedistributed+=f.redistributed;totalPlaced+=f.placed;totalUsed+=f.usedInConquest;totalRediscarded+=f.rediscarded;totalNewConquests+=f.allNewConquests;totalNewConquestsWithRecycled+=f.newConquestsWithRecycled;
   const diag={};
   for(const o of c.opportunities){
    add(diagnostics,o.classification);add(diag,o.classification);
    const available=o.next.flatMap(x=>x.copies.filter(y=>['monte','aberta','descarte'].includes(y.source)));
    missing.push({mode:r.mode,n:r.n,match:globalIndex,cycle:c.cycle,round:c.after.round,profile:m.roles[o.seat],seat:o.seat+1,type:o.type,zone:o.zone.join('|'),zoneSymbols:o.zone.map(uid=>uidSymbol(byUid,uid)).join('|'),classification:o.classification,existingClaims:o.claims.length,oneCardVariants:o.next.length,availableOneCardCopies:available.length,recycledOneCardCopies:available.filter(x=>x.recycled).length,freeRecipe:o.freeRecipe?.label??'',unlockedRecipe:o.unlockedRecipe?.label??'',stockRecipe:o.stockRecipe?.label??''});
   }
   cycles.push({mode:r.mode,n:r.n,match:globalIndex,seed:m.seed,cycle:c.cycle,round:c.after.round,roundsEquivalent:(c.after.turn-1)/r.n,phase:c.after.phase,until:c.followup.until,...Object.fromEntries(Object.entries(c.beforeCounts).map(([k,v])=>['before_'+k,v])),...f,freeRecipes:diag.receita_em_circulacao??0,retention:diag.depende_de_retencao_ou_pendente??0,locked:diag.depende_de_conquista_bloqueada??0,noStockRecipe:diag.sem_receita_no_estoque??0});
   for(const p of c.before.players){
    for(const [type,uids] of Object.entries(p.zones))for(const uid of uids)formationCards.push({mode:r.mode,n:r.n,match:globalIndex,cycle:c.cycle,profile:m.roles[p.seat],seat:p.seat+1,type,status:'montagem',label:'',uid,symbol:uidSymbol(byUid,uid)});
    for(const [type,w] of Object.entries(p.wins))for(const uid of w?.uids??[])formationCards.push({mode:r.mode,n:r.n,match:globalIndex,cycle:c.cycle,profile:m.roles[p.seat],seat:p.seat+1,type,status:'conquista',label:w.label,uid,symbol:uidSymbol(byUid,uid)});
   }
   for(const card of c.followup.cards){
    const e=getElement(card.uid);e.returned++;e.redistributed+=Number(!!card.deliveries.length);e.placed+=Number(!!card.placements.length);e.usedInConquest+=Number(!!card.gains.length);e.rediscarded+=Number(!!card.discardedAgain.length);e.lockedAtEnd+=Number(card.endpoint.kind==='conquista');
    for(const x of card.deliveries){const profile=m.roles[x.seat],o=profileMap.get(profile)??{mode:r.mode,n:r.n,profile,recycledDeliveries:0,recycledPlacements:0,recycledConquestCards:0};o.recycledDeliveries++;profileMap.set(profile,o);}
    for(const x of card.placements){const profile=m.roles[x.seat],o=profileMap.get(profile)??{mode:r.mode,n:r.n,profile,recycledDeliveries:0,recycledPlacements:0,recycledConquestCards:0};o.recycledPlacements++;profileMap.set(profile,o);}
    for(const x of card.gains){const profile=m.roles[x.seat],o=profileMap.get(profile)??{mode:r.mode,n:r.n,profile,recycledDeliveries:0,recycledPlacements:0,recycledConquestCards:0};o.recycledConquestCards++;profileMap.set(profile,o);}
   }
  }
 }
 rows.push({mode:r.mode,n:r.n,matches:r.matches.length,medianCompletedRounds:q(r.matches.map(m=>m.completedRounds),.5),medianEquivalentRounds:q(r.matches.map(m=>m.roundsEquivalent),.5),p90EquivalentRounds:q(r.matches.map(m=>m.roundsEquivalent),.9),totalCycles,firstCycleMatches,firstCycleProductive,firstCycleNormalWinners,totalReturned,totalRedistributed,totalPlaced,totalUsed,totalRediscarded,totalNewConquests,totalNewConquestsWithRecycled,freeRecipes:diagnostics.receita_em_circulacao??0,retention:diagnostics.depende_de_retencao_ou_pendente??0,locked:diagnostics.depende_de_conquista_bloqueada??0,noStockRecipe:diagnostics.sem_receita_no_estoque??0});
 elements.push(...elementMap.values());profiles.push(...profileMap.values());
}
assert.equal(rows.length,25);assert.equal(matches.length,9730);assert.equal(cycles.length,rows.reduce((a,r)=>a+r.totalCycles,0));
await fs.mkdir(out,{recursive:true});
const csv=(rs,cols)=>[cols.join(','),...rs.map(r=>cols.map(k=>'"'+String(r[k]??'').replaceAll('"','""')+'"').join(','))].join('\n');
for(const [name,rs] of [['circulacao-resumo',rows],['circulacao-partidas',matches],['circulacao-reciclagens',cycles],['circulacao-variantes',elements],['circulacao-perfis',profiles],['circulacao-oportunidades',missing],['circulacao-cartas-na-mesa',formationCards]]){
 await fs.writeFile(path.join(out,name+'.csv'),csv(rs,Object.keys(rs[0]??{})));
}
await fs.writeFile(path.join(out,'circulacao-resumo.json'),JSON.stringify({rows,elements,profiles},null,2));
console.log(JSON.stringify(rows,null,2));
