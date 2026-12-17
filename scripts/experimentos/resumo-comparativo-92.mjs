import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root='comparativo-92-input',reports=[];
for(const d of (await fs.readdir(root,{withFileTypes:true})).filter(x=>x.isDirectory()))reports.push(JSON.parse(await fs.readFile(path.join(root,d.name,'relatorio.json'),'utf8')));
assert.equal(reports.length,10);
const rows=[],elements=[],variants=[],profiles=[],seats=[];
for(const n of [2,3,4,5,6]){
 const a=reports.find(r=>r.n===n&&r.mode==='controle'),b=reports.find(r=>r.n===n&&r.mode==='92-integral');
 assert.ok(a&&b);assert.equal(a.matches,{2:182,3:294,4:392,5:490,6:588}[n]);assert.equal(a.matches,b.matches);
 assert.equal(JSON.stringify(a.schedule),JSON.stringify(b.schedule),'Calendários diferentes');
 for(const r of [a,b]){
  assert.equal(r.models.ionica+r.models.covalente,136);assert.equal(r.pairsCovered,91);
  rows.push({mode:r.mode,n,cards:r.cardCount,matches:r.matches,winners:r.winners,normalWins:r.normalWins,alternativeWins:r.alternativeWins,ties:r.alternativeTies,exhausted:r.exhausted,limits:r.limits,p50:r.p50,p90:r.p90,recycles:r.recycles,recyclingPct:r.recyclingPct,saturations:r.totals.saturations,metalica:r.totals.metalica,ionica:r.totals.ionica,covalente:r.totals.covalente});
  for(const s of Object.values(r.symbols))elements.push({mode:r.mode,n,...s,incorporationsPerMatch:s.incorporations/r.matches,conquestCardsPerMatch:s.conquestCards/r.matches,saturatedPerMatch:s.saturated/r.matches});
  for(const c of Object.values(r.cardStats))variants.push({mode:r.mode,n,...c,conquestCardsPerMatch:c.conquestCards/r.matches});
  for(const p of r.summary)profiles.push({mode:r.mode,n,...p});
  for(const s of r.seats)seats.push({mode:r.mode,n,...s});
 }
}
assert.equal(rows.reduce((s,r)=>s+r.matches,0),3892);
const output='comparativo-92-summary';await fs.mkdir(output,{recursive:true});
const csv=(rs,cols)=>[cols.join(','),...rs.map(r=>cols.map(k=>r[k]??'').join(','))].join('\n');
await fs.writeFile(output+'/partidas.csv',csv(rows,Object.keys(rows[0])));
await fs.writeFile(output+'/elementos.csv',csv(elements,Object.keys(elements[0]).filter(k=>k!=='byCategory')));
await fs.writeFile(output+'/variantes.csv',csv(variants,Object.keys(variants[0]).filter(k=>k!=='byCategory')));
await fs.writeFile(output+'/perfis.csv',csv(profiles,['mode','n','profile','entries','wins','winPct','normalWins','averageFinalPoints']));
await fs.writeFile(output+'/assentos.csv',csv(seats,Object.keys(seats[0])));
await fs.writeFile(output+'/resumo.json',JSON.stringify({rows,elements,variants,profiles,seats},null,2));
console.log(JSON.stringify(rows,null,2));
