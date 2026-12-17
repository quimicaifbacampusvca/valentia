import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root='pedagogico-input',reports=[],audits=[];
for(const d of (await fs.readdir(root,{withFileTypes:true})).filter(x=>x.isDirectory())){
 reports.push(JSON.parse(await fs.readFile(path.join(root,d.name,'relatorio.json'),'utf8')));
 audits.push(JSON.parse(await fs.readFile(path.join(root,d.name,'auditoria.json'),'utf8')));
}
assert.equal(reports.length,25);
const modes=['92-remodelado-integral','92-pedagogico-30','92-pedagogico-35','92-pedagogico-40','92-pedagogico-45'];
const rows=[],elements=[],variants=[],profiles=[],seats=[],formations=[];
for(const n of [2,3,4,5,6]){
 const base=reports.find(r=>r.n===n&&r.mode===modes[0]);assert.ok(base);
 for(const mode of modes){
  const r=reports.find(r=>r.n===n&&r.mode===mode),audit=audits.find(a=>a.n===n&&a.mode===mode);assert.ok(r&&audit);assert.equal(r.matches,{2:182,3:294,4:392,5:490,6:588}[n]);assert.equal(r.cardCount,92);
  assert.equal(JSON.stringify(r.schedule),JSON.stringify(base.schedule));assert.equal(r.pairsCovered,91);
  if(mode!==modes[0])assert.deepEqual(audit.uncovered,[]);
  const best=Math.max(...r.seats.map(s=>s.wins)),worst=Math.min(...r.seats.map(s=>s.wins));
  rows.push({mode,n,cards:92,ionicas:r.models.ionica,covalentes:r.models.covalente,matches:r.matches,winners:r.winners,normalWins:r.normalWins,alternativeWins:r.alternativeWins,ties:r.alternativeTies,exhausted:r.exhausted,limits:r.limits,p50:r.p50,p90:r.p90,recycles:r.recycles,recyclingPct:r.recyclingPct,saturations:r.totals.saturations,metalica:r.totals.metalica,ionica:r.totals.ionica,covalente:r.totals.covalente,seatGapPct:100*(best-worst)/r.matches,coveredElements:38-audit.uncovered.length});
  for(const s of Object.values(r.symbols))elements.push({mode,n,...s,conquestCardsPerMatch:s.conquestCards/r.matches});
  for(const c of Object.values(r.cardStats))variants.push({mode,n,...c,conquestCardsPerMatch:c.conquestCards/r.matches});
  for(const p of r.summary)profiles.push({mode,n,...p});
  for(const s of r.seats)seats.push({mode,n,...s});
  for(const [label,count] of Object.entries(r.formationsTotal))formations.push({mode,n,label,count});
 }
}
assert.equal(rows.reduce((s,r)=>s+r.matches,0),9730);
const output='pedagogico-summary';await fs.mkdir(output,{recursive:true});
const csv=(rs,cols)=>[cols.join(','),...rs.map(r=>cols.map(k=>r[k]??'').join(','))].join('\n');
await fs.writeFile(output+'/partidas.csv',csv(rows,Object.keys(rows[0])));
await fs.writeFile(output+'/elementos.csv',csv(elements,Object.keys(elements[0]).filter(k=>k!=='byCategory')));
await fs.writeFile(output+'/variantes.csv',csv(variants,Object.keys(variants[0]).filter(k=>k!=='byCategory')));
await fs.writeFile(output+'/perfis.csv',csv(profiles,['mode','n','profile','entries','wins','winPct','normalWins','averageFinalPoints']));
await fs.writeFile(output+'/assentos.csv',csv(seats,Object.keys(seats[0])));
await fs.writeFile(output+'/formacoes.csv',csv(formations,Object.keys(formations[0])));
await fs.writeFile(output+'/resumo.json',JSON.stringify({rows,elements,variants,profiles,seats,formations,audits:audits.filter(a=>a.n===2)},null,2));
console.log(JSON.stringify(rows,null,2));
