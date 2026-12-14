import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadCatalog} from '../src/catalog-library.js';
import {normalizeCard} from '../src/domain/card-contract.js';
import {MODELS,solveModel} from '../src/domain/formation-matcher.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const active=await loadCatalog(async p=>({ok:true,json:async()=>read(p)}));
const variants=read('assets/cartas/variantes-aprovadas.json').map(c=>normalizeCard(c,c.familia));
const pool=[...active,...variants].map(c=>({...c,uid:c.id}));
test('novas variantes não alteram o estoque oficial da partida',()=>{
 assert.equal(active.length,98);assert.equal(variants.length,2);
 assert.ok(variants.every(c=>!active.some(x=>x.id===c.id)));
 assert.deepEqual(variants.find(c=>c.id==='013-04').posicoes_eletrons,['direita','direita','direita']);
 assert.deepEqual(variants.find(c=>c.id==='006-05').posicoes_eletrons,['direita','direita','esquerda','esquerda']);
});
for(const [id,ids] of [['C-CO2',['008-02','006-05','008-03']],['C-CS2',['016-02','006-05','016-03']],['I-AlN',['013-04','007-04']]]){
 test(id+' encaixa com a variante aprovada',()=>{
  const m=MODELS.find(m=>m.id===id),cards=ids.map(id=>pool.find(c=>c.id===id));
  assert.ok(cards.every(Boolean));const result=solveModel(m,cards);
  assert.ok(result,id);assert.equal(result.modelId,id);assert.deepEqual(result.edges,m.edges);
 });
}
