import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
async function read(dir){let out=[];for(const e of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())out.push(...await read(p));else if(/^\d+-(single|reinforced|double)\.json$/.test(e.name))out.push(JSON.parse(await fs.readFile(p,'utf8')));}return out;}
const rows=(await read('mixed-sim-input')).sort((a,b)=>a.players-b.players||a.cards-b.cards);
assert.equal(rows.length,15);assert.ok(rows.every(r=>r.manualClaims&&r.summary.some(x=>x.totals.confirmations>0)&&r.summary.some(x=>x.totals.deferrals>0)));
assert.equal(new Set(rows.map(r=>r.players+'-'+r.cards)).size,15);
const table=[['Jogadores','Cartas','Partidas','Vencedoras','Limite','Esgotamento','P50','P90','Iniciante %','Químico %','Ofensivo %','Defensivo %','Confirmações','Adiamentos','Duplicidades','Saturações'],...rows.map(r=>[r.players,r.cards,r.matches,r.wins,r.limits,r.exhausted,r.turnsP50,r.turnsP90,...r.summary.map(x=>x.winPct.toFixed(2)),...['confirmations','deferrals','duplicates','saturations'].map(k=>r.summary.reduce((a,x)=>a+x.totals[k],0))])];
const md='# Partidas competitivas mistas — Valentia\n\n'+[table[0],table[0].map(()=> '---'),...table.slice(1)].map(r=>'| '+r.join(' | ')+' |').join('\n')+'\n\nTaxa individual por participação do perfil; a referência uniforme é 100/n, e não 25% para todos os tamanhos. Mesmas sementes e rotações são dependentes: não interpretar como amostras independentes. Medianas entre partidas vencedoras. Perfis heurísticos, não jogadores humanos.\n';
await fs.mkdir('mixed-sim-summary',{recursive:true});await fs.writeFile('mixed-sim-summary/comparativo.csv',table.map(r=>r.join(';')).join('\n')+'\n');await fs.writeFile('mixed-sim-summary/relatorio.md',md);await fs.writeFile('mixed-sim-summary/perfis.json',JSON.stringify(rows.map(({results,...r})=>r)));
console.log(md);
