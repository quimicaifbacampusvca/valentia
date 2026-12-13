import fs from 'node:fs/promises';
import path from 'node:path';
async function read(dir){let out=[];for(const e of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())out.push(...await read(p));else if(/^\d+-(single|reinforced|double)\.json$/.test(e.name))out.push(JSON.parse(await fs.readFile(p,'utf8')));}return out;}
const rows=(await read('deck-sim-input')).sort((a,b)=>a.players-b.players||a.cards-b.cards);
const header=['Jogadores','Cartas','Estratégia','Partidas','Vitórias','Vitórias %','Limite','Esgotamento','Turnos P50 vencedoras','Turnos P90 vencedoras','Saturações','Estouros por duplicidade','Excesso eletrônico','Excesso metálico','Estouros voluntários','Pares de vitória distintos','Realocações','Devoluções','Formações viáveis'];
const table=rows.flatMap(r=>r.summary.map(s=>[r.players,r.cards,s.policy,s.n,s.wins,s.winPct.toFixed(1),s.limits,s.exhausted,s.turnsP50??'',s.turnsP90??'',s.saturations,s.bursts,s.excessElectronic,s.excessMetallic,s.voluntaryBursts,s.distinctWinningPairs,s.moves,s.returns,r.viability.filter(v=>v.possible).length]));
await fs.mkdir('deck-sim-summary',{recursive:true});
const csv=[header,...table].map(r=>r.join(';')).join('\n')+'\n';await fs.writeFile('deck-sim-summary/comparativo.csv',csv);
const md='# Comparativo dos baralhos — Valentia\n\n'+[header,header.map(()=> '---'),...table].map(r=>'| '+r.join(' | ')+' |').join('\n')+'\n\nCélulas esperadas: 15. Quantis de duração apenas das partidas vencedoras, em turnos; limite de 300 turnos. Não mede minutos humanos. Estratégia de referência e heurística estratégica não equivalem a jogadores humanos.\n';
await fs.writeFile('deck-sim-summary/relatorio.md',md);console.log(md);if(rows.length!==15)throw Error('Resultados incompletos: '+rows.length+'/15');
