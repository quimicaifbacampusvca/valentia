import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { officialStock } from '../../supabase/functions/valentia-room/stock-156.js';
import { selectOfficialDeck } from '../../src/domain/baralho-progressivo.js';
import { MODELS } from '../../src/domain/formation-models.js';
const stage=process.argv[2]??'oficial';
const fixture=JSON.parse(await fs.readFile('scripts/homologacao/candidatos-e-baralho92.json','utf8'));
const original=MODELS.filter(m=>!fixture.candidates.some(c=>'C-'+c.id===m.id));
assert.equal(original.length,136);assert.equal(original.filter(m=>m.type==='ionica').length,83);
assert.equal(original.filter(m=>m.type==='covalente').length,53);
assert.equal(officialStock.length,156);
const makeNode=symbol=>({symbol,ids:[...new Set(officialStock.filter(c=>c.simbolo===symbol&&c.abordagens.includes('covalente')).map(c=>c.id))]});
const candidates=fixture.candidates.map(c=>({id:'C-'+c.id,label:c.label,type:'covalente',nodes:[makeNode(c.center),...Array.from({length:c.count},()=>makeNode(c.ligand))],edges:Array.from({length:c.count},(_,i)=>[0,i+1,1])}));
if(stage==='preparar-candidatos'){
 assert.equal(MODELS.length,136);
 await fs.writeFile('src/domain/formation-models.js','export const MODELS='+JSON.stringify([...original,...candidates])+';\n');
 process.exit(0);
}
assert.ok(['oficial','candidatos'].includes(stage));assert.equal(MODELS.length,stage==='oficial'?136:143);
const {compatibleNode,modelSlotOrders,matchPositionedModels}=await import('../../src/domain/formation-matcher.js');
const symbols=[...new Set(officialStock.map(c=>c.simbolo))];assert.equal(symbols.length,38);
const compact=officialStock.filter(c=>fixture.uids.includes(c.uid));assert.equal(compact.length,92);
const decks=Object.fromEntries([...Array.from({length:5},(_,i)=>['oficial-'+(i+2),selectOfficialDeck(officialStock,i+2)]),['compacto-92',compact]]);
const variantIds=[...new Set(officialStock.map(c=>c.id))];assert.equal(variantIds.length,100);
const recipeSignature=m=>m.type+':'+m.nodes.map(n=>n.symbol).sort().join(',');
assert.equal(new Set(MODELS.map(recipeSignature)).size,MODELS.length,'Composição duplicada');
for(const m of MODELS){
 assert.ok(m.nodes.length>=2&&m.nodes.length<=5,m.id);
 assert.ok(m.nodes.every(n=>symbols.includes(n.symbol)&&n.ids.length&&n.ids.every(id=>officialStock.some(c=>c.id===id&&c.simbolo===n.symbol&&c.abordagens.includes(m.type)))),m.id+' variantes');
 assert.ok(m.edges.every(([a,b,o])=>Number.isInteger(a)&&Number.isInteger(b)&&a!==b&&a>=0&&b>=0&&a<m.nodes.length&&b<m.nodes.length&&[1,2,3].includes(o)),m.id+' arestas');
 const seen=new Set([0]);let changed=true;
 while(changed){const size=seen.size;for(const [a,b] of m.edges){if(seen.has(a))seen.add(b);if(seen.has(b))seen.add(a);}changed=seen.size!==size;}
 assert.equal(seen.size,m.nodes.length,m.id+' grafo desconectado');
 if(m.type==='ionica'){
  assert.ok(m.nodes.every(n=>Number.isInteger(n.charge)&&n.charge!==0),m.id+' cargas');
  assert.equal(m.nodes.reduce((a,n)=>a+n.charge,0),0,m.id+' neutralidade');
  assert.ok(m.edges.every(([a,b])=>m.nodes[a].charge*m.nodes[b].charge<0),m.id+' transferência');
 }
}
function witness(m,deck,requiredId=null){
 const options=m.nodes.map((_,i)=>deck.filter(c=>compatibleNode(m,i,c)));
 if(options.some(o=>!o.length)||requiredId&&!options.some(o=>o.some(c=>c.id===requiredId)))return null;
 for(const order of modelSlotOrders(m)){
  const chosen=[],used=new Set();
  function search(k,requiredMet){
   if(k===order.length)return (!requiredId||requiredMet)&&matchPositionedModels(m.type,chosen)?.modelId===m.id?chosen.map(c=>c.uid):null;
   if(requiredId&&!requiredMet&&!order.slice(k).some(i=>options[i].some(c=>c.id===requiredId&&!used.has(c.uid))))return null;
   const tried=new Set();
   for(const c of options[order[k]]){
    if(used.has(c.uid)||tried.has(c.id))continue;
    tried.add(c.id);chosen.push(c);used.add(c.uid);
    const result=search(k+1,requiredMet||c.id===requiredId);if(result)return result;
    chosen.pop();used.delete(c.uid);
   }
   return null;
  }
  const found=search(0,false);if(found)return found;
 }
 return null;
}
const byDeck={};
for(const [name,deck] of Object.entries(decks)){
 const tests=MODELS.map(m=>({id:m.id,label:m.label,type:m.type,symbols:m.nodes.map(n=>n.symbol),cards:m.nodes.length,status:original.includes(m)?'oficial':'candidato',witness:witness(m,deck)}));
 const metals=deck.filter(c=>c.abordagens.includes('metalica'));
 const uniqueMetals=[...new Map(metals.map(c=>[c.simbolo,c])).values()];
 const coverage=symbols.map(symbol=>{
  const found=tests.filter(t=>t.witness&&t.symbols.includes(symbol)),anchor=uniqueMetals.find(c=>c.simbolo===symbol);
  const other=uniqueMetals.filter(c=>c.simbolo!==symbol);
  const networks=anchor&&other.length>=5?[other.slice(0,4),other.slice(1,5)].map(cs=>[anchor,...cs].map(c=>c.uid)):[];
  return {symbol,copies:deck.filter(c=>c.simbolo===symbol).length,ionic:found.filter(t=>t.type==='ionica').map(t=>t.id),covalent:found.filter(t=>t.type==='covalente').map(t=>t.id),metallicWitnesses:networks,atLeastTwo:found.length+networks.length>=2};
 });
 const variants=[...new Set(deck.map(c=>c.id))].map(id=>{
  const card=deck.find(c=>c.id===id);
  const possible=MODELS.filter(m=>m.nodes.some((_,i)=>compatibleNode(m,i,card)));
  const feasible=possible.flatMap(m=>{const w=witness(m,deck,id);return w?[{id:m.id,type:m.type,witness:w}]:[];});
  const categories=card.abordagens.map(type=>({type,usable:type==='metalica'?metals.length>=5:feasible.some(m=>m.type===type)}));
  return {id,symbol:card.simbolo,copies:deck.filter(c=>c.id===id).length,types:categories,models:feasible};
 });
 const selections={};
 if(stage==='candidatos'&&name==='compacto-92'){
  for(const limit of [30,35,40,45]){
   const active=['ionica','covalente'].flatMap(type=>{
    const list=fixture.priority[type].map(id=>tests.find(t=>t.id===id)).filter(t=>t?.witness).slice(0,limit);
    for(const t of tests.filter(t=>t.type===type&&t.witness).sort((a,b)=>a.cards-b.cards||a.id.localeCompare(b.id)))if(list.length<limit&&!list.includes(t))list.push(t);
    assert.equal(list.length,limit);return list;
   });
   selections[limit]={models:active.map(t=>t.id),coverage:coverage.map(c=>({symbol:c.symbol,models:active.filter(t=>t.symbols.includes(c.symbol)).map(t=>t.id),metallicWitnesses:c.metallicWitnesses,atLeastTwo:active.filter(t=>t.symbols.includes(c.symbol)).length+c.metallicWitnesses.length>=2}))};
  }
 }
 byDeck[name]={cards:deck.length,tests,coverage,variants,selections,summary:{feasible:tests.filter(t=>t.witness).length,missing:tests.filter(t=>!t.witness).map(t=>t.id),elementsWithoutTwo:coverage.filter(c=>!c.atLeastTwo).map(c=>c.symbol),unusedVariants:variants.filter(v=>!v.types.some(t=>t.usable)).map(v=>v.id),unsupportedCategories:variants.flatMap(v=>v.types.filter(t=>!t.usable).map(t=>({id:v.id,symbol:v.symbol,type:t.type})))}};
 console.log(JSON.stringify({stage,deck:name,...byDeck[name].summary}));
}
const out='auditoria-homologacao';await fs.mkdir(out,{recursive:true});
await fs.writeFile(out+'/'+stage+'.json',JSON.stringify({stage,officialCount:original.length,models:MODELS.length,candidates:fixture.candidates,byDeck},null,2));
const quote=v=>'"'+String(v??'').replaceAll('"','""')+'"';
const csv=(rows)=>{const cols=Object.keys(rows[0]??{});return [cols.join(','),...rows.map(r=>cols.map(k=>quote(r[k])).join(','))].join('\n');};
await fs.writeFile(out+'/'+stage+'-montagens.csv',csv(Object.entries(byDeck).flatMap(([deck,v])=>v.tests.map(t=>({deck,id:t.id,label:t.label,type:t.type,status:t.status,cards:t.cards,feasible:!!t.witness,witness:t.witness?.join('|')??''})))));
await fs.writeFile(out+'/'+stage+'-elementos.csv',csv(Object.entries(byDeck).flatMap(([deck,v])=>v.coverage.map(c=>({deck,symbol:c.symbol,copies:c.copies,ionic:c.ionic.length,covalent:c.covalent.length,metallicWitnesses:c.metallicWitnesses.length,atLeastTwo:c.atLeastTwo,ionicIds:c.ionic.join('|'),covalentIds:c.covalent.join('|')})))));
await fs.writeFile(out+'/'+stage+'-variantes.csv',csv(Object.entries(byDeck).flatMap(([deck,v])=>v.variants.map(c=>({deck,id:c.id,symbol:c.symbol,copies:c.copies,usableTypes:c.types.filter(t=>t.usable).map(t=>t.type).join('|'),unsupportedTypes:c.types.filter(t=>!t.usable).map(t=>t.type).join('|'),feasibleModels:c.models.map(m=>m.id).join('|')})))));
