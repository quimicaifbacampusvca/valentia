import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {prepareExperimentalStock,orderedCompact} from './estoque-carbono-fluor.mjs';
import { loadCatalog } from '../../src/catalog-library.js';
import { expandedStock } from '../baralho-156.mjs';
import { MODELS, compatibleNode, solveModel, modelSlotOrders, matchPositionedModels } from '../../src/domain/formation-matcher.js';
const mode=process.argv[2], n=Number(process.argv[3]);
const integral=mode==='92-remodelado-integral', limit=integral?null:Number(mode.split('-').at(-1));
assert.ok(integral||[30,35,40,45].includes(limit));assert.ok([2,3,4,5,6].includes(n));
const control=JSON.parse(await fs.readFile('scripts/experimentos/baralho-92-remodelado.json','utf8'));
const manifest=JSON.parse(await fs.readFile('scripts/experimentos/baralho-92-carbono-fluor.json','utf8'));
const catalog=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(await fs.readFile(p,'utf8'))}));
const {stock}=expandedStock(catalog,JSON.parse(await fs.readFile('assets/cartas/variantes-aprovadas.json','utf8')));
prepareExperimentalStock(stock,manifest);
const compact=orderedCompact(stock,control,manifest);
assert.equal(compact.length,92);assert.equal(new Set(compact.map(c=>c.simbolo)).size,38);
const profile=c=>JSON.stringify([c.simbolo,...['direita','base','esquerda','topo'].map(p=>c.posicoes_eletrons.filter(x=>x===p).length),[...c.abordagens].sort()]);
assert.equal(new Set(compact.map(profile)).size,manifest.expected.profiles);assert.equal(new Set(stock.map(profile)).size,72);
for(const [k,v] of Object.entries(manifest.targets))assert.equal(compact.filter(c=>c.simbolo===k).length,v,k);
for(const [k,v] of Object.entries(manifest.expected.backs))assert.equal(compact.filter(c=>c.classe===k).length,v,k);
const metals=compact.filter(c=>c.abordagens.includes('metalica'));assert.equal(metals.length,36);
assert.equal(MODELS.length,136);assert.equal(MODELS.filter(m=>m.type==='ionica').length,83);
const extra=manifest.candidates.map(({id,label,center,ligand,count})=>{
 const node=symbol=>({symbol,ids:[...new Set(stock.filter(c=>c.simbolo===symbol&&c.abordagens.includes('covalente')).map(c=>c.id))]});
 return {id:'C-'+id,label,type:'covalente',nodes:[node(center),...Array.from({length:count},()=>node(ligand))],edges:Array.from({length:count},(_,i)=>[0,i+1,1])};
});
const all=[...MODELS,...extra];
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
   }return null;
  }
  for(const c of candidates[order[k]])if(!used.has(c.uid)){
   chosen.push(c);used.add(c.uid);const r=search(k+1);if(r)return r;chosen.pop();used.delete(c.uid);
  }return null;
 }
 return search(0);
}
const witnesses=Object.fromEntries(all.map(m=>[m.id,witness(m)]));
const feasible=all.filter(m=>witnesses[m.id]);
const missingPriority=[];
const active=integral?MODELS:['ionica','covalente'].flatMap(t=>{
 const list=manifest.priority[t].map(id=>all.find(m=>m.id===id));
 assert.ok(list.every(Boolean),'ID não encontrado: '+t);
 for(const m of list.slice(0,limit))if(!witnesses[m.id])missingPriority.push(m.id);
 // Os candidatos de cobertura são obrigatórios. Demais prioridades inviáveis podem ser substituídas por modelos montáveis.
 const chosen=list.filter(m=>witnesses[m.id]).slice(0,limit);
 for(const m of feasible.filter(m=>m.type===t).sort((a,b)=>a.nodes.length-b.nodes.length||a.id.localeCompare(b.id)))if(chosen.length<limit&&!chosen.includes(m))chosen.push(m);
 assert.equal(chosen.length,limit,t);
 if(t==='covalente')for(const m of extra)assert.ok(chosen.includes(m),'Candidato de cobertura ausente: '+m.id);
 return chosen;
});
const uniqueMetals=[...new Map(metals.map(c=>[c.simbolo,c])).values()];
const coverage=Object.fromEntries([...new Set(compact.map(c=>c.simbolo))].map(s=>{
 const models=active.filter(m=>witnesses[m.id]&&m.nodes.some(n=>n.symbol===s)).map(m=>m.id);
 const anchor=uniqueMetals.find(c=>c.simbolo===s),metallic=[];
 if(anchor){
  const others=uniqueMetals.filter(c=>c.simbolo!==s);assert.ok(others.length>=5);
  for(const set of [others.slice(0,4),others.slice(1,5)])metallic.push([anchor,...set].map(c=>c.uid));
 }
 return [s,{models,metallic,distinct:models.length+metallic.length}];
}));
const uncovered=Object.entries(coverage).filter(([,r])=>r.distinct<2).map(([s])=>s);
if(!integral)assert.deepEqual(uncovered,[],'Elementos sem duas montagens: '+uncovered.join(','));
assert.ok(witnesses['C-C2H2'],'Etino precisa ser realizável no estoque experimental');
const audit={version:manifest.version,replacements:manifest.replacements,backSwap:manifest.backSwap,mode,n,activeIds:active.map(m=>m.id),models:Object.fromEntries(['ionica','covalente'].map(t=>[t,active.filter(m=>m.type===t).length])),feasible:Object.fromEntries(['ionica','covalente'].map(t=>[t,active.filter(m=>m.type===t&&witnesses[m.id]).length])),witnesses,missingPriority,coverage,uncovered,deck:compact.map(c=>({uid:c.uid,id:c.id,symbol:c.simbolo,classe:c.classe,types:c.abordagens})),candidates:manifest.candidates};
await fs.mkdir('comparativo-92',{recursive:true});await fs.writeFile('comparativo-92/auditoria.json',JSON.stringify(audit,null,2));
console.log(JSON.stringify({mode,n,models:audit.models,feasible:audit.feasible,uncovered,missingPriority}));
function sub(s,a,b){assert.ok(s.includes(a),'Marcador ausente: '+a);return s.replace(a,b);}
if(!integral){
 // Alterações apenas no checkout temporário do workflow.
 await fs.writeFile('src/domain/formation-models.js','export const ALL_MODELS='+JSON.stringify(all)+';\nexport const MODELS=ALL_MODELS.filter(m=>'+JSON.stringify(active.map(m=>m.id))+'.includes(m.id));\n');
 let f=await fs.readFile('src/domain/formation-matcher.js','utf8');
 f=sub(f,"import {MODELS} from './formation-models.js';","import {MODELS,ALL_MODELS} from './formation-models.js';");
 f=sub(f,'const compositions=MODELS.map','const compositions=ALL_MODELS.map');
 f=sub(f,"for(const m of MODELS.filter(m=>m.type==='covalente'))","for(const m of ALL_MODELS.filter(m=>m.type==='covalente'))");
 await fs.writeFile('src/domain/formation-matcher.js',f);
 let r=await fs.readFile('src/domain/reciclagem-limite.js','utf8');
 r=sub(r,"import {MODELS} from './formation-models.js';","import {ALL_MODELS as MODELS} from './formation-models.js';");
 r=sub(r,"SiF4 SiH4'","SiF4 SiH4 GeF4'");
 r=sub(r,"AsH3 CH2O","AsH3 AsCl3 AsF3 SbCl3 SbH3 AtI AtBr CH2O");
 await fs.writeFile('src/domain/reciclagem-limite.js',r);
}
// Reutiliza exatamente o piloto balanceado do PR26, gerado no passo anterior.
const generated='scripts/comparativo-92-exec.mjs';
let a=await fs.readFile(generated,'utf8');
a=sub(a,'const composition="92-integral";','const composition='+JSON.stringify(mode)+';');
const old=JSON.parse(await fs.readFile('scripts/experimentos/baralho-92.json','utf8'));
a="import {prepareExperimentalStock,orderedCompact} from './experimentos/estoque-carbono-fluor.mjs';\n"+a;
a=sub(a,'const compactUids=new Set('+JSON.stringify(old.uids)+');\nconst compactDeck=stock.filter(c=>compactUids.has(c.uid));','const experiment='+JSON.stringify(manifest)+';\nprepareExperimentalStock(stock,experiment);\nconst compactDeck=orderedCompact(stock,'+JSON.stringify(control)+',experiment);');
a=sub(a,"assert.equal(MODELS.length,136);\nassert.equal(MODELS.filter(m=>m.type==='covalente').length,53);\nassert.equal(MODELS.filter(m=>m.type==='ionica').length,83);","assert.equal(MODELS.length,"+active.length+");");
a=sub(a,'models:{ionica:83,covalente:53}','models:'+JSON.stringify(audit.models));
await fs.writeFile(generated,a);
