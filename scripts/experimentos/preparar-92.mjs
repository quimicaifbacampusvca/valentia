import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { loadCatalog } from '../../src/catalog-library.js';
import { expandedStock } from '../baralho-156.mjs';
import { MODELS, compatibleNode, solveModel, modelSlotOrders, matchPositionedModels } from '../../src/domain/formation-matcher.js';
const mode=process.argv[2];
assert.ok(['controle','92-amplo','92-reduzido','92-As-Sb'].includes(mode));
const manifest=JSON.parse(await fs.readFile('scripts/experimentos/baralho-92.json','utf8'));
const catalog=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(await fs.readFile(p,'utf8'))}));
const {stock}=expandedStock(catalog,JSON.parse(await fs.readFile('assets/cartas/variantes-aprovadas.json','utf8')));
const wanted=new Set(manifest.uids);
const compact=stock.filter(c=>wanted.has(c.uid));
assert.equal(compact.length,92);
assert.equal(new Set(compact.map(c=>c.simbolo)).size,38);
assert.equal(new Set(compact.map(c=>c.id)).size,82);
const profile=c=>JSON.stringify([c.simbolo,...['direita','base','esquerda','topo'].map(p=>c.posicoes_eletrons.filter(x=>x===p).length),[...c.abordagens].sort()]);
assert.equal(new Set(compact.map(profile)).size,72);
assert.equal(new Set(stock.map(profile)).size,72);
for(const [k,n] of Object.entries(manifest.expected.backs))assert.equal(compact.filter(c=>c.classe===k).length,n);
assert.equal(compact.filter(c=>c.abordagens.includes('metalica')).length,41);
const extra=manifest.experimental.add.map(([id,label,center,ligand])=>{
 const node=symbol=>({symbol,ids:[...new Set(stock.filter(c=>c.simbolo===symbol&&c.abordagens.includes('covalente')).map(c=>c.id))]});
 return {id:'C-'+id,label,type:'covalente',nodes:[node(center),node(ligand),node(ligand),node(ligand)],edges:[[0,1,1],[0,2,1],[0,3,1]]};
});
function witness(m){
 const candidates=m.nodes.map((_,i)=>compact.filter(c=>compatibleNode(m,i,c)));
 const order=m.nodes.map((_,i)=>i).sort((a,b)=>candidates[a].length-candidates[b].length);
 const chosen=[],used=new Set();
 function search(k){
  if(k===order.length){
   const found=solveModel(m,chosen);
   if(!found)return null;
   for(const o of modelSlotOrders(m)){
    const cards=o.map(i=>found.cards[i]);
    if(extra.some(x=>x.id===m.id)||matchPositionedModels(m.type,cards)?.modelId===m.id)return cards.map(c=>c.uid);
   }
   return null;
  }
  for(const c of candidates[order[k]])if(!used.has(c.uid)){
   chosen.push(c);used.add(c.uid);
   const r=search(k+1);if(r)return r;
   chosen.pop();used.delete(c.uid);
  }
  return null;
 }
 return search(0);
}
const all=mode==='92-As-Sb'?[...MODELS,...extra]:MODELS;
const witnesses=Object.fromEntries(all.map(m=>[m.id,witness(m)]));
const feasible=MODELS.filter(m=>witnesses[m.id]);
for(const id of manifest.models)assert.ok(witnesses[id],'Sem encaixe: '+id);
const active=mode==='controle'?MODELS:mode==='92-amplo'?feasible:mode==='92-reduzido'?MODELS.filter(m=>manifest.models.includes(m.id)):[...MODELS.filter(m=>manifest.models.includes(m.id)&&!manifest.experimental.remove.includes(m.id)),...extra];
if(mode==='92-As-Sb'||mode==='92-reduzido')for(const t of ['ionica','covalente'])assert.equal(active.filter(m=>m.type===t).length,30);
if(mode!=='controle')for(const m of active)assert.ok(witnesses[m.id],m.id);
const audit={mode,feasible:Object.fromEntries(['ionica','covalente'].map(t=>[t,feasible.filter(m=>m.type===t).length])),active:Object.fromEntries(['ionica','covalente'].map(t=>[t,active.filter(m=>m.type===t).length])),activeIds:active.map(m=>m.id),witnesses,deck:compact.map(c=>({uid:c.uid,id:c.id,simbolo:c.simbolo,classe:c.classe,abordagens:c.abordagens}))};
await fs.mkdir('compact-study',{recursive:true});await fs.writeFile('compact-study/auditoria.json',JSON.stringify(audit,null,2));console.log(JSON.stringify({mode,feasible:audit.feasible,active:audit.active}));
if(mode!=='controle'){
 // Mudanças exclusivamente na cópia descartável do runner de testes.
 const file='src/domain/formation-models.js';
 await fs.writeFile(file,'export const ALL_MODELS='+JSON.stringify(all)+';\nexport const MODELS=ALL_MODELS.filter(m=>'+JSON.stringify(active.map(m=>m.id))+'.includes(m.id));\n');
 const matcher='src/domain/formation-matcher.js';
 let f=await fs.readFile(matcher,'utf8');
 function sub(s,a,b){assert.ok(s.includes(a),'Marcador ausente: '+a);return s.replace(a,b);}
 f=sub(f,"import {MODELS} from './formation-models.js';","import {MODELS,ALL_MODELS} from './formation-models.js';");
 f=sub(f,'const compositions=MODELS.map','const compositions=ALL_MODELS.map');
 f=sub(f,"for(const m of MODELS.filter(m=>m.type==='covalente'))","for(const m of ALL_MODELS.filter(m=>m.type==='covalente'))");
 await fs.writeFile(matcher,f);
 const recycle='src/domain/reciclagem-limite.js';
 let r=await fs.readFile(recycle,'utf8');
 r=sub(r,"import {MODELS} from './formation-models.js';","import {ALL_MODELS as MODELS} from './formation-models.js';");
 if(mode==='92-As-Sb')r=sub(r,"AsH3 CH2O","AsH3 AsCl3 AsF3 SbCl3 SbH3 CH2O");
 await fs.writeFile(recycle,r);
 const pilot='scripts/piloto-14-perfis.mjs';
 let a=await fs.readFile(pilot,'utf8');
 a=sub(a,"const composition=v2?'progressive-v2':progressive?'progressive':'expanded';","const composition="+JSON.stringify(mode)+";");
 a=sub(a,"const decksBySize=new Map([2,3,4,5,6].map(n=>[n,progressive?sizedStock(stock,n,v2?'v2':'v1'):stock]));","const compactUids=new Set("+JSON.stringify(manifest.uids)+");\nconst compactDeck=stock.filter(c=>compactUids.has(c.uid));\nassert.equal(compactDeck.length,92);\nconst decksBySize=new Map([2,3,4,5,6].map(n=>[n,compactDeck]));");
 a=sub(a,'catalog.filter(c=>compatibleNode(m,i,c))','compactDeck.filter(c=>compatibleNode(m,i,c))');
 await fs.writeFile(pilot,a);
}
