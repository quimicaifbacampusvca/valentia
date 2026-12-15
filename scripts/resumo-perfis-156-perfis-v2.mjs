import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
async function read(dir){let out=[];for(const e of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())out.push(...await read(p));else if(/^\d+-expanded-\d+\.json$/.test(e.name))out.push(JSON.parse(await fs.readFile(p,'utf8')));}return out;}
const relocationMode='limited';
const rows=await read('mixed-sim-input'),profiles=['iniciante','quimico','ofensivo','defensivo','construtor','adaptativo'];
assert.equal(rows.length,25,'Esperados 25 fragmentos');
assert.equal(new Set(rows.map(r=>r.players+':'+r.offset)).size,25);
const q=(xs,p)=>{const a=[...xs].sort((a,b)=>a-b);return a.length?a[Math.floor((a.length-1)*p)]:null;};
const report=[];
for(const n of [2,3,4,5,6]){
 const parts=rows.filter(r=>r.players===n);assert.equal(parts.length,5);
 assert.ok(parts.every(r=>r.cards===156&&r.manualClaims&&r.profileVersion==='v2'&&(r.relocationMode??'with')===relocationMode&&Object.values(r.backCounts).every(v=>v===52)));
 const matches=parts.flatMap(r=>r.results),wins=matches.filter(r=>r.winner!==null);
 assert.equal(matches.length,3000);assert.equal(new Set(matches.map(r=>r.block+':'+r.lineup+':'+r.rotation)).size,3000);
 const summary=profiles.map(profile=>{
  const exposure=matches.flatMap(r=>r.roles.flatMap((role,seat)=>role===profile?[{r,seat,stats:r.stats[seat]}]:[])),victories=exposure.filter(x=>x.r.winner===x.seat);
  const seat=Array.from({length:n},(_,i)=>({seat:i,entries:exposure.filter(x=>x.seat===i).length,wins:victories.filter(x=>x.seat===i).length}));
  assert.equal(exposure.length,3000*n/6);assert.ok(seat.every(x=>x.entries===500));
  const totals={};for(const x of exposure)for(const [k,v] of Object.entries(x.stats))totals[k]=(totals[k]??0)+v;
  const educational={first:{},last:{},winningOrders:{},formationLengths:{},formationLabels:{},turnSum:{},gains:{},lost:{},regained:{},goals:{},goalLabels:{},styles:{}};
  const inc=(map,key,n=1)=>map[key]=(map[key]??0)+n;
  for(const {r,seat} of exposure){
   const active=[],seen=new Set(),h=r.history[seat],first=h.find(e=>!e.duplicate);
   if(first)inc(educational.first,first.type);
   for(const e of h){inc(educational.styles,e.style);if(e.duplicate){inc(educational.lost,e.type);const at=active.indexOf(e.type);assert.ok(at>=0);active.splice(at,1);continue;}
    if(seen.has(e.type))inc(educational.regained,e.type);seen.add(e.type);active.push(e.type);
    inc(educational.gains,e.type);inc(educational.turnSum,e.type,e.turn);inc(educational.formationLengths,e.type+':'+e.length);inc(educational.formationLabels,e.type+':'+e.label);
   }
   assert.equal(active.length,r.finalPoints[seat]);if(r.winner===seat){assert.equal(active.length,3);inc(educational.winningOrders,active.join('>'));inc(educational.last,active[2]);}
   for(const g of r.goalHistory[seat]){inc(educational.goals,g.event+':'+g.type+':'+g.length);inc(educational.goalLabels,g.event+':'+g.type+':'+g.label);}
  }
  return {educational,profile,entries:exposure.length,wins:victories.length,winPct:100*victories.length/exposure.length,relativeToUniform:n*victories.length/exposure.length,seat,averageFinalPoints:exposure.reduce((a,x)=>a+x.r.finalPoints[x.seat],0)/exposure.length,totals};
 });
 assert.equal(summary.reduce((a,x)=>a+x.wins,0),wins.length);
 const formations={};for(const r of matches)for(const [k,v] of Object.entries(r.formations))formations[k]=(formations[k]??0)+v;
 const totals={};for(const x of summary)for(const [k,v] of Object.entries(x.totals))totals[k]=(totals[k]??0)+v;
 assert.ok(matches.every(r=>r.stats.every(x=>x.moves<=x.openReceived)),'Mais de uma transferência por entrega');
 assert.ok(totals.moves<=totals.openReceived);
 report.push({players:n,profileVersion:'v2',relocationMode,matches:matches.length,wins:wins.length,limits:matches.filter(r=>r.reason==='limite').length,exhausted:matches.filter(r=>r.reason==='esgotamento').length,turnsP50:q(wins.map(r=>r.turns),.5),turnsP90:q(wins.map(r=>r.turns),.9),turnsAllP50:q(matches.map(r=>r.turns),.5),recycles:matches.reduce((a,r)=>a+r.recycles,0),summary,totals,formations});
}
assert.equal(report.reduce((a,r)=>a+r.matches,0),15000);
await fs.mkdir('mixed-sim-summary',{recursive:true});
const table=[['Jogadores','Partidas','Vitórias','Limite','Esgotamento','Turnos P50','Turnos P90',...profiles.map(p=>p+' %'),'Confirmações','Adiamentos','Duplicidades','Saturações','Excesso eletrônico','Realocações','Entregas abertas elegíveis','Reciclagens','Formações distintas'],...report.map(r=>[r.players,r.matches,r.wins,r.limits,r.exhausted,r.turnsP50,r.turnsP90,...r.summary.map(x=>x.winPct.toFixed(2)),...['confirmations','deferrals','duplicates','saturations','electronicExcess','moves','openReceived'].map(k=>r.totals[k]??0),r.recycles,Object.keys(r.formations).length])];
const md='# Valentia — 15.000 partidas, 156 cartas, seis perfis — '+'realocação limitada, perfis revisados v2'+'\n\n'+[table[0],table[0].map(()=> '---'),...table.slice(1)].map(r=>'| '+r.join(' | ')+' |').join('\n')+'\n\nP50/P90 das partidas vencedoras; teto 300 turnos. Taxas de vitória por participação. Rotações com mesma semente não são amostras independentes. Perfis heurísticos; sem conversão em minutos humanos. Versos 52/52/52 experimentais, sem alterar o jogo publicado.\n';
await fs.writeFile('mixed-sim-summary/relatorio.md',md);await fs.writeFile('mixed-sim-summary/comparativo.csv',table.map(r=>r.join(';')).join('\n')+'\n');await fs.writeFile('mixed-sim-summary/perfis.json',JSON.stringify(report,null,2));console.log(md);
const educational={};for(const r of report)for(const p of r.summary){
 const out=educational[p.profile]??={};for(const [k,map] of Object.entries(p.educational)){const dest=out[k]??={};for(const [label,value] of Object.entries(map))dest[label]=(dest[label]??0)+value;}
}
for(const [profile,e] of Object.entries(educational)){
 const count=Object.entries(e.gains).reduce((sum,[,v])=>sum+v,0);
 assert.equal(count,Object.values(e.formationLengths).reduce((a,b)=>a+b,0));
 const planned=Object.entries(e.goals).filter(([k])=>k.startsWith('planned:')).reduce((a,[,v])=>a+v,0);
 const resolved=Object.entries(e.goals).filter(([k])=>!k.startsWith('planned:')).reduce((a,[,v])=>a+v,0);
 assert.equal(planned,resolved,'Objetivos sem desfecho: '+profile);
}
await fs.writeFile('mixed-sim-summary/aprendizagem.json',JSON.stringify(educational,null,2));
const ed=[['Perfil','Tipo','Cartas','Conquistas'],...Object.entries(educational).flatMap(([p,e])=>Object.entries(e.formationLengths).map(([k,v])=>[p,...k.split(':'),v]))];
await fs.writeFile('mixed-sim-summary/formacoes-por-perfil.csv',ed.map(x=>x.join(';')).join('\n')+'\n');
