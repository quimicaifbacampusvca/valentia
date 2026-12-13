import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {loadCatalog} from '../src/catalog-library.js';import {buildAtlas,formationName} from '../src/domain/atlas.js';import {match} from '../src/domain/mesa-teste.js';
const catalog=await loadCatalog(async p=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'))}));
const rows=buildAtlas(catalog);
test('Atlas: apenas variantes montáveis, sem repetição de IDs e com orientação válida',()=>{
 assert.ok(rows.length>0);for(const row of rows){assert.ok(row.count>0);assert.ok(row.name);for(const i of row.model.type==='metalica'?[0,row.count-1]:Array.from({length:row.count},(_,i)=>i)){const r=row.at(i);assert.ok(r,row.model.id);assert.equal(new Set(r.cards.map(c=>c.id)).size,r.cards.length);assert.ok(match(row.model.type,r.cards));if(row.model.type!=='metalica'){assert.equal(r.modelId,row.model.id);assert.equal(r.layout.length,r.cards.length);assert.ok(r.layout.every(p=>[0,90,180,270].includes(p.angle)));}}}
});
test('Água: nome e variantes reais com duas conexões simples',()=>{
 const water=rows.find(r=>r.model.id==='C-H2O');assert.ok(water);assert.equal(water.name,'Água');assert.ok(water.count>1);
 for(let i=0;i<water.count;i++){const r=water.at(i);assert.equal(r.edges.length,2);assert.ok(r.edges.every(e=>e[2]===1));assert.equal(r.cards.filter(c=>c.simbolo==='H').length,2);}
});
