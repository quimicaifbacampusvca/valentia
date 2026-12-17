import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
function sub(s,a,b){assert.ok(s.includes(a),'Marcador ausente: '+a);return s.replace(a,b);}
const engine='src/domain/mesa-teste.js';
let e=await fs.readFile(engine,'utf8');
e=sub(e,'if(!s.deck.length&&s.discard.length){s.deck=shuffle(s.discard,random);s.discard=[];s.recycles=(s.recycles??0)+1;}','if(!s.deck.length&&s.discard.length){s.__audit?.("before-refill",s);s.deck=shuffle(s.discard,random);s.discard=[];s.recycles=(s.recycles??0)+1;s.__audit?.("after-refill",s);}');
e=sub(e,'}].slice(-64);','}].slice(-64);\n  s.__audit?.("motion",s,s.motions.at(-1));');
e=sub(e,"p.wins[t]=null;s.message='Estouro por duplicidade: '+LABELS[t]+'.';","p.wins[t]=null;s.__audit?.('loss',s,{owner,type:t,label:formed.label,previousUids:previous.map(c=>c.uid),duplicateUids:formed.cards.map(c=>c.uid)});s.message='Estouro por duplicidade: '+LABELS[t]+'.';");
e=sub(e,"p.wins[t]=formed;s.message='Conquista: '+formed.label+'.';","p.wins[t]=formed;s.__audit?.('gain',s,{owner,type:t,label:formed.label,modelId:formed.modelId??null,uids:formed.cards.map(c=>c.uid)});s.message='Conquista: '+formed.label+'.';");
await fs.writeFile(engine,e);
const generated='scripts/comparativo-92-exec.mjs';let a=await fs.readFile(generated,'utf8');
a="import {createCirculationAudit} from './experimentos/auditoria-circulacao.mjs';\n"+a;
a=sub(a,'assert.equal(initial.size,cardCount);','assert.equal(initial.size,cardCount);\n const circulation=createCirculationAudit(s,roles,cardCount,seed);s.__audit=circulation.observer;');
a=sub(a,'assert.equal(s.active,(prev+1)%n);check();}','assert.equal(s.active,(prev+1)%n);check();circulation.onTurnComplete(s);}');
a=sub(a,'return {seed,block,lineup,rotation,roles,cardCount,','return {circulation:circulation.finish(s,turns),seed,block,lineup,rotation,roles,cardCount,');
a=sub(a,"await fs.writeFile('comparativo-92/relatorio.json',JSON.stringify({...stats,schedule,perSeat,pairCounts:pairKeys.map(k=>({profiles:k.split(',').map(i=>order[Number(i)]),groups:pairCount[k],matches:pairCount[k]*n})),results}));","await fs.writeFile('comparativo-92/circulacao.json',JSON.stringify({mode:composition,n,matches:results.map((r,i)=>({index:i+1,block:r.block,rotation:r.rotation,reason:r.reason,winner:r.winner,stats:r.stats,...r.circulation}))}));\nawait fs.writeFile('comparativo-92/relatorio.json',JSON.stringify({...stats,schedule,perSeat,pairCounts:pairKeys.map(k=>({profiles:k.split(',').map(i=>order[Number(i)]),groups:pairCount[k],matches:pairCount[k]*n})),results:results.map(({circulation,...r})=>r)}));");
await fs.writeFile(generated,a);
