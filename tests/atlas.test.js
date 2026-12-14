import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {loadCatalog} from '../src/catalog-library.js';import {buildAtlas,formationName,electronicKey,cardAvailability} from '../src/domain/atlas.js';import {match} from '../src/domain/mesa-teste.js';
const catalog=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'))}));
const rows=buildAtlas(catalog);
test('Atlas: apenas variantes montáveis, sem repetição de IDs e com orientação válida',()=>{
 assert.ok(rows.length>0);for(const row of rows){assert.ok(row.count>0);assert.ok(row.name);for(const i of row.model.type==='metalica'?[0,row.count-1]:Array.from({length:row.count},(_,i)=>i)){const r=row.at(i);assert.ok(r,row.model.id);assert.equal(new Set(r.cards.map(c=>c.id)).size,r.cards.length);if(row.conceptual){assert.equal(row.model.type,'metalica');assert.equal(match('metalica',r.cards),null);assert.ok(r.cards.length<5);assert.equal(new Set(r.cards.map(c=>c.simbolo)).size,1);}else assert.ok(match(row.model.type,r.cards));if(row.model.type!=='metalica'){assert.equal(r.modelId,row.model.id);assert.equal(r.layout.length,r.cards.length);assert.ok(r.layout.every(p=>[0,90,180,270].includes(p.angle)));}}}
});
test('Água: nome e variantes reais com duas conexões simples',()=>{
 const water=rows.find(r=>r.model.id==='C-H2O');assert.ok(water);assert.equal(water.name,'Água');assert.ok(water.count>=1);
 for(let i=0;i<water.count;i++){const r=water.at(i);assert.equal(r.edges.length,2);assert.ok(r.edges.every(e=>e[2]===1));assert.equal(r.cards.filter(c=>c.simbolo==='H').length,2);}
});

test('Atlas metálico: 30 modelos, 10 ligas montáveis e 20 redes conceituais sem duplicação',()=>{
 const metals=rows.filter(r=>r.model.type==='metalica');assert.equal(metals.length,30);assert.equal(metals.filter(r=>r.conceptual).length,20);assert.equal(metals.filter(r=>!r.conceptual).length,10);
 const allowed=new Set(catalog.filter(c=>c.abordagens.includes('metalica')||c.id==='087-01').map(c=>c.id));
 for(const r of metals){const cards=r.at(0).cards;assert.equal(r.count,1);assert.ok(cards.every(c=>allowed.has(c.id)));assert.equal(new Set(cards.map(c=>c.id)).size,cards.length);for(const [s,n] of Object.entries(r.composition))assert.equal(cards.filter(c=>c.simbolo===s).length,n);if(!r.conceptual){assert.equal(cards.length,5);assert.ok(match('metalica',cards));}}
 assert.equal(metals.find(r=>r.model.id==='metal-galinstan').name,'Galinstan');assert.ok(metals.some(r=>r.model.id==='metal-pure-Fr'));assert.ok(metals.every(r=>!r.symbols.some(s=>['Fe','Cu','Zn'].includes(s))));
});

test('Atlas: versos diferentes não duplicam os encaixes eletrônicos',()=>{
 for(const row of rows.filter(r=>r.model.type!=='metalica')){
  const keys=Array.from({length:row.count},(_,i)=>electronicKey(row.at(i).cards));
  assert.equal(new Set(keys).size,keys.length,row.model.id);
 }
 const salt=rows.find(r=>r.model.id==='I-NaCl');assert.ok(salt);assert.equal(salt.count,1);
 const h=catalog.filter(c=>c.simbolo==='H');
 assert.ok(h.length>1);assert.equal(new Set(h.map(c=>electronicKey([c]))).size,1);
 const o=catalog.filter(c=>c.simbolo==='O');assert.equal(new Set(o.map(c=>electronicKey([c]))).size,2);
});

test('Cartas e elétrons: estoque real agrupado por distribuição, sem contar versos como encaixes',()=>{
 for(const row of rows)for(let i=0;i<row.count;i++){
  const result=row.at(i),groups=cardAvailability(result,catalog,row.model.type);
  assert.equal(groups.reduce((n,g)=>n+g.required,0),result.cards.length);assert.equal(new Set(groups.map(g=>g.key)).size,groups.length);
  for(const g of groups){assert.ok(g.available>=g.required);assert.equal(Object.values(g.electrons).reduce((a,b)=>a+b,0),g.card.eletrons_valencia);}
 }
 const water=rows.find(r=>r.model.id==='C-H2O');
 for(let i=0;i<water.count;i++){const groups=cardAvailability(water.at(i),catalog,'covalente');const h=groups.find(g=>g.card.simbolo==='H');assert.equal(h.required,2);assert.equal(h.available,3);assert.equal(h.electrons.direita,1);const o=groups.find(g=>g.card.simbolo==='O');assert.equal(o.required,1);assert.equal(o.available,o.electrons.direita===1?1:2);}
});
