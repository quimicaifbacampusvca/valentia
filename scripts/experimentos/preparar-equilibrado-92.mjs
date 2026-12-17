import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {loadCatalog} from '../../src/catalog-library.js';
import {expandedStock} from '../baralho-156.mjs';
import {MODELS,compatibleNode,modelSlotOrders,matchPositionedModels} from '../../src/domain/formation-matcher.js';
import {prepareBalancedStock} from './estoque-equilibrado-92.mjs';
const n=Number(process.argv[2]);assert.ok([2,3,4,5,6].includes(n));
const read=async path=>JSON.parse(await fs.readFile(path,'utf8'));
const manifest=await read('scripts/experimentos/baralho-92-equilibrado.json');
const control=await read('scripts/experimentos/baralho-92-remodelado.json');
const scenario=process.argv[3];assert.ok(['baralho','carta-revelada'].includes(scenario));
const catalog=await loadCatalog(async p=>({ok:true,json:()=>read(p)}));
const {stock}=expandedStock(catalog,await read('assets/cartas/variantes-aprovadas.json'));
const compact=prepareBalancedStock(stock,control,manifest);
const profile=c=>JSON.stringify([c.simbolo,...['direita','base','esquerda','topo'].map(p=>c.posicoes_eletrons.filter(x=>x===p).length),[...c.abordagens].sort()]);
const profiles=new Set(compact.map(profile)).size;
assert.equal(MODELS.length,143);assert.equal(MODELS.filter(m=>m.type==='ionica').length,83);assert.equal(MODELS.filter(m=>m.type==='covalente').length,60);
const oldDeck=stock.filter(c=>manifest.baseline.uids.includes(c.uid));
function combinations(m,deck){
 const slots=m.nodes.map((_,i)=>deck.filter(c=>compatibleNode(m,i,c)));
 if(slots.some(s=>!s.length))return {count:0,witness:null};
 const valid=new Set(),chosen=[],used=new Set();let witness=null;
 for(const order of modelSlotOrders(m)){
  function search(i){
   if(i===order.length){
    const key=chosen.map(c=>c.uid).sort().join('|');
    if(!valid.has(key)&&matchPositionedModels(m.type,chosen)?.modelId===m.id){valid.add(key);witness??=chosen.map(c=>c.uid);}
    return;
   }
   for(const c of slots[order[i]])if(!used.has(c.uid)){used.add(c.uid);chosen.push(c);search(i+1);chosen.pop();used.delete(c.uid);}
  }search(0);
 }
 return {count:valid.size,witness};
}
const rows=MODELS.map(m=>{const before=combinations(m,oldDeck),after=combinations(m,compact);return {id:m.id,label:m.label,type:m.type,symbols:m.nodes.map(n=>n.symbol),cards:m.nodes.length,before:before.count,after:after.count,witness:after.witness};});
assert.ok(rows.every(r=>r.after>=r.before),'Perda de disponibilidade química: '+rows.filter(r=>r.after<r.before).map(r=>r.id));
assert.equal(rows.filter(r=>r.before>0).length,138);
assert.equal(rows.reduce((a,r)=>a+r.before,0),1821);
assert.equal(rows.filter(r=>r.after>0).length,143);
assert.equal(rows.reduce((a,r)=>a+r.after,0),1956);
const metals=compact.filter(c=>c.abordagens.includes('metalica')),uniqueMetals=[...new Map(metals.map(c=>[c.simbolo,c])).values()];
const coverage=Object.fromEntries([...new Set(compact.map(c=>c.simbolo))].map(symbol=>{
 const models=rows.filter(r=>r.after&&r.symbols.includes(symbol)).map(r=>r.id),anchor=uniqueMetals.find(c=>c.simbolo===symbol),others=uniqueMetals.filter(c=>c.simbolo!==symbol),metallic=anchor?[others.slice(0,4),others.slice(1,5)].map(cs=>[anchor,...cs].map(c=>c.uid)):[];
 return [symbol,{models,metallic,distinct:models.length+metallic.length}];
}));
const uncovered=Object.keys(coverage).filter(s=>coverage[s].distinct<2);assert.deepEqual(uncovered,[]);
const mode='92-integral-143-entrega',audit={mode,n,scenario,profiles,version:manifest.version,models:{ionica:83,covalente:60},feasible:Object.fromEntries(['ionica','covalente'].map(t=>[t,rows.filter(r=>r.type===t&&r.after).length])),activeIds:MODELS.map(m=>m.id),witnesses:Object.fromEntries(rows.map(r=>[r.id,r.witness])),coverage,uncovered,deck:compact.map(c=>({uid:c.uid,id:c.id,symbol:c.simbolo,classe:c.classe,types:c.abordagens}))};
await fs.mkdir('comparativo-92',{recursive:true});await fs.writeFile('comparativo-92/auditoria.json',JSON.stringify(audit,null,2));
const totals={availableBefore:rows.filter(r=>r.before>0).length,availableAfter:rows.filter(r=>r.after>0).length,combinationsBefore:rows.reduce((a,r)=>a+r.before,0),combinationsAfter:rows.reduce((a,r)=>a+r.after,0),improved:rows.filter(r=>r.after>r.before).length,unavailable:rows.filter(r=>!r.after).map(r=>r.id)};
await fs.writeFile('comparativo-92/disponibilidade-quimica.json',JSON.stringify({mode,n,rows,totals},null,2));console.log(JSON.stringify(totals));
const file='scripts/comparativo-92-exec.mjs';let a=await fs.readFile(file,'utf8');const old=await read('scripts/experimentos/baralho-92.json');
function sub(s,x,y){assert.ok(s.includes(x),'Marcador ausente: '+x);return s.replace(x,y);}
a="import {prepareBalancedStock} from './experimentos/estoque-equilibrado-92.mjs';\n"+a;
a=sub(a,'const composition="92-integral";','const composition='+JSON.stringify(mode)+';');
a=sub(a,'const compactUids=new Set('+JSON.stringify(old.uids)+');\nconst compactDeck=stock.filter(c=>compactUids.has(c.uid));','const compactDeck=prepareBalancedStock(stock,'+JSON.stringify(control)+','+JSON.stringify(manifest)+');');
a=sub(a,'assert.equal(MODELS.length,136);','assert.equal(MODELS.length,143);');a=sub(a,"assert.equal(MODELS.filter(m=>m.type==='covalente').length,53);","assert.equal(MODELS.filter(m=>m.type==='covalente').length,60);");a=sub(a,'models:{ionica:83,covalente:53}','models:{ionica:83,covalente:60}');
await fs.writeFile(file,a);
