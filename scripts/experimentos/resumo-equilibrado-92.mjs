import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root='pedagogico-input',out='pedagogico-summary',rows=[],games=[];
const dangerous=new Set(['duplicidade-obrigatoria','duplicidade-possivel','saturation','excess-electronic','excess-metallic','sem-espaco']);
for(const d of (await fs.readdir(root,{withFileTypes:true})).filter(d=>d.isDirectory())){
 const r=JSON.parse(await fs.readFile(path.join(root,d.name,'relatorio.json'),'utf8'));
 const availability=JSON.parse(await fs.readFile(path.join(root,d.name,'disponibilidade-quimica.json'),'utf8'));
 const tally={hidden:0,hiddenSelf:0,hiddenRival:0,privateReveal:0,open:0,self:0,rival:0,forcedCategory:{},initialRisk:{},rivalRisk:{},defenseMoves:0,riskAvoided:0,riskRemaining:0,riskCreated:0,noDestination:0,defenseEnded:0};
 for(const g of r.results){
  assert.ok(g.stats.every(s=>s.electronicExcess===0),'Excesso eletrônico ainda penaliza');
  assert.ok(g.trace.every(e=>!(e.action==='descarte'&&e.reason==='excess-electronic')),'Descarte eletrônico ainda presente');
  for(const e of g.trace){
   if(e.action==='distribuir-hidden'){tally.hidden++;tally[e.owner===e.target?'hiddenSelf':'hiddenRival']++;if(e.privateReveal){assert.equal(e.seenBy,e.owner);assert.ok(e.uid);tally.privateReveal++;}}
   if(e.action==='distribuir-open'){tally.open++;tally[e.owner===e.target?'self':'rival']++;const k=e.lockedType??'none';tally.forcedCategory[k]=(tally.forcedCategory[k]??0)+1;tally.initialRisk[e.initialRisk]=(tally.initialRisk[e.initialRisk]??0)+1;if(e.owner!==e.target)tally.rivalRisk[e.initialRisk]=(tally.rivalRisk[e.initialRisk]??0)+1;if(!e.lockedType)tally.noDestination++;}
   if(e.action==='defesa-entrega'){tally.defenseMoves+=Number(e.moved);if(e.moved&&dangerous.has(e.beforeRisk)&&!dangerous.has(e.afterRisk))tally.riskAvoided++;if(dangerous.has(e.afterRisk))tally.riskRemaining++;if(!dangerous.has(e.beforeRisk)&&dangerous.has(e.afterRisk))tally.riskCreated++;}
   if(e.action==='defesa-encerrou'){tally.defenseEnded++;tally.defenseMoves+=Number(e.moved);}
  }
  games.push({n:r.n,seed:g.seed,block:g.block,rotation:g.rotation,roles:g.roles,reason:g.reason,winner:g.winner,recycles:g.recycles,trace:g.trace.filter(e=>['distribuir-hidden','distribuir-open','defesa-entrega','defesa-encerrou','realocar','confirmar','descarte'].includes(e.action))});
 }
 const audit=JSON.parse(await fs.readFile(path.join(root,d.name,'auditoria.json'),'utf8'));
 assert.equal(availability.totals.availableAfter,143);assert.equal(availability.totals.combinationsAfter,1956);
 assert.equal(tally.privateReveal,audit.scenario==='carta-revelada'?tally.hidden:0);
 rows.push({scenario:audit.scenario,n:r.n,matches:r.matches,normalWins:r.normalWins,alternativeWins:r.alternativeWins,ties:r.alternativeTies,limits:r.limits,exhausted:r.exhausted,tally,availability:availability.totals});
}
assert.equal(rows.length,5);assert.equal(games.length,1946);
await fs.mkdir(out,{recursive:true});await fs.writeFile(path.join(out,'entrega-direcionada.json'),JSON.stringify({rows,games},null,2));
console.log(JSON.stringify(rows,null,2));
