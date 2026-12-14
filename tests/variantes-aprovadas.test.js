import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {loadCatalog} from '../src/catalog-library.js';
import {normalizeCard} from '../src/domain/card-contract.js';
import {MODELS,solveModel,matchPositionedModels} from '../src/domain/formation-matcher.js';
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

const approvedAssets={
 'assets/cartas/4A/camadas/006-C-2-direita-2-esquerda.webp':'be644a6a08fa9a2d8996031167629d56844a42a45cb71096a93c35bd1cfc5649',
 'assets/cartas/3A/camadas/013-Al-3-direita.webp':'724f24d05165280d5983a341f0c0c162f6c3fa35e39826d00c82d711126839f9',
 'assets/cartas/4A/frentes/006-C-2-direita-2-esquerda.webp':'fe9b5588718eaa64f00621e82728c0ba11607af7615f6c647e81f7e82b95b877',
 'assets/cartas/3A/frentes/013-Al-3-direita.webp':'cae28db435b7d3a3f1180bbb480cf901603c228ca650e078500ac64c6645e9cc'
};
test('WebP homologados permanecem byte a byte idênticos',()=>{
 for(const [path,expected] of Object.entries(approvedAssets)){
  const b=fs.readFileSync(new URL('../'+path,import.meta.url));
  assert.equal(createHash('sha256').update(b).digest('hex'),expected,path);
  assert.equal(b.toString('ascii',0,4),'RIFF');
  assert.equal(b.toString('ascii',8,12),'WEBP');
 }
});
for(const [id,ids] of [['C-CO2',['008-01','006-05','008-01']],['C-CS2',['016-01','006-05','016-01']],['I-AlN',['013-04','007-04']]]){
 test(id+' valida sequência física com UIDs distintos e paridade',()=>{
  const model=MODELS.find(m=>m.id===id);
  const cards=ids.map((id,i)=>({...pool.find(c=>c.id===id),uid:id+'@'+(i+1)}));
  assert.ok(cards.every(c=>c.id));
  const result=matchPositionedModels(model.type,cards);
  assert.equal(result?.modelId,id);
  assert.deepEqual(result.cards.map(c=>c.uid),cards.map(c=>c.uid));
 });
}
