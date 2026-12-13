// Diagnóstico reproduzível, sem arranjar cartas nem alterar o motor.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {loadCatalog} from '../src/catalog-library.js';
import {start,begin,give,place,reveal,returnPending,destinations,match,TYPES,availableClaims,confirmClaim,deferClaim} from '../src/domain/mesa-teste.js';
const catalog=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(await fs.readFile(p,'utf8'))}));
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}}
const result=[];
for(let n=2;n<=6;n++)for(let seed=1;seed<=30;seed++){
 const random=rng(seed*1009+n),s=start(catalog,n,random,{manualClaims:true}),initial=s.deck.length+1;
 let returns=0,bursts=0,allocations=0,turns=0;
 const check=()=>{const cards=[...s.deck,...s.discard,...(s.open?[s.open]:[]),...(s.pending?[s.pending.card]:[]),...s.players.flatMap(p=>TYPES.flatMap(t=>[...p.zones[t],...(p.wins[t]?.cards??[])]))];assert.equal(cards.length,initial);assert.equal(new Set(cards.map(c=>c.uid)).size,initial);};
 const score=(p,c,t)=>{const z=p.zones[t];return (match(t,[...z,c])?(p.wins[t]?-100:100):0)+(p.wins[t]?-15:0)+(t==='metalica'?6:0)-z.length;};
 while(s.phase!=='finished'&&turns<300){
  begin(s,random);turns++;if(s.phase==='finished')break;
  for(const kind of ['hidden','open']){
   if(s.phase==='finished')break;
   if(s.phase!==kind)continue;
   const actor=s.active;
   // Fechada: estratégia não lê o topo privado do motor antes de distribuir.
   let target=actor;
   if(kind==='open'&&s.open){const c=s.open;let best=-Infinity;for(let i=0;i<n;i++){const p=s.players[i],opts=c.abordagens.filter(t=>p.zones[t].length<5);if(!opts.length)continue;const value=Math.max(...opts.map(t=>score(p,c,t)))*(i===actor?1:-1)+(i===actor?5:0);if(value>best){best=value;target=i;}}}
   const resolve=()=>{while(s.phase==='claim'){const owner=s.claimReview.owner,c=availableClaims(s,owner)[0];if(c)confirmClaim(s,owner,c.type,c.uids);else deferClaim(s,owner);}};
   const before=s.discard.length;give(s,target,random);resolve();
   if(s.phase==='recipient'){const opts=destinations(s);if(!opts.length){returnPending(s);returns++;}else{const p=s.players[target],c=s.pending.card;opts.sort((a,b)=>score(p,c,b)-score(p,c,a));place(s,opts[0]);resolve();allocations++;}}
   if(s.discard.length>before)bursts++;
   check();
  }
  if(s.phase==='reveal'){const prev=s.active;reveal(s,random);assert.equal(s.active,(prev+1)%n);check();}
 }
 result.push({players:n,seed,turns,winner:s.winner,finished:s.phase==='finished'&&Number.isInteger(s.winner),returns,bursts,allocations});
}
await fs.mkdir('random-match-results',{recursive:true});
await fs.writeFile('random-match-results/report.json',JSON.stringify({policy:'Heurística simples; sem realocação; sorteio independente; limite 300 jogadas; não mede minutos humanos',cases:result},null,2));
console.log(result.reduce((a,r)=>(a[r.players]??={total:0,finished:0,returns:0,bursts:0},a[r.players].total++,a[r.players].finished+=Number(r.finished),a[r.players].returns+=r.returns,a[r.players].bursts+=r.bursts,a),{}));
