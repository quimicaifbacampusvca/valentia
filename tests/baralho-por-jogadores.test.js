import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {loadCatalog} from '../src/catalog-library.js';
import {MODELS,compatibleNode,modelSlotOrders,matchPositionedModels} from '../src/domain/formation-matcher.js';
import {match} from '../src/domain/mesa-teste.js';
import {expandedStock} from '../scripts/baralho-156.mjs';
import {sizedStock,excludedUids,DECK_SIZE_BY_PLAYERS} from '../scripts/baralho-por-jogadores.mjs';
const original=await loadCatalog(async path=>({ok:true,json:async()=>JSON.parse(await fs.readFile(path,'utf8'))}));
const {stock}=expandedStock(original,JSON.parse(await fs.readFile('assets/cartas/variantes-aprovadas.json','utf8')));
function witness(m,deck){
 for(const order of modelSlotOrders(m)){
  const options=order.map(i=>deck.filter(c=>compatibleNode(m,i,c)));
  const used=new Set(),chosen=[];
  function visit(i){
   if(i===options.length)return matchPositionedModels(m.type,chosen)?.modelId===m.id?[...chosen]:null;
   // Copies of the same variant have identical chemical ports.
   const seen=new Set();
   for(const c of options[i]){
    if(used.has(c.uid)||seen.has(c.id))continue;
    seen.add(c.id);used.add(c.uid);chosen.push(c);
    const found=visit(i+1);if(found)return found;
    chosen.pop();used.delete(c.uid);
   }
   return null;
  }
  const found=visit(0);if(found)return found;
 }
 return null;
}
for(const version of ['v1','v2'])for(const n of [2,3,4,5,6])test('baralho progressivo '+version+' '+n+' jogadores: versos iguais, 38 elementos, 143 modelos e rede metálica',()=>{
 const deck=sizedStock(stock,n,version),target=DECK_SIZE_BY_PLAYERS[n];
 assert.equal(deck.length,target);assert.equal(excludedUids(n,version).length,156-target);
 assert.equal(new Set(deck.map(c=>c.uid)).size,target);
 assert.equal(new Set(deck.map(c=>c.simbolo)).size,38);
 for(const k of ['simples','duplo','enigmatico'])assert.equal(deck.filter(c=>c.classe===k).length,target/3);
 if(n<6){const larger=new Set(sizedStock(stock,n+1,version).map(c=>c.uid));assert.ok(deck.every(c=>larger.has(c.uid)));}
 for(const m of MODELS)assert.ok(witness(m,deck),'Modelo sem encaixe válido: '+m.id+' em '+target+' cartas');
 assert.equal(MODELS.length,143);assert.ok(match('metalica',deck.filter(c=>c.abordagens.includes('metalica')).slice(0,5)));
 if(version==='v2'){
  assert.equal(deck.filter(c=>c.simbolo==='H').length,({2:8,3:9,4:9,5:9,6:10})[n]);
  assert.equal(deck.filter(c=>c.simbolo==='O').length,({2:5,3:7,4:7,5:7,6:11})[n]);
 }
 const summary={version,n,total:deck.length,versos:Object.fromEntries(['simples','duplo','enigmatico'].map(k=>[k,deck.filter(c=>c.classe===k).length])),familias:Object.fromEntries(['1A','2A','3A','4A','5A','6A','7A'].map(k=>[k,deck.filter(c=>c.familia===k).length])),variantes:new Set(deck.map(c=>c.id)).size,modelos:MODELS.length,elementos:38};
 console.log('BARALHO_PROGRESSIVO '+JSON.stringify(summary));
});
